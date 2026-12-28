// Zero-dependency IndexedDB key-value persistence layer (100% offline, hundreds of MB capacity).
// Automatically migrates existing localStorage data on first load and mirrors best-effort writes
// so existing saves are never lost and quota errors on large worlds (UEFA + CONCACAF + etc.) never drop data.

const DB_NAME = 'dice-football-hub-idb';
const DB_VERSION = 1;
const STORE_NAME = 'kv';

let dbPromise: Promise<IDBDatabase | null> | null = null;

export function isIndexedDbAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined' && window.indexedDB !== null;
  } catch {
    return false;
  }
}

export function resetIdbConnectionForTests(): void {
  dbPromise = null;
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (!isIndexedDbAvailable()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        try {
          const db = request.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        } catch {
          // Ignore upgrade errors
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          try {
            db.close();
          } catch {
            // Ignore close errors
          }
          dbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };

      request.onblocked = () => {
        dbPromise = null;
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

export async function idbGet<T = string>(key: string): Promise<T | null> {
  const db = await openDatabase();
  if (!db) return null;

  return new Promise<T | null>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        resolve(req.result === undefined ? null : (req.result as T));
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbSet<T = string>(key: string, value: T): Promise<boolean> {
  const db = await openDatabase();
  if (!db) return false;

  return new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function idbRemove(key: string): Promise<boolean> {
  const db = await openDatabase();
  if (!db) return false;

  return new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function idbGetMany(keys: readonly string[]): Promise<Record<string, string | null>> {
  const out: Record<string, string | null> = {};
  for (const k of keys) out[k] = null;

  const db = await openDatabase();
  if (!db || keys.length === 0) return out;

  return new Promise<Record<string, string | null>>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      let remaining = keys.length;
      const done = () => {
        remaining -= 1;
        if (remaining <= 0) resolve(out);
      };
      for (const key of keys) {
        const req = store.get(key);
        req.onsuccess = () => {
          out[key] = req.result === undefined || req.result === null ? null : String(req.result);
          done();
        };
        req.onerror = () => done();
      }
      tx.onerror = () => resolve(out);
    } catch {
      resolve(out);
    }
  });
}

export async function idbSetMany(entries: Record<string, string>): Promise<boolean> {
  const keys = Object.keys(entries);
  if (keys.length === 0) return true;

  const db = await openDatabase();
  if (!db) return false;

  return new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const key of keys) {
        store.put(entries[key], key);
      }
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface IdBAdapter {
  getMany(keys: readonly string[]): Promise<Record<string, string | null>>;
  setMany(entries: Record<string, string>): Promise<boolean>;
}

const defaultAdapter: IdBAdapter = {
  getMany: idbGetMany,
  setMany: idbSetMany
};

export interface HydrateResult {
  values: Record<string, string | null>;
  migratedKeys: string[];
  fromIdbKeys: string[];
}

/**
 * Hydrates a batch of string keys from IndexedDB.
 * Any key missing in IndexedDB but present in localStorage is automatically
 * migrated into IndexedDB (leaving localStorage intact as backup).
 */
export async function hydrateKeysWithMigration(
  keys: readonly string[],
  localStorageRef: StorageLike | null = typeof window !== 'undefined' ? (() => { try { return window.localStorage; } catch { return null; } })() : null,
  adapter: IdBAdapter = defaultAdapter
): Promise<HydrateResult> {
  const idbValues = await adapter.getMany(keys);
  const values: Record<string, string | null> = {};
  const toMigrate: Record<string, string> = {};
  const fromIdbKeys: string[] = [];

  for (const key of keys) {
    const idbVal = idbValues[key];
    if (typeof idbVal === 'string') {
      values[key] = idbVal;
      fromIdbKeys.push(key);
      continue;
    }
    let lsVal: string | null = null;
    if (localStorageRef) {
      try {
        lsVal = localStorageRef.getItem(key);
      } catch {
        lsVal = null;
      }
    }
    values[key] = lsVal;
    if (typeof lsVal === 'string') {
      toMigrate[key] = lsVal;
    }
  }

  const migratedKeys = Object.keys(toMigrate);
  if (migratedKeys.length > 0) {
    await adapter.setMany(toMigrate);
  }

  return { values, migratedKeys, fromIdbKeys };
}

/**
 * Writes full JSON payload to IndexedDB asynchronously, and best-effort mirrors
 * an optionally pruned payload to localStorage without throwing on QuotaExceededError.
 */
export function persistJsonHybrid(
  key: string,
  fullValue: unknown,
  options?: {
    mirrorToLocalStorage?: boolean;
    localStorageValue?: unknown;
    localStorageRef?: StorageLike | null;
    writeFn?: (k: string, serialized: string) => Promise<boolean>;
  }
): void {
  let fullSerialized: string;
  try {
    fullSerialized = JSON.stringify(fullValue);
  } catch {
    return;
  }

  const writer = options?.writeFn ?? idbSet;
  void writer(key, fullSerialized);

  const shouldMirror = options?.mirrorToLocalStorage !== false;
  if (!shouldMirror) return;

  const ls =
    options?.localStorageRef !== undefined
      ? options.localStorageRef
      : typeof window !== 'undefined'
        ? (() => { try { return window.localStorage; } catch { return null; } })()
        : null;
  if (!ls) return;

  try {
    const lsSerialized =
      options?.localStorageValue !== undefined
        ? JSON.stringify(options.localStorageValue)
        : fullSerialized;
    ls.setItem(key, lsSerialized);
  } catch {
    // Expected if localStorage hits ~5MB quota; IndexedDB already holds the full snapshot.
  }
}

/**
 * Removes a key from both IndexedDB and localStorage.
 */
export function removeKeyHybrid(key: string): void {
  void idbRemove(key);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors
  }
}
