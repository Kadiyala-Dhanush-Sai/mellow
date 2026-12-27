/**
 * Versioned IndexedDB storage for Mellow's local-first Private Journal.
 *
 * Security & privacy honesty:
 * - Browser-local storage is NOT encrypted private storage.
 * - Anyone with access to this browser profile or unlocked device may read saved entries.
 * - Zero server sync, zero logging of entry contents, zero analytics.
 */

import type { MoodId } from '../types/mellow';

export interface JournalEntry {
  id: string;
  title: string;
  body: string;
  moods: MoodId[];
  promptUsed: string | null;
  createdAt: string;
  updatedAt: string;
  schemaVersion: 1;
}

const DB_NAME = 'mellow_private_journal';
const DB_VERSION = 1;
const STORE_NAME = 'entries';

export const JOURNAL_CONSENT_KEY = 'mellow.journal.local_storage_ack.v1';

function openJournalDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Browser IndexedDB storage is unavailable in this environment.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open local journal storage.'));
  });
}

export async function listJournalEntries(): Promise<JournalEntry[]> {
  const db = await openJournalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const items = (req.result as JournalEntry[]) ?? [];
      items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      resolve(items);
    };
    req.onerror = () => reject(req.error ?? new Error('Could not read local journal entries.'));
    tx.oncomplete = () => db.close();
  });
}

export async function saveJournalEntry(entry: JournalEntry): Promise<JournalEntry> {
  const db = await openJournalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put({ ...entry, schemaVersion: 1 });
    req.onsuccess = () => resolve(entry);
    req.onerror = () => reject(req.error ?? new Error('Could not save journal entry locally.'));
    tx.oncomplete = () => db.close();
  });
}

export async function deleteJournalEntry(id: string): Promise<void> {
  const db = await openJournalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('Could not delete journal entry.'));
    tx.oncomplete = () => db.close();
  });
}

export async function clearAllJournalEntries(): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await openJournalDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error('Could not clear journal entries.'));
      tx.oncomplete = () => db.close();
    });
  } catch {
    // Also attempt database deletion below
  }
  await new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
}

export function downloadJsonFile(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
