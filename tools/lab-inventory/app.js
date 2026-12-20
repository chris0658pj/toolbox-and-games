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
  getSavedLang,
  saveLang,
  t,
  tActor,
  tCategory,
  tLogType,
  tText,
  tUnit,
  tZone,
} from './i18n.js';
import {
  buildInventoryCSV,
  buildLogsCSV,
  buildRestockSummaryText,
  createInventoryStore,
} from './storage.js';

const store = createInventoryStore();

const ui = {
  lang: getSavedLang(),
  pwaState: 'checking',
  pwaReady: false,
  isPreview: false,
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
const langBtn = document.getElementById('lang-btn');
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

const L = (key, params) => t(ui.lang, key, params);
const errMsg = (res) => (res?.errorKey ? L(res.errorKey) : res?.error || '');

function updateStatusPill() {
  if (ui.isPreview) {
    statusPill.dataset.state = 'ready';
    statusText.textContent = L('pwaPreview');
    statusPill.title = L('statusTitle');
    return;
  }
  statusPill.dataset.state = ui.pwaState;
  statusPill.title = L('statusTitle');
  if (ui.pwaState === 'offline') {
    statusText.textContent = ui.pwaReady ? L('pwaOfflineReady') : L('pwaOffline');
  } else if (ui.pwaState === 'ready') {
    statusText.textContent = L('pwaReady');
  } else {
    statusText.textContent = L('pwaChecking');
  }
}

const pwa = initPWA({
  onStatusChange({ state, swReady }) {
    ui.pwaState = state;
    ui.pwaReady = Boolean(swReady);
    updateStatusPill();
  },
  onUpdateAvailable() {
    updateToast.hidden = false;
  },
});

updateReloadBtn.addEventListener('click', () => {
  updateToast.hidden = true;
  pwa.applyUpdate();
});

// Populate static form selects & unit quick chips in active language
function populateFormOptions() {
  const prevCat = itemCategorySelect.value;
  const prevZone = itemZoneSelect.value;

  itemCategorySelect.textContent = '';
  for (const cat of CATEGORIES) {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = tCategory(ui.lang, cat);
    itemCategorySelect.append(opt);
  }
  if (prevCat && CATEGORIES.includes(prevCat)) itemCategorySelect.value = prevCat;

  itemZoneSelect.textContent = '';
  for (const z of STORAGE_ZONES) {
    const opt = document.createElement('option');
    opt.value = z.value;
    opt.textContent = tZone(ui.lang, z.value);
    itemZoneSelect.append(opt);
  }
  if (prevZone && STORAGE_ZONES.some((z) => z.value === prevZone)) itemZoneSelect.value = prevZone;

  const unitList = document.getElementById('unit-options');
  unitList.textContent = '';
  unitQuickRow.textContent = '';
  for (const u of COMMON_UNITS) {
    const displayUnit = tUnit(ui.lang, u);
    const opt = document.createElement('option');
    opt.value = displayUnit;
    unitList.append(opt);

    const chip = el('button', 'unit-chip', displayUnit);
    chip.type = 'button';
    chip.dataset.unitChip = u;
    chip.dataset.unitDisplay = displayUnit;
    chip.addEventListener('click', () => {
      itemUnitInput.value = displayUnit;
      syncUnitChips();
    });
    unitQuickRow.append(chip);
  }
  syncUnitChips();
}

function syncUnitChips() {
  const current = itemUnitInput.value.trim();
  unitQuickRow.querySelectorAll('[data-unit-chip]').forEach((btn) => {
    const match =
      btn.dataset.unitChip === current || btn.dataset.unitDisplay === current;
    btn.classList.toggle('is-active', match);
  });
}

function applyStaticTranslations() {
  document.documentElement.lang = ui.lang === 'en' ? 'en' : 'zh-Hant-TW';
  document.title = L('appTitle');

  document.querySelectorAll('[data-i18n]').forEach((node) => {
    node.textContent = L(node.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
    node.placeholder = L(node.dataset.i18nPlaceholder);
  });
  document.querySelectorAll('[data-i18n-aria]').forEach((node) => {
    node.setAttribute('aria-label', L(node.dataset.i18nAria));
  });

  langBtn.textContent = L('langToggleLabel');
  langBtn.setAttribute('aria-label', L('langToggleAria'));
  logsBtn.textContent = L('logsBtn');
  logsBtn.setAttribute('aria-label', L('logsBtnAria'));
  backupBtn.setAttribute('aria-label', L('backupBtnAria'));

  updateStatusPill();
  populateFormOptions();

  const subtitleKey =
    ui.mode === 'admin'
      ? 'subtitleAdmin'
      : ui.mode === 'logs'
      ? 'subtitleLogs'
      : 'subtitleFront';
  modeSubtitle.textContent = L(subtitleKey);

  if (itemDialog.open) {
    itemDialogTitle.textContent = ui.editingItemId ? L('itemTitleEdit') : L('itemTitleAdd');
  }
  if (adjustDialog.open) {
    syncAdjustModeUI(false);
  }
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
    return new Date(iso).toLocaleString(ui.lang === 'en' ? 'en-US' : 'zh-TW', {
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

function askConfirm({
  title = L('confirmTitleDefault'),
  message = '',
  confirmText = L('confirm'),
  danger = true,
} = {}) {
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
  front: { subtitleKey: 'subtitleFront', themeColor: '#0f766e' },
  admin: { subtitleKey: 'subtitleAdmin', themeColor: '#4338ca' },
  logs: { subtitleKey: 'subtitleLogs', themeColor: '#334155' },
};

function setMode(nextMode) {
  if (nextMode === 'front' || nextMode === 'admin') {
    ui.lastMainMode = nextMode;
  }
  ui.mode = nextMode;
  document.body.dataset.mode = nextMode;
  const meta = MODE_META[nextMode] || MODE_META.front;
  modeSubtitle.textContent = L(meta.subtitleKey);
  themeColorMeta.setAttribute('content', meta.themeColor);

  document.querySelectorAll('[data-mode-tab]').forEach((btn) => {
    const active = btn.dataset.modeTab === nextMode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  logsBtn.classList.toggle('is-active', nextMode === 'logs');

  render();
}

// Filtering helpers (matches both stored and translated text)
function getFilteredItems(items) {
  const q = ui.search.trim().toLowerCase();
  return items.filter((item) => {
    if (ui.category !== 'ALL' && item.category !== ui.category) return false;
    if (ui.zone !== 'ALL' && item.storageZone !== ui.zone) return false;
    if (ui.lowOnly && getStockLevel(item) === 'ok') return false;
    if (q) {
      const hay = [
        item.name,
        tText('en', item.name),
        item.category,
        tCategory('en', item.category),
        item.storageZone,
        tZone('en', item.storageZone),
        item.storageDetail,
        tText('en', item.storageDetail),
        item.note,
        tText('en', item.note),
      ]
        .join(' ')
        .toLowerCase();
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
      const hay = [
        log.itemName,
        tText('en', log.itemName),
        log.actor,
        tActor('en', log.actor),
        log.note,
        tText('en', log.note),
      ]
        .join(' ')
        .toLowerCase();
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
  input.placeholder = L('searchPlaceholder');
  input.value = ui.search;
  input.addEventListener('input', () => {
    ui.search = input.value;
    renderListOnly();
  });
  searchBox.append(input);

  if (ui.search) {
    const clearBtn = el('button', 'search-clear', '✕');
    clearBtn.type = 'button';
    clearBtn.setAttribute('aria-label', L('clearSearchAria'));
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
    L('lowFilterBtn', { count: alertCount })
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
  zoneGroup.append(el('span', 'filter-tag-label', L('zoneLabel')));
  const zoneStrip = el('div', 'chip-strip');
  const allZoneChip = el('button', `chip${ui.zone === 'ALL' ? ' is-active' : ''}`, L('all'));
  allZoneChip.type = 'button';
  allZoneChip.addEventListener('click', () => {
    ui.zone = 'ALL';
    render();
  });
  zoneStrip.append(allZoneChip);
  for (const z of STORAGE_ZONES) {
    const chip = el(
      'button',
      `chip${ui.zone === z.value ? ' is-active' : ''}`,
      tZone(ui.lang, z.value)
    );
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
  catGroup.append(el('span', 'filter-tag-label', L('catLabel')));
  const catStrip = el('div', 'chip-strip');
  const allCatChip = el('button', `chip${ui.category === 'ALL' ? ' is-active' : ''}`, L('all'));
  allCatChip.type = 'button';
  allCatChip.addEventListener('click', () => {
    ui.category = 'ALL';
    render();
  });
  catStrip.append(allCatChip);
  for (const cat of CATEGORIES) {
    const chip = el(
      'button',
      `chip${ui.category === cat ? ' is-active' : ''}`,
      tCategory(ui.lang, cat)
    );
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
    emptyOpt.textContent = L('frontNoUsers');
    emptyOpt.disabled = true;
    emptyOpt.selected = true;
    selectEl.append(emptyOpt);
    return;
  }
  for (const name of state.actors) {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = tActor(ui.lang, name);
    selectEl.append(opt);
  }
  selectEl.value = state.actors.includes(state.activeActor)
    ? state.activeActor
    : state.actors[0];
}

function buildFrontActorBar(state) {
  const wrap = el('section');
  const bar = el('div', 'actor-bar');
  bar.append(el('span', 'actor-label', L('frontUserLabel')));

  const strip = el('div', 'chip-strip');
  if (state.actors.length === 0) {
    strip.append(el('span', 'actor-empty-hint', L('frontNoUsers')));
  } else {
    for (const name of state.actors) {
      const chip = el(
        'button',
        `chip${state.activeActor === name ? ' is-active' : ''}`,
        tActor(ui.lang, name)
      );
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
    el('span', 'admin-actors-title', L('adminActorsTitle')),
    el('span', 'form-hint', L('actorCount', { count: state.actors.length }))
  );
  card.append(head);

  const list = el('div', 'admin-actors-list');
  if (state.actors.length === 0) {
    list.append(el('span', 'actor-empty-hint', L('adminNoActors')));
  } else {
    for (const name of state.actors) {
      const displayName = tActor(ui.lang, name);
      const isActive = state.activeActor === name;
      const chip = el('span', `actor-manage-chip${isActive ? ' is-active' : ''}`);
      const selectBtn = el('button', 'actor-select-btn', displayName);
      selectBtn.type = 'button';
      selectBtn.addEventListener('click', () => store.setActiveActor(name));
      const removeBtn = el('button', 'chip-remove', '✕');
      removeBtn.type = 'button';
      removeBtn.setAttribute('aria-label', L('removeActorAria', { name: displayName }));
      removeBtn.addEventListener('click', () => {
        store.removeActor(name);
        showInfoToast(L('actorRemovedToast', { name: displayName }));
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
  inp.placeholder = L('actorInputPlaceholder');
  const addBtn = el('button', 'btn btn-admin btn-sm', L('addActorBtn'));
  addBtn.type = 'submit';
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = store.addActor(inp.value);
    if (!res.ok) {
      showInfoToast(errMsg(res));
      return;
    }
    inp.value = '';
    showInfoToast(L('actorAddedToast', { name: tActor(ui.lang, res.actor) }));
  });
  form.append(inp, addBtn);
  card.append(form);
  return card;
}

function buildItemCardHeader(item) {
  const level = getStockLevel(item);
  const top = el('div', 'item-top');
  const titleWrap = el('div', 'item-title-wrap');
  titleWrap.append(el('h3', 'item-name', tText(ui.lang, item.name)));

  const meta = el('div', 'item-meta');
  const zoneMeta = ZONE_MAP[item.storageZone] || { className: 'zone-other' };
  meta.append(el('span', `badge ${zoneMeta.className}`, tZone(ui.lang, item.storageZone)));
  meta.append(el('span', 'badge badge-cat', tCategory(ui.lang, item.category)));
  if (item.storageDetail) {
    meta.append(el('span', 'badge badge-detail', tText(ui.lang, item.storageDetail)));
  }
  titleWrap.append(meta);

  const statusText =
    level === 'empty' ? L('statusEmpty') : level === 'low' ? L('statusLow') : L('statusOk');
  const pill = el('span', `stock-pill level-${level}`, `● ${statusText}`);

  top.append(titleWrap, pill);
  return { top, level };
}

function buildStockMeter(item, level) {
  const unitDisplay = tUnit(ui.lang, item.unit);
  const wrap = document.createElement('div');
  const qtyRow = el('div', 'qty-row');
  const qtyMain = el('div', 'qty-main');
  qtyMain.append(
    el('span', 'qty-num', formatQty(item.quantity)),
    el('span', 'qty-unit', unitDisplay)
  );
  qtyRow.append(
    qtyMain,
    el('span', 'qty-min', L('minStockLabel', { min: formatQty(item.minStock), unit: unitDisplay }))
  );

  const bar = el('div', 'stock-bar');
  const fill = el('div', `stock-bar-fill level-${level}`);
  fill.style.width = `${getStockPercent(item)}%`;
  bar.append(fill);

  wrap.append(qtyRow, bar);
  return wrap;
}

function buildFrontCard(item) {
  const { top, level } = buildItemCardHeader(item);
  const unitDisplay = tUnit(ui.lang, item.unit);
  const itemDisplayName = tText(ui.lang, item.name);
  const card = el('article', `item-card level-${level}`);
  card.append(top, buildStockMeter(item, level));

  if (item.note) {
    card.append(el('p', 'item-note', tText(ui.lang, item.note)));
  }

  const actions = el('div', 'card-actions');
  const stepLabel = formatQty(item.quickStep);
  const useBtn = el(
    'button',
    'btn btn-primary btn-checkout',
    item.quantity <= 0
      ? L('outOfStockBtn')
      : L('quickUseBtn', { step: stepLabel, unit: unitDisplay })
  );
  useBtn.type = 'button';
  useBtn.disabled = item.quantity <= 0;
  useBtn.addEventListener('click', () => {
    const res = store.useItem(item.id, item.quickStep);
    if (!res.ok) {
      showInfoToast(errMsg(res));
      return;
    }
    const deltaAbs = formatQty(Math.abs(res.actualDelta));
    showUndoToast(
      L('usedUndoToast', {
        name: itemDisplayName,
        delta: deltaAbs,
        unit: unitDisplay,
        left: formatQty(res.item.quantity),
      }),
      res.log.id
    );
  });

  const customBtn = el('button', 'btn btn-soft btn-custom', L('customBtn'));
  customBtn.type = 'button';
  customBtn.disabled = item.quantity <= 0;
  customBtn.addEventListener('click', () => openCheckoutModal(item));

  actions.append(useBtn, customBtn);
  card.append(actions);
  return card;
}

function buildAdminCard(item) {
  const { top, level } = buildItemCardHeader(item);
  const unitDisplay = tUnit(ui.lang, item.unit);
  const itemDisplayName = tText(ui.lang, item.name);
  const card = el('article', `item-card level-${level}`);
  card.append(top, buildStockMeter(item, level));

  if (item.note) {
    card.append(el('p', 'item-note', tText(ui.lang, item.note)));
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
      showInfoToast(errMsg(res));
      return;
    }
    showUndoToast(
      L('restockedToast', { name: itemDisplayName, delta: '1', unit: unitDisplay }),
      res.log.id
    );
  });

  const plus5 = el('button', 'btn btn-soft', '+5');
  plus5.type = 'button';
  plus5.addEventListener('click', () => {
    const res = store.restockItem(item.id, 5, {
      actor: store.getState().activeActor,
      note: '後台快速補貨',
    });
    if (!res.ok) {
      showInfoToast(errMsg(res));
      return;
    }
    showUndoToast(
      L('restockedToast', { name: itemDisplayName, delta: '5', unit: unitDisplay }),
      res.log.id
    );
  });

  const adjustBtn = el('button', 'btn btn-admin', L('adjustBtn'));
  adjustBtn.type = 'button';
  adjustBtn.addEventListener('click', () => openAdjustModal(item));

  const editBtn = el('button', 'btn btn-soft', L('editBtn'));
  editBtn.type = 'button';
  editBtn.addEventListener('click', () => openItemModal(item));

  const delBtn = el('button', 'btn btn-danger-outline', L('deleteBtn'));
  delBtn.type = 'button';
  delBtn.addEventListener('click', async () => {
    const ok = await askConfirm({
      title: L('confirmDeleteTitle'),
      message: L('confirmDeleteMsg', { name: itemDisplayName }),
      confirmText: L('confirmDeleteBtn'),
      danger: true,
    });
    if (!ok) return;
    const res = store.deleteItem(item.id);
    if (res.ok) showInfoToast(L('itemDeletedToast', { name: itemDisplayName }));
  });

  actions.append(plus1, plus5, adjustBtn, editBtn, delBtn);
  card.append(actions);

  const footer = el('div', 'admin-meta-footer');
  footer.append(
    el('span', '', L('quickStepMeta', { step: formatQty(item.quickStep), unit: unitDisplay })),
    el('span', '', L('updatedMeta', { time: formatDateTime(item.updatedAt) }))
  );
  card.append(footer);
  return card;
}

function renderItemGrid(container, state) {
  container.textContent = '';
  const filtered = getFilteredItems(state.items);

  if (state.items.length === 0) {
    const empty = el('div', 'empty-state');
    empty.append(el('p', '', L('emptyInventory')));
    const addBtn = el('button', 'btn btn-admin', L('addFirstItem'));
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
    empty.append(el('p', '', L('emptyFiltered')));
    const resetBtn = el('button', 'btn btn-soft btn-sm', L('resetFilter'));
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
  banner.append(el('span', '', L('sampleBannerText')));
  const clearBtn = el('button', 'btn btn-soft btn-sm', L('clearSampleBtn'));
  clearBtn.type = 'button';
  clearBtn.addEventListener('click', async () => {
    const ok = await askConfirm({
      title: L('confirmClearSampleTitle'),
      message: L('confirmClearSampleMsg'),
      confirmText: L('confirmClearSampleBtn'),
      danger: true,
    });
    if (!ok) return;
    store.clearAllData();
    showInfoToast(L('sampleClearedToast'));
  });
  banner.append(clearBtn);
  return banner;
}

function buildAdminActionBar(state) {
  const bar = el('div', 'action-bar');
  const addBtn = el('button', 'btn btn-admin', L('addItemBtn'));
  addBtn.type = 'button';
  addBtn.addEventListener('click', () => openItemModal(null));

  const alertCount = getAlertCount(state.items);
  const restockCopyBtn = el(
    'button',
    'btn btn-soft',
    L('copyRestockBtn', { count: alertCount })
  );
  restockCopyBtn.type = 'button';
  restockCopyBtn.addEventListener('click', async () => {
    const text = buildRestockSummaryText(state.items, ui.lang);
    const ok = await copyText(text);
    showInfoToast(ok ? L('copyRestockOk') : L('copyRestockFail'));
  });

  const csvBtn = el('button', 'btn btn-soft', L('exportInvCsvBtn'));
  csvBtn.type = 'button';
  csvBtn.addEventListener('click', () => {
    const csv = buildInventoryCSV(state.items, ui.lang);
    downloadBlob(csv, `lab-inventory-${formatDateStamp()}.csv`, 'text/csv;charset=utf-8;');
    showInfoToast(L('exportInvCsvOk'));
  });

  bar.append(addBtn, restockCopyBtn, csvBtn);
  return bar;
}

function renderLogsList(container, state) {
  container.textContent = '';
  const filtered = getFilteredLogs(state.logs);
  if (filtered.length === 0) {
    container.append(el('div', 'empty-state', L('emptyLogs')));
    return;
  }

  const list = el('div', 'log-list');
  for (const log of filtered) {
    const meta = LOG_TYPE_META[log.type] || { badgeClass: 'log-adjust' };
    const unitDisplay = tUnit(ui.lang, log.unit);
    const card = el('article', 'log-card');

    const head = el('div', 'log-head');
    head.append(el('span', `log-badge ${meta.badgeClass}`, tLogType(ui.lang, log.type)));
    head.append(el('span', 'log-item', tText(ui.lang, log.itemName)));

    const signed = log.delta > 0 ? `+${formatQty(log.delta)}` : formatQty(log.delta);
    const deltaEl = el(
      'div',
      `log-delta ${log.delta < 0 ? 'is-neg' : log.delta > 0 ? 'is-pos' : ''}`,
      `${signed} ${unitDisplay}`
    );

    const detail = el('div', 'log-detail');
    detail.append(el('span', '', formatDateTime(log.createdAt)));
    if (log.type === 'use' || log.type === 'restock' || log.type === 'adjust') {
      detail.append(
        el('span', '', `${formatQty(log.beforeQty)} → ${formatQty(log.afterQty)} ${unitDisplay}`)
      );
    }
    detail.append(el('span', '', L('logActorPrefix', { actor: tActor(ui.lang, log.actor) })));
    if (log.note) {
      detail.append(el('span', '', L('logNotePrefix', { note: tText(ui.lang, log.note) })));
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
    ui.lastMainMode === 'admin' ? L('backToAdmin') : L('backToFront')
  );
  backBtn.type = 'button';
  backBtn.addEventListener('click', () => setMode(ui.lastMainMode));
  const exportBtn = el('button', 'btn btn-soft btn-sm', L('exportLogsCsvBtn'));
  exportBtn.type = 'button';
  exportBtn.addEventListener('click', () => {
    const csv = buildLogsCSV(state.logs, ui.lang);
    downloadBlob(csv, `lab-inventory-logs-${formatDateStamp()}.csv`, 'text/csv;charset=utf-8;');
    showInfoToast(L('exportLogsCsvOk'));
  });
  bar.append(backBtn, exportBtn, el('span', 'form-hint', L('logsCountHint', { count: state.logs.length })));
  appRoot.append(bar);

  const filterPanel = el('section', 'filter-panel');
  const searchBox = el('div', 'search-box');
  const logInput = el('input', 'search-input');
  logInput.type = 'search';
  logInput.placeholder = L('logsSearchPlaceholder');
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
  const allChip = el('button', `chip${ui.logItem === 'ALL' ? ' is-active' : ''}`, L('all'));
  allChip.type = 'button';
  allChip.addEventListener('click', () => {
    ui.logItem = 'ALL';
    render();
  });
  chipStrip.append(allChip);
  for (const name of itemNames) {
    const chip = el(
      'button',
      `chip${ui.logItem === name ? ' is-active' : ''}`,
      tText(ui.lang, name)
    );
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
  checkoutItemName.textContent = tText(ui.lang, item.name);
  checkoutItemStock.textContent = L('currentStock', {
    qty: formatQty(item.quantity),
    unit: tUnit(ui.lang, item.unit),
  });
  checkoutAmount.value = String(item.quickStep);
  populateRequiredActorSelect(checkoutActor, state);
  checkoutNote.value = '';
  checkoutError.hidden = true;
  openDialog(checkoutDialog);
}

function updateAdjustPreview() {
  const state = store.getState();
  const item = state.items.find((i) => i.id === ui.activeAdjustItemId);
  if (!item) return;
  const unitDisplay = tUnit(ui.lang, item.unit);
  const val = roundQty(adjustAmount.value);
  if (ui.adjustMode === 'restock') {
    const add = Math.max(0, val);
    const after = roundQty(item.quantity + add);
    adjustPreview.textContent = L('adjustPreviewRestock', {
      before: formatQty(item.quantity),
      add: formatQty(add),
      after: formatQty(after),
      unit: unitDisplay,
    });
  } else {
    const target = Math.max(0, val);
    const delta = roundQty(target - item.quantity);
    const sign = delta > 0 ? `+${formatQty(delta)}` : formatQty(delta);
    adjustPreview.textContent = L('adjustPreviewSet', {
      target: formatQty(target),
      unit: unitDisplay,
      delta: sign,
    });
  }
}

function syncAdjustModeUI(resetValue = true) {
  const state = store.getState();
  const item = state.items.find((i) => i.id === ui.activeAdjustItemId);
  document.querySelectorAll('[data-adjust-mode]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.adjustMode === ui.adjustMode);
  });
  if (ui.adjustMode === 'restock') {
    adjustAmountLabel.textContent = L('adjustLabelRestock');
    adjustQuickRow.hidden = false;
    if (resetValue) adjustAmount.value = '5';
  } else {
    adjustAmountLabel.textContent = L('adjustLabelSet');
    adjustQuickRow.hidden = true;
    if (resetValue) adjustAmount.value = item ? String(item.quantity) : '0';
  }
  updateAdjustPreview();
}

function openAdjustModal(item) {
  const state = store.getState();
  ui.activeAdjustItemId = item.id;
  ui.adjustMode = 'restock';
  adjustItemName.textContent = tText(ui.lang, item.name);
  adjustItemStock.textContent = L('currentStock', {
    qty: formatQty(item.quantity),
    unit: tUnit(ui.lang, item.unit),
  });
  populateRequiredActorSelect(adjustActor, state);
  adjustNote.value = '';
  adjustError.hidden = true;
  syncAdjustModeUI(true);
  openDialog(adjustDialog);
}

function openItemModal(item) {
  ui.editingItemId = item ? item.id : null;
  itemError.hidden = true;

  if (item) {
    itemDialogTitle.textContent = L('itemTitleEdit');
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
    itemDialogTitle.textContent = L('itemTitleAdd');
    itemNameInput.value = '';
    itemCategorySelect.value = CATEGORIES[0];
    itemZoneSelect.value = '室溫櫃';
    itemLocationDetail.value = '';
    itemQtyWrap.hidden = false;
    itemQtyInput.value = '1';
    itemUnitInput.value = ui.lang === 'en' ? 'box' : '盒';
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

langBtn.addEventListener('click', () => {
  ui.lang = ui.lang === 'zh-TW' ? 'en' : 'zh-TW';
  saveLang(ui.lang);
  applyStaticTranslations();
  render();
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
    syncAdjustModeUI(true);
  });
});

document.querySelectorAll('[data-adjust-fill]').forEach((btn) => {
  btn.addEventListener('click', () => {
    adjustAmount.value = btn.dataset.adjustFill;
    updateAdjustPreview();
  });
});

adjustAmount.addEventListener('input', updateAdjustPreview);
itemUnitInput.addEventListener('input', syncUnitChips);

undoToastBtn.addEventListener('click', () => {
  if (!ui.undoLogId) return;
  const res = store.undoLog(ui.undoLogId);
  clearTimeout(undoTimer);
  undoToast.hidden = true;
  ui.undoLogId = null;
  if (res.ok) {
    showInfoToast(L('undoOk'));
  } else {
    showInfoToast(errMsg(res));
  }
});

checkoutForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const amount = roundQty(checkoutAmount.value);
  if (amount <= 0) {
    checkoutError.textContent = L('checkoutQtyError');
    checkoutError.hidden = false;
    return;
  }
  const actorVal = checkoutActor.value.trim();
  if (!actorVal) {
    checkoutError.textContent = L('checkoutActorError');
    checkoutError.hidden = false;
    return;
  }
  store.setActiveActor(actorVal);
  const res = store.useItem(ui.activeCheckoutItemId, amount, {
    actor: actorVal,
    note: checkoutNote.value.trim(),
  });
  if (!res.ok) {
    checkoutError.textContent = errMsg(res);
    checkoutError.hidden = false;
    return;
  }
  closeDialog(checkoutDialog);
  showUndoToast(
    L('usedShortToast', {
      name: tText(ui.lang, res.item.name),
      delta: formatQty(Math.abs(res.actualDelta)),
      unit: tUnit(ui.lang, res.item.unit),
    }),
    res.log.id
  );
});

adjustForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const actorVal = adjustActor.value.trim();
  if (!actorVal) {
    adjustError.textContent = L('adjustActorError');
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
    adjustError.textContent = errMsg(res);
    adjustError.hidden = false;
    return;
  }
  closeDialog(adjustDialog);
  if (res.unchanged) {
    showInfoToast(L('adjustUnchanged'));
  } else {
    showUndoToast(
      L('adjustDoneToast', {
        name: tText(ui.lang, res.item.name),
        qty: formatQty(res.item.quantity),
        unit: tUnit(ui.lang, res.item.unit),
      }),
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
    unit: itemUnitInput.value.trim() || (ui.lang === 'en' ? 'ea' : '個'),
    minStock: roundQty(itemMinInput.value),
    quickStep: roundQty(itemStepInput.value) || 1,
    note: itemNoteInput.value.trim(),
  };

  if (!payload.name) {
    itemError.textContent = L('errMissingName');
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
    itemError.textContent = errMsg(res);
    itemError.hidden = false;
    return;
  }
  closeDialog(itemDialog);
  showInfoToast(
    ui.editingItemId
      ? L('itemUpdatedToast', { name: payload.name })
      : L('itemAddedToast', { name: payload.name })
  );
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
  backupFeedback.textContent = L('exportJsonOk');
});

importJsonInput.addEventListener('change', async () => {
  const file = importJsonInput.files?.[0];
  importJsonInput.value = '';
  if (!file) return;
  try {
    const text = await file.text();
    const { itemCount, logCount } = store.importBackupJSON(text);
    backupFeedback.textContent = L('importJsonOk', { items: itemCount, logs: logCount });
  } catch (err) {
    backupFeedback.textContent = L('importJsonFail', { msg: err.message || '' });
  }
});

reloadSampleBtn.addEventListener('click', async () => {
  const ok = await askConfirm({
    title: L('confirmReloadSampleTitle'),
    message: L('confirmReloadSampleMsg'),
    confirmText: L('confirmReloadSampleBtn'),
    danger: false,
  });
  if (!ok) return;
  store.loadSampleData();
  backupFeedback.textContent = L('reloadSampleOk');
});

clearAllBtn.addEventListener('click', async () => {
  const ok = await askConfirm({
    title: L('confirmClearAllTitle'),
    message: L('confirmClearAllMsg'),
    confirmText: L('confirmClearAllBtn'),
    danger: true,
  });
  if (!ok) return;
  store.clearAllData();
  backupFeedback.textContent = L('clearAllOk');
});

// Close dialogs when tapping backdrop
for (const dlg of [checkoutDialog, adjustDialog, itemDialog, backupDialog]) {
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) closeDialog(dlg);
  });
}

// Init
applyStaticTranslations();
store.subscribe(() => render());
setMode('front');
