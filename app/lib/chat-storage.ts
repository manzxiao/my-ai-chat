import type { ChatSession } from './types';
import type { UIMessage } from '@ai-sdk/react';

const SESSIONS_KEY = 'chat-sessions';
const MESSAGES_KEY_PREFIX = 'chat-messages-';
const MAX_SESSIONS = 50;

export function getSessions(): ChatSession[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveSessions(sessions: ChatSession[]): void {
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

export function getMessages(sessionId: string): UIMessage[] {
  try {
    const raw = localStorage.getItem(MESSAGES_KEY_PREFIX + sessionId);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveMessages(sessionId: string, messages: UIMessage[]): void {
  localStorage.setItem(MESSAGES_KEY_PREFIX + sessionId, JSON.stringify(messages));
}

export function removeMessages(sessionId: string): void {
  localStorage.removeItem(MESSAGES_KEY_PREFIX + sessionId);
}

export function enforceSessionLimit(sessions: ChatSession[]): ChatSession[] {
  if (sessions.length <= MAX_SESSIONS) return sessions;
  const sorted = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt);
  const removed = sorted.slice(MAX_SESSIONS);
  for (const s of removed) {
    removeMessages(s.id);
  }
  return sorted.slice(0, MAX_SESSIONS);
}
