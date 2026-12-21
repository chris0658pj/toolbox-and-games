import { initPWA } from './pwa.js';
import {
  AB_TYPES,
  COMMON_UNITS,
  CONJUGATES,
  HOST_SPECIES,
  LOG_TYPE_META,
  STORAGE_ZONES,
  ZONE_MAP,
  formatQty,
  formatQuickStepsInput,
  getDefaultMinStock,
  getDefaultQuickSteps,
  getDefaultRestockStep,
  getStockLevel,
  getStockPercent,
  parseQuickSteps,
  roundQty,
} from './data.js';
import {
  getLangMeta,
  getSavedLang,
  saveLang,
  t,
  tAbType,
  tActor,
  tConjugate,
  tHost,
  tLogType,
  tText,
  tUnit,
  tZone,
} from './i18n.js';
import {
  buildInventoryCSV,
  buildLogsCSV,
  buildRestockSummaryText,
  buildShareSyncUrl,
  createAntibodyStore,
  parseCloudConfigFromHash,
} from './storage.js';

const initialHashCfg = parseCloudConfigFromHash(window.location.hash);
const store = createAntibodyStore(undefined, {
  skipSampleInit: Boolean(initialHashCfg),
});

const ui = {
  lang: getSavedLang(),
  pwaState: 'checking',
  pwaReady: false,
  isPreview: false,
  cloudLoading: Boolean(initialHashCfg || (store.cloud.isConfigured() && navigator.onLine)),
  mode: 'front', // 'front' | 'admin' | 'logs'
  lastMainMode: 'front',
  search: '',
  zone: 'ALL',
  abType: 'ALL',
  host: 'ALL',
  lowOnly: false,
  logItem: 'ALL',
  logSearch: '',
  activeCheckoutItemId: null,
  editingItemId: null,
  editingPrevQty: 0,
  quickStepsDirty: false,
  minStockDirty: false,
  undoLogId: null,
};

let undoTimer = null;
let infoTimer = null;

// DOM refs
const brandIcon = document.getElementById('brand-icon');
const themeColorMeta = document.getElementById('theme-color-meta');
const statusPill = document.getElementById('status-pill');
const statusText = document.getElementById('status-text');
const langSelect = document.getElementById('lang-select');
const langShort = document.getElementById('lang-short');
const logsBtn = document.getElementById('logs-btn');
const backupBtn = document.getElementById('backup-btn');
const alertTabBadge = document.getElementById('alert-tab-badge');
const appRoot = document.getElementById('ab-app');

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
const checkoutItemMeta = document.getElementById('checkout-item-meta');
const checkoutItemStock = document.getElementById('checkout-item-stock');
const checkoutAmount = document.getElementById('checkout-amount');
const checkoutActor = document.getElementById('checkout-actor');
const checkoutNote = document.getElementById('checkout-note');
const checkoutError = document.getElementById('checkout-error');

const itemDialog = document.getElementById('item-dialog');
const itemDialogTitle = document.getElementById('item-dialog-title');
const itemForm = document.getElementById('item-form');
const itemNameInput = document.getElementById('item-name');
const itemAbTypeSelect = document.getElementById('item-ab-type');
const itemHostSelect = document.getElementById('item-host');
const itemVendorInput = document.getElementById('item-vendor');
const itemCatalogInput = document.getElementById('item-catalog');
const itemLotInput = document.getElementById('item-lot');
const itemMwInput = document.getElementById('item-mw');
const itemConjugateSelect = document.getElementById('item-conjugate');
const itemZoneSelect = document.getElementById('item-zone');
const itemAppsInput = document.getElementById('item-applications');
const itemLocationDetail = document.getElementById('item-location-detail');
const itemQtyLabel = document.getElementById('item-qty-label');
const itemQtyInput = document.getElementById('item-qty');
const itemUnitSelect = document.getElementById('item-unit');
const itemActorSelect = document.getElementById('item-actor');
const itemMinInput = document.getElementById('item-min');
const itemQuickStepsInput = document.getElementById('item-quick-steps');
const itemNoteInput = document.getElementById('item-note');
const itemError = document.getElementById('item-error');

const backupDialog = document.getElementById('backup-dialog');
const syncStatusCard = document.getElementById('sync-status-card');
const syncStatusHeading = document.getElementById('sync-status-heading');
const syncStatusDesc = document.getElementById('sync-status-desc');
const cloudConnectForm = document.getElementById('cloud-connect-form');
const cloudUrlInput = document.getElementById('cloud-url');
const cloudKeyInput = document.getElementById('cloud-key');
const cloudConnectBtn = document.getElementById('cloud-connect-btn');
const cloudConnectedActions = document.getElementById('cloud-connected-actions');
const cloudSyncNowBtn = document.getElementById('cloud-sync-now-btn');
const cloudCopyShareBtn = document.getElementById('cloud-copy-share-btn');
const cloudDisconnectBtn = document.getElementById('cloud-disconnect-btn');
const cloudSafetyNote = document.getElementById('cloud-safety-note');
const localDangerActions = document.getElementById('local-danger-actions');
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
  const sync = store.cloud.getSyncStatus();
  if (store.cloud.isConfigured()) {
    statusPill.dataset.state = sync.state;
    statusPill.title = L('tapToSync');
    if (sync.state === 'syncing') {
      statusText.textContent = L('cloudSyncing');
    } else if (sync.state === 'synced') {
      statusText.textContent = `🔄 ${L('cloudSynced')}`;
    } else if (sync.state === 'pending') {
      statusText.textContent = L('cloudPending', { count: sync.pendingCount });
    } else {
      statusText.textContent = L('cloudError');
    }
    return;
  }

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

function updateCloudModalUI() {
  const connected = store.cloud.isConfigured();
  const sync = store.cloud.getSyncStatus();
  const cfg = store.cloud.getConfig();

  syncStatusCard.classList.toggle('is-cloud', connected);
  cloudConnectForm.hidden = connected;
  cloudConnectedActions.hidden = !connected;
  cloudSafetyNote.hidden = !connected;
  localDangerActions.hidden = connected;

  if (connected) {
    syncStatusHeading.textContent = L('cloudConnectedBadge');
    const timeStr = sync.lastSyncedAt ? formatDateTime(sync.lastSyncedAt) : '—';
    syncStatusDesc.textContent = L('cloudConnectedDesc', {
      time: timeStr,
      pending: sync.pendingCount,
    });
    if (cfg) {
      cloudUrlInput.value = cfg.endpoint;
      cloudKeyInput.value = cfg.key;
    }
  } else {
    syncStatusHeading.textContent = L('syncTitle');
    syncStatusDesc.textContent = L('syncDesc');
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

function populateSelectWithOptions(selectEl, values, labelFn, fallbackVal) {
  const prev = selectEl.value;
  selectEl.textContent = '';
  for (const val of values) {
    const opt = document.createElement('option');
    opt.value = val;
    opt.textContent = labelFn(val);
    selectEl.append(opt);
  }
  if (prev && values.includes(prev)) {
    selectEl.value = prev;
  } else if (prev && !values.includes(prev)) {
    const customOpt = document.createElement('option');
    customOpt.value = prev;
    customOpt.textContent = labelFn(prev);
    selectEl.append(customOpt);
    selectEl.value = prev;
  } else if (fallbackVal && values.includes(fallbackVal)) {
    selectEl.value = fallbackVal;
  }
}

function populateFormOptions() {
  populateSelectWithOptions(itemAbTypeSelect, AB_TYPES, (v) => tAbType(ui.lang, v), '一抗');
  populateSelectWithOptions(itemHostSelect, HOST_SPECIES, (v) => tHost(ui.lang, v), 'Rabbit');
  populateSelectWithOptions(itemConjugateSelect, CONJUGATES, (v) => tConjugate(ui.lang, v), '無標記');
  populateSelectWithOptions(
    itemZoneSelect,
    STORAGE_ZONES.map((z) => z.value),
    (v) => tZone(ui.lang, v),
    '-20°C'
  );
  populateSelectWithOptions(itemUnitSelect, COMMON_UNITS, (v) => tUnit(ui.lang, v), 'µL');
}

function applyStaticTranslations() {
  const langMeta = getLangMeta(ui.lang);
  document.documentElement.lang = langMeta.htmlLang;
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

  brandIcon.alt = L('appTitle');
  brandIcon.title = L('appTitle');
  langSelect.value = langMeta.code;
  langShort.textContent = langMeta.short;
  logsBtn.textContent = L('logsBtn');
  logsBtn.setAttribute('aria-label', L('logsBtnAria'));
  backupBtn.setAttribute('aria-label', L('backupBtnAria'));

  updateStatusPill();
  updateCloudModalUI();
  populateFormOptions();

  if (itemDialog.open) {
    itemDialogTitle.textContent = ui.editingItemId ? L('itemTitleEdit') : L('itemTitleAdd');
    itemQtyLabel.textContent = ui.editingItemId
      ? L('itemCurrentQtyLabel')
      : L('itemInitQtyLabel');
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
    return new Date(iso).toLocaleString(getLangMeta(ui.lang).locale, {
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
  front: { themeColor: '#6d28d9' },
  admin: { themeColor: '#1d4ed8' },
  logs: { themeColor: '#334155' },
};

function setMode(nextMode) {
  if (nextMode === 'front' || nextMode === 'admin') {
    ui.lastMainMode = nextMode;
  }
  ui.mode = nextMode;
  document.body.dataset.mode = nextMode;
  const meta = MODE_META[nextMode] || MODE_META.front;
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
    if (ui.zone !== 'ALL' && item.storageZone !== ui.zone) return false;
    if (ui.abType !== 'ALL' && item.abType !== ui.abType) return false;
    if (ui.host !== 'ALL' && item.host !== ui.host) return false;
    if (ui.lowOnly && getStockLevel(item) === 'ok') return false;
    if (q) {
      const hay = [
        item.name,
        item.abType,
        tAbType(ui.lang, item.abType),
        tAbType('en', item.abType),
        item.host,
        tHost(ui.lang, item.host),
        item.vendor,
        item.catalogNo,
        item.lotNo,
        item.applications,
        item.mw,
        item.conjugate,
        tConjugate(ui.lang, item.conjugate),
        item.storageZone,
        tZone(ui.lang, item.storageZone),
        item.storageDetail,
        tText(ui.lang, item.storageDetail),
        tText('en', item.storageDetail),
        item.note,
        tText(ui.lang, item.note),
        tText('en', item.note),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function getActiveHostOptions(items) {
  const seen = new Set();
  const hosts = [];
  for (const h of HOST_SPECIES) {
    if (items.some((it) => it.host === h) && !seen.has(h)) {
      seen.add(h);
      hosts.push(h);
    }
  }
  for (const it of items) {
    if (it.host && !seen.has(it.host)) {
      seen.add(it.host);
      hosts.push(it.host);
    }
  }
  return hosts;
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
        log.actor,
        tActor(ui.lang, log.actor),
        tActor('en', log.actor),
        log.note,
        tText(ui.lang, log.note),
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

  // Antibody Type chips
  const typeGroup = el('div', 'filter-group');
  typeGroup.append(el('span', 'filter-tag-label', L('typeLabel')));
  const typeStrip = el('div', 'chip-strip');
  const allTypeChip = el('button', `chip${ui.abType === 'ALL' ? ' is-active' : ''}`, L('all'));
  allTypeChip.type = 'button';
  allTypeChip.addEventListener('click', () => {
    ui.abType = 'ALL';
    render();
  });
  typeStrip.append(allTypeChip);
  for (const abType of AB_TYPES) {
    const chip = el(
      'button',
      `chip${ui.abType === abType ? ' is-active' : ''}`,
      tAbType(ui.lang, abType)
    );
    chip.type = 'button';
    chip.addEventListener('click', () => {
      ui.abType = abType;
      render();
    });
    typeStrip.append(chip);
  }
  typeGroup.append(typeStrip);
  panel.append(typeGroup);

  // Host chips (only show species actually present when there are items)
  const hosts = getActiveHostOptions(state.items);
  if (hosts.length > 0) {
    if (ui.host !== 'ALL' && !hosts.includes(ui.host)) {
      ui.host = 'ALL';
    }
    const hostGroup = el('div', 'filter-group');
    hostGroup.append(el('span', 'filter-tag-label', L('hostLabel')));
    const hostStrip = el('div', 'chip-strip');
    const allHostChip = el('button', `chip${ui.host === 'ALL' ? ' is-active' : ''}`, L('all'));
    allHostChip.type = 'button';
    allHostChip.addEventListener('click', () => {
      ui.host = 'ALL';
      render();
    });
    hostStrip.append(allHostChip);
    for (const h of hosts) {
      const chip = el(
        'button',
        `chip${ui.host === h ? ' is-active' : ''}`,
        tHost(ui.lang, h)
      );
      chip.type = 'button';
      chip.addEventListener('click', () => {
        ui.host = h;
        render();
      });
      hostStrip.append(chip);
    }
    hostGroup.append(hostStrip);
    panel.append(hostGroup);
  }

  return panel;
}

function requireActiveActor() {
  if (store.getState().activeActor) return true;
  showInfoToast(L('selectUserPrompt'), 2400);
  const anchor = document.getElementById('actor-selector-anchor');
  if (anchor) {
    anchor.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    anchor.classList.remove('is-attention');
    void anchor.offsetWidth;
    anchor.classList.add('is-attention');
  }
  return false;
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
  if (!state.activeActor || !state.actors.includes(state.activeActor)) {
    const promptOpt = document.createElement('option');
    promptOpt.value = '';
    promptOpt.textContent = L('selectUserPrompt');
    promptOpt.disabled = true;
    promptOpt.selected = true;
    selectEl.append(promptOpt);
  }
  for (const name of state.actors) {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = tActor(ui.lang, name);
    selectEl.append(opt);
  }
  if (state.activeActor && state.actors.includes(state.activeActor)) {
    selectEl.value = state.activeActor;
  }
}

function buildFrontActorBar(state) {
  const wrap = el('section');
  const needsActor = !state.activeActor;
  const bar = el('div', `actor-bar${needsActor ? ' needs-actor' : ''}`);
  bar.id = 'actor-selector-anchor';
  bar.append(el('span', 'actor-label', L('frontUserLabel')));
  if (needsActor && state.actors.length > 0) {
    bar.append(el('span', 'actor-required-tag', L('selectUserBadge')));
  }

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
  const needsActor = !state.activeActor;
  const card = el('section', `admin-actors-card${needsActor ? ' needs-actor' : ''}`);
  card.id = 'actor-selector-anchor';
  const head = el('div', 'admin-actors-head');
  const titleGroup = el('div', 'item-meta');
  titleGroup.style.marginTop = '0';
  titleGroup.append(el('span', 'admin-actors-title', L('adminActorsTitle')));
  if (needsActor && state.actors.length > 0) {
    titleGroup.append(el('span', 'actor-required-tag', L('selectUserBadge')));
  }
  head.append(titleGroup, el('span', 'form-hint', L('actorCount', { count: state.actors.length })));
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

function getConjugateClass(conj) {
  if (conj === 'HRP' || conj === 'AP' || conj === 'Biotin') return 'is-enzyme';
  if (['AF488', 'AF555', 'AF594', 'AF647', 'FITC', 'PE', 'APC', 'Cy3', 'Cy5'].includes(conj)) {
    return 'is-fluor';
  }
  return '';
}

function buildItemCardHeader(item) {
  const level = getStockLevel(item);
  const top = el('div', 'item-top');
  const titleWrap = el('div', 'item-title-wrap');
  titleWrap.append(el('h3', 'item-name', item.name));

  const meta = el('div', 'item-meta');
  const typeClass =
    item.abType === '二抗' ? ' is-secondary' : item.abType === '同型對照' ? ' is-control' : '';
  meta.append(el('span', `badge badge-abtype${typeClass}`, tAbType(ui.lang, item.abType)));
  meta.append(el('span', 'badge badge-host', tHost(ui.lang, item.host)));

  if (item.conjugate && item.conjugate !== '無標記') {
    meta.append(
      el('span', `badge badge-conj ${getConjugateClass(item.conjugate)}`, tConjugate(ui.lang, item.conjugate))
    );
  }
  if (item.mw) {
    meta.append(el('span', 'badge badge-mw', item.mw));
  }

  const zoneMeta = ZONE_MAP[item.storageZone] || { className: 'zone-other' };
  meta.append(el('span', `badge ${zoneMeta.className}`, tZone(ui.lang, item.storageZone)));
  if (item.storageDetail) {
    meta.append(el('span', 'badge badge-detail', tText(ui.lang, item.storageDetail)));
  }
  titleWrap.append(meta);

  const sText =
    level === 'empty' ? L('statusEmpty') : level === 'low' ? L('statusLow') : L('statusOk');
  const pill = el('span', `stock-pill level-${level}`, `● ${sText}`);

  top.append(titleWrap, pill);
  return { top, level };
}

function buildAntibodySpecs(item) {
  const vendorCat = [item.vendor, item.catalogNo].filter(Boolean).join(' ');
  const hasAny = Boolean(vendorCat || item.lotNo || item.applications);
  if (!hasAny) return null;

  const box = el('div', 'ab-specs');
  if (vendorCat || item.lotNo) {
    const row = el('div', 'ab-spec-row');
    if (vendorCat) {
      const span = el('span');
      span.append(el('span', 'ab-spec-label', `${L('specVendorLabel')}: `), document.createTextNode(vendorCat));
      row.append(span);
    }
    if (item.lotNo) {
      const span = el('span');
      span.append(el('span', 'ab-spec-label', `${L('specLotLabel')}: `), document.createTextNode(item.lotNo));
      row.append(span);
    }
    box.append(row);
  }
  if (item.applications) {
    const row = el('div', 'ab-spec-row');
    row.append(el('span', 'ab-spec-label', `${L('specAppLabel')}: `), document.createTextNode(item.applications));
    box.append(row);
  }
  return box;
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

function handleQuickDeduct(item, stepAmount) {
  if (!requireActiveActor()) return;
  const unitDisplay = tUnit(ui.lang, item.unit);
  const res = store.useItem(item.id, stepAmount);
  if (!res.ok) {
    showInfoToast(errMsg(res));
    return;
  }
  const deltaAbs = formatQty(Math.abs(res.actualDelta));
  showUndoToast(
    L('usedUndoToast', {
      name: item.name,
      delta: deltaAbs,
      unit: unitDisplay,
      left: formatQty(res.item.quantity),
    }),
    res.log.id
  );
}

function buildFrontCard(item) {
  const { top, level } = buildItemCardHeader(item);
  const unitDisplay = tUnit(ui.lang, item.unit);
  const card = el('article', `item-card level-${level}`);
  card.append(top);

  const specs = buildAntibodySpecs(item);
  if (specs) card.append(specs);

  card.append(buildStockMeter(item, level));

  if (item.note) {
    card.append(el('p', 'item-note', tText(ui.lang, item.note)));
  }

  const locked = !store.getState().activeActor;

  if (item.quantity <= 0) {
    const emptyActions = el('div', 'card-actions-empty');
    const outBtn = el('button', 'btn btn-primary', L('outOfStockBtn'));
    outBtn.type = 'button';
    outBtn.disabled = true;
    const customBtn = el('button', 'btn btn-soft', L('customBtn'));
    customBtn.type = 'button';
    customBtn.disabled = true;
    emptyActions.append(outBtn, customBtn);
    card.append(emptyActions);
    return card;
  }

  const actions = el('div', 'card-actions-multi');
  const stepGroup = el('div', 'quick-step-group');
  const steps = parseQuickSteps(item.quickSteps, item.unit);

  for (const step of steps) {
    const btn = el(
      'button',
      `btn btn-primary btn-quick-step${locked ? ' is-locked' : ''}`,
      L('quickDeductBtn', { step: formatQty(step), unit: unitDisplay })
    );
    btn.type = 'button';
    if (locked) btn.setAttribute('aria-disabled', 'true');
    btn.addEventListener('click', () => handleQuickDeduct(item, step));
    stepGroup.append(btn);
  }

  const customBtn = el(
    'button',
    `btn btn-soft btn-custom-full${locked ? ' is-locked' : ''}`,
    L('customBtn')
  );
  customBtn.type = 'button';
  if (locked) customBtn.setAttribute('aria-disabled', 'true');
  customBtn.addEventListener('click', () => {
    if (!requireActiveActor()) return;
    openCheckoutModal(item);
  });

  actions.append(stepGroup, customBtn);
  card.append(actions);
  return card;
}

function buildAdminCard(item) {
  const { top, level } = buildItemCardHeader(item);
  const unitDisplay = tUnit(ui.lang, item.unit);
  const restockStep = getDefaultRestockStep(item.unit);
  const card = el('article', `item-card level-${level}`);
  card.append(top);

  const specs = buildAntibodySpecs(item);
  if (specs) card.append(specs);

  card.append(buildStockMeter(item, level));

  if (item.note) {
    card.append(el('p', 'item-note', tText(ui.lang, item.note)));
  }

  const actions = el('div', 'admin-actions-row');
  const locked = !store.getState().activeActor;
  const plusBtn = el(
    'button',
    `btn btn-admin${locked ? ' is-locked' : ''}`,
    `+${formatQty(restockStep)} ${unitDisplay}`
  );
  plusBtn.type = 'button';
  if (locked) plusBtn.setAttribute('aria-disabled', 'true');
  plusBtn.addEventListener('click', () => {
    if (!requireActiveActor()) return;
    const res = store.restockItem(item.id, restockStep, {
      actor: store.getState().activeActor,
      note: '後台快速補充',
    });
    if (!res.ok) {
      showInfoToast(errMsg(res));
      return;
    }
    showUndoToast(
      L('restockedToast', {
        name: item.name,
        delta: formatQty(restockStep),
        unit: unitDisplay,
      }),
      res.log.id
    );
  });

  const editBtn = el('button', `btn btn-soft${locked ? ' is-locked' : ''}`, L('editBtn'));
  editBtn.type = 'button';
  if (locked) editBtn.setAttribute('aria-disabled', 'true');
  editBtn.addEventListener('click', () => {
    if (!requireActiveActor()) return;
    openItemModal(item);
  });

  const delBtn = el('button', `btn btn-danger-outline${locked ? ' is-locked' : ''}`, L('deleteBtn'));
  delBtn.type = 'button';
  if (locked) delBtn.setAttribute('aria-disabled', 'true');
  delBtn.addEventListener('click', async () => {
    if (!requireActiveActor()) return;
    const ok = await askConfirm({
      title: L('confirmDeleteTitle'),
      message: L('confirmDeleteMsg', { name: item.name }),
      confirmText: L('confirmDeleteBtn'),
      danger: true,
    });
    if (!ok) return;
    const res = store.deleteItem(item.id);
    if (res.ok) showInfoToast(L('itemDeletedToast', { name: item.name }));
  });

  actions.append(plusBtn, editBtn, delBtn);
  card.append(actions);

  const footer = el('div', 'admin-meta-footer');
  footer.append(
    el('span', '', L('quickStepsMeta', { steps: formatQuickStepsInput(item.quickSteps, item.unit), unit: unitDisplay })),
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
      ui.zone = 'ALL';
      ui.abType = 'ALL';
      ui.host = 'ALL';
      ui.lowOnly = false;
      render();
    });
    empty.append(resetBtn);
    container.append(empty);
    return;
  }

  const grid = el('div', 'item-grid');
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
    downloadBlob(csv, `antibody-tracker-${formatDateStamp()}.csv`, 'text/csv;charset=utf-8;');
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
    head.append(el('span', 'log-item', log.itemName));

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

  if (ui.cloudLoading) {
    const loader = el('section', 'loading-state');
    loader.append(el('div', 'loading-spinner'), el('p', '', L('cloudLoadingText')));
    appRoot.append(loader);
    return;
  }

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

  // Logs view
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
    downloadBlob(csv, `antibody-tracker-logs-${formatDateStamp()}.csv`, 'text/csv;charset=utf-8;');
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
  const metaParts = [
    tHost(ui.lang, item.host),
    [item.vendor, item.catalogNo].filter(Boolean).join(' '),
    item.applications,
  ].filter(Boolean);
  checkoutItemMeta.textContent = metaParts.join(' · ');
  checkoutItemStock.textContent = L('currentStock', {
    qty: formatQty(item.quantity),
    unit: tUnit(ui.lang, item.unit),
  });
  const defaultSteps = parseQuickSteps(item.quickSteps, item.unit);
  checkoutAmount.value = String(defaultSteps[0] || 1);
  populateRequiredActorSelect(checkoutActor, state);
  checkoutNote.value = '';
  checkoutError.hidden = true;
  openDialog(checkoutDialog);
}

function openItemModal(item) {
  const state = store.getState();
  ui.editingItemId = item ? item.id : null;
  ui.editingPrevQty = item ? roundQty(item.quantity) : 0;
  ui.quickStepsDirty = Boolean(item);
  ui.minStockDirty = Boolean(item);
  itemError.hidden = true;
  populateRequiredActorSelect(itemActorSelect, state);

  if (item) {
    itemDialogTitle.textContent = L('itemTitleEdit');
    itemQtyLabel.textContent = L('itemCurrentQtyLabel');
    itemNameInput.value = item.name;
    itemAbTypeSelect.value = AB_TYPES.includes(item.abType) ? item.abType : '其他';
    itemHostSelect.value = HOST_SPECIES.includes(item.host) ? item.host : '其他';
    itemVendorInput.value = item.vendor || '';
    itemCatalogInput.value = item.catalogNo || '';
    itemLotInput.value = item.lotNo || '';
    itemMwInput.value = item.mw || '';
    itemConjugateSelect.value = CONJUGATES.includes(item.conjugate) ? item.conjugate : '其他';
    itemZoneSelect.value = STORAGE_ZONES.some((z) => z.value === item.storageZone)
      ? item.storageZone
      : '其他';
    itemAppsInput.value = item.applications || '';
    itemLocationDetail.value = item.storageDetail || '';
    itemQtyInput.value = String(item.quantity);
    if (!COMMON_UNITS.includes(item.unit)) {
      const legacyOpt = document.createElement('option');
      legacyOpt.value = item.unit;
      legacyOpt.textContent = item.unit;
      itemUnitSelect.append(legacyOpt);
    }
    itemUnitSelect.value = item.unit;
    itemMinInput.value = String(item.minStock);
    itemQuickStepsInput.value = formatQuickStepsInput(item.quickSteps, item.unit);
    itemNoteInput.value = item.note || '';
  } else {
    itemDialogTitle.textContent = L('itemTitleAdd');
    itemQtyLabel.textContent = L('itemInitQtyLabel');
    itemNameInput.value = '';
    itemAbTypeSelect.value = '一抗';
    itemHostSelect.value = 'Rabbit';
    itemVendorInput.value = '';
    itemCatalogInput.value = '';
    itemLotInput.value = '';
    itemMwInput.value = '';
    itemConjugateSelect.value = '無標記';
    itemZoneSelect.value = '-20°C';
    itemAppsInput.value = '';
    itemLocationDetail.value = '';
    itemQtyInput.value = '100';
    itemUnitSelect.value = 'µL';
    itemMinInput.value = String(getDefaultMinStock('µL'));
    itemQuickStepsInput.value = getDefaultQuickSteps('µL').join(', ');
    itemNoteInput.value = '';
  }

  openDialog(itemDialog);
}

// Event bindings
document.querySelectorAll('[data-mode-tab]').forEach((btn) => {
  btn.addEventListener('click', () => setMode(btn.dataset.modeTab));
});

langSelect.addEventListener('change', () => {
  ui.lang = langSelect.value;
  saveLang(ui.lang);
  applyStaticTranslations();
  render();
});

logsBtn.addEventListener('click', () => {
  setMode(ui.mode === 'logs' ? ui.lastMainMode : 'logs');
});

itemQuickStepsInput.addEventListener('input', () => {
  ui.quickStepsDirty = true;
});

itemMinInput.addEventListener('input', () => {
  ui.minStockDirty = true;
});

itemUnitSelect.addEventListener('change', () => {
  if (ui.editingItemId) return;
  const u = itemUnitSelect.value;
  if (!ui.quickStepsDirty) {
    itemQuickStepsInput.value = getDefaultQuickSteps(u).join(', ');
  }
  if (!ui.minStockDirty) {
    itemMinInput.value = String(getDefaultMinStock(u));
  }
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
  });
});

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
      name: res.item.name,
      delta: formatQty(Math.abs(res.actualDelta)),
      unit: tUnit(ui.lang, res.item.unit),
    }),
    res.log.id
  );
});

itemForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const nextQty = Math.max(0, roundQty(itemQtyInput.value));
  const actorVal = itemActorSelect.value.trim();
  const unitVal = itemUnitSelect.value || 'µL';
  const payload = {
    name: itemNameInput.value.trim(),
    abType: itemAbTypeSelect.value,
    host: itemHostSelect.value,
    vendor: itemVendorInput.value.trim(),
    catalogNo: itemCatalogInput.value.trim(),
    lotNo: itemLotInput.value.trim(),
    mw: itemMwInput.value.trim(),
    conjugate: itemConjugateSelect.value,
    storageZone: itemZoneSelect.value,
    applications: itemAppsInput.value.trim(),
    storageDetail: itemLocationDetail.value.trim(),
    unit: unitVal,
    minStock: roundQty(itemMinInput.value),
    quickSteps: formatQuickStepsInput(itemQuickStepsInput.value, unitVal),
    note: itemNoteInput.value.trim(),
  };

  if (!payload.name) {
    itemError.textContent = L('errMissingName');
    itemError.hidden = false;
    return;
  }

  let res;
  if (ui.editingItemId) {
    const qtyChanged = nextQty !== ui.editingPrevQty;
    if (qtyChanged && !actorVal) {
      itemError.textContent = L('adjustActorError');
      itemError.hidden = false;
      return;
    }
    res = store.updateItem(ui.editingItemId, payload);
    if (!res.ok) {
      itemError.textContent = errMsg(res);
      itemError.hidden = false;
      return;
    }
    if (qtyChanged) {
      store.setActiveActor(actorVal);
      const qRes =
        nextQty > ui.editingPrevQty
          ? store.restockItem(ui.editingItemId, roundQty(nextQty - ui.editingPrevQty), {
              actor: actorVal,
              note: '',
            })
          : store.adjustItemQuantity(ui.editingItemId, nextQty, {
              actor: actorVal,
              note: '',
            });
      if (!qRes.ok) {
        itemError.textContent = errMsg(qRes);
        itemError.hidden = false;
        return;
      }
    }
  } else {
    payload.quantity = nextQty;
    if (actorVal) store.setActiveActor(actorVal);
    res = store.addItem(payload, { actor: actorVal });
    if (!res.ok) {
      itemError.textContent = errMsg(res);
      itemError.hidden = false;
      return;
    }
  }

  closeDialog(itemDialog);
  showInfoToast(
    ui.editingItemId
      ? L('itemUpdatedToast', { name: payload.name })
      : L('itemAddedToast', { name: payload.name })
  );
});

statusPill.addEventListener('click', async () => {
  if (!store.cloud.isConfigured()) {
    backupFeedback.textContent = '';
    updateCloudModalUI();
    openDialog(backupDialog);
    return;
  }
  const res = await store.cloud.syncNow();
  if (res.ok && !res.skipped) {
    showInfoToast(L('cloudSyncedOk'));
  } else if (!res.ok && !res.offline) {
    showInfoToast(L('cloudErrorPrefix', { msg: res.error || '' }));
  }
});

backupBtn.addEventListener('click', () => {
  backupFeedback.textContent = '';
  updateCloudModalUI();
  openDialog(backupDialog);
});

cloudConnectForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  backupFeedback.textContent = '';
  cloudConnectBtn.disabled = true;
  try {
    const res = await store.cloud.connect({
      endpoint: cloudUrlInput.value,
      key: cloudKeyInput.value,
    });
    if (!res.ok) {
      backupFeedback.textContent = res.errorKey
        ? L(res.errorKey)
        : L('cloudErrorPrefix', { msg: res.error || '' });
      return;
    }
    updateCloudModalUI();
    backupFeedback.textContent = L('cloudConnectedOk');
  } finally {
    cloudConnectBtn.disabled = false;
  }
});

cloudSyncNowBtn.addEventListener('click', async () => {
  backupFeedback.textContent = '';
  cloudSyncNowBtn.disabled = true;
  try {
    const res = await store.cloud.syncNow();
    backupFeedback.textContent = res.ok
      ? L('cloudSyncedOk')
      : L('cloudErrorPrefix', { msg: res.error || '' });
  } finally {
    cloudSyncNowBtn.disabled = false;
    updateCloudModalUI();
  }
});

cloudCopyShareBtn.addEventListener('click', async () => {
  const cfg = store.cloud.getConfig();
  if (!cfg) return;
  const shareUrl = buildShareSyncUrl(window.location.href, cfg);
  const ok = await copyText(shareUrl);
  backupFeedback.textContent = ok ? L('cloudShareCopied') : L('cloudShareCopyFail');
});

cloudDisconnectBtn.addEventListener('click', async () => {
  const ok = await askConfirm({
    title: L('cloudDisconnectConfirmTitle'),
    message: L('cloudDisconnectConfirmMsg'),
    confirmText: L('cloudDisconnectConfirmBtn'),
    danger: false,
  });
  if (!ok) return;
  store.cloud.disconnect();
  updateCloudModalUI();
  backupFeedback.textContent = L('cloudDisconnectedOk');
});

exportJsonBtn.addEventListener('click', () => {
  const payload = JSON.stringify(store.exportBackupJSON(), null, 2);
  downloadBlob(
    payload,
    `antibody-tracker-backup-${formatDateStamp()}.json`,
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
for (const dlg of [checkoutDialog, itemDialog, backupDialog]) {
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) closeDialog(dlg);
  });
}

// Init
function isAnyDialogOpen() {
  return [checkoutDialog, itemDialog, backupDialog, confirmDialog].some((d) => d.open);
}

applyStaticTranslations();
store.subscribe(() => render());
store.cloud.onSyncStatusChange(() => {
  updateStatusPill();
  if (backupDialog.open) updateCloudModalUI();
});
setMode('front');

// Auto-join cloud sync when opening a member share link (#sync=...)
if (initialHashCfg) {
  store.cloud.connect(initialHashCfg).then((res) => {
    ui.cloudLoading = false;
    render();
    if (res.ok) {
      showInfoToast(L('cloudAutoJoined'), 3500);
    } else if (res.error) {
      showInfoToast(L('cloudErrorPrefix', { msg: res.error }), 4000);
    }
  });
} else if (store.cloud.isConfigured() && navigator.onLine) {
  store.cloud.syncNow().then(() => {
    ui.cloudLoading = false;
    render();
  });
} else {
  ui.cloudLoading = false;
}

// Background polling for near real-time multi-device sync (every 15s while visible)
setInterval(() => {
  if (
    store.cloud.isConfigured() &&
    document.visibilityState === 'visible' &&
    navigator.onLine &&
    !isAnyDialogOpen()
  ) {
    store.cloud.syncNow();
  }
}, 15000);

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && store.cloud.isConfigured() && navigator.onLine) {
    store.cloud.syncNow();
  }
});

window.addEventListener('online', () => {
  if (store.cloud.isConfigured()) {
    store.cloud.syncNow();
  }
});
