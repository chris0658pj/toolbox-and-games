/**
 * 實驗室庫存管家（耗材試劑 + 抗體用量整合版）— Google Sheets 即時同步 + Google Drive 每日定時備份後端
 *
 * 首次設定：
 * 1. 建立一份新的空白 Google 試算表
 * 2. 擴充功能 → Apps Script → 將本檔案完整貼上取代 Code.gs
 * 3. 修改下方 LAB_KEY 為你自己的專屬通行碼（必填）
 * 4. 在上方函式下拉選單選擇 `setupDailyBackupTrigger` 並按「執行」（授權後即自動建分頁並啟用每晚 23:00 備份）
 * 5. 部署 → 新增部署作業 → 網頁應用程式（執行身分：我；誰可以存取：所有人）→ 複製 /exec 網址
 *
 * 已部署舊版原地升級（保留原 /exec 網址、成員分享連結與所有舊庫存資料）：
 * 1. 將本檔案貼上取代原本的 Code.gs（記得填回你原本設定的 LAB_KEY！）
 * 2. 按「💾 儲存」
 * 3. 點右上角「部署 → 管理部署作業 → 點選編輯（鉛筆圖示）→ 版本改選『新版本』→ 部署」即完成！
 */

// ====== 基本設定（請務必修改 LAB_KEY） ======
const LAB_KEY = 'CHANGE_ME_LAB_KEY';
const BACKUP_FOLDER_ID = ''; // 留空會自動在「我的雲端硬碟」建立 Lab_Inventory_Backups 資料夾
const BACKUP_FOLDER_NAME = 'Lab_Inventory_Backups';
const TIMEZONE = 'Asia/Taipei';
const BACKUP_HOUR = 23; // 每天 23:00（台灣時間）自動彙整備份到 Google Drive
const MAX_LOGS = 500;
const MAX_PROCESSED_OPS = 200;

const SHEET_ITEMS = 'Items';
const SHEET_LOGS = 'Logs';
const SHEET_ANTIBODIES = 'Antibodies';
const SHEET_AB_LOGS = 'AntibodyLogs';
const SHEET_META = 'Meta';

const ITEMS_HEADERS = [
  'id',
  'name',
  'category',
  'storageZone',
  'storageDetail',
  'quantity',
  'unit',
  'minStock',
  'quickStep',
  'note',
  'updatedAt',
  'version',
  'deletedAt',
];

const ANTIBODIES_HEADERS = [
  'id',
  'name',
  'abType',
  'host',
  'vendor',
  'catalogNo',
  'lotNo',
  'applications',
  'mw',
  'conjugate',
  'storageZone',
  'storageDetail',
  'quantity',
  'unit',
  'minStock',
  'quickSteps',
  'note',
  'updatedAt',
  'version',
  'deletedAt',
];

const LOGS_HEADERS = [
  'id',
  'itemId',
  'itemName',
  'unit',
  'type',
  'delta',
  'beforeQty',
  'afterQty',
  'actor',
  'note',
  'createdAt',
  'synced',
];

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function roundQty(val) {
  const num = Number(val);
  if (!isFinite(num)) return 0;
  return Math.round(num * 1000) / 1000;
}

function genId(prefix) {
  return (
    prefix +
    '-' +
    Date.now().toString(36) +
    '-' +
    Math.random().toString(36).slice(2, 9)
  );
}

function defaultAbQuickSteps() {
  return '1, 5, 10';
}

function authorize(key) {
  if (!LAB_KEY || LAB_KEY === 'CHANGE_ME_LAB_KEY') {
    return {
      ok: false,
      error: 'Please change LAB_KEY in Code.gs before deploying.',
    };
  }
  if (String(key || '').trim() !== String(LAB_KEY).trim()) {
    return { ok: false, error: 'Unauthorized: invalid lab key.' };
  }
  return { ok: true };
}

function ensureSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ensureSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const itemsSheet = ensureSheet(ss, SHEET_ITEMS, ITEMS_HEADERS);
  const logsSheet = ensureSheet(ss, SHEET_LOGS, LOGS_HEADERS);
  const abSheet = ensureSheet(ss, SHEET_ANTIBODIES, ANTIBODIES_HEADERS);
  const abLogsSheet = ensureSheet(ss, SHEET_AB_LOGS, LOGS_HEADERS);
  const metaSheet = ensureSheet(ss, SHEET_META, ['key', 'value']);
  return { ss, itemsSheet, logsSheet, abSheet, abLogsSheet, metaSheet };
}

function readMetaMap(metaSheet) {
  const lastRow = metaSheet.getLastRow();
  const map = {};
  if (lastRow <= 1) return map;
  const rows = metaSheet.getRange(2, 1, lastRow - 1, 2).getValues();
  for (let i = 0; i < rows.length; i += 1) {
    const k = String(rows[i][0] || '').trim();
    if (k) map[k] = String(rows[i][1] || '');
  }
  return map;
}

function writeMetaMap(metaSheet, map) {
  const keys = Object.keys(map);
  metaSheet.clearContents();
  const rows = [['key', 'value']];
  for (let i = 0; i < keys.length; i += 1) {
    rows.push([keys[i], String(map[keys[i]] ?? '')]);
  }
  metaSheet.getRange(1, 1, rows.length, 2).setValues(rows);
}

function readItems(itemsSheet) {
  const lastRow = itemsSheet.getLastRow();
  if (lastRow <= 1) return [];
  const rows = itemsSheet.getRange(2, 1, lastRow - 1, ITEMS_HEADERS.length).getValues();
  const items = [];
  for (let i = 0; i < rows.length; i += 1) {
    const r = rows[i];
    const id = String(r[0] || '').trim();
    const name = String(r[1] || '').trim();
    if (!id || !name) continue;
    items.push({
      id,
      name,
      category: String(r[2] || '其他'),
      storageZone: String(r[3] || '室溫'),
      storageDetail: String(r[4] || ''),
      quantity: Math.max(0, roundQty(r[5])),
      unit: String(r[6] || '個'),
      minStock: Math.max(0, roundQty(r[7])),
      quickStep: Math.max(0.001, roundQty(r[8] || 1)),
      note: String(r[9] || ''),
      updatedAt: r[10] instanceof Date ? r[10].toISOString() : String(r[10] || new Date().toISOString()),
      version: Number(r[11]) > 0 ? Math.floor(Number(r[11])) : 1,
      deletedAt: r[12] ? (r[12] instanceof Date ? r[12].toISOString() : String(r[12])) : null,
    });
  }
  return items;
}

function writeItems(itemsSheet, items) {
  itemsSheet.clearContents();
  const rows = [ITEMS_HEADERS];
  for (let i = 0; i < items.length; i += 1) {
    const it = items[i];
    rows.push([
      it.id,
      it.name,
      it.category || '其他',
      it.storageZone || '室溫',
      it.storageDetail || '',
      roundQty(it.quantity),
      it.unit || '個',
      Math.max(0, roundQty(it.minStock)),
      Math.max(0.001, roundQty(it.quickStep || 1)),
      it.note || '',
      it.updatedAt || new Date().toISOString(),
      Number(it.version) > 0 ? Math.floor(Number(it.version)) : 1,
      it.deletedAt || '',
    ]);
  }
  itemsSheet.getRange(1, 1, rows.length, ITEMS_HEADERS.length).setValues(rows);
}

function readAntibodies(abSheet) {
  const lastRow = abSheet.getLastRow();
  if (lastRow <= 1) return [];
  const rows = abSheet.getRange(2, 1, lastRow - 1, ANTIBODIES_HEADERS.length).getValues();
  const list = [];
  for (let i = 0; i < rows.length; i += 1) {
    const r = rows[i];
    const id = String(r[0] || '').trim();
    const name = String(r[1] || '').trim();
    if (!id || !name) continue;
    const unit = String(r[13] || 'µL').trim() || 'µL';
    list.push({
      id,
      name,
      abType: String(r[2] || '一抗'),
      host: String(r[3] || 'Rabbit'),
      vendor: String(r[4] || ''),
      catalogNo: String(r[5] || ''),
      lotNo: String(r[6] || ''),
      applications: String(r[7] || ''),
      mw: String(r[8] || ''),
      conjugate: String(r[9] || '無標記'),
      storageZone: String(r[10] || '-20°C'),
      storageDetail: String(r[11] || ''),
      quantity: Math.max(0, roundQty(r[12])),
      unit,
      minStock: Math.max(0, roundQty(r[14])),
      quickSteps: defaultAbQuickSteps(),
      note: String(r[16] || ''),
      updatedAt: r[17] instanceof Date ? r[17].toISOString() : String(r[17] || new Date().toISOString()),
      version: Number(r[18]) > 0 ? Math.floor(Number(r[18])) : 1,
      deletedAt: r[19] ? (r[19] instanceof Date ? r[19].toISOString() : String(r[19])) : null,
    });
  }
  return list;
}

function writeAntibodies(abSheet, antibodies) {
  abSheet.clearContents();
  const rows = [ANTIBODIES_HEADERS];
  for (let i = 0; i < antibodies.length; i += 1) {
    const ab = antibodies[i];
    const unit = ab.unit || 'µL';
    rows.push([
      ab.id,
      ab.name,
      ab.abType || '一抗',
      ab.host || 'Rabbit',
      ab.vendor || '',
      ab.catalogNo || '',
      ab.lotNo || '',
      ab.applications || '',
      ab.mw || '',
      ab.conjugate || '無標記',
      ab.storageZone || '-20°C',
      ab.storageDetail || '',
      roundQty(ab.quantity),
      unit,
      Math.max(0, roundQty(ab.minStock)),
      defaultAbQuickSteps(),
      ab.note || '',
      ab.updatedAt || new Date().toISOString(),
      Number(ab.version) > 0 ? Math.floor(Number(ab.version)) : 1,
      ab.deletedAt || '',
    ]);
  }
  const range = abSheet.getRange(1, 1, rows.length, ANTIBODIES_HEADERS.length);
  if (rows.length > 1) {
    // Prevent Google Sheets from auto-parsing strings like "1, 5, 10" or lot numbers as dates
    abSheet.getRange(2, 6, rows.length - 1, 4).setNumberFormat('@');
    abSheet.getRange(2, 16, rows.length - 1, 1).setNumberFormat('@');
  }
  range.setValues(rows);
}

function readLogs(logsSheet) {
  const lastRow = logsSheet.getLastRow();
  if (lastRow <= 1) return [];
  const rows = logsSheet.getRange(2, 1, lastRow - 1, LOGS_HEADERS.length).getValues();
  const logs = [];
  for (let i = 0; i < rows.length; i += 1) {
    const r = rows[i];
    const id = String(r[0] || '').trim();
    if (!id) continue;
    logs.push({
      id,
      itemId: String(r[1] || ''),
      itemName: String(r[2] || ''),
      unit: String(r[3] || ''),
      type: String(r[4] || ''),
      delta: roundQty(r[5]),
      beforeQty: roundQty(r[6]),
      afterQty: roundQty(r[7]),
      actor: String(r[8] || ''),
      note: String(r[9] || ''),
      createdAt: r[10] instanceof Date ? r[10].toISOString() : String(r[10] || new Date().toISOString()),
      synced: true,
    });
  }
  return logs;
}

function writeLogs(logsSheet, logs) {
  const trimmed = logs.slice(0, MAX_LOGS);
  logsSheet.clearContents();
  const rows = [LOGS_HEADERS];
  for (let i = 0; i < trimmed.length; i += 1) {
    const l = trimmed[i];
    rows.push([
      l.id,
      l.itemId || '',
      l.itemName || '',
      l.unit || '',
      l.type || '',
      roundQty(l.delta),
      roundQty(l.beforeQty),
      roundQty(l.afterQty),
      l.actor || '',
      l.note || '',
      l.createdAt || new Date().toISOString(),
      true,
    ]);
  }
  logsSheet.getRange(1, 1, rows.length, LOGS_HEADERS.length).setValues(rows);
}

function safeJsonParse(str, fallback) {
  try {
    return str ? JSON.parse(str) : fallback;
  } catch (err) {
    return fallback;
  }
}

function syncLogNamesById(entities, logList) {
  const nameById = {};
  for (let i = 0; i < entities.length; i += 1) {
    const e = entities[i];
    if (e && e.id && e.name) nameById[e.id] = e.name;
  }
  for (let i = 0; i < logList.length; i += 1) {
    const log = logList[i];
    if (log && log.itemId && nameById[log.itemId] && log.itemName !== nameById[log.itemId]) {
      log.itemName = nameById[log.itemId];
    }
  }
  return logList;
}

function buildStateObject(sheets) {
  const meta = readMetaMap(sheets.metaSheet);
  const items = readItems(sheets.itemsSheet).filter((it) => !it.deletedAt);
  const logs = syncLogNamesById(items, readLogs(sheets.logsSheet));
  const antibodies = readAntibodies(sheets.abSheet).filter((ab) => !ab.deletedAt);
  const antibodyLogs = syncLogNamesById(antibodies, readLogs(sheets.abLogsSheet));
  const actors = safeJsonParse(meta.actors, []);
  const deletedItems = safeJsonParse(meta.deletedItems, []);
  const deletedAntibodies = safeJsonParse(meta.deletedAntibodies, []);
  const isSampleData = meta.isSampleData === 'true';
  const updatedAt = meta.updatedAt || new Date().toISOString();

  return {
    schemaVersion: 2,
    updatedAt,
    isSampleData,
    actors: Array.isArray(actors) ? actors : [],
    activeActor: '',
    items,
    deletedItems: Array.isArray(deletedItems) ? deletedItems : [],
    logs,
    antibodies,
    deletedAntibodies: Array.isArray(deletedAntibodies) ? deletedAntibodies : [],
    antibodyLogs,
    pendingMutations: [],
  };
}

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const auth = authorize(params.key);
    if (!auth.ok) return jsonResponse(auth);

    const action = String(params.action || 'state');
    if (action === 'ping') {
      return jsonResponse({ ok: true, serverTime: new Date().toISOString() });
    }

    const sheets = ensureSheets();
    const state = buildStateObject(sheets);
    const meta = readMetaMap(sheets.metaSheet);
    const isEmpty =
      !meta.updatedAt &&
      state.items.length === 0 &&
      state.logs.length === 0 &&
      state.antibodies.length === 0 &&
      state.antibodyLogs.length === 0;

    return jsonResponse({
      ok: true,
      isEmpty,
      state,
      serverTime: new Date().toISOString(),
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(12000);
  } catch (err) {
    return jsonResponse({ ok: false, error: 'Server busy, please retry.' });
  }

  try {
    const raw = (e && e.postData && e.postData.contents) || '{}';
    const body = JSON.parse(raw);

    const auth = authorize(body.key);
    if (!auth.ok) return jsonResponse(auth);

    const sheets = ensureSheets();
    const meta = readMetaMap(sheets.metaSheet);
    const processedOps = safeJsonParse(meta.processedOps, []);
    const opId = String(body.opId || '').trim();
    const op = String(body.op || '').trim();

    if (opId && processedOps.indexOf(opId) !== -1) {
      return jsonResponse({
        ok: true,
        duplicate: true,
        state: buildStateObject(sheets),
        serverTime: new Date().toISOString(),
      });
    }

    let items = readItems(sheets.itemsSheet);
    let logs = readLogs(sheets.logsSheet);
    let antibodies = readAntibodies(sheets.abSheet);
    let antibodyLogs = readLogs(sheets.abLogsSheet);
    let actors = safeJsonParse(meta.actors, []);
    if (!Array.isArray(actors)) actors = [];
    let deletedItems = safeJsonParse(meta.deletedItems, []);
    if (!Array.isArray(deletedItems)) deletedItems = [];
    let deletedAntibodies = safeJsonParse(meta.deletedAntibodies, []);
    if (!Array.isArray(deletedAntibodies)) deletedAntibodies = [];
    let isSampleData = meta.isSampleData === 'true';

    const nowIso = new Date().toISOString();
    let itemsDirty = false;
    let logsDirty = false;
    let abDirty = false;
    let abLogsDirty = false;

    const findItem = (id) => items.find((it) => it.id === id && !it.deletedAt) || null;
    const findAb = (id) => antibodies.find((ab) => ab.id === id && !ab.deletedAt) || null;

    const pushLog = (target, entry) => {
      const logObj = {
        id: entry.id || genId(target === 'ab' ? 'ablog' : 'log'),
        itemId: entry.itemId || '',
        itemName: entry.itemName || '',
        unit: entry.unit || '',
        type: entry.type || '',
        delta: roundQty(entry.delta),
        beforeQty: roundQty(entry.beforeQty),
        afterQty: roundQty(entry.afterQty),
        actor: String(entry.actor || '').trim(),
        note: String(entry.note || '').trim(),
        createdAt: entry.createdAt || nowIso,
        synced: true,
      };
      if (target === 'ab') {
        antibodyLogs.unshift(logObj);
        if (antibodyLogs.length > MAX_LOGS) antibodyLogs = antibodyLogs.slice(0, MAX_LOGS);
        abLogsDirty = true;
      } else {
        logs.unshift(logObj);
        if (logs.length > MAX_LOGS) logs = logs.slice(0, MAX_LOGS);
        logsDirty = true;
      }
    };

    if (op === 'use') {
      const it = findItem(body.itemId);
      const reqAmt = roundQty(body.amount);
      if (it && reqAmt > 0 && it.quantity > 0) {
        const beforeQty = roundQty(it.quantity);
        const afterQty = Math.max(0, roundQty(beforeQty - reqAmt));
        it.quantity = afterQty;
        it.version = (it.version || 1) + 1;
        it.updatedAt = nowIso;
        itemsDirty = true;
        pushLog('inv', {
          id: body.logId,
          itemId: it.id,
          itemName: it.name,
          unit: it.unit,
          type: 'use',
          delta: roundQty(afterQty - beforeQty),
          beforeQty,
          afterQty,
          actor: body.actor,
          note: body.note,
          createdAt: body.createdAt,
        });
      }
    } else if (op === 'restock') {
      const it = findItem(body.itemId);
      const addAmt = roundQty(body.amount);
      if (it && addAmt > 0) {
        const beforeQty = roundQty(it.quantity);
        const afterQty = roundQty(beforeQty + addAmt);
        it.quantity = afterQty;
        it.version = (it.version || 1) + 1;
        it.updatedAt = nowIso;
        itemsDirty = true;
        pushLog('inv', {
          id: body.logId,
          itemId: it.id,
          itemName: it.name,
          unit: it.unit,
          type: 'restock',
          delta: addAmt,
          beforeQty,
          afterQty,
          actor: body.actor,
          note: body.note,
          createdAt: body.createdAt,
        });
      }
    } else if (op === 'adjust') {
      const it = findItem(body.itemId);
      if (it) {
        const beforeQty = roundQty(it.quantity);
        const nextQty = Math.max(0, roundQty(body.targetQty));
        const delta = roundQty(nextQty - beforeQty);
        if (delta !== 0) {
          it.quantity = nextQty;
          it.version = (it.version || 1) + 1;
          it.updatedAt = nowIso;
          itemsDirty = true;
          pushLog('inv', {
            id: body.logId,
            itemId: it.id,
            itemName: it.name,
            unit: it.unit,
            type: 'adjust',
            delta,
            beforeQty,
            afterQty: nextQty,
            actor: body.actor,
            note: body.note,
            createdAt: body.createdAt,
          });
        }
      }
    } else if (op === 'undo') {
      const idx = logs.findIndex((l) => l.id === body.logId);
      if (idx !== -1) {
        const log = logs[idx];
        if (log.type === 'use' || log.type === 'restock' || log.type === 'adjust') {
          const it = findItem(log.itemId);
          if (it) {
            it.quantity = Math.max(0, roundQty(it.quantity - log.delta));
            it.version = (it.version || 1) + 1;
            it.updatedAt = nowIso;
            itemsDirty = true;
          }
          logs.splice(idx, 1);
          logsDirty = true;
        }
      }
    } else if (op === 'addItem' && body.item) {
      const src = body.item;
      if (!items.find((x) => x.id === src.id) && String(src.name || '').trim()) {
        const item = {
          id: src.id || genId('item'),
          name: String(src.name).trim(),
          category: String(src.category || '其他'),
          storageZone: String(src.storageZone || '室溫'),
          storageDetail: String(src.storageDetail || ''),
          quantity: Math.max(0, roundQty(src.quantity)),
          unit: String(src.unit || '個'),
          minStock: Math.max(0, roundQty(src.minStock)),
          quickStep: Math.max(0.001, roundQty(src.quickStep || 1)),
          note: String(src.note || ''),
          updatedAt: src.updatedAt || nowIso,
          version: 1,
          deletedAt: null,
        };
        items.unshift(item);
        isSampleData = false;
        itemsDirty = true;
        pushLog('inv', {
          id: body.logId,
          itemId: item.id,
          itemName: item.name,
          unit: item.unit,
          type: 'create',
          delta: item.quantity,
          beforeQty: 0,
          afterQty: item.quantity,
          actor: body.actor,
          note: body.note,
          createdAt: body.createdAt,
        });
      }
    } else if (op === 'updateItem' && body.itemId && body.patch) {
      const it = findItem(body.itemId);
      if (it) {
        const p = body.patch;
        if (p.name !== undefined && String(p.name).trim()) {
          it.name = String(p.name).trim();
          for (let i = 0; i < logs.length; i += 1) {
            if (logs[i].itemId === it.id && logs[i].itemName !== it.name) {
              logs[i].itemName = it.name;
              logsDirty = true;
            }
          }
        }
        if (p.category !== undefined) it.category = String(p.category).trim() || '其他';
        if (p.storageZone !== undefined) it.storageZone = String(p.storageZone).trim() || '室溫';
        if (p.storageDetail !== undefined) it.storageDetail = String(p.storageDetail).trim();
        if (p.unit !== undefined) it.unit = String(p.unit).trim() || '個';
        if (p.minStock !== undefined) it.minStock = Math.max(0, roundQty(p.minStock));
        if (p.quickStep !== undefined) it.quickStep = Math.max(0.001, roundQty(p.quickStep || 1));
        if (p.note !== undefined) it.note = String(p.note).trim();
        it.version = (it.version || 1) + 1;
        it.updatedAt = nowIso;
        itemsDirty = true;
      }
    } else if (op === 'deleteItem' && body.itemId) {
      const idx = items.findIndex((x) => x.id === body.itemId);
      if (idx !== -1) {
        const removed = items.splice(idx, 1)[0];
        deletedItems.push({
          id: removed.id,
          name: removed.name,
          deletedAt: nowIso,
          version: (removed.version || 1) + 1,
        });
        itemsDirty = true;
        pushLog('inv', {
          id: body.logId,
          itemId: removed.id,
          itemName: removed.name,
          unit: removed.unit,
          type: 'delete',
          delta: -removed.quantity,
          beforeQty: removed.quantity,
          afterQty: 0,
          actor: body.actor,
          note: '後台移除品項',
          createdAt: body.createdAt,
        });
      }
    } else if (op === 'abUse') {
      const ab = findAb(body.itemId);
      const reqAmt = roundQty(body.amount);
      if (ab && reqAmt > 0 && ab.quantity > 0) {
        const beforeQty = roundQty(ab.quantity);
        const afterQty = Math.max(0, roundQty(beforeQty - reqAmt));
        ab.quantity = afterQty;
        ab.version = (ab.version || 1) + 1;
        ab.updatedAt = nowIso;
        abDirty = true;
        pushLog('ab', {
          id: body.logId,
          itemId: ab.id,
          itemName: ab.name,
          unit: ab.unit,
          type: 'use',
          delta: roundQty(afterQty - beforeQty),
          beforeQty,
          afterQty,
          actor: body.actor,
          note: body.note,
          createdAt: body.createdAt,
        });
      }
    } else if (op === 'abRestock') {
      const ab = findAb(body.itemId);
      const addAmt = roundQty(body.amount);
      if (ab && addAmt > 0) {
        const beforeQty = roundQty(ab.quantity);
        const afterQty = roundQty(beforeQty + addAmt);
        ab.quantity = afterQty;
        ab.version = (ab.version || 1) + 1;
        ab.updatedAt = nowIso;
        abDirty = true;
        pushLog('ab', {
          id: body.logId,
          itemId: ab.id,
          itemName: ab.name,
          unit: ab.unit,
          type: 'restock',
          delta: addAmt,
          beforeQty,
          afterQty,
          actor: body.actor,
          note: body.note,
          createdAt: body.createdAt,
        });
      }
    } else if (op === 'abAdjust') {
      const ab = findAb(body.itemId);
      if (ab) {
        const beforeQty = roundQty(ab.quantity);
        const nextQty = Math.max(0, roundQty(body.targetQty));
        const delta = roundQty(nextQty - beforeQty);
        if (delta !== 0) {
          ab.quantity = nextQty;
          ab.version = (ab.version || 1) + 1;
          ab.updatedAt = nowIso;
          abDirty = true;
          pushLog('ab', {
            id: body.logId,
            itemId: ab.id,
            itemName: ab.name,
            unit: ab.unit,
            type: 'adjust',
            delta,
            beforeQty,
            afterQty: nextQty,
            actor: body.actor,
            note: body.note,
            createdAt: body.createdAt,
          });
        }
      }
    } else if (op === 'abUndo') {
      const idx = antibodyLogs.findIndex((l) => l.id === body.logId);
      if (idx !== -1) {
        const log = antibodyLogs[idx];
        if (log.type === 'use' || log.type === 'restock' || log.type === 'adjust') {
          const ab = findAb(log.itemId);
          if (ab) {
            ab.quantity = Math.max(0, roundQty(ab.quantity - log.delta));
            ab.version = (ab.version || 1) + 1;
            ab.updatedAt = nowIso;
            abDirty = true;
          }
          antibodyLogs.splice(idx, 1);
          abLogsDirty = true;
        }
      }
    } else if (op === 'abAddItem' && body.item) {
      const src = body.item;
      if (!antibodies.find((x) => x.id === src.id) && String(src.name || '').trim()) {
        const unit = String(src.unit || 'µL').trim() || 'µL';
        const ab = {
          id: src.id || genId('ab'),
          name: String(src.name).trim(),
          abType: String(src.abType || '一抗'),
          host: String(src.host || 'Rabbit'),
          vendor: String(src.vendor || ''),
          catalogNo: String(src.catalogNo || ''),
          lotNo: String(src.lotNo || ''),
          applications: String(src.applications || ''),
          mw: String(src.mw || ''),
          conjugate: String(src.conjugate || '無標記'),
          storageZone: String(src.storageZone || '-20°C'),
          storageDetail: String(src.storageDetail || ''),
          quantity: Math.max(0, roundQty(src.quantity)),
          unit,
          minStock: Math.max(0, roundQty(src.minStock)),
          quickSteps: defaultAbQuickSteps(),
          note: String(src.note || ''),
          updatedAt: src.updatedAt || nowIso,
          version: 1,
          deletedAt: null,
        };
        antibodies.unshift(ab);
        isSampleData = false;
        abDirty = true;
        pushLog('ab', {
          id: body.logId,
          itemId: ab.id,
          itemName: ab.name,
          unit: ab.unit,
          type: 'create',
          delta: ab.quantity,
          beforeQty: 0,
          afterQty: ab.quantity,
          actor: body.actor,
          note: body.note,
          createdAt: body.createdAt,
        });
      }
    } else if (op === 'abUpdateItem' && body.itemId && body.patch) {
      const ab = findAb(body.itemId);
      if (ab) {
        const p = body.patch;
        if (p.name !== undefined && String(p.name).trim()) {
          ab.name = String(p.name).trim();
          for (let i = 0; i < antibodyLogs.length; i += 1) {
            if (antibodyLogs[i].itemId === ab.id && antibodyLogs[i].itemName !== ab.name) {
              antibodyLogs[i].itemName = ab.name;
              abLogsDirty = true;
            }
          }
        }
        if (p.abType !== undefined) ab.abType = String(p.abType).trim() || '一抗';
        if (p.host !== undefined) ab.host = String(p.host).trim() || 'Rabbit';
        if (p.vendor !== undefined) ab.vendor = String(p.vendor).trim();
        if (p.catalogNo !== undefined) ab.catalogNo = String(p.catalogNo).trim();
        if (p.lotNo !== undefined) ab.lotNo = String(p.lotNo).trim();
        if (p.applications !== undefined) ab.applications = String(p.applications).trim();
        if (p.mw !== undefined) ab.mw = String(p.mw).trim();
        if (p.conjugate !== undefined) ab.conjugate = String(p.conjugate).trim() || '無標記';
        if (p.storageZone !== undefined) ab.storageZone = String(p.storageZone).trim() || '-20°C';
        if (p.storageDetail !== undefined) ab.storageDetail = String(p.storageDetail).trim();
        if (p.unit !== undefined) ab.unit = String(p.unit).trim() || 'µL';
        if (p.minStock !== undefined) ab.minStock = Math.max(0, roundQty(p.minStock));
        if (p.quickSteps !== undefined) ab.quickSteps = defaultAbQuickSteps();
        if (p.note !== undefined) ab.note = String(p.note).trim();
        ab.version = (ab.version || 1) + 1;
        ab.updatedAt = nowIso;
        abDirty = true;
      }
    } else if (op === 'abDeleteItem' && body.itemId) {
      const idx = antibodies.findIndex((x) => x.id === body.itemId);
      if (idx !== -1) {
        const removed = antibodies.splice(idx, 1)[0];
        deletedAntibodies.push({
          id: removed.id,
          name: removed.name,
          deletedAt: nowIso,
          version: (removed.version || 1) + 1,
        });
        abDirty = true;
        pushLog('ab', {
          id: body.logId,
          itemId: removed.id,
          itemName: removed.name,
          unit: removed.unit,
          type: 'delete',
          delta: -removed.quantity,
          beforeQty: removed.quantity,
          afterQty: 0,
          actor: body.actor,
          note: '後台移除品項',
          createdAt: body.createdAt,
        });
      }
    } else if (op === 'addActor') {
      const name = String(body.name || '').trim().slice(0, 20);
      if (name && actors.indexOf(name) === -1) {
        actors.push(name);
      }
    } else if (op === 'removeActor') {
      const name = String(body.name || '').trim();
      actors = actors.filter((a) => a !== name);
    } else if (op === 'replaceAll' && body.state) {
      const next = body.state;
      items = Array.isArray(next.items) ? next.items : [];
      logs = Array.isArray(next.logs) ? next.logs.slice(0, MAX_LOGS) : [];
      actors = Array.isArray(next.actors) ? next.actors : [];
      deletedItems = Array.isArray(next.deletedItems) ? next.deletedItems : [];
      if (Array.isArray(next.antibodies)) {
        antibodies = next.antibodies;
        abDirty = true;
      }
      if (Array.isArray(next.antibodyLogs)) {
        antibodyLogs = next.antibodyLogs.slice(0, MAX_LOGS);
        abLogsDirty = true;
      }
      if (Array.isArray(next.deletedAntibodies)) {
        deletedAntibodies = next.deletedAntibodies;
      }
      isSampleData = Boolean(next.isSampleData);
      itemsDirty = true;
      logsDirty = true;
    } else {
      return jsonResponse({ ok: false, error: 'Unsupported op: ' + op });
    }

    if (itemsDirty) writeItems(sheets.itemsSheet, items);
    if (logsDirty) writeLogs(sheets.logsSheet, logs);
    if (abDirty) writeAntibodies(sheets.abSheet, antibodies);
    if (abLogsDirty) writeLogs(sheets.abLogsSheet, antibodyLogs);

    if (opId) {
      processedOps.push(opId);
      if (processedOps.length > MAX_PROCESSED_OPS) {
        processedOps.splice(0, processedOps.length - MAX_PROCESSED_OPS);
      }
    }

    meta.actors = JSON.stringify(actors);
    meta.deletedItems = JSON.stringify(deletedItems.slice(-200));
    meta.deletedAntibodies = JSON.stringify(deletedAntibodies.slice(-200));
    meta.isSampleData = isSampleData ? 'true' : 'false';
    meta.processedOps = JSON.stringify(processedOps);
    meta.updatedAt = nowIso;
    writeMetaMap(sheets.metaSheet, meta);

    return jsonResponse({
      ok: true,
      state: buildStateObject(sheets),
      serverTime: nowIso,
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}

// ====== 每日固定時間自動彙整匯出到 Google Drive 資料夾 ======

function escapeCsv(val) {
  const s = String(val === null || val === undefined ? '' : val);
  if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function buildCsvText(headers, rows) {
  const lines = [headers.map(escapeCsv).join(',')];
  for (let i = 0; i < rows.length; i += 1) {
    lines.push(rows[i].map(escapeCsv).join(','));
  }
  return '\uFEFF' + lines.join('\r\n');
}

function getOrCreateBackupFolder() {
  if (BACKUP_FOLDER_ID && String(BACKUP_FOLDER_ID).trim()) {
    return DriveApp.getFolderById(String(BACKUP_FOLDER_ID).trim());
  }
  const existing = DriveApp.getFoldersByName(BACKUP_FOLDER_NAME);
  if (existing.hasNext()) return existing.next();
  return DriveApp.createFolder(BACKUP_FOLDER_NAME);
}

function upsertTextFile(folder, filename, content, mimeType) {
  const existing = folder.getFilesByName(filename);
  if (existing.hasNext()) {
    const file = existing.next();
    file.setContent(content);
    return file;
  }
  return folder.createFile(filename, content, mimeType);
}

/**
 * 每天 23:00 自動執行：產出當日耗材庫存 CSV、耗材流水帳 CSV、抗體清單 CSV、抗體紀錄 CSV 與完整 JSON 備份檔
 */
function exportDailySnapshot() {
  const sheets = ensureSheets();
  const state = buildStateObject(sheets);
  const folder = getOrCreateBackupFolder();
  const dateStamp = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd');

  const stockHeaders = [
    '品項名稱',
    '分類',
    '溫層／存放區',
    '詳細位置',
    '目前庫存',
    '單位',
    '警戒值',
    '快速領用單位',
    '庫存狀態',
    '備註',
    '最後更新時間',
  ];
  const stockRows = state.items.map((it) => {
    const status =
      it.quantity <= 0
        ? '缺貨'
        : it.minStock > 0 && it.quantity <= it.minStock
        ? '偏低'
        : '充足';
    return [
      it.name,
      it.category,
      it.storageZone,
      it.storageDetail,
      it.quantity,
      it.unit,
      it.minStock,
      it.quickStep,
      status,
      it.note,
      it.updatedAt,
    ];
  });

  const abHeaders = [
    '抗體名稱',
    '類別',
    '宿主物種',
    '廠牌',
    '貨號',
    '批號',
    '適用實驗／稀釋比',
    '分子量',
    '偶聯標記',
    '溫層',
    '盒位／詳細位置',
    '剩餘量',
    '單位',
    '低量警戒值',
    '快扣按鈕',
    '狀態',
    '備註',
    '最後更新時間',
  ];
  const abRows = state.antibodies.map((ab) => {
    const status =
      ab.quantity <= 0
        ? '缺貨'
        : ab.minStock > 0 && ab.quantity <= ab.minStock
        ? '偏低'
        : '充足';
    return [
      ab.name,
      ab.abType,
      ab.host,
      ab.vendor,
      ab.catalogNo,
      ab.lotNo,
      ab.applications,
      ab.mw,
      ab.conjugate,
      ab.storageZone,
      ab.storageDetail,
      ab.quantity,
      ab.unit,
      ab.minStock,
      ab.quickSteps,
      status,
      ab.note,
      ab.updatedAt,
    ];
  });

  const logHeaders = ['時間', '類型', '品項名稱', '異動數量', '單位', '異動前', '異動後', '操作人員', '備註'];
  const typeLabel = {
    use: '領用',
    restock: '補貨',
    adjust: '盤點調整',
    create: '新增品項',
    delete: '刪除品項',
  };
  const mapLogs = (list) =>
    list.map((l) => [
      l.createdAt,
      typeLabel[l.type] || l.type,
      l.itemName,
      l.delta > 0 ? '+' + l.delta : l.delta,
      l.unit,
      l.beforeQty,
      l.afterQty,
      l.actor,
      l.note,
    ]);

  upsertTextFile(
    folder,
    dateStamp + '_LabInventory_Stock.csv',
    buildCsvText(stockHeaders, stockRows),
    MimeType.CSV
  );
  upsertTextFile(
    folder,
    dateStamp + '_LabInventory_Logs.csv',
    buildCsvText(logHeaders, mapLogs(state.logs)),
    MimeType.CSV
  );
  upsertTextFile(
    folder,
    dateStamp + '_Antibodies_Stock.csv',
    buildCsvText(abHeaders, abRows),
    MimeType.CSV
  );
  upsertTextFile(
    folder,
    dateStamp + '_Antibodies_Logs.csv',
    buildCsvText(logHeaders, mapLogs(state.antibodyLogs)),
    MimeType.CSV
  );
  upsertTextFile(
    folder,
    dateStamp + '_LabInventory_Backup.json',
    JSON.stringify(
      {
        app: 'lab-inventory',
        schemaVersion: 2,
        exportedAt: new Date().toISOString(),
        state,
      },
      null,
      2
    ),
    'application/json'
  );

  const meta = readMetaMap(sheets.metaSheet);
  meta.lastDriveBackupAt = new Date().toISOString();
  writeMetaMap(sheets.metaSheet, meta);

  Logger.log(
    'Daily snapshot saved to folder "' + folder.getName() + '" for ' + dateStamp
  );
}

/**
 * 只需手動執行一次：建立分頁並設定每天 23:00 自動備份到 Google Drive 資料夾
 */
function setupDailyBackupTrigger() {
  ensureSheets();
  const triggers = ScriptApp.getProjectTriggers();
  for (let i = 0; i < triggers.length; i += 1) {
    if (triggers[i].getHandlerFunction() === 'exportDailySnapshot') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  ScriptApp.newTrigger('exportDailySnapshot')
    .timeBased()
    .inTimezone(TIMEZONE)
    .everyDays(1)
    .atHour(BACKUP_HOUR)
    .create();

  Logger.log(
    'Trigger installed: exportDailySnapshot every day at ' +
      BACKUP_HOUR +
      ':00 (' +
      TIMEZONE +
      ')'
  );
}

/**
 * 手動測試立即匯出一次到 Google Drive 資料夾
 */
function runBackupNow() {
  exportDailySnapshot();
}
