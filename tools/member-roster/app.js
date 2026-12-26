import { recognizeDocumentImage } from './ocr.js';
import { parseSmartText } from './parser.js';
import { initPWA } from './pwa.js';
import {
  createRecord,
  loadState,
  parseBackup,
  saveState,
  serializeBackup,
  updateRecordFields,
} from './storage.js';
import {
  escapeHtml,
  findDuplicates,
  maskSensitiveValue,
  normalizeEnglishName,
  normalizeUpperCompact,
  validatePassport,
  validateTaiwanId,
} from './validators.js';
import {
  buildCsvString,
  buildXlsxBytes,
  resolveExportColumns,
  sanitizeFilename,
} from './xlsx.js';

const textEncoder = new TextEncoder();

const state = loadState();
let activeTab = 'entry';
let editingId = null;
let selectedGender = '';
let searchQuery = '';
let includeAllExtended = false;
let lastDeleted = null; // { record, index }
let undoTimer = null;
let infoTimer = null;
let pwaCtrl = null;

// Scan & Smart Paste state
let scanDocType = 'passport';
let scanFile = null;
let scanRotation = 0;
let scanPreviewUrl = null;
let scanParsed = null;
let scanBusy = false;
let pasteParsed = null;

// Elements
const els = {
  statusPill: document.getElementById('status-pill'),
  statusText: document.getElementById('status-text'),
  backupBtn: document.getElementById('backup-btn'),
  backupDialog: document.getElementById('backup-dialog'),
  confirmDialog: document.getElementById('confirm-dialog'),
  confirmMessage: document.getElementById('confirm-message'),
  confirmOkBtn: document.getElementById('confirm-ok-btn'),

  tabEntryBtn: document.getElementById('tab-entry-btn'),
  tabRosterBtn: document.getElementById('tab-roster-btn'),
  tabCountBadge: document.getElementById('tab-count-badge'),
  panelEntry: document.getElementById('panel-entry'),
  panelRoster: document.getElementById('panel-roster'),
  goEntryBtn: document.getElementById('go-entry-btn'),

  formHeading: document.getElementById('form-heading'),
  editModeBadge: document.getElementById('edit-mode-badge'),
  form: document.getElementById('member-form'),
  nameInput: document.getElementById('field-name'),
  genderGroup: document.getElementById('gender-group'),
  passportInput: document.getElementById('field-passport'),
  passportHint: document.getElementById('passport-hint'),
  nationalIdInput: document.getElementById('field-national-id'),
  nationalIdHint: document.getElementById('national-id-hint'),
  duplicateAlert: document.getElementById('duplicate-alert'),

  extendToggleBtn: document.getElementById('extend-toggle-btn'),
  extendToggleIcon: document.getElementById('extend-toggle-icon'),
  extendToggleLabel: document.getElementById('extend-toggle-label'),
  extendedFields: document.getElementById('extended-fields'),
  englishNameInput: document.getElementById('field-english-name'),
  birthDateInput: document.getElementById('field-birth-date'),
  phoneInput: document.getElementById('field-phone'),
  noteInput: document.getElementById('field-note'),

  formError: document.getElementById('form-error'),
  submitBtn: document.getElementById('submit-btn'),
  cancelEditBtn: document.getElementById('cancel-edit-btn'),

  titleInput: document.getElementById('roster-title-input'),
  countBadge: document.getElementById('record-count-badge'),
  maskToggleBtn: document.getElementById('mask-toggle-btn'),
  exportXlsxBtn: document.getElementById('export-xlsx-btn'),

  searchRow: document.getElementById('search-row'),
  searchInput: document.getElementById('search-input'),
  searchMeta: document.getElementById('search-meta'),

  emptyState: document.getElementById('empty-state'),
  emptyTitle: document.getElementById('empty-title'),
  emptyDesc: document.getElementById('empty-desc'),
  tableWrap: document.getElementById('table-wrap'),
  thead: document.getElementById('roster-thead'),
  tbody: document.getElementById('roster-tbody'),
  cardList: document.getElementById('card-list'),

  undoToast: document.getElementById('undo-toast'),
  undoToastText: document.getElementById('undo-toast-text'),
  undoBtn: document.getElementById('undo-btn'),
  infoToast: document.getElementById('info-toast'),
  infoToastText: document.getElementById('info-toast-text'),
  updateToast: document.getElementById('update-toast'),
  updateReloadBtn: document.getElementById('update-reload-btn'),

  exportIncludeAllExt: document.getElementById('export-include-all-ext'),
  dialogExportXlsxBtn: document.getElementById('dialog-export-xlsx-btn'),
  exportCsvBtn: document.getElementById('export-csv-btn'),
  exportJsonBtn: document.getElementById('export-json-btn'),
  importJsonInput: document.getElementById('import-json-input'),
  clearAllBtn: document.getElementById('clear-all-btn'),
  backupFeedback: document.getElementById('backup-feedback'),

  // Scan Dialog
  openScanBtn: document.getElementById('open-scan-btn'),
  scanDialog: document.getElementById('scan-dialog'),
  scanDoctypeGroup: document.getElementById('scan-doctype-group'),
  scanTip: document.getElementById('scan-tip'),
  scanDropzone: document.getElementById('scan-dropzone'),
  scanCameraInput: document.getElementById('scan-camera-input'),
  scanFileInput: document.getElementById('scan-file-input'),
  scanPreviewWrap: document.getElementById('scan-preview-wrap'),
  scanPreviewImg: document.getElementById('scan-preview-img'),
  scanRotateBtn: document.getElementById('scan-rotate-btn'),
  scanRescanBtn: document.getElementById('scan-rescan-btn'),
  scanRotLabel: document.getElementById('scan-rot-label'),
  scanProgress: document.getElementById('scan-progress'),
  scanProgressText: document.getElementById('scan-progress-text'),
  scanProgressPct: document.getElementById('scan-progress-pct'),
  scanProgressBar: document.getElementById('scan-progress-bar'),
  scanError: document.getElementById('scan-error'),
  scanResult: document.getElementById('scan-result'),
  scanBadges: document.getElementById('scan-badges'),
  scanParsedGrid: document.getElementById('scan-parsed-grid'),
  scanRawText: document.getElementById('scan-raw-text'),
  scanOverwriteRow: document.getElementById('scan-overwrite-row'),
  scanOverwriteCheck: document.getElementById('scan-overwrite-check'),
  scanApplyBtn: document.getElementById('scan-apply-btn'),

  // Smart Paste Dialog
  openPasteBtn: document.getElementById('open-paste-btn'),
  pasteDialog: document.getElementById('paste-dialog'),
  pasteClipboardBtn: document.getElementById('paste-clipboard-btn'),
  pasteClearBtn: document.getElementById('paste-clear-btn'),
  pasteTextarea: document.getElementById('paste-textarea'),
  pasteResult: document.getElementById('paste-result'),
  pasteBadges: document.getElementById('paste-badges'),
  pasteParsedGrid: document.getElementById('paste-parsed-grid'),
  pasteOverwriteCheck: document.getElementById('paste-overwrite-check'),
  pasteApplyBtn: document.getElementById('paste-apply-btn'),
};

function persist() {
  saveState(state);
}

function showInfo(message) {
  clearTimeout(infoTimer);
  els.infoToastText.textContent = message;
  els.infoToast.hidden = false;
  infoTimer = setTimeout(() => {
    els.infoToast.hidden = true;
  }, 2600);
}

function showUndo(record, index) {
  clearTimeout(undoTimer);
  lastDeleted = { record, index };
  els.undoToastText.textContent = `已刪除「${record.name}」`;
  els.undoToast.hidden = false;
  undoTimer = setTimeout(() => {
    els.undoToast.hidden = true;
    lastDeleted = null;
  }, 5000);
}

function setBackupFeedback(message, isError = false) {
  els.backupFeedback.textContent = message;
  els.backupFeedback.classList.toggle('is-error', isError);
}

function switchTab(tab) {
  activeTab = tab === 'roster' ? 'roster' : 'entry';
  const isEntry = activeTab === 'entry';

  els.tabEntryBtn.classList.toggle('is-active', isEntry);
  els.tabEntryBtn.setAttribute('aria-selected', isEntry ? 'true' : 'false');
  els.tabRosterBtn.classList.toggle('is-active', !isEntry);
  els.tabRosterBtn.setAttribute('aria-selected', !isEntry ? 'true' : 'false');

  els.panelEntry.hidden = !isEntry;
  els.panelRoster.hidden = isEntry;
}

function setGender(gender) {
  selectedGender = gender;
  const buttons = els.genderGroup.querySelectorAll('.seg-btn');
  for (const btn of buttons) {
    const active = btn.dataset.gender === selectedGender;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  }
}

function setExtendedOpen(isOpen, shouldSave = true) {
  state.showExtended = Boolean(isOpen);
  els.extendedFields.hidden = !state.showExtended;
  els.extendToggleBtn.setAttribute('aria-expanded', state.showExtended ? 'true' : 'false');
  els.extendToggleIcon.textContent = state.showExtended ? '−' : '＋';
  els.extendToggleLabel.textContent = state.showExtended
    ? '收合進階欄位（英文姓名・備註）'
    : '展開進階欄位（英文姓名・備註）';
  if (shouldSave) persist();
}

function updateLiveValidation() {
  const passportVal = els.passportInput.value;
  const idVal = els.nationalIdInput.value;

  // Passport hint
  const pCheck = validatePassport(passportVal);
  els.passportInput.classList.toggle('is-warn', pCheck.status === 'warn');
  els.passportInput.classList.toggle('is-valid', pCheck.status === 'valid');
  if (pCheck.message) {
    els.passportHint.hidden = false;
    els.passportHint.textContent = pCheck.message;
    els.passportHint.className = `field-hint is-${pCheck.status}`;
  } else {
    els.passportHint.hidden = true;
    els.passportHint.textContent = '';
  }

  // National ID hint
  const idCheck = validateTaiwanId(idVal, selectedGender);
  els.nationalIdInput.classList.toggle('is-warn', idCheck.status === 'warn');
  els.nationalIdInput.classList.toggle('is-valid', idCheck.status === 'valid');
  if (idCheck.message) {
    els.nationalIdHint.hidden = false;
    els.nationalIdHint.textContent = idCheck.status === 'valid' ? `✓ ${idCheck.message}` : `⚠ ${idCheck.message}`;
    els.nationalIdHint.className = `field-hint is-${idCheck.status}`;
  } else {
    els.nationalIdHint.hidden = true;
    els.nationalIdHint.textContent = '';
  }

  // Duplicate soft warning
  const dups = findDuplicates(
    state.records,
    { passportNo: passportVal, nationalId: idVal },
    editingId
  );
  if (dups.length > 0) {
    const lines = dups.map(
      (d) => `• ${d.label}「${d.value}」已存在於「${d.existingName}」`
    );
    els.duplicateAlert.innerHTML = `<strong>重複資料提醒（仍可儲存）</strong><br>${lines
      .map(escapeHtml)
      .join('<br>')}`;
    els.duplicateAlert.hidden = false;
  } else {
    els.duplicateAlert.hidden = true;
    els.duplicateAlert.textContent = '';
  }
}

function resetForm() {
  editingId = null;
  els.form.reset();
  setGender('');
  els.formHeading.textContent = '新增資料';
  els.editModeBadge.hidden = true;
  els.submitBtn.textContent = '加入名單';
  els.cancelEditBtn.hidden = true;
  els.formError.hidden = true;
  els.formError.textContent = '';
  updateLiveValidation();
  renderList();
}

function enterEditMode(id) {
  const record = state.records.find((r) => r.id === id);
  if (!record) return;

  editingId = record.id;
  els.nameInput.value = record.name;
  setGender(record.gender);
  els.passportInput.value = record.passportNo;
  els.nationalIdInput.value = record.nationalId;
  els.englishNameInput.value = record.englishName;
  els.birthDateInput.value = record.birthDate;
  els.phoneInput.value = record.phone;
  els.noteInput.value = record.note;

  const hasExtended = Boolean(record.englishName || record.note);
  if (hasExtended && !state.showExtended) {
    setExtendedOpen(true, true);
  }

  els.formHeading.textContent = `編輯「${record.name}」`;
  els.editModeBadge.hidden = false;
  els.submitBtn.textContent = '儲存變更';
  els.cancelEditBtn.hidden = false;
  els.formError.hidden = true;

  updateLiveValidation();
  renderList();
  switchTab('entry');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  els.nameInput.focus();
}

function formatDisplayValue(key, rawValue) {
  const value = String(rawValue ?? '').trim();
  if (!value) return '';
  if (state.maskSensitive && (key === 'passportNo' || key === 'nationalId')) {
    return maskSensitiveValue(value);
  }
  return value;
}

function getFilteredRecords() {
  const q = searchQuery.trim().toLowerCase();
  if (!q) {
    return state.records.map((record, originalIndex) => ({ record, originalIndex }));
  }
  return state.records
    .map((record, originalIndex) => ({ record, originalIndex }))
    .filter(({ record }) => {
      const hay = [
        record.name,
        record.gender,
        record.passportNo,
        record.nationalId,
        record.englishName,
        record.birthDate,
        record.phone,
        record.note,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
}

function renderList() {
  const total = state.records.length;
  els.countBadge.textContent = `${total} 筆`;
  els.tabCountBadge.textContent = `${total} 筆`;
  els.maskToggleBtn.classList.toggle('is-active', state.maskSensitive);
  els.maskToggleBtn.setAttribute('aria-pressed', state.maskSensitive ? 'true' : 'false');
  els.maskToggleBtn.textContent = state.maskSensitive ? '🙈 顯示證號' : '👁 遮罩證號';

  els.searchRow.hidden = total === 0;
  const filtered = getFilteredRecords();

  if (searchQuery.trim()) {
    els.searchMeta.hidden = false;
    els.searchMeta.textContent = `符合 ${filtered.length} / ${total} 筆`;
  } else {
    els.searchMeta.hidden = true;
  }

  if (filtered.length === 0) {
    els.emptyState.hidden = false;
    els.tableWrap.hidden = true;
    els.cardList.hidden = true;
    if (total === 0) {
      els.emptyTitle.textContent = '目前還沒有名單資料';
      els.emptyDesc.textContent =
        '請切到「新增資料」分頁填寫並加入名單，完成後即可隨時一鍵匯出標準 Excel（.xlsx）。';
      els.goEntryBtn.hidden = false;
    } else {
      els.emptyTitle.textContent = '找不到符合搜尋條件的資料';
      els.emptyDesc.textContent = '請換個關鍵字，或清空搜尋框查看全部名單。';
      els.goEntryBtn.hidden = true;
    }
    return;
  }

  els.emptyState.hidden = true;
  els.tableWrap.hidden = false;
  els.cardList.hidden = false;

  const visibleColumns = resolveExportColumns(state.records, false);
  const hasExtCols = visibleColumns.length > 7;

  // Render Table Header
  els.thead.innerHTML = `<tr>${visibleColumns
    .map((col) => {
      const cls = col.align === 'center' ? ' class="col-center"' : '';
      return `<th${cls}>${escapeHtml(col.header)}</th>`;
    })
    .join('')}<th class="col-center">操作</th></tr>`;

  // Render Table Body
  els.tbody.innerHTML = filtered
    .map(({ record, originalIndex }) => {
      const editingClass = record.id === editingId ? ' class="is-editing"' : '';
      const cells = visibleColumns
        .map((col) => {
          if (col.key === '__index') {
            return `<td class="col-center">${originalIndex + 1}</td>`;
          }
          if (col.key === 'name') {
            return `<td class="cell-name">${escapeHtml(record.name)}</td>`;
          }
          if (col.key === 'gender') {
            if (!record.gender) return `<td class="col-center cell-empty">—</td>`;
            return `<td class="col-center"><span class="gender-tag" data-gender="${escapeHtml(
              record.gender
            )}">${escapeHtml(record.gender)}</span></td>`;
          }
          const raw = record[col.key];
          if (!raw) return `<td class="cell-empty">—</td>`;
          const isMono = col.key === 'passportNo' || col.key === 'nationalId' || col.key === 'phone';
          const cls = [
            col.align === 'center' ? 'col-center' : '',
            isMono ? 'mono' : '',
          ]
            .filter(Boolean)
            .join(' ');
          const display = formatDisplayValue(col.key, raw);
          return `<td${cls ? ` class="${cls}"` : ''}>${escapeHtml(display)}</td>`;
        })
        .join('');

      return `<tr${editingClass}>${cells}<td class="col-center"><div class="row-actions">
        <button type="button" class="btn btn-soft btn-sm" data-action="edit" data-id="${escapeHtml(
          record.id
        )}">編輯</button>
        <button type="button" class="btn btn-danger-outline btn-sm" data-action="delete" data-id="${escapeHtml(
          record.id
        )}">刪除</button>
      </div></td></tr>`;
    })
    .join('');

  // Render Mobile Cards
  els.cardList.innerHTML = filtered
    .map(({ record, originalIndex }) => {
      const editingClass = record.id === editingId ? ' is-editing' : '';
      const genderHtml = record.gender
        ? `<span class="gender-tag" data-gender="${escapeHtml(record.gender)}">${escapeHtml(
            record.gender
          )}</span>`
        : '';

      const metaRows = [
        ['聯絡電話', record.phone, true],
        ['身分證字號', formatDisplayValue('nationalId', record.nationalId), true],
        ['出生年月日', record.birthDate, false],
        ['護照號碼', formatDisplayValue('passportNo', record.passportNo), true],
      ];
      if (hasExtCols) {
        if (record.englishName) metaRows.push(['英文姓名', record.englishName, true]);
        if (record.note) metaRows.push(['備註', record.note, false]);
      }

      const metaHtml = metaRows
        .map(
          ([label, val, mono]) =>
            `<span class="member-meta-label">${escapeHtml(label)}</span>` +
            `<span class="member-meta-val${mono ? ' mono' : ''}${
              val ? '' : ' cell-empty'
            }">${escapeHtml(val || '—')}</span>`
        )
        .join('');

      return `<article class="member-card${editingClass}">
        <div class="member-card-head">
          <div class="member-card-title">
            <span class="member-idx">#${originalIndex + 1}</span>
            <strong>${escapeHtml(record.name)}</strong>
            ${genderHtml}
          </div>
        </div>
        <div class="member-meta-grid">${metaHtml}</div>
        <div class="member-card-actions">
          <button type="button" class="btn btn-soft btn-sm" data-action="edit" data-id="${escapeHtml(
            record.id
          )}">編輯</button>
          <button type="button" class="btn btn-danger-outline btn-sm" data-action="delete" data-id="${escapeHtml(
            record.id
          )}">刪除</button>
        </div>
      </article>`;
    })
    .join('');
}

function uint8ToBase64(bytes) {
  const CHUNK_SIZE = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK_SIZE));
  }
  return btoa(binary);
}

function isOpaqueOrLocalOrigin() {
  try {
    return (
      window.location.origin === 'null' ||
      window.location.protocol === 'about:' ||
      window.location.protocol === 'data:' ||
      window.location.protocol === 'file:'
    );
  } catch {
    return true;
  }
}

function triggerDownload(bytes, mimeType, filename) {
  const a = document.createElement('a');
  let revokeUrl = null;
  if (isOpaqueOrLocalOrigin()) {
    a.href = `data:${mimeType};base64,${uint8ToBase64(bytes)}`;
  } else {
    const blob = new Blob([bytes], { type: mimeType });
    const url = URL.createObjectURL(blob);
    a.href = url;
    revokeUrl = url;
  }
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => a.remove(), 100);
  if (revokeUrl) {
    setTimeout(() => URL.revokeObjectURL(revokeUrl), 60000);
  }
}

function getExportBaseName() {
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, '0');
  const d = String(today.getDate()).padStart(2, '0');
  return `${sanitizeFilename(state.title)}_${y}${m}${d}`;
}

function handleExportXlsx() {
  if (state.records.length === 0) {
    showInfo('目前沒有資料可匯出，請先新增名單');
    switchTab('entry');
    els.nameInput.focus();
    return;
  }
  const bytes = buildXlsxBytes({
    title: state.title,
    records: state.records,
    includeAllExtended,
  });
  const filename = `${getExportBaseName()}.xlsx`;
  triggerDownload(
    bytes,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    filename
  );
  showInfo(`已匯出 ${filename}（${state.records.length} 筆）`);
}

function handleExportCsv() {
  if (state.records.length === 0) {
    setBackupFeedback('目前沒有資料可匯出', true);
    return;
  }
  const csv = buildCsvString({
    records: state.records,
    includeAllExtended,
  });
  const filename = `${getExportBaseName()}.csv`;
  triggerDownload(textEncoder.encode(csv), 'text/csv;charset=utf-8', filename);
  setBackupFeedback(`已匯出 ${filename}`);
}

function handleExportJson() {
  const json = serializeBackup(state);
  const filename = `${getExportBaseName()}_備份.json`;
  triggerDownload(textEncoder.encode(json), 'application/json;charset=utf-8', filename);
  setBackupFeedback(`已下載備份檔 ${filename}`);
}

function handleDelete(id) {
  const idx = state.records.findIndex((r) => r.id === id);
  if (idx === -1) return;
  const [removed] = state.records.splice(idx, 1);
  if (editingId === id) {
    resetForm();
  }
  persist();
  renderList();
  updateLiveValidation();
  showUndo(removed, idx);
}

// Event Listeners
els.tabEntryBtn.addEventListener('click', () => switchTab('entry'));
els.tabRosterBtn.addEventListener('click', () => switchTab('roster'));
els.goEntryBtn.addEventListener('click', () => {
  switchTab('entry');
  els.nameInput.focus();
});

els.genderGroup.addEventListener('click', (event) => {
  const btn = event.target.closest('.seg-btn');
  if (!btn) return;
  const val = btn.dataset.gender;
  setGender(selectedGender === val ? '' : val);
  updateLiveValidation();
});

els.passportInput.addEventListener('input', () => {
  const start = els.passportInput.selectionStart;
  const next = normalizeUpperCompact(els.passportInput.value);
  if (els.passportInput.value !== next) {
    els.passportInput.value = next;
    if (start !== null) {
      els.passportInput.setSelectionRange(Math.min(start, next.length), Math.min(start, next.length));
    }
  }
  updateLiveValidation();
});

els.nationalIdInput.addEventListener('input', () => {
  const start = els.nationalIdInput.selectionStart;
  const next = normalizeUpperCompact(els.nationalIdInput.value);
  if (els.nationalIdInput.value !== next) {
    els.nationalIdInput.value = next;
    if (start !== null) {
      els.nationalIdInput.setSelectionRange(Math.min(start, next.length), Math.min(start, next.length));
    }
  }
  updateLiveValidation();
});

els.englishNameInput.addEventListener('blur', () => {
  els.englishNameInput.value = normalizeEnglishName(els.englishNameInput.value);
});

els.extendToggleBtn.addEventListener('click', () => {
  setExtendedOpen(!state.showExtended, true);
});

els.cancelEditBtn.addEventListener('click', () => {
  resetForm();
  switchTab('roster');
});

els.form.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = els.nameInput.value.trim();
  if (!name) {
    els.formError.textContent = '請輸入姓名（必填欄位）';
    els.formError.hidden = false;
    els.nameInput.focus();
    return;
  }

  const payload = {
    name,
    gender: selectedGender,
    passportNo: normalizeUpperCompact(els.passportInput.value),
    nationalId: normalizeUpperCompact(els.nationalIdInput.value),
    englishName: normalizeEnglishName(els.englishNameInput.value),
    birthDate: els.birthDateInput.value.trim(),
    phone: els.phoneInput.value.trim(),
    note: els.noteInput.value.trim(),
  };

  if (editingId) {
    const idx = state.records.findIndex((r) => r.id === editingId);
    if (idx !== -1) {
      state.records[idx] = updateRecordFields(state.records[idx], payload);
      persist();
      showInfo(`已更新「${name}」`);
    }
    resetForm();
    switchTab('roster');
    return;
  }

  const created = createRecord(payload);
  state.records.push(created);
  persist();
  resetForm();
  showInfo(`已加入「${created.name}」（共 ${state.records.length} 筆）`);
  els.nameInput.focus();
});

els.titleInput.addEventListener('input', () => {
  state.title = els.titleInput.value.trim() || '人員名單';
  persist();
});

els.titleInput.addEventListener('blur', () => {
  els.titleInput.value = state.title;
});

els.maskToggleBtn.addEventListener('click', () => {
  state.maskSensitive = !state.maskSensitive;
  persist();
  renderList();
});

els.exportXlsxBtn.addEventListener('click', handleExportXlsx);

els.searchInput.addEventListener('input', () => {
  searchQuery = els.searchInput.value;
  renderList();
});

function handleListClick(event) {
  const btn = event.target.closest('button[data-action]');
  if (!btn) return;
  const { action, id } = btn.dataset;
  if (action === 'edit') {
    enterEditMode(id);
  } else if (action === 'delete') {
    handleDelete(id);
  }
}

els.tbody.addEventListener('click', handleListClick);
els.cardList.addEventListener('click', handleListClick);

els.undoBtn.addEventListener('click', () => {
  if (!lastDeleted) return;
  clearTimeout(undoTimer);
  const insertAt = Math.min(lastDeleted.index, state.records.length);
  state.records.splice(insertAt, 0, lastDeleted.record);
  lastDeleted = null;
  els.undoToast.hidden = true;
  persist();
  renderList();
  updateLiveValidation();
  showInfo('已復原刪除的資料');
});

// Dialogs
document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const dialog = document.getElementById(btn.dataset.closeDialog);
    if (dialog && dialog.open) dialog.close();
  });
});

els.backupBtn.addEventListener('click', () => {
  setBackupFeedback('');
  els.exportIncludeAllExt.checked = includeAllExtended;
  els.backupDialog.showModal();
});

els.exportIncludeAllExt.addEventListener('change', () => {
  includeAllExtended = els.exportIncludeAllExt.checked;
});

els.dialogExportXlsxBtn.addEventListener('click', () => {
  handleExportXlsx();
  if (state.records.length > 0) {
    setBackupFeedback('已開始下載 Excel (.xlsx)');
  }
});

els.exportCsvBtn.addEventListener('click', handleExportCsv);
els.exportJsonBtn.addEventListener('click', handleExportJson);

els.importJsonInput.addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;
  try {
    const text = await file.text();
    const imported = parseBackup(text);
    state.title = imported.title;
    state.records = imported.records;
    els.titleInput.value = state.title;
    if (imported.showExtended) setExtendedOpen(true, false);
    persist();
    resetForm();
    renderList();
    setBackupFeedback(`已成功還原 ${imported.records.length} 筆名單資料`);
    showInfo(`已還原 ${imported.records.length} 筆名單`);
  } catch (err) {
    setBackupFeedback(err.message || '匯入失敗，請確認檔案格式', true);
  }
});

els.clearAllBtn.addEventListener('click', () => {
  if (state.records.length === 0) {
    setBackupFeedback('目前名單已經是空的');
    return;
  }
  els.confirmMessage.textContent = `確定要清空目前全部 ${state.records.length} 筆名單資料嗎？此操作無法復原，建議先匯出 Excel 或下載 JSON 備份。`;
  els.confirmDialog.showModal();
});

els.confirmOkBtn.addEventListener('click', () => {
  state.records = [];
  searchQuery = '';
  els.searchInput.value = '';
  resetForm();
  persist();
  renderList();
  els.confirmDialog.close();
  if (els.backupDialog.open) els.backupDialog.close();
  showInfo('已清空全部名單資料');
});

els.updateReloadBtn.addEventListener('click', () => {
  pwaCtrl?.applyUpdate();
});

// ===== Quick Fill: Apply Parsed Fields, Local OCR Scan & Smart Paste =====
const PARSED_FIELD_LABELS = [
  ['name', '姓名', false],
  ['gender', '性別', false],
  ['phone', '聯絡電話', true],
  ['nationalId', '身分證字號', true],
  ['birthDate', '出生年月日', true],
  ['passportNo', '護照號碼', true],
  ['englishName', '英文姓名', true],
  ['note', '備註', false],
];

function renderParsedPreview(result, containerEl, gridEl, badgesEl) {
  if (!result || result.matchedKeys.length === 0) {
    containerEl.hidden = false;
    badgesEl.innerHTML = '';
    gridEl.innerHTML =
      '<p class="parsed-empty">未偵測到可自動填入的欄位，可試著旋轉圖片、拍清楚一點，或於表單手動微調。</p>';
    return false;
  }

  containerEl.hidden = false;
  badgesEl.innerHTML = (result.badges || [])
    .map((b) => {
      const warn = b.includes('核對') ? ' is-warn' : '';
      return `<span class="parsed-badge${warn}">${escapeHtml(b)}</span>`;
    })
    .join('');

  gridEl.innerHTML = PARSED_FIELD_LABELS.filter(([key]) => Boolean(result.fields[key]))
    .map(
      ([key, label, mono]) =>
        `<div class="parsed-chip">
          <span class="parsed-chip-label">${escapeHtml(label)}</span>
          <span class="parsed-chip-val${mono ? ' mono' : ''}">${escapeHtml(result.fields[key])}</span>
        </div>`
    )
    .join('');

  return true;
}

function applyParsedFields(fields, { overwriteExisting = false } = {}) {
  if (!fields || typeof fields !== 'object') return 0;
  let filledCount = 0;

  const applyInput = (inputEl, value) => {
    const clean = String(value ?? '').trim();
    if (!clean) return;
    if (!overwriteExisting && inputEl.value.trim() !== '') return;
    inputEl.value = clean;
    filledCount += 1;
  };

  applyInput(els.nameInput, fields.name);
  if (fields.gender && (overwriteExisting || !selectedGender)) {
    setGender(fields.gender);
    filledCount += 1;
  }
  applyInput(els.phoneInput, fields.phone);
  applyInput(els.nationalIdInput, fields.nationalId);
  applyInput(els.birthDateInput, fields.birthDate);
  applyInput(els.passportInput, fields.passportNo);
  applyInput(els.englishNameInput, fields.englishName);
  applyInput(els.noteInput, fields.note);

  if (
    (els.englishNameInput.value.trim() || els.noteInput.value.trim()) &&
    !state.showExtended
  ) {
    setExtendedOpen(true, true);
  }

  els.formError.hidden = true;
  updateLiveValidation();
  return filledCount;
}

function clearScanPreviewUrl() {
  if (scanPreviewUrl) {
    URL.revokeObjectURL(scanPreviewUrl);
    scanPreviewUrl = null;
  }
}

function updateScanDocTypeUI() {
  els.scanDoctypeGroup.querySelectorAll('.seg-btn').forEach((btn) => {
    const active = btn.dataset.doctype === scanDocType;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });

  if (scanDocType === 'passport') {
    els.scanTip.innerHTML =
      '請將護照<strong>底部兩行英文機讀碼（MRZ）</strong>拍清楚且保持水平，可自動抓護照號碼、英文名、生日、性別與身分證字號。';
  } else {
    els.scanTip.innerHTML =
      '適用<strong>台灣身分證或中文證件照片</strong>（自動將民國年轉西元年並抓出身分證與性別；中文姓名若反光請核對微調）。';
  }
}

function setScanBusy(isBusy) {
  scanBusy = isBusy;
  els.scanRotateBtn.disabled = isBusy;
  els.scanRescanBtn.disabled = isBusy;
  if (isBusy) {
    els.scanApplyBtn.disabled = true;
  }
}

async function runLocalOcr() {
  if (!scanFile || scanBusy) return;
  setScanBusy(true);
  els.scanError.hidden = true;
  els.scanResult.hidden = true;
  els.scanOverwriteRow.hidden = true;
  els.scanProgress.hidden = false;
  els.scanProgressText.textContent = '準備本機辨識…';
  els.scanProgressPct.textContent = '5%';
  els.scanProgressBar.style.width = '5%';

  try {
    const result = await recognizeDocumentImage(scanFile, {
      docType: scanDocType,
      rotation: scanRotation,
      onProgress: ({ stage, progress }) => {
        const pct = Math.max(0, Math.min(100, Math.round((progress || 0) * 100)));
        els.scanProgressText.textContent = stage || '辨識中…';
        els.scanProgressPct.textContent = `${pct}%`;
        els.scanProgressBar.style.width = `${pct}%`;
      },
    });

    scanParsed = result;
    els.scanRawText.textContent = result.rawText || '（無辨識文字）';
    const hasFields = renderParsedPreview(
      result,
      els.scanResult,
      els.scanParsedGrid,
      els.scanBadges
    );
    els.scanOverwriteRow.hidden = !hasFields;
    els.scanApplyBtn.disabled = !hasFields;
  } catch (err) {
    scanParsed = null;
    els.scanError.textContent =
      err?.message || '圖片辨識失敗（首次使用需連網下載本機模型，或請確認圖片清晰度）';
    els.scanError.hidden = false;
    els.scanApplyBtn.disabled = true;
  } finally {
    els.scanProgress.hidden = true;
    setScanBusy(false);
  }
}

function handleSelectedScanFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    els.scanError.textContent = '請選擇圖片檔案（JPG、PNG、HEIC 等）';
    els.scanError.hidden = false;
    return;
  }
  clearScanPreviewUrl();
  scanFile = file;
  scanRotation = 0;
  scanParsed = null;
  scanPreviewUrl = URL.createObjectURL(file);
  els.scanPreviewImg.src = scanPreviewUrl;
  els.scanPreviewImg.style.transform = 'rotate(0deg)';
  els.scanRotLabel.textContent = '0°';
  els.scanPreviewWrap.hidden = false;
  runLocalOcr();
}

function updateSmartPastePreview() {
  const raw = els.pasteTextarea.value;
  if (!raw.trim()) {
    pasteParsed = null;
    els.pasteResult.hidden = true;
    els.pasteApplyBtn.disabled = true;
    return;
  }
  pasteParsed = parseSmartText(raw, { mode: 'auto' });
  const hasFields = renderParsedPreview(
    pasteParsed,
    els.pasteResult,
    els.pasteParsedGrid,
    els.pasteBadges
  );
  els.pasteApplyBtn.disabled = !hasFields;
}

els.openScanBtn.addEventListener('click', () => {
  updateScanDocTypeUI();
  els.scanError.hidden = true;
  els.scanDialog.showModal();
});

els.scanDoctypeGroup.addEventListener('click', (event) => {
  const btn = event.target.closest('.seg-btn');
  if (!btn || scanBusy) return;
  const nextType = btn.dataset.doctype;
  if (nextType === scanDocType) return;
  scanDocType = nextType;
  updateScanDocTypeUI();
  if (scanFile) {
    runLocalOcr();
  }
});

els.scanCameraInput.addEventListener('change', (event) => {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (file) handleSelectedScanFile(file);
});

els.scanFileInput.addEventListener('change', (event) => {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (file) handleSelectedScanFile(file);
});

els.scanDropzone.addEventListener('dragover', (event) => {
  event.preventDefault();
  els.scanDropzone.classList.add('is-dragover');
});

els.scanDropzone.addEventListener('dragleave', () => {
  els.scanDropzone.classList.remove('is-dragover');
});

els.scanDropzone.addEventListener('drop', (event) => {
  event.preventDefault();
  els.scanDropzone.classList.remove('is-dragover');
  const file = event.dataTransfer?.files?.[0];
  if (file) handleSelectedScanFile(file);
});

els.scanDialog.addEventListener('paste', (event) => {
  const items = event.clipboardData?.items;
  if (!items) return;
  for (const item of items) {
    if (item.type && item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) {
        event.preventDefault();
        handleSelectedScanFile(file);
        break;
      }
    }
  }
});

els.scanRotateBtn.addEventListener('click', () => {
  if (!scanFile || scanBusy) return;
  scanRotation = (scanRotation + 90) % 360;
  els.scanPreviewImg.style.transform = `rotate(${scanRotation}deg)`;
  els.scanRotLabel.textContent = `${scanRotation}°`;
  runLocalOcr();
});

els.scanRescanBtn.addEventListener('click', () => {
  if (scanFile && !scanBusy) runLocalOcr();
});

els.scanApplyBtn.addEventListener('click', () => {
  if (!scanParsed || scanParsed.matchedKeys.length === 0) return;
  const count = applyParsedFields(scanParsed.fields, {
    overwriteExisting: els.scanOverwriteCheck.checked,
  });
  els.scanDialog.close();
  if (count > 0) {
    showInfo(`已自動填入 ${count} 個欄位，請核對後加入名單`);
  } else {
    showInfo('對應欄位皆已有內容（若要覆蓋請勾選「覆蓋已填寫的欄位」）');
  }
  els.nameInput.focus();
});

els.scanDialog.addEventListener('close', () => {
  if (!scanBusy) {
    clearScanPreviewUrl();
    scanFile = null;
    scanParsed = null;
    scanRotation = 0;
    els.scanPreviewImg.removeAttribute('src');
    els.scanPreviewWrap.hidden = true;
    els.scanResult.hidden = true;
    els.scanOverwriteRow.hidden = true;
    els.scanApplyBtn.disabled = true;
  }
});

els.openPasteBtn.addEventListener('click', () => {
  els.pasteDialog.showModal();
  updateSmartPastePreview();
  setTimeout(() => els.pasteTextarea.focus(), 30);
});

els.pasteTextarea.addEventListener('input', updateSmartPastePreview);

els.pasteClipboardBtn.addEventListener('click', async () => {
  try {
    if (navigator.clipboard && navigator.clipboard.readText) {
      const text = await navigator.clipboard.readText();
      if (text) {
        els.pasteTextarea.value = text;
        updateSmartPastePreview();
        return;
      }
    }
    showInfo('剪貼簿是空的，或請直接長按輸入框貼上');
  } catch {
    showInfo('瀏覽器未開放自動讀取剪貼簿，請直接於下方框內貼上');
    els.pasteTextarea.focus();
  }
});

els.pasteClearBtn.addEventListener('click', () => {
  els.pasteTextarea.value = '';
  updateSmartPastePreview();
  els.pasteTextarea.focus();
});

els.pasteApplyBtn.addEventListener('click', () => {
  if (!pasteParsed || pasteParsed.matchedKeys.length === 0) return;
  const count = applyParsedFields(pasteParsed.fields, {
    overwriteExisting: els.pasteOverwriteCheck.checked,
  });
  els.pasteTextarea.value = '';
  pasteParsed = null;
  els.pasteResult.hidden = true;
  els.pasteApplyBtn.disabled = true;
  els.pasteDialog.close();
  if (count > 0) {
    showInfo(`已智慧填入 ${count} 個欄位，請核對後加入名單`);
  } else {
    showInfo('對應欄位皆已有內容（若要覆蓋請勾選「覆蓋已填寫的欄位」）');
  }
  els.nameInput.focus();
});

// Close modal on backdrop click
for (const dialog of [els.backupDialog, els.confirmDialog, els.scanDialog, els.pasteDialog]) {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}

// Initial Render
els.titleInput.value = state.title;
setExtendedOpen(state.showExtended, false);
renderList();
switchTab('entry');

// PWA
pwaCtrl = initPWA({
  onStatusChange: ({ state: st, label }) => {
    els.statusPill.dataset.state = st;
    els.statusText.textContent = `🔒 ${label}`;
  },
  onUpdateAvailable: () => {
    els.updateToast.hidden = false;
  },
});
