import { initPWA } from './pwa.js';
import { renderQRToCanvas } from './qrcode.js';
import {
  AB_STORAGE_ZONES,
  AB_TYPES,
  AB_UNITS,
  CATEGORIES,
  COMMON_UNITS,
  CONJUGATES,
  HOST_SPECIES,
  LOG_TYPE_META,
  STORAGE_ZONES,
  ZONE_MAP,
  formatAbQuickStepsInput,
  formatQty,
  getDefaultAbMinStock,
  getDefaultAbRestockStep,
  getStockLevel,
  getStockPercent,
  parseAbQuickSteps,
  roundQty,
} from './data.js';
import {
  getLangMeta,
  getSavedLang,
  saveLang,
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
import {
  buildAntibodiesCSV,
  buildAntibodyRestockSummaryText,
  buildExcelWorkbookBytes,
  buildInventoryCSV,
  buildLogsCSV,
  buildRestockSummaryText,
  buildShareSyncUrl,
  createInventoryStore,
  parseCloudConfigFromHash,
} from './storage.js';

const initialHashCfg = parseCloudConfigFromHash(window.location.hash);
const store = createInventoryStore(undefined, {
  skipSampleInit: Boolean(initialHashCfg),
});

const ui = {
  lang: getSavedLang(),
  pwaState: 'checking',
  pwaReady: false,
  isPreview: false,
  cloudLoading: Boolean(initialHashCfg || (store.cloud.isConfigured() && navigator.onLine)),
  section: 'inventory', // 'inventory' | 'antibody'
  mode: 'front', // 'front' | 'admin' | 'logs'
  lastMainMode: 'front',
  // Supplies filters
  search: '',
  category: 'ALL',
  zone: 'ALL',
  lowOnly: false,
  // Antibody filters
  abSearch: '',
  abType: 'ALL',
  abHost: 'ALL',
  abZone: 'ALL',
  abLowOnly: false,
  // Logs filters
  logScope: 'inventory', // 'inventory' | 'antibody'
  logItem: 'ALL',
  logSearch: '',
  // Modals & undo
  activeCheckoutItemId: null,
  activeCheckoutScope: 'inventory',
  editingItemId: null,
  editingPrevQty: 0,
  editingAbId: null,
  editingAbPrevQty: 0,
  undoLogId: null,
  undoScope: 'inventory',
  storageUnlocked: false,
  actorsDeleteUnlocked: false,
  showActorUnlockForm: false,
};

let undoTimer = null;
let infoTimer = null;

// DOM refs
const invSectionTab = document.getElementById('section-tab-inventory');
const abSectionTab = document.getElementById('section-tab-antibody');
const themeColorMeta = document.getElementById('theme-color-meta');
const statusPill = document.getElementById('status-pill');
const statusText = document.getElementById('status-text');
const langSelect = document.getElementById('lang-select');
const langShort = document.getElementById('lang-short');
const logsBtn = document.getElementById('logs-btn');
const backupBtn = document.getElementById('backup-btn');
const invAlertBadge = document.getElementById('inv-alert-badge');
const abAlertBadge = document.getElementById('ab-alert-badge');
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
const itemCategorySelect = document.getElementById('item-category');
const itemZoneSelect = document.getElementById('item-zone');
const itemLocationDetail = document.getElementById('item-location-detail');
const itemQtyLabel = document.getElementById('item-qty-label');
const itemQtyInput = document.getElementById('item-qty');
const itemUnitSelect = document.getElementById('item-unit');
const itemActorSelect = document.getElementById('item-actor');
const itemMinInput = document.getElementById('item-min');
const itemStepInput = document.getElementById('item-step');
const itemNoteInput = document.getElementById('item-note');
const itemError = document.getElementById('item-error');

const abDialog = document.getElementById('ab-dialog');
const abDialogTitle = document.getElementById('ab-dialog-title');
const abForm = document.getElementById('ab-form');
const abNameInput = document.getElementById('ab-name');
const abTypeSelect = document.getElementById('ab-type');
const abHostSelect = document.getElementById('ab-host');
const abVendorInput = document.getElementById('ab-vendor');
const abCatalogInput = document.getElementById('ab-catalog');
const abLotInput = document.getElementById('ab-lot');
const abMwInput = document.getElementById('ab-mw');
const abConjugateSelect = document.getElementById('ab-conjugate');
const abZoneSelect = document.getElementById('ab-zone');
const abAppsInput = document.getElementById('ab-applications');
const abLocationDetail = document.getElementById('ab-location-detail');
const abQtyLabel = document.getElementById('ab-qty-label');
const abQtyInput = document.getElementById('ab-qty');
const abUnitSelect = document.getElementById('ab-unit');
const abActorSelect = document.getElementById('ab-actor');
const abMinInput = document.getElementById('ab-min');
const abNoteInput = document.getElementById('ab-note');
const abError = document.getElementById('ab-error');

const backupDialog = document.getElementById('backup-dialog');
const storageUnlockForm = document.getElementById('storage-unlock-form');
const storageUnlockInput = document.getElementById('storage-unlock-input');
const storageAdvancedPanel = document.getElementById('storage-advanced-panel');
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
const cloudQrBtn = document.getElementById('cloud-qr-btn');
const cloudQrPanel = document.getElementById('cloud-qr-panel');
const cloudQrCanvas = document.getElementById('cloud-qr-canvas');
const cloudQrDownloadBtn = document.getElementById('cloud-qr-download-btn');
const cloudDisconnectBtn = document.getElementById('cloud-disconnect-btn');
const cloudSafetyNote = document.getElementById('cloud-safety-note');
const localDangerActions = document.getElementById('local-danger-actions');
const exportXlsxBtn = document.getElementById('export-xlsx-btn');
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
  const showAdvanced = !connected || ui.storageUnlocked;

  cloudCopyShareBtn.hidden = !connected;
  cloudQrBtn.hidden = !connected;
  if (!connected) cloudQrPanel.hidden = true;
  storageUnlockForm.hidden = !(connected && !ui.storageUnlocked);
  storageAdvancedPanel.hidden = !showAdvanced;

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
  populateSelectWithOptions(itemCategorySelect, CATEGORIES, (v) => tCategory(ui.lang, v), CATEGORIES[0]);
  populateSelectWithOptions(
    itemZoneSelect,
    STORAGE_ZONES.map((z) => z.value),
    (v) => tZone(ui.lang, v),
    '室溫'
  );
  populateSelectWithOptions(itemUnitSelect, COMMON_UNITS, (v) => tUnit(ui.lang, v), '盒');

  // Antibody form selects
  populateSelectWithOptions(abTypeSelect, AB_TYPES, (v) => tAbType(ui.lang, v), '一抗');
  populateSelectWithOptions(abHostSelect, HOST_SPECIES, (v) => tHost(ui.lang, v), 'Rabbit');
  populateSelectWithOptions(abConjugateSelect, CONJUGATES, (v) => tConjugate(ui.lang, v), '無標記');
  populateSelectWithOptions(
    abZoneSelect,
    AB_STORAGE_ZONES.map((z) => z.value),
    (v) => tZone(ui.lang, v),
    '-20°C'
  );
  populateSelectWithOptions(abUnitSelect, AB_UNITS, (v) => tUnit(ui.lang, v), 'µL');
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

  invSectionTab.title = L('sectionInventory');
  invSectionTab.setAttribute('aria-label', L('sectionInventory'));
  abSectionTab.title = L('sectionAntibody');
  abSectionTab.setAttribute('aria-label', L('sectionAntibody'));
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
  if (abDialog.open) {
    abDialogTitle.textContent = ui.editingAbId ? L('abTitleEdit') : L('abTitleAdd');
    abQtyLabel.textContent = ui.editingAbId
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

function showUndoToast(message, logId, scope = 'inventory') {
  clearTimeout(undoTimer);
  ui.undoLogId = logId;
  ui.undoScope = scope;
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

// Section & Mode switching
function updateThemeColor() {
  let color = '#0f766e';
  if (ui.mode === 'logs') color = '#334155';
  else if (ui.mode === 'admin') color = '#4338ca';
  else if (ui.section === 'antibody') color = '#6d28d9';
  themeColorMeta.setAttribute('content', color);
}

function setSection(nextSection) {
  ui.section = nextSection === 'antibody' ? 'antibody' : 'inventory';
  document.body.dataset.section = ui.section;
  document.querySelectorAll('[data-section-tab]').forEach((btn) => {
    const active = btn.dataset.sectionTab === ui.section;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  if (ui.mode === 'logs') {
    ui.logScope = ui.section;
    ui.logItem = 'ALL';
  }
  updateThemeColor();
  render();
}

function setMode(nextMode) {
  if (nextMode !== 'admin') {
    ui.actorsDeleteUnlocked = false;
    ui.showActorUnlockForm = false;
  }
  if (nextMode === 'front' || nextMode === 'admin') {
    ui.lastMainMode = nextMode;
  } else if (nextMode === 'logs') {
    ui.logScope = ui.section;
    ui.logItem = 'ALL';
  }
  ui.mode = nextMode;
  document.body.dataset.mode = nextMode;
  updateThemeColor();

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
    const normalizedCat = item.category === '抗體與酵素' ? '酵素與蛋白' : item.category;
    if (ui.category !== 'ALL' && normalizedCat !== ui.category) return false;
    if (ui.zone !== 'ALL' && item.storageZone !== ui.zone) return false;
    if (ui.lowOnly && getStockLevel(item) === 'ok') return false;
    if (q) {
      const hay = [
        item.name,
        tText(ui.lang, item.name),
        tText('en', item.name),
        item.category,
        tCategory(ui.lang, item.category),
        tCategory('en', item.category),
        item.storageZone,
        tZone(ui.lang, item.storageZone),
        tZone('en', item.storageZone),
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

function getActiveHostOptions(antibodies) {
  const present = new Set();
  for (const ab of antibodies) {
    if (ab.host) present.add(ab.host);
  }
  const ordered = HOST_SPECIES.filter((h) => present.has(h));
  for (const h of present) {
    if (!ordered.includes(h)) ordered.push(h);
  }
  return ordered;
}

function getFilteredAntibodies(antibodies) {
  const q = ui.abSearch.trim().toLowerCase();
  return antibodies.filter((ab) => {
    if (ui.abType !== 'ALL' && ab.abType !== ui.abType) return false;
    if (ui.abHost !== 'ALL' && ab.host !== ui.abHost) return false;
    if (ui.abZone !== 'ALL' && ab.storageZone !== ui.abZone) return false;
    if (ui.abLowOnly && getStockLevel(ab) === 'ok') return false;
    if (q) {
      const hay = [
        ab.name,
        ab.abType,
        tAbType(ui.lang, ab.abType),
        tAbType('en', ab.abType),
        ab.host,
        tHost(ui.lang, ab.host),
        ab.vendor,
        ab.catalogNo,
        ab.lotNo,
        ab.applications,
        ab.mw,
        ab.conjugate,
        tConjugate(ui.lang, ab.conjugate),
        ab.storageZone,
        tZone(ui.lang, ab.storageZone),
        ab.storageDetail,
        ab.note,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function getLogItemFilterNames(items, logs) {
  const seen = new Set();
  const names = [];
  for (const item of items) {
    if (item.name && !seen.has(item.name)) {
      seen.add(item.name);
      names.push(item.name);
    }
  }
  for (const log of logs) {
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
    if (ui.logItem !== 'ALL' && log.itemName !== ui.logItem) return false;
    if (q) {
      const hay = [
        log.itemName,
        tText(ui.lang, log.itemName),
        tText('en', log.itemName),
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

function getAlertCount(list) {
  return list.filter((item) => getStockLevel(item) !== 'ok').length;
}

// Actor helpers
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

  const metaRight = el('div', 'admin-actors-meta');
  metaRight.append(el('span', 'form-hint', L('actorCount', { count: state.actors.length })));
  if (state.actors.length > 0) {
    const lockBtn = el(
      'button',
      `actor-lock-toggle${ui.actorsDeleteUnlocked ? ' is-unlocked' : ''}`,
      ui.actorsDeleteUnlocked ? L('actorLockDeleteBtn') : L('actorUnlockDeleteBtn')
    );
    lockBtn.type = 'button';
    lockBtn.addEventListener('click', () => {
      if (ui.actorsDeleteUnlocked) {
        ui.actorsDeleteUnlocked = false;
        ui.showActorUnlockForm = false;
        render();
        return;
      }
      if (!store.cloud.isConfigured()) {
        showInfoToast(L('actorUnlockNeedCloud'), 3600);
        return;
      }
      ui.showActorUnlockForm = !ui.showActorUnlockForm;
      render();
    });
    metaRight.append(lockBtn);
  }
  head.append(titleGroup, metaRight);
  card.append(head);

  if (ui.showActorUnlockForm && !ui.actorsDeleteUnlocked) {
    const unlockForm = el('form', 'actor-unlock-form');
    const keyInput = el('input');
    keyInput.type = 'password';
    keyInput.autocomplete = 'off';
    keyInput.placeholder = L('actorUnlockPlaceholder');
    const unlockBtn = el('button', 'btn btn-soft btn-sm', L('storageUnlockBtn'));
    unlockBtn.type = 'submit';
    unlockForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const cfg = store.cloud.getConfig();
      const entered = keyInput.value.trim();
      keyInput.value = '';
      if (cfg && cfg.key && entered && entered === cfg.key) {
        ui.actorsDeleteUnlocked = true;
        ui.showActorUnlockForm = false;
        showInfoToast(L('actorDeleteUnlockedOk'));
        render();
      } else {
        showInfoToast(L('storageUnlockWrong'));
        keyInput.focus();
      }
    });
    unlockForm.append(keyInput, unlockBtn);
    card.append(unlockForm);
  }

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
      chip.append(selectBtn);
      if (ui.actorsDeleteUnlocked) {
        const removeBtn = el('button', 'chip-remove', '✕');
        removeBtn.type = 'button';
        removeBtn.setAttribute('aria-label', L('removeActorAria', { name: displayName }));
        removeBtn.addEventListener('click', () => {
          store.removeActor(name);
          showInfoToast(L('actorRemovedToast', { name: displayName }));
        });
        chip.append(removeBtn);
      }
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

// ====== Supplies Filter & Cards ======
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
    const chip = el('button', `chip${ui.zone === z.value ? ' is-active' : ''}`, tZone(ui.lang, z.value));
    chip.type = 'button';
    chip.addEventListener('click', () => {
      ui.zone = z.value;
      render();
    });
    zoneStrip.append(chip);
  }
  zoneGroup.append(zoneStrip);
  panel.append(zoneGroup);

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
    const chip = el('button', `chip${ui.category === cat ? ' is-active' : ''}`, tCategory(ui.lang, cat));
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
  const locked = !store.getState().activeActor;
  const stepLabel = formatQty(item.quickStep);
  const useBtn = el(
    'button',
    `btn btn-primary btn-checkout${locked && item.quantity > 0 ? ' is-locked' : ''}`,
    item.quantity <= 0
      ? L('outOfStockBtn')
      : L('quickUseBtn', { step: stepLabel, unit: unitDisplay })
  );
  useBtn.type = 'button';
  useBtn.disabled = item.quantity <= 0;
  if (locked && item.quantity > 0) useBtn.setAttribute('aria-disabled', 'true');
  useBtn.addEventListener('click', () => {
    if (!requireActiveActor()) return;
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
      res.log.id,
      'inventory'
    );
  });

  const customBtn = el(
    'button',
    `btn btn-soft btn-custom${locked && item.quantity > 0 ? ' is-locked' : ''}`,
    L('customBtn')
  );
  customBtn.type = 'button';
  customBtn.disabled = item.quantity <= 0;
  if (locked && item.quantity > 0) customBtn.setAttribute('aria-disabled', 'true');
  customBtn.addEventListener('click', () => {
    if (!requireActiveActor()) return;
    openCheckoutModal(item, 'inventory');
  });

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
  const locked = !store.getState().activeActor;
  const plus1 = el('button', `btn btn-admin${locked ? ' is-locked' : ''}`, '+1');
  plus1.type = 'button';
  if (locked) plus1.setAttribute('aria-disabled', 'true');
  plus1.addEventListener('click', () => {
    if (!requireActiveActor()) return;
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
      res.log.id,
      'inventory'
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
      message: L('confirmDeleteMsg', { name: itemDisplayName }),
      confirmText: L('confirmDeleteBtn'),
      danger: true,
    });
    if (!ok) return;
    const res = store.deleteItem(item.id);
    if (res.ok) showInfoToast(L('itemDeletedToast', { name: itemDisplayName }));
  });

  actions.append(plus1, editBtn, delBtn);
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
  for (const item of filtered) {
    grid.append(ui.mode === 'admin' ? buildAdminCard(item) : buildFrontCard(item));
  }
  container.append(grid);
}

// ====== Antibody Filter & Cards ======
function buildAbFilterPanel(state) {
  const alertCount = getAlertCount(state.antibodies);
  const panel = el('section', 'filter-panel');

  const searchRow = el('div', 'search-row');
  const searchBox = el('div', 'search-box');
  const input = el('input', 'search-input');
  input.type = 'search';
  input.placeholder = L('abSearchPlaceholder');
  input.value = ui.abSearch;
  input.addEventListener('input', () => {
    ui.abSearch = input.value;
    renderListOnly();
  });
  searchBox.append(input);

  if (ui.abSearch) {
    const clearBtn = el('button', 'search-clear', '✕');
    clearBtn.type = 'button';
    clearBtn.setAttribute('aria-label', L('clearSearchAria'));
    clearBtn.addEventListener('click', () => {
      ui.abSearch = '';
      render();
    });
    searchBox.append(clearBtn);
  }
  searchRow.append(searchBox);

  const lowBtn = el(
    'button',
    `btn btn-soft btn-sm${alertCount > 0 ? ' has-alerts' : ''}${ui.abLowOnly ? ' is-active' : ''}`,
    L('lowFilterBtn', { count: alertCount })
  );
  lowBtn.type = 'button';
  lowBtn.addEventListener('click', () => {
    ui.abLowOnly = !ui.abLowOnly;
    render();
  });
  searchRow.append(lowBtn);
  panel.append(searchRow);

  const zoneGroup = el('div', 'filter-group');
  zoneGroup.append(el('span', 'filter-tag-label', L('zoneLabel')));
  const zoneStrip = el('div', 'chip-strip');
  const allZoneChip = el('button', `chip${ui.abZone === 'ALL' ? ' is-active' : ''}`, L('all'));
  allZoneChip.type = 'button';
  allZoneChip.addEventListener('click', () => {
    ui.abZone = 'ALL';
    render();
  });
  zoneStrip.append(allZoneChip);
  for (const z of AB_STORAGE_ZONES) {
    const chip = el('button', `chip${ui.abZone === z.value ? ' is-active' : ''}`, tZone(ui.lang, z.value));
    chip.type = 'button';
    chip.addEventListener('click', () => {
      ui.abZone = z.value;
      render();
    });
    zoneStrip.append(chip);
  }
  zoneGroup.append(zoneStrip);
  panel.append(zoneGroup);

  const typeGroup = el('div', 'filter-group');
  typeGroup.append(el('span', 'filter-tag-label', L('abTypeLabel')));
  const typeStrip = el('div', 'chip-strip');
  const allTypeChip = el('button', `chip${ui.abType === 'ALL' ? ' is-active' : ''}`, L('all'));
  allTypeChip.type = 'button';
  allTypeChip.addEventListener('click', () => {
    ui.abType = 'ALL';
    render();
  });
  typeStrip.append(allTypeChip);
  for (const abType of AB_TYPES) {
    const chip = el('button', `chip${ui.abType === abType ? ' is-active' : ''}`, tAbType(ui.lang, abType));
    chip.type = 'button';
    chip.addEventListener('click', () => {
      ui.abType = abType;
      render();
    });
    typeStrip.append(chip);
  }
  typeGroup.append(typeStrip);
  panel.append(typeGroup);

  const hosts = getActiveHostOptions(state.antibodies);
  if (hosts.length > 0) {
    if (ui.abHost !== 'ALL' && !hosts.includes(ui.abHost)) ui.abHost = 'ALL';
    const hostGroup = el('div', 'filter-group');
    hostGroup.append(el('span', 'filter-tag-label', L('abHostLabel')));
    const hostStrip = el('div', 'chip-strip');
    const allHostChip = el('button', `chip${ui.abHost === 'ALL' ? ' is-active' : ''}`, L('all'));
    allHostChip.type = 'button';
    allHostChip.addEventListener('click', () => {
      ui.abHost = 'ALL';
      render();
    });
    hostStrip.append(allHostChip);
    for (const h of hosts) {
      const chip = el('button', `chip${ui.abHost === h ? ' is-active' : ''}`, tHost(ui.lang, h));
      chip.type = 'button';
      chip.addEventListener('click', () => {
        ui.abHost = h;
        render();
      });
      hostStrip.append(chip);
    }
    hostGroup.append(hostStrip);
    panel.append(hostGroup);
  }

  return panel;
}

function getConjugateClass(conj) {
  if (conj === 'HRP' || conj === 'AP' || conj === 'Biotin') return 'is-enzyme';
  if (['AF488', 'AF555', 'AF594', 'AF647', 'FITC', 'PE', 'APC', 'Cy3', 'Cy5'].includes(conj)) {
    return 'is-fluor';
  }
  return '';
}

function buildAbCardHeader(ab) {
  const level = getStockLevel(ab);
  const top = el('div', 'item-top');
  const titleWrap = el('div', 'item-title-wrap');
  titleWrap.append(el('h3', 'item-name', ab.name));

  const meta = el('div', 'item-meta');
  const typeClass = ab.abType === '二抗' ? ' is-secondary' : '';
  meta.append(el('span', `badge badge-abtype${typeClass}`, tAbType(ui.lang, ab.abType)));
  meta.append(el('span', 'badge badge-host', tHost(ui.lang, ab.host)));
  if (ab.conjugate && ab.conjugate !== '無標記') {
    meta.append(
      el('span', `badge badge-conj ${getConjugateClass(ab.conjugate)}`, tConjugate(ui.lang, ab.conjugate))
    );
  }
  if (ab.mw) {
    meta.append(el('span', 'badge badge-mw', ab.mw));
  }
  const zoneMeta = ZONE_MAP[ab.storageZone] || { className: 'zone-other' };
  meta.append(el('span', `badge ${zoneMeta.className}`, tZone(ui.lang, ab.storageZone)));
  if (ab.storageDetail) {
    meta.append(el('span', 'badge badge-detail', tText(ui.lang, ab.storageDetail)));
  }
  titleWrap.append(meta);

  const sText =
    level === 'empty' ? L('statusEmpty') : level === 'low' ? L('statusLow') : L('statusOk');
  const pill = el('span', `stock-pill level-${level}`, `● ${sText}`);

  top.append(titleWrap, pill);
  return { top, level };
}

function buildAbSpecsBox(ab) {
  const vendorCat = [ab.vendor, ab.catalogNo].filter(Boolean).join(' ');
  if (!vendorCat && !ab.lotNo && !ab.applications) return null;

  const box = el('div', 'ab-specs');
  if (vendorCat || ab.lotNo) {
    const row = el('div', 'ab-spec-row');
    if (vendorCat) {
      const span = el('span');
      span.append(el('span', 'ab-spec-label', `${L('abSpecVendor')}: `), document.createTextNode(vendorCat));
      row.append(span);
    }
    if (ab.lotNo) {
      const span = el('span');
      span.append(el('span', 'ab-spec-label', `${L('abSpecLot')}: `), document.createTextNode(ab.lotNo));
      row.append(span);
    }
    box.append(row);
  }
  if (ab.applications) {
    const row = el('div', 'ab-spec-row');
    row.append(el('span', 'ab-spec-label', `${L('abSpecApp')}: `), document.createTextNode(ab.applications));
    box.append(row);
  }
  return box;
}

function buildAbFrontCard(ab) {
  const { top, level } = buildAbCardHeader(ab);
  const unitDisplay = tUnit(ui.lang, ab.unit);
  const card = el('article', `item-card level-${level}`);
  card.append(top);

  const specs = buildAbSpecsBox(ab);
  if (specs) card.append(specs);

  card.append(buildStockMeter(ab, level));
  if (ab.note) card.append(el('p', 'item-note', tText(ui.lang, ab.note)));

  const locked = !store.getState().activeActor;
  if (ab.quantity <= 0) {
    const actions = el('div', 'card-actions');
    const outBtn = el('button', 'btn btn-primary btn-checkout', L('outOfStockBtn'));
    outBtn.type = 'button';
    outBtn.disabled = true;
    const customBtn = el('button', 'btn btn-soft btn-custom', L('customBtn'));
    customBtn.type = 'button';
    customBtn.disabled = true;
    actions.append(outBtn, customBtn);
    card.append(actions);
    return card;
  }

  const actions = el('div', 'card-actions-multi');
  const stepGroup = el('div', 'quick-step-group');
  const steps = parseAbQuickSteps(ab.quickSteps, ab.unit);

  for (const step of steps) {
    const btn = el(
      'button',
      `btn btn-primary btn-quick-step${locked ? ' is-locked' : ''}`,
      L('abQuickDeductBtn', { step: formatQty(step), unit: unitDisplay })
    );
    btn.type = 'button';
    if (locked) btn.setAttribute('aria-disabled', 'true');
    btn.addEventListener('click', () => {
      if (!requireActiveActor()) return;
      const res = store.useAntibody(ab.id, step);
      if (!res.ok) {
        showInfoToast(errMsg(res));
        return;
      }
      showUndoToast(
        L('usedUndoToast', {
          name: ab.name,
          delta: formatQty(Math.abs(res.actualDelta)),
          unit: unitDisplay,
          left: formatQty(res.item.quantity),
        }),
        res.log.id,
        'antibody'
      );
    });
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
    openCheckoutModal(ab, 'antibody');
  });

  actions.append(stepGroup, customBtn);
  card.append(actions);
  return card;
}

function buildAbAdminCard(ab) {
  const { top, level } = buildAbCardHeader(ab);
  const unitDisplay = tUnit(ui.lang, ab.unit);
  const restockStep = getDefaultAbRestockStep(ab.unit);
  const card = el('article', `item-card level-${level}`);
  card.append(top);

  const specs = buildAbSpecsBox(ab);
  if (specs) card.append(specs);

  card.append(buildStockMeter(ab, level));
  if (ab.note) card.append(el('p', 'item-note', tText(ui.lang, ab.note)));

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
    const res = store.restockAntibody(ab.id, restockStep, {
      actor: store.getState().activeActor,
      note: '後台快速補貨',
    });
    if (!res.ok) {
      showInfoToast(errMsg(res));
      return;
    }
    showUndoToast(
      L('restockedToast', { name: ab.name, delta: formatQty(restockStep), unit: unitDisplay }),
      res.log.id,
      'antibody'
    );
  });

  const editBtn = el('button', `btn btn-soft${locked ? ' is-locked' : ''}`, L('editBtn'));
  editBtn.type = 'button';
  if (locked) editBtn.setAttribute('aria-disabled', 'true');
  editBtn.addEventListener('click', () => {
    if (!requireActiveActor()) return;
    openAbModal(ab);
  });

  const delBtn = el('button', `btn btn-danger-outline${locked ? ' is-locked' : ''}`, L('deleteBtn'));
  delBtn.type = 'button';
  if (locked) delBtn.setAttribute('aria-disabled', 'true');
  delBtn.addEventListener('click', async () => {
    if (!requireActiveActor()) return;
    const ok = await askConfirm({
      title: L('abConfirmDeleteTitle'),
      message: L('abConfirmDeleteMsg', { name: ab.name }),
      confirmText: L('confirmDeleteBtn'),
      danger: true,
    });
    if (!ok) return;
    const res = store.deleteAntibody(ab.id);
    if (res.ok) showInfoToast(L('itemDeletedToast', { name: ab.name }));
  });

  actions.append(plusBtn, editBtn, delBtn);
  card.append(actions);

  const footer = el('div', 'admin-meta-footer');
  footer.append(
    el('span', '', L('abQuickStepsMeta', { steps: ab.quickSteps, unit: unitDisplay })),
    el('span', '', L('updatedMeta', { time: formatDateTime(ab.updatedAt) }))
  );
  card.append(footer);
  return card;
}

function renderAntibodyGrid(container, state) {
  container.textContent = '';
  const filtered = getFilteredAntibodies(state.antibodies);

  if (state.antibodies.length === 0) {
    const empty = el('div', 'empty-state');
    empty.append(el('p', '', L('abEmpty')));
    const addBtn = el('button', 'btn btn-admin', L('abAddFirst'));
    addBtn.type = 'button';
    addBtn.addEventListener('click', () => {
      setMode('admin');
      openAbModal(null);
    });
    empty.append(addBtn);
    container.append(empty);
    return;
  }

  if (filtered.length === 0) {
    const empty = el('div', 'empty-state');
    empty.append(el('p', '', L('abEmptyFiltered')));
    const resetBtn = el('button', 'btn btn-soft btn-sm', L('resetFilter'));
    resetBtn.type = 'button';
    resetBtn.addEventListener('click', () => {
      ui.abSearch = '';
      ui.abType = 'ALL';
      ui.abHost = 'ALL';
      ui.abZone = 'ALL';
      ui.abLowOnly = false;
      render();
    });
    empty.append(resetBtn);
    container.append(empty);
    return;
  }

  const grid = el('div', 'item-grid');
  for (const ab of filtered) {
    grid.append(ui.mode === 'admin' ? buildAbAdminCard(ab) : buildAbFrontCard(ab));
  }
  container.append(grid);
}

// Banners & Action Bars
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
  if (ui.section === 'antibody') {
    const addBtn = el('button', 'btn btn-admin', L('abAddBtn'));
    addBtn.type = 'button';
    addBtn.addEventListener('click', () => openAbModal(null));

    const alertCount = getAlertCount(state.antibodies);
    const restockCopyBtn = el('button', 'btn btn-soft', L('abCopyRestockBtn', { count: alertCount }));
    restockCopyBtn.type = 'button';
    restockCopyBtn.addEventListener('click', async () => {
      const text = buildAntibodyRestockSummaryText(state.antibodies, ui.lang);
      const ok = await copyText(text);
      showInfoToast(ok ? L('abCopyRestockOk') : L('copyRestockFail'));
    });

    const csvBtn = el('button', 'btn btn-soft', L('abExportCsvBtn'));
    csvBtn.type = 'button';
    csvBtn.addEventListener('click', () => {
      const csv = buildAntibodiesCSV(state.antibodies, ui.lang);
      downloadBlob(csv, `lab-antibodies-${formatDateStamp()}.csv`, 'text/csv;charset=utf-8;');
      showInfoToast(L('abExportCsvOk'));
    });

    bar.append(addBtn, restockCopyBtn, csvBtn);
    return bar;
  }

  const addBtn = el('button', 'btn btn-admin', L('addItemBtn'));
  addBtn.type = 'button';
  addBtn.addEventListener('click', () => openItemModal(null));

  const alertCount = getAlertCount(state.items);
  const restockCopyBtn = el('button', 'btn btn-soft', L('copyRestockBtn', { count: alertCount }));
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

// Logs Rendering
function renderLogsList(container, logs) {
  container.textContent = '';
  const filtered = getFilteredLogs(logs);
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

function renderListOnly() {
  const state = store.getState();
  const listHost = document.getElementById('dynamic-list-host');
  if (!listHost) {
    render();
    return;
  }
  if (ui.mode === 'logs') {
    const activeLogs = ui.logScope === 'antibody' ? state.antibodyLogs : state.logs;
    renderLogsList(listHost, activeLogs);
  } else if (ui.section === 'antibody') {
    renderAntibodyGrid(listHost, state);
  } else {
    renderItemGrid(listHost, state);
  }
}

function render() {
  const state = store.getState();
  const invAlertCount = getAlertCount(state.items);
  const abAlertCount = getAlertCount(state.antibodies);
  const activeSectionAlerts = ui.section === 'antibody' ? abAlertCount : invAlertCount;

  invAlertBadge.hidden = invAlertCount === 0;
  invAlertBadge.textContent = String(invAlertCount);
  abAlertBadge.hidden = abAlertCount === 0;
  abAlertBadge.textContent = String(abAlertCount);
  alertTabBadge.hidden = activeSectionAlerts === 0;
  alertTabBadge.textContent = String(activeSectionAlerts);

  appRoot.textContent = '';

  if (ui.cloudLoading) {
    const loader = el('section', 'loading-state');
    loader.append(el('div', 'loading-spinner'), el('p', '', L('cloudLoadingText')));
    appRoot.append(loader);
    return;
  }

  if (ui.mode === 'front') {
    appRoot.append(buildFrontActorBar(state));
    appRoot.append(ui.section === 'antibody' ? buildAbFilterPanel(state) : buildFilterPanel(state));
    const listHost = el('section');
    listHost.id = 'dynamic-list-host';
    if (ui.section === 'antibody') {
      renderAntibodyGrid(listHost, state);
    } else {
      renderItemGrid(listHost, state);
    }
    appRoot.append(listHost);
    return;
  }

  if (ui.mode === 'admin') {
    if (ui.section === 'inventory' && state.isSampleData) {
      appRoot.append(buildSampleBanner());
    }
    appRoot.append(buildAdminActionBar(state));
    appRoot.append(buildAdminActorsCard(state));
    appRoot.append(ui.section === 'antibody' ? buildAbFilterPanel(state) : buildFilterPanel(state));
    const listHost = el('section');
    listHost.id = 'dynamic-list-host';
    if (ui.section === 'antibody') {
      renderAntibodyGrid(listHost, state);
    } else {
      renderItemGrid(listHost, state);
    }
    appRoot.append(listHost);
    return;
  }

  // Logs view
  const activeLogs = ui.logScope === 'antibody' ? state.antibodyLogs : state.logs;
  const activeEntities = ui.logScope === 'antibody' ? state.antibodies : state.items;

  const bar = el('div', 'action-bar');
  const backBtn = el(
    'button',
    'btn btn-soft btn-sm',
    ui.lastMainMode === 'admin' ? L('backToAdmin') : L('backToFront')
  );
  backBtn.type = 'button';
  backBtn.addEventListener('click', () => setMode(ui.lastMainMode));

  const switcher = el('div', 'logs-switcher');
  const invLogTab = el(
    'button',
    `chip${ui.logScope === 'inventory' ? ' is-active' : ''}`,
    L('logsSwitchInv')
  );
  invLogTab.type = 'button';
  invLogTab.addEventListener('click', () => {
    ui.logScope = 'inventory';
    ui.logItem = 'ALL';
    render();
  });
  const abLogTab = el(
    'button',
    `chip${ui.logScope === 'antibody' ? ' is-active' : ''}`,
    L('logsSwitchAb')
  );
  abLogTab.type = 'button';
  abLogTab.addEventListener('click', () => {
    ui.logScope = 'antibody';
    ui.logItem = 'ALL';
    render();
  });
  switcher.append(invLogTab, abLogTab);

  const exportBtn = el('button', 'btn btn-soft btn-sm', L('exportLogsCsvBtn'));
  exportBtn.type = 'button';
  exportBtn.addEventListener('click', () => {
    const csv = buildLogsCSV(activeLogs, ui.lang);
    const fname =
      ui.logScope === 'antibody'
        ? `lab-antibody-logs-${formatDateStamp()}.csv`
        : `lab-inventory-logs-${formatDateStamp()}.csv`;
    downloadBlob(csv, fname, 'text/csv;charset=utf-8;');
    showInfoToast(ui.logScope === 'antibody' ? L('abExportLogsCsvOk') : L('exportLogsCsvOk'));
  });
  bar.append(
    backBtn,
    switcher,
    exportBtn,
    el('span', 'form-hint', L('logsCountHint', { count: activeLogs.length }))
  );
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

  const itemNames = getLogItemFilterNames(activeEntities, activeLogs);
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
      ui.logScope === 'antibody' ? name : tText(ui.lang, name)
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
  renderLogsList(listHost, activeLogs);
  appRoot.append(listHost);
}

// Modals
function openCheckoutModal(item, scope = 'inventory') {
  const state = store.getState();
  ui.activeCheckoutItemId = item.id;
  ui.activeCheckoutScope = scope;

  if (scope === 'antibody') {
    checkoutItemName.textContent = item.name;
    const metaParts = [
      tAbType(ui.lang, item.abType),
      tHost(ui.lang, item.host),
      [item.vendor, item.catalogNo].filter(Boolean).join(' '),
      item.applications,
    ].filter(Boolean);
    checkoutItemMeta.textContent = metaParts.join(' · ');
    const steps = parseAbQuickSteps(item.quickSteps, item.unit);
    checkoutAmount.value = String(steps[0] || 1);
  } else {
    checkoutItemName.textContent = tText(ui.lang, item.name);
    checkoutItemMeta.textContent = '';
    checkoutAmount.value = String(item.quickStep);
  }

  checkoutItemStock.textContent = L('currentStock', {
    qty: formatQty(item.quantity),
    unit: tUnit(ui.lang, item.unit),
  });
  populateRequiredActorSelect(checkoutActor, state);
  checkoutNote.value = '';
  checkoutError.hidden = true;
  openDialog(checkoutDialog);
}

function openItemModal(item) {
  const state = store.getState();
  ui.editingItemId = item ? item.id : null;
  ui.editingPrevQty = item ? roundQty(item.quantity) : 0;
  itemError.hidden = true;
  populateRequiredActorSelect(itemActorSelect, state);

  if (item) {
    const normalizedCat = item.category === '抗體與酵素' ? '酵素與蛋白' : item.category;
    itemDialogTitle.textContent = L('itemTitleEdit');
    itemQtyLabel.textContent = L('itemCurrentQtyLabel');
    itemNameInput.value = item.name;
    itemCategorySelect.value = CATEGORIES.includes(normalizedCat) ? normalizedCat : '其他';
    itemZoneSelect.value = STORAGE_ZONES.some((z) => z.value === item.storageZone)
      ? item.storageZone
      : '其他';
    itemLocationDetail.value = item.storageDetail;
    itemQtyInput.value = String(item.quantity);
    if (!COMMON_UNITS.includes(item.unit)) {
      const matchedCanonical = COMMON_UNITS.find((u) =>
        ['zh-TW', 'en', 'vi', 'id'].some((lng) => tUnit(lng, u) === item.unit)
      );
      if (matchedCanonical) {
        itemUnitSelect.value = matchedCanonical;
      } else {
        const legacyOpt = document.createElement('option');
        legacyOpt.value = item.unit;
        legacyOpt.textContent = item.unit;
        itemUnitSelect.append(legacyOpt);
        itemUnitSelect.value = item.unit;
      }
    } else {
      itemUnitSelect.value = item.unit;
    }
    itemMinInput.value = String(item.minStock);
    itemStepInput.value = String(item.quickStep);
    itemNoteInput.value = item.note;
  } else {
    itemDialogTitle.textContent = L('itemTitleAdd');
    itemQtyLabel.textContent = L('itemInitQtyLabel');
    itemNameInput.value = '';
    itemCategorySelect.value = CATEGORIES[0];
    itemZoneSelect.value = '室溫';
    itemLocationDetail.value = '';
    itemQtyInput.value = '1';
    itemUnitSelect.value = '盒';
    itemMinInput.value = '2';
    itemStepInput.value = '1';
    itemNoteInput.value = '';
  }

  openDialog(itemDialog);
}

function openAbModal(ab) {
  const state = store.getState();
  ui.editingAbId = ab ? ab.id : null;
  ui.editingAbPrevQty = ab ? roundQty(ab.quantity) : 0;
  abError.hidden = true;
  populateRequiredActorSelect(abActorSelect, state);

  if (ab) {
    abDialogTitle.textContent = L('abTitleEdit');
    abQtyLabel.textContent = L('itemCurrentQtyLabel');
    abNameInput.value = ab.name;
    abTypeSelect.value = AB_TYPES.includes(ab.abType) ? ab.abType : '一抗';
    abHostSelect.value = HOST_SPECIES.includes(ab.host) ? ab.host : '其他';
    abVendorInput.value = ab.vendor;
    abCatalogInput.value = ab.catalogNo;
    abLotInput.value = ab.lotNo;
    abMwInput.value = ab.mw;
    abConjugateSelect.value = CONJUGATES.includes(ab.conjugate) ? ab.conjugate : '無標記';
    abZoneSelect.value = AB_STORAGE_ZONES.some((z) => z.value === ab.storageZone)
      ? ab.storageZone
      : '-20°C';
    abAppsInput.value = ab.applications;
    abLocationDetail.value = ab.storageDetail;
    abQtyInput.value = String(ab.quantity);
    abUnitSelect.value = AB_UNITS.includes(ab.unit) ? ab.unit : 'µL';
    abMinInput.value = String(ab.minStock);
    abNoteInput.value = ab.note;
  } else {
    abDialogTitle.textContent = L('abTitleAdd');
    abQtyLabel.textContent = L('itemInitQtyLabel');
    abNameInput.value = '';
    abTypeSelect.value = '一抗';
    abHostSelect.value = 'Rabbit';
    abVendorInput.value = '';
    abCatalogInput.value = '';
    abLotInput.value = '';
    abMwInput.value = '';
    abConjugateSelect.value = '無標記';
    abZoneSelect.value = '-20°C';
    abAppsInput.value = '';
    abLocationDetail.value = '';
    abQtyInput.value = '100';
    abUnitSelect.value = 'µL';
    abMinInput.value = String(getDefaultAbMinStock('µL'));
    abNoteInput.value = '';
  }

  openDialog(abDialog);
}

// Smart unit defaults when adding a new antibody
abUnitSelect.addEventListener('change', () => {
  if (ui.editingAbId) return;
  const u = abUnitSelect.value;
  abMinInput.value = String(getDefaultAbMinStock(u));
  abQtyInput.value = u === 'µL' ? '100' : '1';
});

// Event bindings
document.querySelectorAll('[data-section-tab]').forEach((btn) => {
  btn.addEventListener('click', () => setSection(btn.dataset.sectionTab));
});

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
  const res =
    ui.undoScope === 'antibody'
      ? store.undoAntibodyLog(ui.undoLogId)
      : store.undoLog(ui.undoLogId);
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
  const scope = ui.activeCheckoutScope;
  const res =
    scope === 'antibody'
      ? store.useAntibody(ui.activeCheckoutItemId, amount, {
          actor: actorVal,
          note: checkoutNote.value.trim(),
        })
      : store.useItem(ui.activeCheckoutItemId, amount, {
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
      name: scope === 'antibody' ? res.item.name : tText(ui.lang, res.item.name),
      delta: formatQty(Math.abs(res.actualDelta)),
      unit: tUnit(ui.lang, res.item.unit),
    }),
    res.log.id,
    scope
  );
});

itemForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const nextQty = Math.max(0, roundQty(itemQtyInput.value));
  const actorVal = itemActorSelect.value.trim();
  const payload = {
    name: itemNameInput.value.trim(),
    category: itemCategorySelect.value,
    storageZone: itemZoneSelect.value,
    storageDetail: itemLocationDetail.value.trim(),
    unit: itemUnitSelect.value || '盒',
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

abForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const nextQty = Math.max(0, roundQty(abQtyInput.value));
  const actorVal = abActorSelect.value.trim();
  const unit = abUnitSelect.value || 'µL';
  const payload = {
    name: abNameInput.value.trim(),
    abType: abTypeSelect.value,
    host: abHostSelect.value,
    vendor: abVendorInput.value.trim(),
    catalogNo: abCatalogInput.value.trim(),
    lotNo: abLotInput.value.trim(),
    mw: abMwInput.value.trim(),
    conjugate: abConjugateSelect.value,
    storageZone: abZoneSelect.value,
    applications: abAppsInput.value.trim(),
    storageDetail: abLocationDetail.value.trim(),
    unit,
    minStock: roundQty(abMinInput.value),
    quickSteps: formatAbQuickStepsInput(),
    note: abNoteInput.value.trim(),
  };

  if (!payload.name) {
    abError.textContent = L('errMissingName');
    abError.hidden = false;
    return;
  }

  let res;
  if (ui.editingAbId) {
    const qtyChanged = nextQty !== ui.editingAbPrevQty;
    if (qtyChanged && !actorVal) {
      abError.textContent = L('adjustActorError');
      abError.hidden = false;
      return;
    }
    res = store.updateAntibody(ui.editingAbId, payload);
    if (!res.ok) {
      abError.textContent = errMsg(res);
      abError.hidden = false;
      return;
    }
    if (qtyChanged) {
      store.setActiveActor(actorVal);
      const qRes =
        nextQty > ui.editingAbPrevQty
          ? store.restockAntibody(ui.editingAbId, roundQty(nextQty - ui.editingAbPrevQty), {
              actor: actorVal,
              note: '',
            })
          : store.adjustAntibodyQuantity(ui.editingAbId, nextQty, {
              actor: actorVal,
              note: '',
            });
      if (!qRes.ok) {
        abError.textContent = errMsg(qRes);
        abError.hidden = false;
        return;
      }
    }
  } else {
    payload.quantity = nextQty;
    if (actorVal) store.setActiveActor(actorVal);
    res = store.addAntibody(payload, { actor: actorVal });
    if (!res.ok) {
      abError.textContent = errMsg(res);
      abError.hidden = false;
      return;
    }
  }

  closeDialog(abDialog);
  showInfoToast(
    ui.editingAbId
      ? L('itemUpdatedToast', { name: payload.name })
      : L('itemAddedToast', { name: payload.name })
  );
});

function openBackupModal() {
  ui.storageUnlocked = false;
  storageUnlockInput.value = '';
  cloudQrPanel.hidden = true;
  backupFeedback.textContent = '';
  updateCloudModalUI();
  openDialog(backupDialog);
}

statusPill.addEventListener('click', async () => {
  if (!store.cloud.isConfigured()) {
    openBackupModal();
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
  openBackupModal();
});

backupDialog.addEventListener('close', () => {
  ui.storageUnlocked = false;
  storageUnlockInput.value = '';
  cloudQrPanel.hidden = true;
});

storageUnlockForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const cfg = store.cloud.getConfig();
  const entered = storageUnlockInput.value.trim();
  storageUnlockInput.value = '';
  if (cfg && entered && entered === cfg.key) {
    ui.storageUnlocked = true;
    updateCloudModalUI();
    backupFeedback.textContent = L('storageUnlockedOk');
  } else {
    backupFeedback.textContent = L('storageUnlockWrong');
    storageUnlockInput.focus();
  }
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
    ui.storageUnlocked = false;
    storageUnlockInput.value = '';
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

cloudQrBtn.addEventListener('click', () => {
  const cfg = store.cloud.getConfig();
  if (!cfg) return;
  if (!cloudQrPanel.hidden) {
    cloudQrPanel.hidden = true;
    return;
  }
  const shareUrl = buildShareSyncUrl(window.location.href, cfg);
  renderQRToCanvas(cloudQrCanvas, shareUrl, { scale: 6, margin: 4 });
  cloudQrPanel.hidden = false;
});

cloudQrDownloadBtn.addEventListener('click', () => {
  const cfg = store.cloud.getConfig();
  if (!cfg) return;
  const shareUrl = buildShareSyncUrl(window.location.href, cfg);
  renderQRToCanvas(cloudQrCanvas, shareUrl, { scale: 8, margin: 4 });
  const filename = `lab-inventory-qr-${formatDateStamp()}.png`;
  if (typeof cloudQrCanvas.toBlob === 'function') {
    cloudQrCanvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      backupFeedback.textContent = L('cloudQrDownloadedOk');
    }, 'image/png');
  } else {
    const link = document.createElement('a');
    link.href = cloudQrCanvas.toDataURL('image/png');
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    backupFeedback.textContent = L('cloudQrDownloadedOk');
  }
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
  ui.storageUnlocked = false;
  ui.actorsDeleteUnlocked = false;
  ui.showActorUnlockForm = false;
  storageUnlockInput.value = '';
  updateCloudModalUI();
  backupFeedback.textContent = L('cloudDisconnectedOk');
});

exportXlsxBtn.addEventListener('click', () => {
  const state = store.getState();
  const bytes = buildExcelWorkbookBytes(
    state.items,
    state.logs,
    state.antibodies,
    state.antibodyLogs,
    ui.lang
  );
  downloadBlob(
    bytes,
    `lab-inventory-${formatDateStamp()}.xlsx`,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  backupFeedback.textContent = L('exportXlsxOk');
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
for (const dlg of [checkoutDialog, itemDialog, abDialog, backupDialog]) {
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) closeDialog(dlg);
  });
}

// Init
function isAnyDialogOpen() {
  return [checkoutDialog, itemDialog, abDialog, backupDialog, confirmDialog].some((d) => d.open);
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
