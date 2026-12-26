const DB_NAME = 'dad_bird_atlas_pwa_v1';
const DB_VERSION = 1;

let dbInstance = null;
let memoryOnly = false;

export function isMemoryOnly() {
  return memoryOnly;
}

export function openAtlasDB() {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      memoryOnly = true;
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (ev) => {
        const db = ev.target.result;
        if (!db.objectStoreNames.contains('photos')) {
          db.createObjectStore('photos', { keyPath: 'id', autoIncrement: true });
        }
        if (!db.objectStoreNames.contains('custom_species')) {
          db.createObjectStore('custom_species', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
      };
      req.onsuccess = (ev) => {
        dbInstance = ev.target.result;
        resolve(dbInstance);
      };
      req.onerror = () => {
        memoryOnly = true;
        resolve(null);
      };
    } catch {
      memoryOnly = true;
      resolve(null);
    }
  });
}

export function dbGetAll(storeName) {
  return new Promise((resolve) => {
    if (!dbInstance) {
      resolve([]);
      return;
    }
    try {
      const tx = dbInstance.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export function dbPut(storeName, value) {
  return new Promise((resolve, reject) => {
    if (!dbInstance) {
      resolve(value.id || Date.now());
      return;
    }
    try {
      const tx = dbInstance.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).put(value);
      req.onsuccess = () => resolve(req.result);
      req.onerror = (err) => reject(err);
    } catch (err) {
      reject(err);
    }
  });
}

export function dbDelete(storeName, key) {
  return new Promise((resolve) => {
    if (!dbInstance) {
      resolve();
      return;
    }
    try {
      const tx = dbInstance.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function dbClear(storeName) {
  return new Promise((resolve) => {
    if (!dbInstance) {
      resolve();
      return;
    }
    try {
      const tx = dbInstance.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).clear();
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
