'use client';

import { useState, useEffect, useCallback } from 'react';
import type { ChatSession } from '@/app/lib/types';
import {
  getSessions,
  saveSessions,
  getMessages,
  saveMessages,
  removeMessages,
  enforceSessionLimit,
} from '@/app/lib/chat-storage';
import type { UIMessage } from '@ai-sdk/react';

function createSession(): ChatSession {
  return {
    id: crypto.randomUUID(),
    title: 'New Chat',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function useChatSessions() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    getSessions().then(stored => {
      if (stored.length === 0) {
        const first = createSession();
        stored = [first];
        saveSessions(stored);
      }
      setSessions(stored);
      setActiveSessionId(stored[0].id);
      setReady(true);
    });
  }, []);

  const newChat = useCallback(() => {
    const session = createSession();
    setSessions(prev => {
      const next = [session, ...prev];
      enforceSessionLimit(next).then(limited => {
        saveSessions(limited);
        // If enforcement trimmed sessions, sync state
        if (limited.length !== next.length) {
          setSessions(limited);
        }
      });
      return next;
    });
    setActiveSessionId(session.id);
    return session;
  }, []);

  const switchSession = useCallback((id: string) => {
    setActiveSessionId(id);
  }, []);

  const deleteSession = useCallback(
    (id: string) => {
      removeMessages(id);
      setSessions(prev => {
        const updated = prev.filter(s => s.id !== id);
        if (id === activeSessionId) {
          if (updated.length > 0) {
            setActiveSessionId(updated[0].id);
            saveSessions(updated);
          } else {
            const fresh = createSession();
            const withFresh = [fresh];
            saveSessions(withFresh);
            setSessions(withFresh);
            setActiveSessionId(fresh.id);
            return withFresh;
          }
        } else {
          saveSessions(updated);
        }
        return updated;
      });
    },
    [activeSessionId],
  );

  const updateSessionTitle = useCallback((id: string, title: string) => {
    setSessions(prev => {
      const updated = prev.map(s =>
        s.id === id ? { ...s, title: title.slice(0, 20), updatedAt: Date.now() } : s,
      );
      saveSessions(updated);
      return updated;
    });
  }, []);

  const loadMessages = useCallback(async (sessionId: string): Promise<UIMessage[]> => {
    return getMessages(sessionId);
  }, []);

  const persistMessages = useCallback((sessionId: string, messages: UIMessage[]) => {
    saveMessages(sessionId, messages);
  }, []);

  return {
    sessions,
    activeSessionId,
    ready,
    newChat,
    switchSession,
    deleteSession,
    updateSessionTitle,
    loadMessages,
    persistMessages,
  };
}
