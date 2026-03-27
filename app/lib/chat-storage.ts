import { openDB, type IDBPDatabase } from 'idb';
import type { ChatSession } from './types';
import type { UIMessage } from '@ai-sdk/react';

const DB_NAME = 'chat-db';
const DB_VERSION = 1;
const SESSIONS_STORE = 'sessions';
const MESSAGES_STORE = 'messages';
const MAX_SESSIONS = 50;

// Legacy localStorage keys (for migration)
const LS_SESSIONS_KEY = 'chat-sessions';
const LS_MESSAGES_PREFIX = 'chat-messages-';

type ChatDB = IDBPDatabase<{
  sessions: { key: string; value: ChatSession; indexes: { 'by-updatedAt': number } };
  messages: { key: string; value: { sessionId: string; messages: UIMessage[] } };
}>;

let dbPromise: Promise<ChatDB> | null = null;

function getDB(): Promise<ChatDB> {
  if (!dbPromise) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dbPromise = openDB<any>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(SESSIONS_STORE)) {
          const sessionStore = db.createObjectStore(SESSIONS_STORE, { keyPath: 'id' });
          sessionStore.createIndex('by-updatedAt', 'updatedAt');
        }
        if (!db.objectStoreNames.contains(MESSAGES_STORE)) {
          db.createObjectStore(MESSAGES_STORE, { keyPath: 'sessionId' });
        }
      },
    });
  }
  return dbPromise;
}

// ── Migration from localStorage ──────────────────────────────────────

let migrated = false;

async function migrateFromLocalStorage(): Promise<void> {
  if (migrated || typeof window === 'undefined') return;
  migrated = true;

  try {
    const raw = localStorage.getItem(LS_SESSIONS_KEY);
    if (!raw) return;

    const sessions: ChatSession[] = JSON.parse(raw);
    if (!sessions.length) return;

    const db = await getDB();
    const tx = db.transaction([SESSIONS_STORE, MESSAGES_STORE], 'readwrite');

    for (const session of sessions) {
      await tx.objectStore(SESSIONS_STORE).put(session);

      const msgRaw = localStorage.getItem(LS_MESSAGES_PREFIX + session.id);
      if (msgRaw) {
        const messages: UIMessage[] = JSON.parse(msgRaw);
        await tx.objectStore(MESSAGES_STORE).put({ sessionId: session.id, messages });
        localStorage.removeItem(LS_MESSAGES_PREFIX + session.id);
      }
    }

    await tx.done;
    localStorage.removeItem(LS_SESSIONS_KEY);
  } catch {
    // Migration failure is non-fatal; user starts fresh in IndexedDB
  }
}

// ── Public API ───────────────────────────────────────────────────────

export async function getSessions(): Promise<ChatSession[]> {
  await migrateFromLocalStorage();
  const db = await getDB();
  const all = await db.getAll(SESSIONS_STORE);
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveSessions(sessions: ChatSession[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(SESSIONS_STORE, 'readwrite');
  // Clear then put all — simple full replacement
  await tx.store.clear();
  for (const s of sessions) {
    await tx.store.put(s);
  }
  await tx.done;
}

export async function getMessages(sessionId: string): Promise<UIMessage[]> {
  const db = await getDB();
  const record = await db.get(MESSAGES_STORE, sessionId);
  return record?.messages ?? [];
}

export async function saveMessages(sessionId: string, messages: UIMessage[]): Promise<void> {
  const db = await getDB();
  await db.put(MESSAGES_STORE, { sessionId, messages });
}

export async function removeMessages(sessionId: string): Promise<void> {
  const db = await getDB();
  await db.delete(MESSAGES_STORE, sessionId);
}

export async function enforceSessionLimit(sessions: ChatSession[]): Promise<ChatSession[]> {
  if (sessions.length <= MAX_SESSIONS) return sessions;
  const sorted = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt);
  const removed = sorted.slice(MAX_SESSIONS);
  for (const s of removed) {
    await removeMessages(s.id);
  }
  return sorted.slice(0, MAX_SESSIONS);
}
