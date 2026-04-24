import { openDB } from 'idb';
import type { AppState, StorageAdapter } from './types';

const DB_NAME = 'kiea-diagnostic-v1';
const DB_VERSION = 1;
const STATE_KEY = 'app-state';
const LEGACY_STORAGE_KEY = 'kiea-diagnostic-state';

type StoreNames = 'state' | 'documentText' | 'auditEvents';

async function database() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('state')) db.createObjectStore('state');
      if (!db.objectStoreNames.contains('documentText')) db.createObjectStore('documentText');
      if (!db.objectStoreNames.contains('auditEvents')) {
        const auditStore = db.createObjectStore('auditEvents', { keyPath: 'id' });
        auditStore.createIndex('caseId', 'caseId');
      }
    },
  });
}

export function createStorageAdapter(): StorageAdapter {
  const backendUrl = import.meta.env.VITE_API_URL;
  return backendUrl ? createMirroredAdapter(backendUrl) : createIndexedDbAdapter();
}

export function createIndexedDbAdapter(): StorageAdapter {
  return {
    name: 'indexeddb-local',
    async saveState(state) {
      localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(state));
      await put('state', state, STATE_KEY);
    },
    async loadState() {
      const indexedState = await get<AppState>('state', STATE_KEY);
      if (indexedState) return indexedState;
      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      return legacy ? (JSON.parse(legacy) as AppState) : null;
    },
    async saveDocumentText(documentId, text) {
      await put('documentText', text, documentId);
    },
    async loadDocumentText(documentId) {
      return get<string>('documentText', documentId);
    },
    async saveAuditEvent(event) {
      await put('auditEvents', event);
    },
    async listAuditEvents(caseId) {
      const db = await database();
      return db.getAllFromIndex('auditEvents', 'caseId', caseId);
    },
  };
}

function createMirroredAdapter(backendUrl: string): StorageAdapter {
  const local = createIndexedDbAdapter();
  const apiBase = backendUrl.replace(/\/$/, '');

  return {
    name: 'indexeddb-plus-api',
    async saveState(state) {
      await local.saveState(state);
      await postJson(`${apiBase}/api/state`, state);
    },
    loadState: local.loadState,
    async saveDocumentText(documentId, text) {
      await local.saveDocumentText(documentId, text);
      await postJson(`${apiBase}/api/document-text`, { documentId, text });
    },
    loadDocumentText: local.loadDocumentText,
    async saveAuditEvent(event) {
      await local.saveAuditEvent(event);
      await postJson(`${apiBase}/api/audit`, event);
    },
    listAuditEvents: local.listAuditEvents,
  };
}

async function put<T>(storeName: StoreNames, value: T, key?: IDBValidKey): Promise<void> {
  const db = await database();
  if (key === undefined) await db.put(storeName, value);
  else await db.put(storeName, value, key);
}

async function get<T>(storeName: StoreNames, key: IDBValidKey): Promise<T | null> {
  const db = await database();
  const value = await db.get(storeName, key);
  return (value as T | undefined) ?? null;
}

async function postJson(url: string, body: unknown): Promise<void> {
  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    // Local IndexedDB remains authoritative if the optional backend is offline.
  }
}
