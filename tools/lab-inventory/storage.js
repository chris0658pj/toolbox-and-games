import {
  createSampleState,
  formatQty,
  getStockLevel,
  roundQty,
} from './data.js';
import { getLangMeta, t, tActor, tCategory, tLogType, tText, tUnit, tZone } from './i18n.js';

const DEFAULT_PREFIX = 'lab_inventory_v1:';
const STATE_KEY = 'state';
const MAX_LOGS = 500;
const MAX_PENDING_MUTATIONS = 500;

function generateId(prefix = 'id') {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return `${prefix}-${window.crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 9)}`;
}

function normalizeState(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const items = Array.isArray(raw.items) ? raw.items.map(normalizeItem).filter(Boolean) : [];
  const deletedItems = Array.isArray(raw.deletedItems) ? raw.deletedItems : [];
  const logs = Array.isArray(raw.logs) ? raw.logs.slice(0, MAX_LOGS) : [];
  const actors = Array.isArray(raw.actors)
    ? [...new Set(raw.actors.map((a) => String(a || '').trim()).filter(Boolean))]
    : [];
  const activeActor = typeof raw.activeActor === 'string' ? raw.activeActor.trim() : '';

  return {
    schemaVersion: 1,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    isSampleData: Boolean(raw.isSampleData),
    actors,
    activeActor: actors.includes(activeActor) ? activeActor : (actors[0] || ''),
    items,
    deletedItems,
    logs,
    pendingMutations: Array.isArray(raw.pendingMutations)
      ? raw.pendingMutations.slice(-MAX_PENDING_MUTATIONS)
      : [],
  };
}

function normalizeItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim();
  if (!name) return null;
  return {
    id: String(raw.id || generateId('item')),
    name,
    category: String(raw.category || '其他').trim() || '其他',
    storageZone: String(raw.storageZone || '室溫櫃').trim() || '室溫櫃',
    storageDetail: String(raw.storageDetail || '').trim(),
    quantity: Math.max(0, roundQty(raw.quantity)),
    unit: String(raw.unit || '個').trim() || '個',
    minStock: Math.max(0, roundQty(raw.minStock)),
    quickStep: Math.max(0.001, roundQty(raw.quickStep || 1)),
    note: String(raw.note || '').trim(),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    version: Number.isInteger(raw.version) && raw.version > 0 ? raw.version : 1,
    deletedAt: raw.deletedAt || null,
  };
}

/**
 * SyncAdapter contract:
 *   mode: 'local' | 'cloud'
 *   load(): normalized state object or null
 *   save(state): void
 *   enqueueMutation(mutation): void
 *   syncNow(): Promise<{ ok: boolean, mode: string, syncedCount: number }>
 *
 * Future Google Sheets Apps Script or Supabase adapters can implement
 * this interface and be passed to createInventoryStore(adapter) with zero UI changes.
 */
export class LocalStorageAdapter {
  constructor(prefix = DEFAULT_PREFIX) {
    this.mode = 'local';
    this.prefix = prefix;
    this.memFallback = null;
  }

  load() {
    try {
      const raw = localStorage.getItem(this.prefix + STATE_KEY);
      if (!raw) return this.memFallback ? normalizeState(JSON.parse(this.memFallback)) : null;
      return normalizeState(JSON.parse(raw));
    } catch {
      return this.memFallback ? normalizeState(JSON.parse(this.memFallback)) : null;
    }
  }

  save(state) {
    const serialized = JSON.stringify(state);
    this.memFallback = serialized;
    try {
      localStorage.setItem(this.prefix + STATE_KEY, serialized);
    } catch {
      // Storage quota exceeded or sandboxed preview; keep in-memory copy alive.
    }
  }

  enqueueMutation(state, mutation) {
    state.pendingMutations.push({
      id: generateId('mut'),
      createdAt: new Date().toISOString(),
      ...mutation,
    });
    if (state.pendingMutations.length > MAX_PENDING_MUTATIONS) {
      state.pendingMutations = state.pendingMutations.slice(-MAX_PENDING_MUTATIONS);
    }
  }

  async syncNow() {
    return {
      ok: true,
      mode: this.mode,
      syncedCount: 0,
      message: '目前為純本機離線模式，已預留雲端同步介面。',
    };
  }
}

export function createInventoryStore(adapter = new LocalStorageAdapter()) {
  let state = adapter.load();
  if (!state) {
    state = createSampleState();
    adapter.save(state);
  }

  const listeners = new Set();

  function emit() {
    for (const fn of listeners) {
      try {
        fn(state);
      } catch {
        // Isolate subscriber errors
      }
    }
  }

  function commit(mutation = null) {
    state.updatedAt = new Date().toISOString();
    if (mutation && typeof adapter.enqueueMutation === 'function') {
      adapter.enqueueMutation(state, mutation);
    }
    adapter.save(state);
    emit();
  }

  function pushLog({ itemId, itemName, unit, type, delta, beforeQty, afterQty, actor, note }) {
    const log = {
      id: generateId('log'),
      itemId,
      itemName,
      unit,
      type,
      delta: roundQty(delta),
      beforeQty: roundQty(beforeQty),
      afterQty: roundQty(afterQty),
      actor: String(actor || state.activeActor || '').trim(),
      note: String(note || '').trim(),
      createdAt: new Date().toISOString(),
      synced: false,
    };
    state.logs.unshift(log);
    if (state.logs.length > MAX_LOGS) {
      state.logs = state.logs.slice(0, MAX_LOGS);
    }
    return log;
  }

  function findItem(itemId) {
    return state.items.find((item) => item.id === itemId && !item.deletedAt) || null;
  }

  return {
    adapterMode: adapter.mode,

    getState() {
      return state;
    },

    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },

    useItem(itemId, amount, { actor = '', note = '' } = {}) {
      const item = findItem(itemId);
      if (!item) return { ok: false, errorKey: 'errNotFound', error: '找不到該品項' };

      const resolvedActor = String(actor || state.activeActor || '').trim();
      if (!resolvedActor) {
        return { ok: false, errorKey: 'errNoFrontActor', error: '請先至後台新增並選擇使用人' };
      }

      const reqAmount = roundQty(amount);
      if (reqAmount <= 0) {
        return { ok: false, errorKey: 'errInvalidUseQty', error: '領用數量必須大於 0' };
      }

      const beforeQty = roundQty(item.quantity);
      if (beforeQty <= 0) {
        return { ok: false, errorKey: 'errOutOfStock', error: '目前庫存為 0，請先至後台補貨' };
      }

      const afterQty = Math.max(0, roundQty(beforeQty - reqAmount));
      const actualDelta = roundQty(afterQty - beforeQty);

      item.quantity = afterQty;
      item.version += 1;
      item.updatedAt = new Date().toISOString();

      const log = pushLog({
        itemId: item.id,
        itemName: item.name,
        unit: item.unit,
        type: 'use',
        delta: actualDelta,
        beforeQty,
        afterQty,
        actor: resolvedActor,
        note,
      });

      commit({ op: 'use', entityId: item.id, delta: actualDelta, logId: log.id });
      return { ok: true, item, log, actualDelta };
    },

    undoLog(logId) {
      const idx = state.logs.findIndex((l) => l.id === logId);
      if (idx === -1) return { ok: false, errorKey: 'errNoLogUndo', error: '找不到可復原的紀錄' };
      const log = state.logs[idx];
      if (log.type !== 'use' && log.type !== 'restock' && log.type !== 'adjust') {
        return { ok: false, errorKey: 'errCannotUndoType', error: '此紀錄類型不支援快速復原' };
      }

      const item = findItem(log.itemId);
      if (item) {
        item.quantity = Math.max(0, roundQty(item.quantity - log.delta));
        item.version += 1;
        item.updatedAt = new Date().toISOString();
      }
      state.logs.splice(idx, 1);
      commit({ op: 'undo', entityId: log.itemId, logId });
      return { ok: true, item, undoneLog: log };
    },

    restockItem(itemId, amount, { actor = '', note = '' } = {}) {
      const item = findItem(itemId);
      if (!item) return { ok: false, errorKey: 'errNotFound', error: '找不到該品項' };

      const resolvedActor = String(actor || state.activeActor || '').trim();
      if (!resolvedActor) {
        return { ok: false, errorKey: 'errNoActor', error: '請先至後台新增並選擇人員' };
      }

      const addAmount = roundQty(amount);
      if (addAmount <= 0) {
        return { ok: false, errorKey: 'errInvalidRestockQty', error: '補貨數量必須大於 0' };
      }

      const beforeQty = roundQty(item.quantity);
      const afterQty = roundQty(beforeQty + addAmount);
      item.quantity = afterQty;
      item.version += 1;
      item.updatedAt = new Date().toISOString();

      const log = pushLog({
        itemId: item.id,
        itemName: item.name,
        unit: item.unit,
        type: 'restock',
        delta: addAmount,
        beforeQty,
        afterQty,
        actor: resolvedActor,
        note,
      });

      commit({ op: 'restock', entityId: item.id, delta: addAmount, logId: log.id });
      return { ok: true, item, log };
    },

    adjustItemQuantity(itemId, targetQty, { actor = '', note = '' } = {}) {
      const item = findItem(itemId);
      if (!item) return { ok: false, errorKey: 'errNotFound', error: '找不到該品項' };

      const resolvedActor = String(actor || state.activeActor || '').trim();
      if (!resolvedActor) {
        return { ok: false, errorKey: 'errNoActor', error: '請先至後台新增並選擇人員' };
      }

      const nextQty = Math.max(0, roundQty(targetQty));
      const beforeQty = roundQty(item.quantity);
      const delta = roundQty(nextQty - beforeQty);
      if (delta === 0) return { ok: true, item, unchanged: true };

      item.quantity = nextQty;
      item.version += 1;
      item.updatedAt = new Date().toISOString();

      const log = pushLog({
        itemId: item.id,
        itemName: item.name,
        unit: item.unit,
        type: 'adjust',
        delta,
        beforeQty,
        afterQty: nextQty,
        actor: resolvedActor,
        note,
      });

      commit({ op: 'adjust', entityId: item.id, delta, logId: log.id });
      return { ok: true, item, log };
    },

    addItem(payload, { actor = '' } = {}) {
      const name = String(payload?.name || '').trim();
      if (!name) return { ok: false, errorKey: 'errMissingName', error: '請填寫品項名稱' };

      const quantity = Math.max(0, roundQty(payload.quantity));
      const minStock = Math.max(0, roundQty(payload.minStock));
      const quickStep = Math.max(0.001, roundQty(payload.quickStep || 1));

      const item = {
        id: generateId('item'),
        name,
        category: String(payload.category || '其他').trim() || '其他',
        storageZone: String(payload.storageZone || '室溫櫃').trim() || '室溫櫃',
        storageDetail: String(payload.storageDetail || '').trim(),
        quantity,
        unit: String(payload.unit || '個').trim() || '個',
        minStock,
        quickStep,
        note: String(payload.note || '').trim(),
        updatedAt: new Date().toISOString(),
        version: 1,
        deletedAt: null,
      };

      state.items.unshift(item);
      state.isSampleData = false;

      const log = pushLog({
        itemId: item.id,
        itemName: item.name,
        unit: item.unit,
        type: 'create',
        delta: quantity,
        beforeQty: 0,
        afterQty: quantity,
        actor,
        note: item.storageDetail ? `位置：${item.storageZone} ${item.storageDetail}` : `位置：${item.storageZone}`,
      });

      commit({ op: 'create', entityId: item.id, logId: log.id });
      return { ok: true, item, log };
    },

    updateItem(itemId, patch) {
      const item = findItem(itemId);
      if (!item) return { ok: false, errorKey: 'errNotFound', error: '找不到該品項' };

      const name = patch.name !== undefined ? String(patch.name).trim() : item.name;
      if (!name) return { ok: false, errorKey: 'errMissingName', error: '請填寫品項名稱' };

      item.name = name;
      if (patch.category !== undefined) item.category = String(patch.category).trim() || '其他';
      if (patch.storageZone !== undefined) {
        item.storageZone = String(patch.storageZone).trim() || '室溫櫃';
      }
      if (patch.storageDetail !== undefined) item.storageDetail = String(patch.storageDetail).trim();
      if (patch.unit !== undefined) item.unit = String(patch.unit).trim() || '個';
      if (patch.minStock !== undefined) item.minStock = Math.max(0, roundQty(patch.minStock));
      if (patch.quickStep !== undefined) item.quickStep = Math.max(0.001, roundQty(patch.quickStep || 1));
      if (patch.note !== undefined) item.note = String(patch.note).trim();

      item.version += 1;
      item.updatedAt = new Date().toISOString();

      commit({ op: 'update', entityId: item.id });
      return { ok: true, item };
    },

    deleteItem(itemId, { actor = '' } = {}) {
      const idx = state.items.findIndex((item) => item.id === itemId);
      if (idx === -1) return { ok: false, errorKey: 'errNotFound', error: '找不到該品項' };

      const [removed] = state.items.splice(idx, 1);
      const deletedAt = new Date().toISOString();
      state.deletedItems.push({
        id: removed.id,
        name: removed.name,
        deletedAt,
        version: removed.version + 1,
      });

      const log = pushLog({
        itemId: removed.id,
        itemName: removed.name,
        unit: removed.unit,
        type: 'delete',
        delta: -removed.quantity,
        beforeQty: removed.quantity,
        afterQty: 0,
        actor,
        note: '後台移除品項',
      });

      commit({ op: 'delete', entityId: removed.id, logId: log.id });
      return { ok: true, removed, log };
    },

    setActiveActor(name) {
      const clean = String(name || '').trim();
      state.activeActor = clean && state.actors.includes(clean) ? clean : '';
      commit();
    },

    addActor(name) {
      const clean = String(name || '').trim().slice(0, 20);
      if (!clean) {
        return { ok: false, errorKey: 'errMissingActorName', error: '請輸入人員名稱或簡稱' };
      }
      if (!state.actors.includes(clean)) {
        state.actors.push(clean);
      }
      state.activeActor = clean;
      commit();
      return { ok: true, actor: clean };
    },

    removeActor(name) {
      const clean = String(name || '').trim();
      state.actors = state.actors.filter((a) => a !== clean);
      if (state.activeActor === clean) state.activeActor = state.actors[0] || '';
      commit();
    },

    clearAllData() {
      state = {
        schemaVersion: 1,
        updatedAt: new Date().toISOString(),
        isSampleData: false,
        actors: state.actors,
        activeActor: state.activeActor,
        items: [],
        deletedItems: [],
        logs: [],
        pendingMutations: [],
      };
      commit();
    },

    loadSampleData() {
      state = createSampleState();
      commit();
    },

    exportBackupJSON() {
      return {
        app: 'lab-inventory',
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        state,
      };
    },

    importBackupJSON(jsonString) {
      const parsed = JSON.parse(jsonString);
      if (!parsed || parsed.app !== 'lab-inventory' || !parsed.state) {
        throw new Error('備份檔格式不正確（非實驗室庫存管家備份檔）');
      }
      const next = normalizeState(parsed.state);
      if (!next || !Array.isArray(next.items) || !Array.isArray(next.logs)) {
        throw new Error('備份檔內容損毀，無法匯入');
      }
      state = next;
      commit();
      return { itemCount: state.items.length, logCount: state.logs.length };
    },

    syncNow() {
      return adapter.syncNow();
    },
  };
}

function escapeCSVField(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCSV(headers, rows) {
  const lines = [headers.map(escapeCSVField).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCSVField).join(','));
  }
  // Prepend UTF-8 BOM so Microsoft Excel opens Traditional Chinese without mojibake
  return `\uFEFF${lines.join('\r\n')}`;
}

export function buildInventoryCSV(items, lang = 'zh-TW') {
  const headers = t(lang, 'csvInvHeaders');
  const rows = items.map((item) => {
    const level = getStockLevel(item);
    const statusLabel =
      level === 'empty'
        ? t(lang, 'statusEmpty')
        : level === 'low'
        ? t(lang, 'statusLow')
        : t(lang, 'statusOk');
    return [
      tText(lang, item.name),
      tCategory(lang, item.category),
      tZone(lang, item.storageZone),
      tText(lang, item.storageDetail),
      formatQty(item.quantity),
      tUnit(lang, item.unit),
      formatQty(item.minStock),
      formatQty(item.quickStep),
      statusLabel,
      tText(lang, item.note),
      item.updatedAt,
    ];
  });
  return toCSV(headers, rows);
}

export function buildLogsCSV(logs, lang = 'zh-TW') {
  const headers = t(lang, 'csvLogHeaders');
  const rows = logs.map((log) => {
    const typeLabel = tLogType(lang, log.type);
    const signedDelta = log.delta > 0 ? `+${formatQty(log.delta)}` : formatQty(log.delta);
    return [
      log.createdAt,
      typeLabel,
      tText(lang, log.itemName),
      signedDelta,
      tUnit(lang, log.unit),
      formatQty(log.beforeQty),
      formatQty(log.afterQty),
      tActor(lang, log.actor),
      tText(lang, log.note),
    ];
  });
  return toCSV(headers, rows);
}

export function buildRestockSummaryText(items, lang = 'zh-TW') {
  const needRestock = items.filter((item) => getStockLevel(item) !== 'ok');
  const now = new Date();
  const dateStr = now.toLocaleDateString(getLangMeta(lang).locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  if (needRestock.length === 0) {
    return t(lang, 'restockHeaderEmpty', { date: dateStr });
  }

  const lines = [t(lang, 'restockHeaderList', { date: dateStr, count: needRestock.length })];
  needRestock.forEach((item, index) => {
    const status =
      getStockLevel(item) === 'empty' ? t(lang, 'statusEmpty') : t(lang, 'statusLow');
    const detail = tText(lang, item.storageDetail);
    const zone = tZone(lang, item.storageZone);
    const loc = detail ? `${zone} ${detail}` : zone;
    lines.push(
      t(lang, 'restockLine', {
        index: index + 1,
        status,
        name: tText(lang, item.name),
        qty: formatQty(item.quantity),
        unit: tUnit(lang, item.unit),
        min: formatQty(item.minStock),
        loc,
      })
    );
  });
  return lines.join('\n');
}
