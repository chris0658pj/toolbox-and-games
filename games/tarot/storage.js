const PREFIX = 'tag_app:tarot:';
const BACKUP_VERSION = 1;

function fullKey(key) {
  return `${PREFIX}${key}`;
}

export function isStorageAvailable() {
  try {
    const probe = `${PREFIX}__probe__`;
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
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

export function removeItem(key) {
  try {
    localStorage.removeItem(fullKey(key));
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
    app: 'tarot',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export function importBackup(jsonString) {
  const parsed = JSON.parse(jsonString);
  const validApp =
    parsed &&
    typeof parsed === 'object' &&
    (parsed.app === 'tarot' || parsed.app === 'toolbox-and-games') &&
    parsed.data &&
    typeof parsed.data === 'object';

  if (!validApp) {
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
