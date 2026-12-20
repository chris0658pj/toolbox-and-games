const PREFIX = 'tag_app:iching:';
const BACKUP_VERSION = 1;

function fullKey(key) {
  return `${PREFIX}${key}`;
}

export function getItem(key, fallback = null) {
  try {
    const raw = localStorage.getItem(fullKey(key));
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function setItem(key, value) {
  try {
    localStorage.setItem(fullKey(key), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function exportBackup() {
  const data = {};
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (key && key.startsWith(PREFIX)) {
      data[key] = localStorage.getItem(key);
    }
  }
  return {
    app: 'iching',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export function importBackup(jsonString) {
  const parsed = JSON.parse(jsonString);
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    parsed.app !== 'iching' ||
    !parsed.data ||
    typeof parsed.data !== 'object'
  ) {
    throw new Error('備份檔格式不正確');
  }

  let restored = 0;
  for (const [key, value] of Object.entries(parsed.data)) {
    if (key.startsWith(PREFIX) && typeof value === 'string') {
      localStorage.setItem(key, value);
      restored += 1;
    }
  }
  return restored;
}
