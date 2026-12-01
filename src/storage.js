import { CACHE_KEY } from './constants.js';

const IDB_NAME = 'velo_ledger_db';
const IDB_STORE = 'workspaces';
const IDB_VERSION = 1;
const HOT_TX_CACHE_LIMIT = 400;

function openWorkspaceDb() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'userId' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function readHotCachedWorkspace() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY));
  } catch {
    return null;
  }
}

export function writeHotCachedWorkspace(workspace) {
  if (!workspace?.userId) return;
  try {
    const hotPayload = {
      ...workspace,
      transactions: Array.isArray(workspace.transactions)
        ? workspace.transactions.slice(0, HOT_TX_CACHE_LIMIT)
        : []
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(hotPayload));
  } catch {
    // Fallback gracefully if localStorage quota is full or restricted.
  }
}

export function clearHotCachedWorkspace() {
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {}
}

export async function readFullWorkspaceIdb(userId) {
  if (!userId) return null;
  const db = await openWorkspaceDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(userId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function writeFullWorkspaceIdb(workspace) {
  if (!workspace?.userId) return;
  const db = await openWorkspaceDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(workspace);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function clearFullWorkspaceIdb(userId) {
  if (!userId) return;
  const db = await openWorkspaceDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(userId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
