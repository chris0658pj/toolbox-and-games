import {
  createSampleState,
  formatAbQuickStepsInput,
  formatQty,
  getDefaultAbMinStock,
  getStockLevel,
  roundQty,
} from './data.js';
import {
  getLangMeta,
  t,
  tAbType,
  tActor,
  tCategory,
  tConjugate,
  tHost,
  tLogType,
  tText,
  tUnit,
  tZone,
} from './i18n.js';

const DEFAULT_PREFIX = 'lab_inventory_v1:';
const STATE_KEY = 'state';
const CLOUD_CONFIG_KEY = 'cloud_config';
const DEVICE_ACTOR_KEY = 'device_actor';
const MAX_LOGS = 500;
const MAX_PENDING_MUTATIONS = 500;

function generateId(prefix = 'id') {
  if (typeof window !== 'undefined' && window.crypto && typeof window.crypto.randomUUID === 'function') {
    return `${prefix}-${window.crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 9)}`;
}

function normalizeItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim();
  if (!name) return null;
  const rawZone = String(raw.storageZone || '室溫').trim() || '室溫';
  return {
    id: String(raw.id || generateId('item')),
    name,
    category: String(raw.category || '其他').trim() || '其他',
    storageZone: rawZone === '室溫櫃' ? '室溫' : rawZone,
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

function normalizeAntibody(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim();
  if (!name) return null;
  const unit = String(raw.unit || 'µL').trim() || 'µL';
  return {
    id: String(raw.id || generateId('ab')),
    name,
    abType: String(raw.abType || '一抗').trim() || '一抗',
    host: String(raw.host || 'Rabbit').trim() || 'Rabbit',
    vendor: String(raw.vendor || '').trim(),
    catalogNo: String(raw.catalogNo || '').trim(),
    lotNo: String(raw.lotNo || '').trim(),
    applications: String(raw.applications || '').trim(),
    mw: String(raw.mw || '').trim(),
    conjugate: String(raw.conjugate || '無標記').trim() || '無標記',
    storageZone: String(raw.storageZone || '-20°C').trim() || '-20°C',
    storageDetail: String(raw.storageDetail || '').trim(),
    quantity: Math.max(0, roundQty(raw.quantity)),
    unit,
    minStock:
      raw.minStock !== undefined && raw.minStock !== ''
        ? Math.max(0, roundQty(raw.minStock))
        : getDefaultAbMinStock(unit),
    quickSteps: formatAbQuickStepsInput(raw.quickSteps, unit),
    note: String(raw.note || '').trim(),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    version: Number.isInteger(raw.version) && raw.version > 0 ? raw.version : 1,
    deletedAt: raw.deletedAt || null,
  };
}

function syncLogNamesById(entities, rawLogs) {
  const nameById = new Map();
  for (const entity of entities) {
    if (entity && entity.id && entity.name) {
      nameById.set(entity.id, entity.name);
    }
  }
  return rawLogs.map((log) => {
    if (!log || typeof log !== 'object') return log;
    const currentName = log.itemId ? nameById.get(log.itemId) : undefined;
    if (currentName && log.itemName !== currentName) {
      return { ...log, itemName: currentName };
    }
    return log;
  });
}

function normalizeState(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const items = Array.isArray(raw.items) ? raw.items.map(normalizeItem).filter(Boolean) : [];
  const deletedItems = Array.isArray(raw.deletedItems) ? raw.deletedItems : [];
  const logs = syncLogNamesById(items, Array.isArray(raw.logs) ? raw.logs.slice(0, MAX_LOGS) : []);
  const antibodies = Array.isArray(raw.antibodies)
    ? raw.antibodies.map(normalizeAntibody).filter(Boolean)
    : [];
  const deletedAntibodies = Array.isArray(raw.deletedAntibodies) ? raw.deletedAntibodies : [];
  const antibodyLogs = syncLogNamesById(
    antibodies,
    Array.isArray(raw.antibodyLogs) ? raw.antibodyLogs.slice(0, MAX_LOGS) : []
  );
  const actors = Array.isArray(raw.actors)
    ? [...new Set(raw.actors.map((a) => String(a || '').trim()).filter(Boolean))]
    : [];
  const activeActor = typeof raw.activeActor === 'string' ? raw.activeActor.trim() : '';

  return {
    schemaVersion: 2,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    isSampleData: Boolean(raw.isSampleData),
    actors,
    activeActor: actors.includes(activeActor) ? activeActor : '',
    items,
    deletedItems,
    logs,
    antibodies,
    deletedAntibodies,
    antibodyLogs,
    pendingMutations: Array.isArray(raw.pendingMutations)
      ? raw.pendingMutations.slice(-MAX_PENDING_MUTATIONS)
      : [],
  };
}

// Base64URL helpers supporting UTF-8 strings (for #sync= member onboarding links)
function utf8ToBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUtf8(b64url) {
  const padLen = (4 - (b64url.length % 4)) % 4;
  const base64 = b64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function isValidAppsScriptUrl(url) {
  try {
    const u = new URL(String(url || '').trim());
    return (
      u.protocol === 'https:' &&
      (u.hostname === 'script.google.com' || u.hostname === 'script.googleusercontent.com') &&
      u.pathname.includes('/exec')
    );
  } catch {
    return false;
  }
}

const STANDARD_APPS_SCRIPT_RE = /^https:\/\/script\.google\.com\/macros\/s\/([A-Za-z0-9_-]+)\/exec$/;

export function buildShareSyncUrl(baseHref, config) {
  const url = new URL(baseHref);
  url.search = '';
  // Use the shorter /lab/ redirect path when hosted under /tools/lab-inventory/
  if (/\/tools\/lab-inventory(\/index\.html)?\/?$/.test(url.pathname)) {
    url.pathname = url.pathname.replace(/\/tools\/lab-inventory(\/index\.html)?\/?$/, '/lab/');
  }

  const endpoint = String(config.endpoint || '').trim();
  const key = String(config.key || '').trim();
  const match = endpoint.match(STANDARD_APPS_SCRIPT_RE);
  if (match) {
    url.hash = `s=${match[1]}.${encodeURIComponent(key)}`;
    return url.toString();
  }

  const payload = JSON.stringify({ e: endpoint, k: key });
  url.hash = `sync=${utf8ToBase64Url(payload)}`;
  return url.toString();
}

export function parseCloudConfigFromHash(hash) {
  const raw = String(hash || '').replace(/^#/, '');

  // Compact format: #s=<deploymentId>.<encodedKey>
  if (raw.startsWith('s=')) {
    const body = raw.slice(2);
    const dot = body.indexOf('.');
    if (dot <= 0) return null;
    try {
      const deployId = body.slice(0, dot).trim();
      const key = decodeURIComponent(body.slice(dot + 1)).trim();
      if (!/^[A-Za-z0-9_-]+$/.test(deployId) || !key) return null;
      const endpoint = `https://script.google.com/macros/s/${deployId}/exec`;
      if (!isValidAppsScriptUrl(endpoint)) return null;
      return { endpoint, key };
    } catch {
      return null;
    }
  }

  // Legacy format: #sync=<base64url(JSON)>
  if (!raw.startsWith('sync=')) return null;
  try {
    const decoded = base64UrlToUtf8(raw.slice(5));
    const parsed = JSON.parse(decoded);
    const endpoint = String(parsed?.e || parsed?.endpoint || '').trim();
    const key = String(parsed?.k || parsed?.key || '').trim();
    if (!endpoint || !key || !isValidAppsScriptUrl(endpoint)) return null;
    return { endpoint, key };
  } catch {
    return null;
  }
}

export class LocalStorageAdapter {
  constructor(prefix = DEFAULT_PREFIX) {
    this.mode = 'local';
    this.prefix = prefix;
    this.memFallback = null;
    this.memCloudConfig = null;
    this.memDeviceActor = '';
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

  loadCloudConfig() {
    try {
      const raw = localStorage.getItem(this.prefix + CLOUD_CONFIG_KEY);
      if (!raw) return this.memCloudConfig;
      const parsed = JSON.parse(raw);
      if (parsed && isValidAppsScriptUrl(parsed.endpoint) && parsed.key) {
        return { endpoint: parsed.endpoint.trim(), key: String(parsed.key).trim() };
      }
      return null;
    } catch {
      return this.memCloudConfig;
    }
  }

  saveCloudConfig(config) {
    this.memCloudConfig = config ? { endpoint: config.endpoint.trim(), key: config.key.trim() } : null;
    try {
      if (this.memCloudConfig) {
        localStorage.setItem(this.prefix + CLOUD_CONFIG_KEY, JSON.stringify(this.memCloudConfig));
      } else {
        localStorage.removeItem(this.prefix + CLOUD_CONFIG_KEY);
      }
    } catch {
      // ignore storage restrictions
    }
  }

  loadDeviceActor() {
    try {
      const saved = localStorage.getItem(this.prefix + DEVICE_ACTOR_KEY);
      return saved ? String(saved).trim() : this.memDeviceActor;
    } catch {
      return this.memDeviceActor;
    }
  }

  saveDeviceActor(name) {
    const clean = String(name || '').trim();
    this.memDeviceActor = clean;
    try {
      if (clean) {
        localStorage.setItem(this.prefix + DEVICE_ACTOR_KEY, clean);
      } else {
        localStorage.removeItem(this.prefix + DEVICE_ACTOR_KEY);
      }
    } catch {
      // ignore storage restrictions
    }
  }
}

export function createInventoryStore(
  adapter = new LocalStorageAdapter(),
  { skipSampleInit = false } = {}
) {
  let state = adapter.load();
  if (!state) {
    if (skipSampleInit) {
      state = {
        schemaVersion: 2,
        updatedAt: new Date().toISOString(),
        isSampleData: false,
        actors: [],
        activeActor: '',
        items: [],
        deletedItems: [],
        logs: [],
        antibodies: [],
        deletedAntibodies: [],
        antibodyLogs: [],
        pendingMutations: [],
      };
    } else {
      state = createSampleState();
      adapter.save(state);
    }
  }
  // Remember this device's last selected actor (only if still present in actors list;
  // brand-new devices start unselected until the user picks their own name)
  const readDeviceActor = () =>
    typeof adapter.loadDeviceActor === 'function' ? adapter.loadDeviceActor() : '';
  const writeDeviceActor = (name) => {
    if (typeof adapter.saveDeviceActor === 'function') adapter.saveDeviceActor(name);
  };
  const rememberedActor = readDeviceActor() || state.activeActor;
  state.activeActor = rememberedActor && state.actors.includes(rememberedActor) ? rememberedActor : '';

  let cloudConfig = typeof adapter.loadCloudConfig === 'function' ? adapter.loadCloudConfig() : null;
  let syncInFlight = false;
  let syncTimer = null;

  const syncStatus = {
    state: cloudConfig ? 'pending' : 'local', // 'local' | 'syncing' | 'synced' | 'pending' | 'error'
    pendingCount: state.pendingMutations.length,
    lastSyncedAt: null,
    lastError: '',
  };

  const listeners = new Set();
  const syncListeners = new Set();

  function emit() {
    for (const fn of listeners) {
      try {
        fn(state);
      } catch {
        // Isolate subscriber errors
      }
    }
  }

  function emitSyncStatus() {
    syncStatus.pendingCount = state.pendingMutations.length;
    const snap = { ...syncStatus };
    for (const fn of syncListeners) {
      try {
        fn(snap);
      } catch {
        // Isolate subscriber errors
      }
    }
  }

  function setSyncState(patch) {
    Object.assign(syncStatus, patch);
    emitSyncStatus();
  }

  function applyRemoteState(remoteRaw) {
    const next = normalizeState(remoteRaw);
    if (!next) return false;
    const preferredActor = state.activeActor || readDeviceActor();
    next.activeActor = preferredActor && next.actors.includes(preferredActor) ? preferredActor : '';
    next.pendingMutations = state.pendingMutations;
    state = next;
    adapter.save(state);
    emit();
    return true;
  }

  function queueMutation(mutation) {
    if (!cloudConfig || !mutation) return;
    state.pendingMutations.push({
      opId: generateId('op'),
      createdAt: new Date().toISOString(),
      ...mutation,
    });
    if (state.pendingMutations.length > MAX_PENDING_MUTATIONS) {
      state.pendingMutations = state.pendingMutations.slice(-MAX_PENDING_MUTATIONS);
    }
  }

  function scheduleFlush() {
    if (!cloudConfig) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      cloud.flushQueue();
    }, 120);
  }

  function commit(mutation = null) {
    state.updatedAt = new Date().toISOString();
    if (mutation) {
      queueMutation(mutation);
    }
    adapter.save(state);
    emit();
    if (mutation && cloudConfig) {
      setSyncState({ state: 'pending', lastError: '' });
      scheduleFlush();
    }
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

  function findAntibody(abId) {
    return state.antibodies.find((ab) => ab.id === abId && !ab.deletedAt) || null;
  }

  function pushAntibodyLog({ itemId, itemName, unit, type, delta, beforeQty, afterQty, actor, note }) {
    const log = {
      id: generateId('ablog'),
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
    state.antibodyLogs.unshift(log);
    if (state.antibodyLogs.length > MAX_LOGS) {
      state.antibodyLogs = state.antibodyLogs.slice(0, MAX_LOGS);
    }
    return log;
  }

  function snapshotForCloud() {
    return {
      items: state.items,
      logs: state.logs,
      deletedItems: state.deletedItems,
      antibodies: state.antibodies,
      antibodyLogs: state.antibodyLogs,
      deletedAntibodies: state.deletedAntibodies,
      actors: state.actors,
      isSampleData: state.isSampleData,
    };
  }

  async function remoteGetState(cfg) {
    const url = `${cfg.endpoint}?action=state&key=${encodeURIComponent(cfg.key)}&t=${Date.now()}`;
    const res = await fetch(url, { method: 'GET', redirect: 'follow', cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data || !data.ok) throw new Error(data?.error || 'Cloud error');
    return data;
  }

  async function remotePostMutation(cfg, mutation) {
    const res = await fetch(cfg.endpoint, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ key: cfg.key, ...mutation }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data || !data.ok) throw new Error(data?.error || 'Cloud error');
    return data;
  }

  const cloud = {
    getConfig() {
      return cloudConfig ? { ...cloudConfig } : null;
    },

    isConfigured() {
      return Boolean(cloudConfig);
    },

    getSyncStatus() {
      return { ...syncStatus, pendingCount: state.pendingMutations.length };
    },

    onSyncStatusChange(fn) {
      syncListeners.add(fn);
      return () => syncListeners.delete(fn);
    },

    async connect({ endpoint, key }) {
      const cleanEndpoint = String(endpoint || '').trim();
      const cleanKey = String(key || '').trim();
      if (!isValidAppsScriptUrl(cleanEndpoint)) {
        return { ok: false, errorKey: 'cloudInvalidUrl' };
      }
      if (!cleanKey) {
        return { ok: false, errorKey: 'cloudMissingKey' };
      }
      const nextCfg = { endpoint: cleanEndpoint, key: cleanKey };
      setSyncState({ state: 'syncing', lastError: '' });

      try {
        const remote = await remoteGetState(nextCfg);
        cloudConfig = nextCfg;
        adapter.saveCloudConfig(cloudConfig);

        if (remote.isEmpty) {
          // Only push local data to a brand-new sheet if it is real user data (never auto-pollute with fake samples)
          if (
            !state.isSampleData &&
            (state.items.length > 0 || state.antibodies.length > 0 || state.actors.length > 0)
          ) {
            const pushRes = await remotePostMutation(cloudConfig, {
              opId: generateId('op'),
              op: 'replaceAll',
              state: { ...snapshotForCloud(), isSampleData: false },
            });
            state.pendingMutations = [];
            if (pushRes.state) applyRemoteState(pushRes.state);
          } else {
            state.pendingMutations = [];
            applyRemoteState(remote.state);
          }
        } else {
          state.pendingMutations = [];
          applyRemoteState(remote.state);
        }

        setSyncState({
          state: 'synced',
          lastSyncedAt: remote.serverTime || new Date().toISOString(),
          lastError: '',
        });
        return { ok: true, pulled: !remote.isEmpty };
      } catch (err) {
        setSyncState({
          state: cloudConfig ? 'error' : 'local',
          lastError: err?.message || 'Network error',
        });
        return { ok: false, error: err?.message || 'Network error' };
      }
    },

    disconnect() {
      clearTimeout(syncTimer);
      cloudConfig = null;
      adapter.saveCloudConfig(null);
      state.pendingMutations = [];
      adapter.save(state);
      setSyncState({ state: 'local', lastSyncedAt: null, lastError: '' });
    },

    async flushQueue() {
      if (!cloudConfig || syncInFlight) return { ok: true, skipped: true };
      if (state.pendingMutations.length === 0) return { ok: true, syncedCount: 0 };
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncState({ state: 'pending', lastError: '' });
        return { ok: false, offline: true };
      }

      syncInFlight = true;
      setSyncState({ state: 'syncing', lastError: '' });
      let lastServerState = null;
      let syncedCount = 0;

      try {
        while (state.pendingMutations.length > 0 && cloudConfig) {
          const op = state.pendingMutations[0];
          const res = await remotePostMutation(cloudConfig, op);
          state.pendingMutations.shift();
          adapter.save(state);
          lastServerState = res.state || lastServerState;
          syncedCount += 1;
        }
        if (lastServerState && state.pendingMutations.length === 0) {
          applyRemoteState(lastServerState);
        }
        setSyncState({
          state: state.pendingMutations.length > 0 ? 'pending' : 'synced',
          lastSyncedAt: new Date().toISOString(),
          lastError: '',
        });
        return { ok: true, syncedCount };
      } catch (err) {
        setSyncState({
          state: 'error',
          lastError: err?.message || 'Sync error',
        });
        return { ok: false, error: err?.message || 'Sync error' };
      } finally {
        syncInFlight = false;
      }
    },

    async syncNow() {
      if (!cloudConfig) return { ok: false, mode: 'local' };
      if (syncInFlight) return { ok: true, skipped: true };
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncState({ state: state.pendingMutations.length > 0 ? 'pending' : 'error', lastError: '' });
        return { ok: false, offline: true };
      }

      if (state.pendingMutations.length > 0) {
        const flushed = await cloud.flushQueue();
        if (!flushed.ok) return flushed;
      }

      syncInFlight = true;
      setSyncState({ state: 'syncing', lastError: '' });
      try {
        const remote = await remoteGetState(cloudConfig);
        if (state.pendingMutations.length === 0 && remote.state) {
          applyRemoteState(remote.state);
        }
        setSyncState({
          state: state.pendingMutations.length > 0 ? 'pending' : 'synced',
          lastSyncedAt: remote.serverTime || new Date().toISOString(),
          lastError: '',
        });
        return { ok: true, mode: 'cloud' };
      } catch (err) {
        setSyncState({
          state: 'error',
          lastError: err?.message || 'Sync error',
        });
        return { ok: false, error: err?.message || 'Sync error' };
      } finally {
        syncInFlight = false;
      }
    },

    async pushLocalOverwrite() {
      if (!cloudConfig) return { ok: false, error: 'Not connected' };
      state.pendingMutations = [];
      const op = {
        opId: generateId('op'),
        op: 'replaceAll',
        state: snapshotForCloud(),
      };
      queueMutation(op);
      adapter.save(state);
      return cloud.flushQueue();
    },
  };

  return {
    cloud,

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
        return { ok: false, errorKey: 'selectUserPrompt', error: '請先選擇使用人' };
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

      commit({
        op: 'use',
        itemId: item.id,
        amount: reqAmount,
        actor: resolvedActor,
        note: String(note || '').trim(),
        logId: log.id,
        createdAt: log.createdAt,
      });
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
      commit({ op: 'undo', logId });
      return { ok: true, item, undoneLog: log };
    },

    restockItem(itemId, amount, { actor = '', note = '' } = {}) {
      const item = findItem(itemId);
      if (!item) return { ok: false, errorKey: 'errNotFound', error: '找不到該品項' };

      const resolvedActor = String(actor || state.activeActor || '').trim();
      if (!resolvedActor) {
        return { ok: false, errorKey: 'selectUserPrompt', error: '請先選擇使用人' };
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

      commit({
        op: 'restock',
        itemId: item.id,
        amount: addAmount,
        actor: resolvedActor,
        note: String(note || '').trim(),
        logId: log.id,
        createdAt: log.createdAt,
      });
      return { ok: true, item, log };
    },

    adjustItemQuantity(itemId, targetQty, { actor = '', note = '' } = {}) {
      const item = findItem(itemId);
      if (!item) return { ok: false, errorKey: 'errNotFound', error: '找不到該品項' };

      const resolvedActor = String(actor || state.activeActor || '').trim();
      if (!resolvedActor) {
        return { ok: false, errorKey: 'selectUserPrompt', error: '請先選擇使用人' };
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

      commit({
        op: 'adjust',
        itemId: item.id,
        targetQty: nextQty,
        actor: resolvedActor,
        note: String(note || '').trim(),
        logId: log.id,
        createdAt: log.createdAt,
      });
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
        storageZone: String(payload.storageZone || '室溫').trim() || '室溫',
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

      const locNote = item.storageDetail
        ? `位置：${item.storageZone} ${item.storageDetail}`
        : `位置：${item.storageZone}`;
      const log = pushLog({
        itemId: item.id,
        itemName: item.name,
        unit: item.unit,
        type: 'create',
        delta: quantity,
        beforeQty: 0,
        afterQty: quantity,
        actor,
        note: locNote,
      });

      commit({
        op: 'addItem',
        item: { ...item },
        actor: log.actor,
        note: locNote,
        logId: log.id,
        createdAt: log.createdAt,
      });
      return { ok: true, item, log };
    },

    updateItem(itemId, patch) {
      const item = findItem(itemId);
      if (!item) return { ok: false, errorKey: 'errNotFound', error: '找不到該品項' };

      const name = patch.name !== undefined ? String(patch.name).trim() : item.name;
      if (!name) return { ok: false, errorKey: 'errMissingName', error: '請填寫品項名稱' };

      const cleanPatch = { name };
      item.name = name;
      for (const log of state.logs) {
        if (log.itemId === item.id && log.itemName !== name) {
          log.itemName = name;
        }
      }
      if (patch.category !== undefined) {
        item.category = cleanPatch.category = String(patch.category).trim() || '其他';
      }
      if (patch.storageZone !== undefined) {
        item.storageZone = cleanPatch.storageZone = String(patch.storageZone).trim() || '室溫';
      }
      if (patch.storageDetail !== undefined) {
        item.storageDetail = cleanPatch.storageDetail = String(patch.storageDetail).trim();
      }
      if (patch.unit !== undefined) {
        item.unit = cleanPatch.unit = String(patch.unit).trim() || '個';
      }
      if (patch.minStock !== undefined) {
        item.minStock = cleanPatch.minStock = Math.max(0, roundQty(patch.minStock));
      }
      if (patch.quickStep !== undefined) {
        item.quickStep = cleanPatch.quickStep = Math.max(0.001, roundQty(patch.quickStep || 1));
      }
      if (patch.note !== undefined) {
        item.note = cleanPatch.note = String(patch.note).trim();
      }

      item.version += 1;
      item.updatedAt = new Date().toISOString();

      commit({ op: 'updateItem', itemId: item.id, patch: cleanPatch });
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

      commit({
        op: 'deleteItem',
        itemId: removed.id,
        actor: log.actor,
        logId: log.id,
        createdAt: log.createdAt,
      });
      return { ok: true, removed, log };
    },

    // ====== Antibody Operations ======
    useAntibody(abId, amount, { actor = '', note = '' } = {}) {
      const ab = findAntibody(abId);
      if (!ab) return { ok: false, errorKey: 'errNotFound', error: '找不到該品項' };

      const resolvedActor = String(actor || state.activeActor || '').trim();
      if (!resolvedActor) {
        return { ok: false, errorKey: 'selectUserPrompt', error: '請先選擇使用人' };
      }

      const reqAmount = roundQty(amount);
      if (reqAmount <= 0) {
        return { ok: false, errorKey: 'errInvalidUseQty', error: '領用數量必須大於 0' };
      }

      const beforeQty = roundQty(ab.quantity);
      if (beforeQty <= 0) {
        return { ok: false, errorKey: 'errOutOfStock', error: '目前庫存為 0，請先至後台補貨' };
      }

      const afterQty = Math.max(0, roundQty(beforeQty - reqAmount));
      const actualDelta = roundQty(afterQty - beforeQty);

      ab.quantity = afterQty;
      ab.version += 1;
      ab.updatedAt = new Date().toISOString();

      const log = pushAntibodyLog({
        itemId: ab.id,
        itemName: ab.name,
        unit: ab.unit,
        type: 'use',
        delta: actualDelta,
        beforeQty,
        afterQty,
        actor: resolvedActor,
        note,
      });

      commit({
        op: 'abUse',
        itemId: ab.id,
        amount: reqAmount,
        actor: resolvedActor,
        note: String(note || '').trim(),
        logId: log.id,
        createdAt: log.createdAt,
      });
      return { ok: true, item: ab, log, actualDelta };
    },

    undoAntibodyLog(logId) {
      const idx = state.antibodyLogs.findIndex((l) => l.id === logId);
      if (idx === -1) return { ok: false, errorKey: 'errNoLogUndo', error: '找不到可復原的紀錄' };
      const log = state.antibodyLogs[idx];
      if (log.type !== 'use' && log.type !== 'restock' && log.type !== 'adjust') {
        return { ok: false, errorKey: 'errCannotUndoType', error: '此紀錄類型不支援快速復原' };
      }

      const ab = findAntibody(log.itemId);
      if (ab) {
        ab.quantity = Math.max(0, roundQty(ab.quantity - log.delta));
        ab.version += 1;
        ab.updatedAt = new Date().toISOString();
      }
      state.antibodyLogs.splice(idx, 1);
      commit({ op: 'abUndo', logId });
      return { ok: true, item: ab, undoneLog: log };
    },

    restockAntibody(abId, amount, { actor = '', note = '' } = {}) {
      const ab = findAntibody(abId);
      if (!ab) return { ok: false, errorKey: 'errNotFound', error: '找不到該品項' };

      const resolvedActor = String(actor || state.activeActor || '').trim();
      if (!resolvedActor) {
        return { ok: false, errorKey: 'selectUserPrompt', error: '請先選擇使用人' };
      }

      const addAmount = roundQty(amount);
      if (addAmount <= 0) {
        return { ok: false, errorKey: 'errInvalidRestockQty', error: '補貨數量必須大於 0' };
      }

      const beforeQty = roundQty(ab.quantity);
      const afterQty = roundQty(beforeQty + addAmount);
      ab.quantity = afterQty;
      ab.version += 1;
      ab.updatedAt = new Date().toISOString();

      const log = pushAntibodyLog({
        itemId: ab.id,
        itemName: ab.name,
        unit: ab.unit,
        type: 'restock',
        delta: addAmount,
        beforeQty,
        afterQty,
        actor: resolvedActor,
        note,
      });

      commit({
        op: 'abRestock',
        itemId: ab.id,
        amount: addAmount,
        actor: resolvedActor,
        note: String(note || '').trim(),
        logId: log.id,
        createdAt: log.createdAt,
      });
      return { ok: true, item: ab, log };
    },

    adjustAntibodyQuantity(abId, targetQty, { actor = '', note = '' } = {}) {
      const ab = findAntibody(abId);
      if (!ab) return { ok: false, errorKey: 'errNotFound', error: '找不到該品項' };

      const resolvedActor = String(actor || state.activeActor || '').trim();
      if (!resolvedActor) {
        return { ok: false, errorKey: 'selectUserPrompt', error: '請先選擇使用人' };
      }

      const nextQty = Math.max(0, roundQty(targetQty));
      const beforeQty = roundQty(ab.quantity);
      const delta = roundQty(nextQty - beforeQty);
      if (delta === 0) return { ok: true, item: ab, unchanged: true };

      ab.quantity = nextQty;
      ab.version += 1;
      ab.updatedAt = new Date().toISOString();

      const log = pushAntibodyLog({
        itemId: ab.id,
        itemName: ab.name,
        unit: ab.unit,
        type: 'adjust',
        delta,
        beforeQty,
        afterQty: nextQty,
        actor: resolvedActor,
        note,
      });

      commit({
        op: 'abAdjust',
        itemId: ab.id,
        targetQty: nextQty,
        actor: resolvedActor,
        note: String(note || '').trim(),
        logId: log.id,
        createdAt: log.createdAt,
      });
      return { ok: true, item: ab, log };
    },

    addAntibody(payload, { actor = '' } = {}) {
      const name = String(payload?.name || '').trim();
      if (!name) return { ok: false, errorKey: 'errMissingName', error: '請填寫品項名稱' };

      const unit = String(payload.unit || 'µL').trim() || 'µL';
      const quantity = Math.max(0, roundQty(payload.quantity));
      const minStock = Math.max(0, roundQty(payload.minStock));
      const quickSteps = formatAbQuickStepsInput(payload.quickSteps, unit);

      const ab = {
        id: generateId('ab'),
        name,
        abType: String(payload.abType || '一抗').trim() || '一抗',
        host: String(payload.host || 'Rabbit').trim() || 'Rabbit',
        vendor: String(payload.vendor || '').trim(),
        catalogNo: String(payload.catalogNo || '').trim(),
        lotNo: String(payload.lotNo || '').trim(),
        applications: String(payload.applications || '').trim(),
        mw: String(payload.mw || '').trim(),
        conjugate: String(payload.conjugate || '無標記').trim() || '無標記',
        storageZone: String(payload.storageZone || '-20°C').trim() || '-20°C',
        storageDetail: String(payload.storageDetail || '').trim(),
        quantity,
        unit,
        minStock,
        quickSteps,
        note: String(payload.note || '').trim(),
        updatedAt: new Date().toISOString(),
        version: 1,
        deletedAt: null,
      };

      state.antibodies.unshift(ab);
      state.isSampleData = false;

      const locNote = ab.storageDetail
        ? `位置：${ab.storageZone} ${ab.storageDetail}`
        : `位置：${ab.storageZone}`;
      const log = pushAntibodyLog({
        itemId: ab.id,
        itemName: ab.name,
        unit: ab.unit,
        type: 'create',
        delta: quantity,
        beforeQty: 0,
        afterQty: quantity,
        actor,
        note: locNote,
      });

      commit({
        op: 'abAddItem',
        item: { ...ab },
        actor: log.actor,
        note: locNote,
        logId: log.id,
        createdAt: log.createdAt,
      });
      return { ok: true, item: ab, log };
    },

    updateAntibody(abId, patch) {
      const ab = findAntibody(abId);
      if (!ab) return { ok: false, errorKey: 'errNotFound', error: '找不到該品項' };

      const name = patch.name !== undefined ? String(patch.name).trim() : ab.name;
      if (!name) return { ok: false, errorKey: 'errMissingName', error: '請填寫品項名稱' };

      const cleanPatch = { name };
      ab.name = name;
      for (const log of state.antibodyLogs) {
        if (log.itemId === ab.id && log.itemName !== name) {
          log.itemName = name;
        }
      }
      if (patch.abType !== undefined) ab.abType = cleanPatch.abType = String(patch.abType).trim() || '一抗';
      if (patch.host !== undefined) ab.host = cleanPatch.host = String(patch.host).trim() || 'Rabbit';
      if (patch.vendor !== undefined) ab.vendor = cleanPatch.vendor = String(patch.vendor).trim();
      if (patch.catalogNo !== undefined) ab.catalogNo = cleanPatch.catalogNo = String(patch.catalogNo).trim();
      if (patch.lotNo !== undefined) ab.lotNo = cleanPatch.lotNo = String(patch.lotNo).trim();
      if (patch.applications !== undefined) {
        ab.applications = cleanPatch.applications = String(patch.applications).trim();
      }
      if (patch.mw !== undefined) ab.mw = cleanPatch.mw = String(patch.mw).trim();
      if (patch.conjugate !== undefined) {
        ab.conjugate = cleanPatch.conjugate = String(patch.conjugate).trim() || '無標記';
      }
      if (patch.storageZone !== undefined) {
        ab.storageZone = cleanPatch.storageZone = String(patch.storageZone).trim() || '-20°C';
      }
      if (patch.storageDetail !== undefined) {
        ab.storageDetail = cleanPatch.storageDetail = String(patch.storageDetail).trim();
      }
      if (patch.unit !== undefined) {
        ab.unit = cleanPatch.unit = String(patch.unit).trim() || 'µL';
      }
      if (patch.minStock !== undefined) {
        ab.minStock = cleanPatch.minStock = Math.max(0, roundQty(patch.minStock));
      }
      if (patch.quickSteps !== undefined) {
        ab.quickSteps = cleanPatch.quickSteps = formatAbQuickStepsInput(patch.quickSteps, ab.unit);
      }
      if (patch.note !== undefined) ab.note = cleanPatch.note = String(patch.note).trim();

      ab.version += 1;
      ab.updatedAt = new Date().toISOString();

      commit({ op: 'abUpdateItem', itemId: ab.id, patch: cleanPatch });
      return { ok: true, item: ab };
    },

    deleteAntibody(abId, { actor = '' } = {}) {
      const idx = state.antibodies.findIndex((ab) => ab.id === abId);
      if (idx === -1) return { ok: false, errorKey: 'errNotFound', error: '找不到該品項' };

      const [removed] = state.antibodies.splice(idx, 1);
      const deletedAt = new Date().toISOString();
      state.deletedAntibodies.push({
        id: removed.id,
        name: removed.name,
        deletedAt,
        version: removed.version + 1,
      });

      const log = pushAntibodyLog({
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

      commit({
        op: 'abDeleteItem',
        itemId: removed.id,
        actor: log.actor,
        logId: log.id,
        createdAt: log.createdAt,
      });
      return { ok: true, removed, log };
    },

    setActiveActor(name) {
      const clean = String(name || '').trim();
      state.activeActor = clean && state.actors.includes(clean) ? clean : '';
      writeDeviceActor(state.activeActor);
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
      writeDeviceActor(clean);
      commit({ op: 'addActor', name: clean });
      return { ok: true, actor: clean };
    },

    removeActor(name) {
      const clean = String(name || '').trim();
      state.actors = state.actors.filter((a) => a !== clean);
      if (state.activeActor === clean) {
        state.activeActor = '';
        writeDeviceActor('');
      }
      commit({ op: 'removeActor', name: clean });
    },

    clearAllData() {
      state = {
        schemaVersion: 2,
        updatedAt: new Date().toISOString(),
        isSampleData: false,
        actors: state.actors,
        activeActor: state.activeActor,
        items: [],
        deletedItems: [],
        logs: [],
        antibodies: [],
        deletedAntibodies: [],
        antibodyLogs: [],
        pendingMutations: [],
      };
      commit({
        op: 'replaceAll',
        state: { ...snapshotForCloud(), isSampleData: false },
      });
    },

    loadSampleData() {
      state = createSampleState();
      commit({
        op: 'replaceAll',
        state: { ...snapshotForCloud(), isSampleData: true },
      });
    },

    exportBackupJSON() {
      // Exclude cloud credentials & queue from portable JSON backups
      const { pendingMutations: _ignored, ...safeState } = state;
      return {
        app: 'lab-inventory',
        schemaVersion: 2,
        exportedAt: new Date().toISOString(),
        state: safeState,
      };
    },

    importBackupJSON(jsonString) {
      const parsed = JSON.parse(jsonString);
      if (!parsed || parsed.app !== 'lab-inventory' || !parsed.state) {
        throw new Error('Invalid backup format');
      }
      const next = normalizeState(parsed.state);
      if (!next || !Array.isArray(next.items) || !Array.isArray(next.logs)) {
        throw new Error('Corrupted backup');
      }
      const preferredActor = state.activeActor || readDeviceActor();
      state = next;
      state.activeActor =
        preferredActor && state.actors.includes(preferredActor) ? preferredActor : '';
      state.pendingMutations = [];
      commit({
        op: 'replaceAll',
        state: snapshotForCloud(),
      });
      return {
        itemCount: state.items.length + state.antibodies.length,
        logCount: state.logs.length + state.antibodyLogs.length,
      };
    },

    syncNow() {
      return cloud.syncNow();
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

export function buildAntibodiesCSV(antibodies, lang = 'zh-TW') {
  const headers = t(lang, 'csvAbHeaders');
  const rows = antibodies.map((ab) => {
    const level = getStockLevel(ab);
    const statusLabel =
      level === 'empty'
        ? t(lang, 'statusEmpty')
        : level === 'low'
        ? t(lang, 'statusLow')
        : t(lang, 'statusOk');
    return [
      ab.name,
      tAbType(lang, ab.abType),
      tHost(lang, ab.host),
      ab.vendor,
      ab.catalogNo,
      ab.lotNo,
      ab.applications,
      ab.mw,
      tConjugate(lang, ab.conjugate),
      tZone(lang, ab.storageZone),
      tText(lang, ab.storageDetail),
      formatQty(ab.quantity),
      tUnit(lang, ab.unit),
      formatQty(ab.minStock),
      ab.quickSteps,
      statusLabel,
      tText(lang, ab.note),
      ab.updatedAt,
    ];
  });
  return toCSV(headers, rows);
}

export function buildAntibodyRestockSummaryText(antibodies, lang = 'zh-TW') {
  const needRestock = antibodies.filter((ab) => getStockLevel(ab) !== 'ok');
  const now = new Date();
  const dateStr = now.toLocaleDateString(getLangMeta(lang).locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  if (needRestock.length === 0) {
    return t(lang, 'abRestockHeaderEmpty', { date: dateStr });
  }

  const lines = [t(lang, 'abRestockHeaderList', { date: dateStr, count: needRestock.length })];
  needRestock.forEach((ab, index) => {
    const status = getStockLevel(ab) === 'empty' ? t(lang, 'statusEmpty') : t(lang, 'statusLow');
    const refParts = [ab.vendor, ab.catalogNo].filter(Boolean).join(' ');
    const ref = refParts ? ` (${refParts})` : '';
    const detail = tText(lang, ab.storageDetail);
    const zone = tZone(lang, ab.storageZone);
    const loc = detail ? `${zone} ${detail}` : zone;
    lines.push(
      t(lang, 'abRestockLine', {
        index: index + 1,
        status,
        name: ab.name,
        ref,
        qty: formatQty(ab.quantity),
        unit: tUnit(lang, ab.unit),
        min: formatQty(ab.minStock),
        loc,
      })
    );
  });
  return lines.join('\n');
}

// ====== Zero-dependency native .xlsx (OOXML) workbook generator ======

function escapeXml(value) {
  return String(value ?? '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colLetter(index) {
  let n = index + 1;
  let letters = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

function buildWorksheetXml(headers, rows, colWidths = []) {
  const colsXml = colWidths.length
    ? `<cols>${colWidths
        .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
        .join('')}</cols>`
    : '';

  const rowXmls = [];
  // Header row (style s="1": bold + soft teal fill)
  const headerCells = headers
    .map(
      (h, ci) =>
        `<c r="${colLetter(ci)}1" t="inlineStr" s="1"><is><t>${escapeXml(h)}</t></is></c>`
    )
    .join('');
  rowXmls.push(`<row r="1" ht="22" customHeight="1">${headerCells}</row>`);

  // Data rows
  rows.forEach((row, ri) => {
    const rNum = ri + 2;
    const cells = row
      .map((val, ci) => {
        const ref = `${colLetter(ci)}${rNum}`;
        if (typeof val === 'number' && Number.isFinite(val)) {
          return `<c r="${ref}" t="n"><v>${val}</v></c>`;
        }
        return `<c r="${ref}" t="inlineStr"><is><t>${escapeXml(val)}</t></is></c>`;
      })
      .join('');
    rowXmls.push(`<row r="${rNum}">${cells}</row>`);
  });

  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    colsXml +
    `<sheetData>${rowXmls.join('')}</sheetData>` +
    '</worksheet>'
  );
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function createZipStore(entries) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const { name, content } of entries) {
    const nameBytes = encoder.encode(name);
    const dataBytes = content instanceof Uint8Array ? content : encoder.encode(content);
    const checksum = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // Version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // Compression method: Store
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central dir signature
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);
    centralParts.push(centralHeader);

    offset += localHeader.length + dataBytes.length;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let cursor = 0;
  for (const p of localParts) {
    out.set(p, cursor);
    cursor += p.length;
  }
  for (const p of centralParts) {
    out.set(p, cursor);
    cursor += p.length;
  }
  out.set(eocd, cursor);
  return out;
}

export function buildExcelWorkbookBytes(items, logs, antibodies = [], antibodyLogs = [], lang = 'zh-TW') {
  const cleanSheetName = (raw, fallback) =>
    escapeXml(
      String(raw || fallback)
        .replace(/[\\/?*[\]:]/g, '')
        .slice(0, 31)
    );

  const stockSheetName = cleanSheetName(t(lang, 'xlsxSheetStock'), 'Inventory');
  const logsSheetName = cleanSheetName(t(lang, 'xlsxSheetLogs'), 'Logs');
  const abSheetName = cleanSheetName(t(lang, 'xlsxSheetAb'), 'Antibodies');
  const abLogsSheetName = cleanSheetName(t(lang, 'xlsxSheetAbLogs'), 'Antibody Logs');

  const invHeaders = t(lang, 'csvInvHeaders');
  const invRows = items.map((item) => {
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
      roundQty(item.quantity),
      tUnit(lang, item.unit),
      roundQty(item.minStock),
      roundQty(item.quickStep),
      statusLabel,
      tText(lang, item.note),
      item.updatedAt,
    ];
  });

  const logHeaders = t(lang, 'csvLogHeaders');
  const mapLogRows = (arr) =>
    arr.map((log) => [
      log.createdAt,
      tLogType(lang, log.type),
      tText(lang, log.itemName),
      roundQty(log.delta),
      tUnit(lang, log.unit),
      roundQty(log.beforeQty),
      roundQty(log.afterQty),
      tActor(lang, log.actor),
      tText(lang, log.note),
    ]);

  const abHeaders = t(lang, 'csvAbHeaders');
  const abRows = antibodies.map((ab) => {
    const level = getStockLevel(ab);
    const statusLabel =
      level === 'empty'
        ? t(lang, 'statusEmpty')
        : level === 'low'
        ? t(lang, 'statusLow')
        : t(lang, 'statusOk');
    return [
      ab.name,
      tAbType(lang, ab.abType),
      tHost(lang, ab.host),
      ab.vendor,
      ab.catalogNo,
      ab.lotNo,
      ab.applications,
      ab.mw,
      tConjugate(lang, ab.conjugate),
      tZone(lang, ab.storageZone),
      tText(lang, ab.storageDetail),
      roundQty(ab.quantity),
      tUnit(lang, ab.unit),
      roundQty(ab.minStock),
      ab.quickSteps,
      statusLabel,
      tText(lang, ab.note),
      ab.updatedAt,
    ];
  });

  const sheet1Xml = buildWorksheetXml(invHeaders, invRows, [24, 16, 14, 16, 11, 8, 10, 11, 10, 26, 22]);
  const sheet2Xml = buildWorksheetXml(logHeaders, mapLogRows(logs), [22, 12, 24, 11, 8, 10, 10, 14, 26]);
  const sheet3Xml = buildWorksheetXml(abHeaders, abRows, [24, 10, 12, 14, 12, 14, 22, 10, 12, 10, 16, 10, 8, 10, 12, 10, 24, 22]);
  const sheet4Xml = buildWorksheetXml(logHeaders, mapLogRows(antibodyLogs), [22, 12, 24, 11, 8, 10, 10, 14, 26]);

  const contentTypesXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet3.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet4.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '</Types>';

  const rootRelsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '</Relationships>';

  const workbookXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<sheets>' +
    `<sheet name="${stockSheetName}" sheetId="1" r:id="rId1"/>` +
    `<sheet name="${logsSheetName}" sheetId="2" r:id="rId2"/>` +
    `<sheet name="${abSheetName}" sheetId="3" r:id="rId3"/>` +
    `<sheet name="${abLogsSheetName}" sheetId="4" r:id="rId4"/>` +
    '</sheets>' +
    '</workbook>';

  const workbookRelsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>' +
    '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/>' +
    '<Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet4.xml"/>' +
    '<Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    '</Relationships>';

  const stylesXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="2">' +
    '<font><sz val="11"/><name val="Calibri"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FF0F172A"/><name val="Calibri"/></font>' +
    '</fonts>' +
    '<fills count="3">' +
    '<fill><patternFill patternType="none"/></fill>' +
    '<fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFCCFBF1"/><bgColor indexed="64"/></patternFill></fill>' +
    '</fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="2">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
    '</cellXfs>' +
    '</styleSheet>';

  return createZipStore([
    { name: '[Content_Types].xml', content: contentTypesXml },
    { name: '_rels/.rels', content: rootRelsXml },
    { name: 'xl/workbook.xml', content: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', content: workbookRelsXml },
    { name: 'xl/styles.xml', content: stylesXml },
    { name: 'xl/worksheets/sheet1.xml', content: sheet1Xml },
    { name: 'xl/worksheets/sheet2.xml', content: sheet2Xml },
    { name: 'xl/worksheets/sheet3.xml', content: sheet3Xml },
    { name: 'xl/worksheets/sheet4.xml', content: sheet4Xml },
  ]);
}
