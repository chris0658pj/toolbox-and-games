const PREFIX = 'tag_app:';
const BACKUP_VERSION = 1;

function fullKey(namespace, key) {
  return `${PREFIX}${namespace}:${key}`;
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

export function getItem(namespace, key, fallback = null) {
  try {
    const raw = localStorage.getItem(fullKey(namespace, key));
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function setItem(namespace, key, value) {
  try {
    localStorage.setItem(fullKey(namespace, key), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeItem(namespace, key) {
  try {
    localStorage.removeItem(fullKey(namespace, key));
    return true;
  } catch {
    return false;
  }
}

export function countKeys() {
  let count = 0;
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith(PREFIX)) count += 1;
    }
  } catch {
    return 0;
  }
  return count;
}

export function exportAll() {
  const data = {};
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (key && key.startsWith(PREFIX)) {
      data[key] = localStorage.getItem(key);
    }
  }
  return {
    app: 'toolbox-and-games',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export function importAll(jsonString) {
  const parsed = JSON.parse(jsonString);
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    parsed.app !== 'toolbox-and-games' ||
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
