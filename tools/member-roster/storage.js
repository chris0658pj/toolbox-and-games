import { normalizeEnglishName, normalizeUpperCompact } from './validators.js';

export const STORAGE_KEY = 'member_roster_standalone_v1';

const DEFAULT_TITLE = '人員名單';
const VALID_GENDERS = new Set(['', '男', '女', '其他']);

export function createDefaultState() {
  return {
    version: 1,
    title: DEFAULT_TITLE,
    showExtended: false,
    maskSensitive: false,
    records: [],
  };
}

function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `rec_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const now = new Date().toISOString();
  const gender = String(raw.gender ?? '').trim();
  const name = String(raw.name ?? '').trim();
  if (!name) return null;

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : generateId(),
    name,
    gender: VALID_GENDERS.has(gender) ? gender : '',
    passportNo: normalizeUpperCompact(raw.passportNo ?? ''),
    nationalId: normalizeUpperCompact(raw.nationalId ?? ''),
    englishName: normalizeEnglishName(raw.englishName ?? ''),
    birthDate: String(raw.birthDate ?? '').trim(),
    phone: String(raw.phone ?? '').trim(),
    note: String(raw.note ?? '').trim(),
    createdAt: typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : now,
  };
}

export function createRecord(input) {
  const record = normalizeRecord({
    ...input,
    id: generateId(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  if (!record) {
    throw new Error('姓名為必填欄位');
  }
  return record;
}

export function updateRecordFields(existing, input) {
  const record = normalizeRecord({
    ...existing,
    ...input,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  });
  if (!record) {
    throw new Error('姓名為必填欄位');
  }
  return record;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return createDefaultState();
    const records = Array.isArray(parsed.records)
      ? parsed.records.map(normalizeRecord).filter(Boolean)
      : [];
    return {
      version: 1,
      title:
        typeof parsed.title === 'string' && parsed.title.trim()
          ? parsed.title.trim()
          : DEFAULT_TITLE,
      showExtended: Boolean(parsed.showExtended),
      maskSensitive: Boolean(parsed.maskSensitive),
      records,
    };
  } catch {
    return createDefaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function serializeBackup(state) {
  return JSON.stringify(
    {
      app: 'member-roster',
      version: 1,
      exportedAt: new Date().toISOString(),
      title: state.title || DEFAULT_TITLE,
      showExtended: Boolean(state.showExtended),
      records: state.records || [],
    },
    null,
    2
  );
}

export function parseBackup(jsonText) {
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('檔案不是有效的 JSON 格式');
  }

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.records)) {
    throw new Error('備份格式不符：缺少 records 陣列');
  }

  const records = parsed.records.map(normalizeRecord).filter(Boolean);
  if (parsed.records.length > 0 && records.length === 0) {
    throw new Error('備份中沒有有效的名單資料');
  }

  return {
    title:
      typeof parsed.title === 'string' && parsed.title.trim()
        ? parsed.title.trim()
        : DEFAULT_TITLE,
    showExtended: Boolean(parsed.showExtended),
    records,
  };
}
