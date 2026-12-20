import { initPWA } from './pwa.js';
import {
  CATEGORIES,
  COMMON_UNITS,
  LOG_TYPE_META,
  STORAGE_ZONES,
  ZONE_MAP,
  formatQty,
  getStockLevel,
  getStockPercent,
  roundQty,
} from './data.js';
import {
  buildInventoryCSV,
  buildLogsCSV,
  buildRestockSummaryText,
  createInventoryStore,
} from './storage.js';

const store = createInventoryStore();

const ui = {
  mode: 'front', // 'front' | 'admin' | 'logs'
  lastMainMode: 'front',
  search: '',
  category: 'ALL',
  zone: 'ALL',
  lowOnly: false,
  logItem: 'ALL',
  logSearch: '',
  activeCheckoutItemId: null,
  activeAdjustItemId: null,
  adjustMode: 'restock', // 'restock' | 'set'
  editingItemId: null,
  undoLogId: null,
};

let undoTimer = null;
let infoTimer = null;

// DOM refs
const modeSubtitle = document.getElementById('mode-subtitle');
const themeColorMeta = document.getElementById('theme-color-meta');
const statusPill = document.getElementById('status-pill');
const statusText = document.getElementById('status-text');
const logsBtn = document.getElementById('logs-btn');
const backupBtn = document.getElementById('backup-btn');
const alertTabBadge = document.getElementById('alert-tab-badge');
const appRoot = document.getElementById('lab-app');

const undoToast = document.getElementById('undo-toast');
const undoToastText = document.getElementById('undo-toast-text');
const undoToastBtn = document.getElementById('undo-toast-btn');
const infoToast = document.getElementById('info-toast');
const infoToastText = document.getElementById('info-toast-text');
const updateToast = document.getElementById('update-toast');
const updateReloadBtn = document.getElementById('update-reload-btn');

const checkoutDialog = document.getElementById('checkout-dialog');
const checkoutForm = document.getElementById('checkout-form');
const checkoutItemName = document.getElementById('checkout-item-name');
const checkoutItemStock = document.getElementById('checkout-item-stock');
const checkoutAmount = document.getElementById('checkout-amount');
const checkoutActor = document.getElementById('checkout-actor');
const checkoutNote = document.getElementById('checkout-note');
const checkoutError = document.getElementById('checkout-error');

const adjustDialog = document.getElementById('adjust-dialog');
const adjustForm = document.getElementById('adjust-form');
const adjustItemName = document.getElementById('adjust-item-name');
const adjustItemStock = document.getElementById('adjust-item-stock');
const adjustAmountLabel = document.getElementById('adjust-amount-label');
const adjustAmount = document.getElementById('adjust-amount');
const adjustQuickRow = document.getElementById('adjust-quick-row');
const adjustPreview = document.getElementById('adjust-preview');
const adjustActor = document.getElementById('adjust-actor');
const adjustNote = document.getElementById('adjust-note');
const adjustError = document.getElementById('adjust-error');

const itemDialog = document.getElementById('item-dialog');
const itemDialogTitle = document.getElementById('item-dialog-title');
const itemForm = document.getElementById('item-form');
const itemNameInput = document.getElementById('item-name');
const itemCategorySelect = document.getElementById('item-category');
const itemZoneSelect = document.getElementById('item-zone');
const itemLocationDetail = document.getElementById('item-location-detail');
const itemQtyWrap = document.getElementById('item-qty-wrap');
const itemQtyInput = document.getElementById('item-qty');
const itemUnitInput = document.getElementById('item-unit');
const unitQuickRow = document.getElementById('unit-quick-row');
const itemMinInput = document.getElementById('item-min');
const itemStepInput = document.getElementById('item-step');
const itemNoteInput = document.getElementById('item-note');
const itemError = document.getElementById('item-error');

const backupDialog = document.getElementById('backup-dialog');
const exportJsonBtn = document.getElementById('export-json-btn');
const importJsonInput = document.getElementById('import-json-input');
const reloadSampleBtn = document.getElementById('reload-sample-btn');
const clearAllBtn = document.getElementById('clear-all-btn');
const backupFeedback = document.getElementById('backup-feedback');

const confirmDialog = document.getElementById('confirm-dialog');
const confirmTitle = document.getElementById('confirm-title');
const confirmMessage = document.getElementById('confirm-message');
const confirmOkBtn = document.getElementById('confirm-ok-btn');
const confirmCancelBtn = document.getElementById('confirm-cancel-btn');
const confirmCloseBtn = document.getElementById('confirm-close-btn');

const pwa = initPWA({
  onStatusChange({ state, label }) {
    statusPill.dataset.state = state;
    statusText.textContent = label;
  },
  onUpdateAvailable() {
    updateToast.hidden = false;
  },
});

updateReloadBtn.addEventListener('click', () => {
  updateToast.hidden = true;
  pwa.applyUpdate();
});

// Populate static form selects & unit datalist
function initFormOptions() {
  for (const cat of CATEGORIES) {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    itemCategorySelect.append(opt);
  }
  for (const z of STORAGE_ZONES) {
    const opt = document.createElement('option');
    opt.value = z.value;
    opt.textContent = z.label;
    itemZoneSelect.append(opt);
  }
  const unitList = document.getElementById('unit-options');
  for (const u of COMMON_UNITS) {
    const opt = document.createElement('option');
    opt.value = u;
    unitList.append(opt);

    const chip = el('button', 'unit-chip', u);
    chip.type = 'button';
    chip.dataset.unitChip = u;
    chip.addEventListener('click', () => {
      itemUnitInput.value = u;
      syncUnitChips();
    });
    unitQuickRow.append(chip);
  }
  itemUnitInput.addEventListener('input', syncUnitChips);
}

function syncUnitChips() {
  const current = itemUnitInput.value.trim();
  unitQuickRow.querySelectorAll('[data-unit-chip]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.unitChip === current);
  });
}

// Helpers
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function formatDateTime(iso) {
  try {
    return new Date(iso).toLocaleString('zh-TW', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return iso;
  }
}

function formatDateStamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

function downloadBlob(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Synchronous-first copy for reliable iOS Safari clipboard access
function copyTextSync(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.top = '-9999px';
  ta.style.left = '-9999px';
  ta.style.fontSize = '16px';
  ta.style.opacity = '0';
  document.body.appendChild(ta);

  let ok = false;
  try {
    ta.focus({ preventScroll: true });
    ta.select();
    ta.setSelectionRange(0, text.length);
    ok = Boolean(document.execCommand('copy'));
  } catch {
    ok = false;
  } finally {
    ta.remove();
  }
  return ok;
}

async function copyText(text) {
  if (copyTextSync(text)) return true;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

function showInfoToast(message, durationMs = 2600) {
  clearTimeout(infoTimer);
  infoToastText.textContent = message;
  infoToast.hidden = false;
  infoTimer = setTimeout(() => {
    infoToast.hidden = true;
  }, durationMs);
}

function showUndoToast(message, logId) {
  clearTimeout(undoTimer);
  ui.undoLogId = logId;
  undoToastText.textContent = message;
  undoToast.hidden = false;
  undoTimer = setTimeout(() => {
    undoToast.hidden = true;
    ui.undoLogId = null;
  }, 6000);
}

function openDialog(dialog) {
  if (typeof dialog.showModal === 'function') {
    dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }
}

function closeDialog(dialog) {
  if (typeof dialog.close === 'function') {
    dialog.close();
  } else {
    dialog.removeAttribute('open');
  }
}

function askConfirm({ title = '確認操作', message = '', confirmText = '確認', danger = true } = {}) {
  return new Promise((resolve) => {
    confirmTitle.textContent = title;
    confirmMessage.textContent = message;
    confirmOkBtn.textContent = confirmText;
    confirmOkBtn.classList.toggle('btn-danger', danger);
    confirmOkBtn.classList.toggle('btn-admin', !danger);

    let settled = false;
    const cleanup = () => {
      confirmOkBtn.removeEventListener('click', onOk);
      confirmCancelBtn.removeEventListener('click', onCancel);
      confirmCloseBtn.removeEventListener('click', onCancel);
      confirmDialog.removeEventListener('click', onBackdrop);
      confirmDialog.removeEventListener('cancel', onCancelEvent);
    };
    const finish = (result) => {
      if (settled) return;
      settled = true;
      cleanup();
      closeDialog(confirmDialog);
      resolve(result);
    };
    const onOk = () => finish(true);
    const onCancel = () => finish(false);
    const onBackdrop = (e) => {
      if (e.target === confirmDialog) finish(false);
    };
    const onCancelEvent = (e) => {
      e.preventDefault();
      finish(false);
    };

    confirmOkBtn.addEventListener('click', onOk);
    confirmCancelBtn.addEventListener('click', onCancel);
    confirmCloseBtn.addEventListener('click', onCancel);
    confirmDialog.addEventListener('click', onBackdrop);
    confirmDialog.addEventListener('cancel', onCancelEvent);

    openDialog(confirmDialog);
  });
}

// Mode switching
const MODE_META = {
  front: { subtitle: '前台・快速登記使用量', themeColor: '#0f766e' },
  admin: { subtitle: '後台・品項與庫存管理', themeColor: '#4338ca' },
  logs: { subtitle: '紀錄・異動流水帳與匯出', themeColor: '#334155' },
};

function setMode(nextMode) {
  if (nextMode === 'front' || nextMode === 'admin') {
    ui.lastMainMode = nextMode;
  }
  ui.mode = nextMode;
  document.body.dataset.mode = nextMode;
  const meta = MODE_META[nextMode] || MODE_META.front;
  modeSubtitle.textContent = meta.subtitle;
  themeColorMeta.setAttribute('content', meta.themeColor);

  document.querySelectorAll('[data-mode-tab]').forEach((btn) => {
    const active = btn.dataset.modeTab === nextMode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  logsBtn.classList.toggle('is-active', nextMode === 'logs');

  render();
}

// Filtering helpers
function getFilteredItems(items) {
  const q = ui.search.trim().toLowerCase();
  return items.filter((item) => {
    if (ui.category !== 'ALL' && item.category !== ui.category) return false;
    if (ui.zone !== 'ALL' && item.storageZone !== ui.zone) return false;
    if (ui.lowOnly && getStockLevel(item) === 'ok') return false;
    if (q) {
      const hay = `${item.name} ${item.category} ${item.storageZone} ${item.storageDetail} ${item.note}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function getLogItemFilterNames(state) {
  const seen = new Set();
  const names = [];
  for (const item of state.items) {
    if (item.name && !seen.has(item.name)) {
      seen.add(item.name);
      names.push(item.name);
    }
  }
  for (const log of state.logs) {
    if (log.itemName && !seen.has(log.itemName)) {
      seen.add(log.itemName);
      names.push(log.itemName);
    }
  }
  return names;
}

function getFilteredLogs(logs) {
  const q = ui.logSearch.trim().toLowerCase();
  return logs.filter((log) => {
    if (ui.logItem !== 'ALL' && log.itemName !== ui.logItem) {
      return false;
    }
    if (q) {
      const hay = `${log.itemName} ${log.actor} ${log.note}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function getAlertCount(items) {
  return items.filter((item) => getStockLevel(item) !== 'ok').length;
}

// Shared UI components
function buildFilterPanel(state) {
  const alertCount = getAlertCount(state.items);
  const panel = el('section', 'filter-panel');

  const searchRow = el('div', 'search-row');
  const searchBox = el('div', 'search-box');
  const input = el('input', 'search-input');
  input.type = 'search';
  input.placeholder = '搜尋品項名稱、位置、貨號或備註...';
  input.value = ui.search;
  input.addEventListener('input', () => {
    ui.search = input.value;
    renderListOnly();
  });
  searchBox.append(input);

  if (ui.search) {
    const clearBtn = el('button', 'search-clear', '✕');
    clearBtn.type = 'button';
    clearBtn.ariaLabel = '清除搜尋';
    clearBtn.addEventListener('click', () => {
      ui.search = '';
      render();
    });
    searchBox.append(clearBtn);
  }
  searchRow.append(searchBox);

  const lowBtn = el(
    'button',
    `btn btn-soft btn-sm${alertCount > 0 ? ' has-alerts' : ''}${ui.lowOnly ? ' is-active' : ''}`,
    `待補 (${alertCount})`
  );
  lowBtn.type = 'button';
  lowBtn.addEventListener('click', () => {
    ui.lowOnly = !ui.lowOnly;
    render();
  });
  searchRow.append(lowBtn);
  panel.append(searchRow);

  // Storage Zone chips
  const zoneGroup = el('div', 'filter-group');
  zoneGroup.append(el('span', 'filter-tag-label', '溫層'));
  const zoneStrip = el('div', 'chip-strip');
  const allZoneChip = el('button', `chip${ui.zone === 'ALL' ? ' is-active' : ''}`, '全部');
  allZoneChip.type = 'button';
  allZoneChip.addEventListener('click', () => {
    ui.zone = 'ALL';
    render();
  });
  zoneStrip.append(allZoneChip);
  for (const z of STORAGE_ZONES) {
    const chip = el('button', `chip${ui.zone === z.value ? ' is-active' : ''}`, z.label);
    chip.type = 'button';
    chip.addEventListener('click', () => {
      ui.zone = z.value;
      render();
    });
    zoneStrip.append(chip);
  }
  zoneGroup.append(zoneStrip);
  panel.append(zoneGroup);

  // Category chips
  const catGroup = el('div', 'filter-group');
  catGroup.append(el('span', 'filter-tag-label', '分類'));
  const catStrip = el('div', 'chip-strip');
  const allCatChip = el('button', `chip${ui.category === 'ALL' ? ' is-active' : ''}`, '全部');
  allCatChip.type = 'button';
  allCatChip.addEventListener('click', () => {
    ui.category = 'ALL';
    render();
  });
  catStrip.append(allCatChip);
  for (const cat of CATEGORIES) {
    const chip = el('button', `chip${ui.category === cat ? ' is-active' : ''}`, cat);
    chip.type = 'button';
    chip.addEventListener('click', () => {
      ui.category = cat;
      render();
    });
    catStrip.append(chip);
  }
  catGroup.append(catStrip);
  panel.append(catGroup);

  return panel;
}

function populateRequiredActorSelect(selectEl, state) {
  selectEl.textContent = '';
  if (state.actors.length === 0) {
    const emptyOpt = document.createElement('option');
    emptyOpt.value = '';
    emptyOpt.textContent = '請先於後台新增人員';
    emptyOpt.disabled = true;
    emptyOpt.selected = true;
    selectEl.append(emptyOpt);
    return;
  }
  for (const name of state.actors) {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    selectEl.append(opt);
  }
  selectEl.value = state.actors.includes(state.activeActor)
    ? state.activeActor
    : state.actors[0];
}

function buildFrontActorBar(state) {
  const wrap = el('section');
  const bar = el('div', 'actor-bar');
  bar.append(el('span', 'actor-label', '使用人'));

  const strip = el('div', 'chip-strip');
  if (state.actors.length === 0) {
    strip.append(el('span', 'actor-empty-hint', '請先於後台新增使用人'));
  } else {
    for (const name of state.actors) {
      const chip = el('button', `chip${state.activeActor === name ? ' is-active' : ''}`, name);
      chip.type = 'button';
      chip.addEventListener('click', () => store.setActiveActor(name));
      strip.append(chip);
    }
  }

  bar.append(strip);
  wrap.append(bar);
  return wrap;
}

function buildAdminActorsCard(state) {
  const card = el('section', 'admin-actors-card');
  const head = el('div', 'admin-actors-head');
  head.append(
    el('span', 'admin-actors-title', '人員名單（點名字切換目前操作人）'),
    el('span', 'form-hint', `共 ${state.actors.length} 位`)
  );
  card.append(head);

  const list = el('div', 'admin-actors-list');
  if (state.actors.length === 0) {
    list.append(el('span', 'actor-empty-hint', '尚未新增人員，請於下方輸入新增。'));
  } else {
    for (const name of state.actors) {
      const isActive = state.activeActor === name;
      const chip = el('span', `actor-manage-chip${isActive ? ' is-active' : ''}`);
      const selectBtn = el('button', 'actor-select-btn', name);
      selectBtn.type = 'button';
      selectBtn.addEventListener('click', () => store.setActiveActor(name));
      const removeBtn = el('button', 'chip-remove', '✕');
      removeBtn.type = 'button';
      removeBtn.ariaLabel = `移除 ${name}`;
      removeBtn.addEventListener('click', () => {
        store.removeActor(name);
        showInfoToast(`已移除人員：${name}`);
      });
      chip.append(selectBtn, removeBtn);
      list.append(chip);
    }
  }
  card.append(list);

  const form = el('form', 'inline-actor-form');
  const inp = el('input');
  inp.type = 'text';
  inp.maxLength = 20;
  inp.placeholder = '輸入人員名稱或簡稱（如：王小明）';
  const addBtn = el('button', 'btn btn-admin btn-sm', '＋新增');
  addBtn.type = 'submit';
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = store.addActor(inp.value);
    if (!res.ok) {
      showInfoToast(res.error);
      return;
    }
    inp.value = '';
    showInfoToast(`已新增並切換操作人：${res.actor}`);
  });
  form.append(inp, addBtn);
  card.append(form);
  return card;
}

function buildItemCardHeader(item) {
  const level = getStockLevel(item);
  const top = el('div', 'item-top');
  const titleWrap = el('div', 'item-title-wrap');
  titleWrap.append(el('h3', 'item-name', item.name));

  const meta = el('div', 'item-meta');
  const zoneMeta = ZONE_MAP[item.storageZone] || { className: 'zone-other', label: item.storageZone };
  meta.append(el('span', `badge ${zoneMeta.className}`, zoneMeta.label));
  meta.append(el('span', 'badge badge-cat', item.category));
  if (item.storageDetail) {
    meta.append(el('span', 'badge badge-detail', item.storageDetail));
  }
  titleWrap.append(meta);

  const statusText = level === 'empty' ? '缺貨' : level === 'low' ? '偏低' : '充足';
  const pill = el('span', `stock-pill level-${level}`, `● ${statusText}`);

  top.append(titleWrap, pill);
  return { top, level };
}

function buildStockMeter(item, level) {
  const wrap = document.createElement('div');
  const qtyRow = el('div', 'qty-row');
  const qtyMain = el('div', 'qty-main');
  qtyMain.append(
    el('span', 'qty-num', formatQty(item.quantity)),
    el('span', 'qty-unit', item.unit)
  );
  qtyRow.append(qtyMain, el('span', 'qty-min', `警戒值 ${formatQty(item.minStock)} ${item.unit}`));

  const bar = el('div', 'stock-bar');
  const fill = el('div', `stock-bar-fill level-${level}`);
  fill.style.width = `${getStockPercent(item)}%`;
  bar.append(fill);

  wrap.append(qtyRow, bar);
  return wrap;
}

function buildFrontCard(item) {
  const { top, level } = buildItemCardHeader(item);
  const card = el('article', `item-card level-${level}`);
  card.append(top, buildStockMeter(item, level));

  if (item.note) {
    card.append(el('p', 'item-note', item.note));
  }

  const actions = el('div', 'card-actions');
  const stepLabel = formatQty(item.quickStep);
  const useBtn = el(
    'button',
    'btn btn-primary btn-checkout',
    item.quantity <= 0 ? '已缺貨' : `− 領用 ${stepLabel} ${item.unit}`
  );
  useBtn.type = 'button';
  useBtn.disabled = item.quantity <= 0;
  useBtn.addEventListener('click', () => {
    const res = store.useItem(item.id, item.quickStep);
    if (!res.ok) {
      showInfoToast(res.error);
      return;
    }
    const deltaAbs = formatQty(Math.abs(res.actualDelta));
    showUndoToast(
      `已領用 ${item.name} −${deltaAbs} ${item.unit}（剩 ${formatQty(res.item.quantity)}）`,
      res.log.id
    );
  });

  const customBtn = el('button', 'btn btn-soft btn-custom', '自訂量');
  customBtn.type = 'button';
  customBtn.disabled = item.quantity <= 0;
  customBtn.addEventListener('click', () => openCheckoutModal(item));

  actions.append(useBtn, customBtn);
  card.append(actions);
  return card;
}

function buildAdminCard(item) {
  const { top, level } = buildItemCardHeader(item);
  const card = el('article', `item-card level-${level}`);
  card.append(top, buildStockMeter(item, level));

  if (item.note) {
    card.append(el('p', 'item-note', item.note));
  }

  const actions = el('div', 'admin-actions-row');
  const plus1 = el('button', 'btn btn-soft', '+1');
  plus1.type = 'button';
  plus1.addEventListener('click', () => {
    const res = store.restockItem(item.id, 1, {
      actor: store.getState().activeActor,
      note: '後台快速補貨',
    });
    if (!res.ok) {
      showInfoToast(res.error);
      return;
    }
    showUndoToast(`${item.name} 已補貨 +1 ${item.unit}`, res.log.id);
  });

  const plus5 = el('button', 'btn btn-soft', '+5');
  plus5.type = 'button';
  plus5.addEventListener('click', () => {
    const res = store.restockItem(item.id, 5, {
      actor: store.getState().activeActor,
      note: '後台快速補貨',
    });
    if (!res.ok) {
      showInfoToast(res.error);
      return;
    }
    showUndoToast(`${item.name} 已補貨 +5 ${item.unit}`, res.log.id);
  });

  const adjustBtn = el('button', 'btn btn-admin', '補貨／盤點');
  adjustBtn.type = 'button';
  adjustBtn.addEventListener('click', () => openAdjustModal(item));

  const editBtn = el('button', 'btn btn-soft', '編輯');
  editBtn.type = 'button';
  editBtn.addEventListener('click', () => openItemModal(item));

  const delBtn = el('button', 'btn btn-danger-outline', '刪除');
  delBtn.type = 'button';
  delBtn.addEventListener('click', async () => {
    const ok = await askConfirm({
      title: '刪除品項',
      message: `確定刪除「${item.name}」嗎？\n刪除紀錄會保留在異動流水帳中。`,
      confirmText: '確定刪除',
      danger: true,
    });
    if (!ok) return;
    const res = store.deleteItem(item.id);
    if (res.ok) showInfoToast(`已刪除「${item.name}」`);
  });

  actions.append(plus1, plus5, adjustBtn, editBtn, delBtn);
  card.append(actions);

  const footer = el('div', 'admin-meta-footer');
  footer.append(
    el('span', '', `快速扣量：${formatQty(item.quickStep)} ${item.unit}`),
    el('span', '', `更新：${formatDateTime(item.updatedAt)}`)
  );
  card.append(footer);
  return card;
}

function renderItemGrid(container, state) {
  container.textContent = '';
  const filtered = getFilteredItems(state.items);

  if (state.items.length === 0) {
    const empty = el('div', 'empty-state');
    empty.append(el('p', '', '目前還沒有任何庫存品項。'));
    const addBtn = el('button', 'btn btn-admin', '＋ 新增第一個品項');
    addBtn.type = 'button';
    addBtn.addEventListener('click', () => {
      setMode('admin');
      openItemModal(null);
    });
    empty.append(addBtn);
    container.append(empty);
    return;
  }

  if (filtered.length === 0) {
    const empty = el('div', 'empty-state');
    empty.append(el('p', '', '沒有符合目前篩選條件的品項。'));
    const resetBtn = el('button', 'btn btn-soft btn-sm', '重設篩選');
    resetBtn.type = 'button';
    resetBtn.addEventListener('click', () => {
      ui.search = '';
      ui.category = 'ALL';
      ui.zone = 'ALL';
      ui.lowOnly = false;
      render();
    });
    empty.append(resetBtn);
    container.append(empty);
    return;
  }

  const grid = el('div', 'item-grid');
  // Keep card order stable during rapid front-desk taps so cards never jump under the user's finger.
  for (const item of filtered) {
    grid.append(ui.mode === 'admin' ? buildAdminCard(item) : buildFrontCard(item));
  }
  container.append(grid);
}

function buildSampleBanner() {
  const banner = el('div', 'sample-banner');
  banner.append(
    el('span', '', '目前顯示的是範例品項，方便先試用前台扣量與後台警示。')
  );
  const clearBtn = el('button', 'btn btn-soft btn-sm', '清空範例資料');
  clearBtn.type = 'button';
  clearBtn.addEventListener('click', async () => {
    const ok = await askConfirm({
      title: '清空範例資料',
      message: '確定要清空所有範例品項與紀錄，從空白開始建立嗎？',
      confirmText: '清空範例',
      danger: true,
    });
    if (!ok) return;
    store.clearAllData();
    showInfoToast('已清空範例資料，現在可以開始新增品項！');
  });
  banner.append(clearBtn);
  return banner;
}

function buildAdminActionBar(state) {
  const bar = el('div', 'action-bar');
  const addBtn = el('button', 'btn btn-admin', '＋ 新增品項');
  addBtn.type = 'button';
  addBtn.addEventListener('click', () => openItemModal(null));

  const alertCount = getAlertCount(state.items);
  const restockCopyBtn = el('button', 'btn btn-soft', `📋 複製待補貨 (${alertCount})`);
  restockCopyBtn.type = 'button';
  restockCopyBtn.addEventListener('click', async () => {
    const text = buildRestockSummaryText(state.items);
    const ok = await copyText(text);
    showInfoToast(ok ? '已複製待補貨清單，可直接貼到群組！' : '無法自動複製，請改用 CSV 匯出。');
  });

  const csvBtn = el('button', 'btn btn-soft', '📊 匯出庫存 CSV');
  csvBtn.type = 'button';
  csvBtn.addEventListener('click', () => {
    const csv = buildInventoryCSV(state.items);
    downloadBlob(csv, `lab-inventory-${formatDateStamp()}.csv`, 'text/csv;charset=utf-8;');
    showInfoToast('已下載庫存清單 CSV（Excel 可直接開啟）');
  });

  bar.append(addBtn, restockCopyBtn, csvBtn);
  return bar;
}

function renderLogsList(container, state) {
  container.textContent = '';
  const filtered = getFilteredLogs(state.logs);
  if (filtered.length === 0) {
    container.append(el('div', 'empty-state', '目前沒有符合條件的異動紀錄。'));
    return;
  }

  const list = el('div', 'log-list');
  for (const log of filtered) {
    const meta = LOG_TYPE_META[log.type] || { label: log.type, badgeClass: 'log-adjust' };
    const card = el('article', 'log-card');

    const head = el('div', 'log-head');
    head.append(el('span', `log-badge ${meta.badgeClass}`, meta.label));
    head.append(el('span', 'log-item', log.itemName));

    const signed = log.delta > 0 ? `+${formatQty(log.delta)}` : formatQty(log.delta);
    const deltaEl = el(
      'div',
      `log-delta ${log.delta < 0 ? 'is-neg' : log.delta > 0 ? 'is-pos' : ''}`,
      `${signed} ${log.unit}`
    );

    const detail = el('div', 'log-detail');
    detail.append(el('span', '', formatDateTime(log.createdAt)));
    if (log.type === 'use' || log.type === 'restock' || log.type === 'adjust') {
      detail.append(
        el('span', '', `${formatQty(log.beforeQty)} → ${formatQty(log.afterQty)} ${log.unit}`)
      );
    }
    detail.append(el('span', '', `人員：${log.actor || '—'}`));
    if (log.note) {
      detail.append(el('span', '', `備註：${log.note}`));
    }

    card.append(head, deltaEl, detail);
    list.append(card);
  }
  container.append(list);
}

// Re-render only list content when typing in search input (keeps focus intact)
function renderListOnly() {
  const state = store.getState();
  const listHost = document.getElementById('dynamic-list-host');
  if (!listHost) {
    render();
    return;
  }
  if (ui.mode === 'logs') {
    renderLogsList(listHost, state);
  } else {
    renderItemGrid(listHost, state);
  }
}

function render() {
  const state = store.getState();
  const alertCount = getAlertCount(state.items);

  alertTabBadge.hidden = alertCount === 0;
  alertTabBadge.textContent = String(alertCount);

  appRoot.textContent = '';

  if (ui.mode === 'front') {
    appRoot.append(buildFrontActorBar(state));
    appRoot.append(buildFilterPanel(state));
    const listHost = el('section');
    listHost.id = 'dynamic-list-host';
    renderItemGrid(listHost, state);
    appRoot.append(listHost);
    return;
  }

  if (ui.mode === 'admin') {
    if (state.isSampleData) {
      appRoot.append(buildSampleBanner());
    }
    appRoot.append(buildAdminActionBar(state));
    appRoot.append(buildAdminActorsCard(state));
    appRoot.append(buildFilterPanel(state));
    const listHost = el('section');
    listHost.id = 'dynamic-list-host';
    renderItemGrid(listHost, state);
    appRoot.append(listHost);
    return;
  }

  // Logs view (opened from compact corner button)
  const bar = el('div', 'action-bar');
  const backBtn = el(
    'button',
    'btn btn-soft btn-sm',
    ui.lastMainMode === 'admin' ? '← 返回後台' : '← 返回前台'
  );
  backBtn.type = 'button';
  backBtn.addEventListener('click', () => setMode(ui.lastMainMode));
  const exportBtn = el('button', 'btn btn-soft btn-sm', '📄 匯出流水帳 CSV');
  exportBtn.type = 'button';
  exportBtn.addEventListener('click', () => {
    const csv = buildLogsCSV(state.logs);
    downloadBlob(csv, `lab-inventory-logs-${formatDateStamp()}.csv`, 'text/csv;charset=utf-8;');
    showInfoToast('已下載異動流水帳 CSV（Excel 可直接開啟）');
  });
  bar.append(backBtn, exportBtn, el('span', 'form-hint', `共 ${state.logs.length} 筆（保留最新 500 筆）`));
  appRoot.append(bar);

  const filterPanel = el('section', 'filter-panel');
  const searchBox = el('div', 'search-box');
  const logInput = el('input', 'search-input');
  logInput.type = 'search';
  logInput.placeholder = '搜尋品項名稱、操作人員或備註...';
  logInput.value = ui.logSearch;
  logInput.addEventListener('input', () => {
    ui.logSearch = logInput.value;
    renderListOnly();
  });
  searchBox.append(logInput);
  filterPanel.append(searchBox);

  const itemNames = getLogItemFilterNames(state);
  if (ui.logItem !== 'ALL' && !itemNames.includes(ui.logItem)) {
    ui.logItem = 'ALL';
  }
  const chipStrip = el('div', 'chip-strip');
  const allChip = el('button', `chip${ui.logItem === 'ALL' ? ' is-active' : ''}`, '全部');
  allChip.type = 'button';
  allChip.addEventListener('click', () => {
    ui.logItem = 'ALL';
    render();
  });
  chipStrip.append(allChip);
  for (const name of itemNames) {
    const chip = el('button', `chip${ui.logItem === name ? ' is-active' : ''}`, name);
    chip.type = 'button';
    chip.addEventListener('click', () => {
      ui.logItem = name;
      render();
    });
    chipStrip.append(chip);
  }
  filterPanel.append(chipStrip);
  appRoot.append(filterPanel);

  const listHost = el('section');
  listHost.id = 'dynamic-list-host';
  renderLogsList(listHost, state);
  appRoot.append(listHost);
}

// Modals
function openCheckoutModal(item) {
  const state = store.getState();
  ui.activeCheckoutItemId = item.id;
  checkoutItemName.textContent = item.name;
  checkoutItemStock.textContent = `現有 ${formatQty(item.quantity)} ${item.unit}`;
  checkoutAmount.value = String(item.quickStep);

  // Populate required actor dropdown from admin-managed list only
  populateRequiredActorSelect(checkoutActor, state);

  checkoutNote.value = '';
  checkoutError.hidden = true;
  openDialog(checkoutDialog);
}

function updateAdjustPreview() {
  const state = store.getState();
  const item = state.items.find((i) => i.id === ui.activeAdjustItemId);
  if (!item) return;
  const val = roundQty(adjustAmount.value);
  if (ui.adjustMode === 'restock') {
    const after = roundQty(item.quantity + Math.max(0, val));
    adjustPreview.textContent = `調整後庫存：${formatQty(item.quantity)} + ${formatQty(
      Math.max(0, val)
    )} = ${formatQty(after)} ${item.unit}`;
  } else {
    const target = Math.max(0, val);
    const delta = roundQty(target - item.quantity);
    const sign = delta > 0 ? `+${formatQty(delta)}` : formatQty(delta);
    adjustPreview.textContent = `調整後庫存：${formatQty(target)} ${item.unit}（差額 ${sign}）`;
  }
}

function syncAdjustModeUI() {
  const state = store.getState();
  const item = state.items.find((i) => i.id === ui.activeAdjustItemId);
  document.querySelectorAll('[data-adjust-mode]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.adjustMode === ui.adjustMode);
  });
  if (ui.adjustMode === 'restock') {
    adjustAmountLabel.textContent = '補貨數量（加到現有庫存）';
    adjustQuickRow.hidden = false;
    adjustAmount.value = '5';
  } else {
    adjustAmountLabel.textContent = '盤點後實際庫存總數';
    adjustQuickRow.hidden = true;
    adjustAmount.value = item ? String(item.quantity) : '0';
  }
  updateAdjustPreview();
}

function openAdjustModal(item) {
  const state = store.getState();
  ui.activeAdjustItemId = item.id;
  ui.adjustMode = 'restock';
  adjustItemName.textContent = item.name;
  adjustItemStock.textContent = `現有 ${formatQty(item.quantity)} ${item.unit}`;
  populateRequiredActorSelect(adjustActor, state);
  adjustNote.value = '';
  adjustError.hidden = true;
  syncAdjustModeUI();
  openDialog(adjustDialog);
}

function openItemModal(item) {
  ui.editingItemId = item ? item.id : null;
  itemError.hidden = true;

  if (item) {
    itemDialogTitle.textContent = '編輯品項資料';
    itemNameInput.value = item.name;
    itemCategorySelect.value = CATEGORIES.includes(item.category) ? item.category : '其他';
    itemZoneSelect.value = STORAGE_ZONES.some((z) => z.value === item.storageZone)
      ? item.storageZone
      : '其他';
    itemLocationDetail.value = item.storageDetail;
    itemQtyWrap.hidden = true;
    itemUnitInput.value = item.unit;
    itemMinInput.value = String(item.minStock);
    itemStepInput.value = String(item.quickStep);
    itemNoteInput.value = item.note;
  } else {
    itemDialogTitle.textContent = '新增品項';
    itemNameInput.value = '';
    itemCategorySelect.value = CATEGORIES[0];
    itemZoneSelect.value = '室溫櫃';
    itemLocationDetail.value = '';
    itemQtyWrap.hidden = false;
    itemQtyInput.value = '1';
    itemUnitInput.value = '盒';
    itemMinInput.value = '2';
    itemStepInput.value = '1';
    itemNoteInput.value = '';
  }

  syncUnitChips();
  openDialog(itemDialog);
}

// Event bindings
document.querySelectorAll('[data-mode-tab]').forEach((btn) => {
  btn.addEventListener('click', () => setMode(btn.dataset.modeTab));
});

logsBtn.addEventListener('click', () => {
  setMode(ui.mode === 'logs' ? ui.lastMainMode : 'logs');
});

document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const dlg = document.getElementById(btn.dataset.closeDialog);
    if (dlg) closeDialog(dlg);
  });
});

document.querySelectorAll('[data-step-target]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const input = document.getElementById(btn.dataset.stepTarget);
    if (!input) return;
    const delta = Number(btn.dataset.stepDelta || 0);
    const min = Number(input.min || 0);
    const next = Math.max(min, roundQty((Number(input.value) || 0) + delta));
    input.value = String(next);
    if (input === adjustAmount) updateAdjustPreview();
  });
});

document.querySelectorAll('[data-adjust-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    ui.adjustMode = btn.dataset.adjustMode;
    syncAdjustModeUI();
  });
});

document.querySelectorAll('[data-adjust-fill]').forEach((btn) => {
  btn.addEventListener('click', () => {
    adjustAmount.value = btn.dataset.adjustFill;
    updateAdjustPreview();
  });
});

adjustAmount.addEventListener('input', updateAdjustPreview);

undoToastBtn.addEventListener('click', () => {
  if (!ui.undoLogId) return;
  const res = store.undoLog(ui.undoLogId);
  clearTimeout(undoTimer);
  undoToast.hidden = true;
  ui.undoLogId = null;
  if (res.ok) {
    showInfoToast('已復原剛才的操作');
  } else {
    showInfoToast(res.error);
  }
});

checkoutForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const amount = roundQty(checkoutAmount.value);
  if (amount <= 0) {
    checkoutError.textContent = '請輸入大於 0 的領用數量';
    checkoutError.hidden = false;
    return;
  }
  const actorVal = checkoutActor.value.trim();
  if (!actorVal) {
    checkoutError.textContent = '請先至後台新增並選擇使用人';
    checkoutError.hidden = false;
    return;
  }
  store.setActiveActor(actorVal);
  const res = store.useItem(ui.activeCheckoutItemId, amount, {
    actor: actorVal,
    note: checkoutNote.value.trim(),
  });
  if (!res.ok) {
    checkoutError.textContent = res.error;
    checkoutError.hidden = false;
    return;
  }
  closeDialog(checkoutDialog);
  showUndoToast(
    `已領用 ${res.item.name} −${formatQty(Math.abs(res.actualDelta))} ${res.item.unit}`,
    res.log.id
  );
});

adjustForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const actorVal = adjustActor.value.trim();
  if (!actorVal) {
    adjustError.textContent = '請先至後台新增並選擇操作人員';
    adjustError.hidden = false;
    return;
  }
  store.setActiveActor(actorVal);
  const amount = roundQty(adjustAmount.value);
  const note = adjustNote.value.trim();

  let res;
  if (ui.adjustMode === 'restock') {
    res = store.restockItem(ui.activeAdjustItemId, amount, { actor: actorVal, note });
  } else {
    res = store.adjustItemQuantity(ui.activeAdjustItemId, amount, { actor: actorVal, note });
  }

  if (!res.ok) {
    adjustError.textContent = res.error;
    adjustError.hidden = false;
    return;
  }
  closeDialog(adjustDialog);
  if (res.unchanged) {
    showInfoToast('盤點數量與目前相同，未產生異動紀錄');
  } else {
    showUndoToast(
      `${res.item.name} 已更新為 ${formatQty(res.item.quantity)} ${res.item.unit}`,
      res.log.id
    );
  }
});

itemForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const payload = {
    name: itemNameInput.value.trim(),
    category: itemCategorySelect.value,
    storageZone: itemZoneSelect.value,
    storageDetail: itemLocationDetail.value.trim(),
    unit: itemUnitInput.value.trim() || '個',
    minStock: roundQty(itemMinInput.value),
    quickStep: roundQty(itemStepInput.value) || 1,
    note: itemNoteInput.value.trim(),
  };

  if (!payload.name) {
    itemError.textContent = '請輸入品項名稱';
    itemError.hidden = false;
    return;
  }

  let res;
  if (ui.editingItemId) {
    res = store.updateItem(ui.editingItemId, payload);
  } else {
    payload.quantity = Math.max(0, roundQty(itemQtyInput.value));
    res = store.addItem(payload);
  }

  if (!res.ok) {
    itemError.textContent = res.error;
    itemError.hidden = false;
    return;
  }
  closeDialog(itemDialog);
  showInfoToast(ui.editingItemId ? `已更新「${payload.name}」` : `已新增「${payload.name}」`);
});

backupBtn.addEventListener('click', () => {
  backupFeedback.textContent = '';
  openDialog(backupDialog);
});

exportJsonBtn.addEventListener('click', () => {
  const payload = JSON.stringify(store.exportBackupJSON(), null, 2);
  downloadBlob(
    payload,
    `lab-inventory-backup-${formatDateStamp()}.json`,
    'application/json'
  );
  backupFeedback.textContent = '已下載完整 JSON 備份檔，可妥善保存或傳送到其他裝置還原。';
});

importJsonInput.addEventListener('change', async () => {
  const file = importJsonInput.files?.[0];
  importJsonInput.value = '';
  if (!file) return;
  try {
    const text = await file.text();
    const { itemCount, logCount } = store.importBackupJSON(text);
    backupFeedback.textContent = `匯入成功！共還原 ${itemCount} 項品項與 ${logCount} 筆流水帳紀錄。`;
  } catch (err) {
    backupFeedback.textContent = `匯入失敗：${err.message || '檔案格式錯誤'}`;
  }
});

reloadSampleBtn.addEventListener('click', async () => {
  const ok = await askConfirm({
    title: '重新載入範例資料',
    message: '這會覆蓋目前的資料並重新載入範例品項，確定繼續嗎？',
    confirmText: '重新載入',
    danger: false,
  });
  if (!ok) return;
  store.loadSampleData();
  backupFeedback.textContent = '已重新載入範例資料。';
});

clearAllBtn.addEventListener('click', async () => {
  const ok = await askConfirm({
    title: '清空全部資料',
    message: '確定要清空全部品項與流水帳紀錄嗎？（建議先匯出 JSON 備份）',
    confirmText: '全部清空',
    danger: true,
  });
  if (!ok) return;
  store.clearAllData();
  backupFeedback.textContent = '已清空所有品項與紀錄。';
});

// Close dialogs when tapping backdrop
for (const dlg of [checkoutDialog, adjustDialog, itemDialog, backupDialog]) {
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) closeDialog(dlg);
  });
}

// Init
initFormOptions();
store.subscribe(() => render());
setMode('front');
