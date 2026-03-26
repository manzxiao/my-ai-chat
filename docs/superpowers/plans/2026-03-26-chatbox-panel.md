# Chatbox Panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a right-side slide-out chatbox panel with multi-session management, Markdown rendering, collapsible tool cards, and human-in-the-loop approval, all persisted in browser localStorage.

**Architecture:** Component-based React architecture with a `ChatPanel` as the root container. Sessions and messages are stored in localStorage via a custom hook `useChatSessions`. The AI SDK `useChat` hook handles streaming, tool approval, and message state. A `FloatingToggle` button controls panel visibility.

**Tech Stack:** Next.js 16, React 19, AI SDK 6 (`ai`, `@ai-sdk/react`), Tailwind CSS 4, `react-markdown`, `rehype-highlight`, `highlight.js`

---

## File Structure

```
app/
  page.tsx                         -- demo page with embedded ChatPanel
  api/chat/route.ts                -- existing API route (unchanged in this plan)
  components/chat/
    ChatPanel.tsx                   -- main panel: orchestrates all child components, manages open/close
    ChatHeader.tsx                  -- "Assistant" title + session dropdown (New Chat, switch, delete)
    MessageList.tsx                 -- scrollable message container with auto-scroll
    UserMessage.tsx                 -- right-aligned user bubble
    AssistantMessage.tsx            -- left-aligned assistant message, renders MarkdownContent + ToolCards
    MarkdownContent.tsx             -- react-markdown + rehype-highlight wrapper
    ToolCard.tsx                    -- collapsible tool card with approval UI
    ChatInput.tsx                   -- auto-grow textarea + send button
    QuickActions.tsx                -- row of configurable shortcut buttons
    FloatingToggle.tsx              -- bottom-right circle button to open/close panel
  hooks/
    use-chat-sessions.ts           -- session CRUD, localStorage sync, message persistence
  lib/
    chat-storage.ts                -- localStorage helpers (get/set/remove with JSON parse/stringify)
    types.ts                       -- ChatSession type, QuickAction type
```

---

### Task 1: Install Dependencies

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install react-markdown, rehype-highlight, and highlight.js**

```bash
cd /Users/dev/Desktop/ChanceTop/my-ai-chat && pnpm add react-markdown rehype-highlight highlight.js
```

- [ ] **Step 2: Verify installation**

```bash
cd /Users/dev/Desktop/ChanceTop/my-ai-chat && pnpm ls react-markdown rehype-highlight highlight.js
```

Expected: all three packages listed with versions.

- [ ] **Step 3: Commit**

```bash
git add package.json pnpm-lock.yaml
git commit -m "chore: add react-markdown, rehype-highlight, highlight.js"
```

---

### Task 2: Types and Storage Utilities

**Files:**
- Create: `app/lib/types.ts`
- Create: `app/lib/chat-storage.ts`

- [ ] **Step 1: Create shared types**

Create `app/lib/types.ts`:

```ts
export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
}

export interface QuickAction {
  label: string;
  prompt: string;
}
```

- [ ] **Step 2: Create localStorage helpers**

Create `app/lib/chat-storage.ts`:

```ts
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
```

Note: Import `ChatSession` from `./types` and `UIMessage` from `@ai-sdk/react` at the top of the file.

- [ ] **Step 3: Commit**

```bash
git add app/lib/types.ts app/lib/chat-storage.ts
git commit -m "feat: add types and localStorage helpers"
```

---

### Task 3: Session Management Hook

**Files:**
- Create: `app/hooks/use-chat-sessions.ts`

- [ ] **Step 1: Create the useChatSessions hook**

Create `app/hooks/use-chat-sessions.ts`:

```ts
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

  // Load sessions from localStorage on mount
  useEffect(() => {
    let stored = getSessions();
    if (stored.length === 0) {
      const first = createSession();
      stored = [first];
      saveSessions(stored);
    }
    setSessions(stored);
    setActiveSessionId(stored[0].id);
  }, []);

  const activeSession = sessions.find(s => s.id === activeSessionId);

  const newChat = useCallback(() => {
    const session = createSession();
    setSessions(prev => {
      const updated = enforceSessionLimit([session, ...prev]);
      saveSessions(updated);
      return updated;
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
        saveSessions(updated);
        // If we deleted the active session, switch to the first remaining or create new
        if (id === activeSessionId) {
          if (updated.length > 0) {
            setActiveSessionId(updated[0].id);
          } else {
            const fresh = createSession();
            const withFresh = [fresh];
            saveSessions(withFresh);
            setSessions(withFresh);
            setActiveSessionId(fresh.id);
          }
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

  const loadMessages = useCallback((sessionId: string): UIMessage[] => {
    return getMessages(sessionId);
  }, []);

  const persistMessages = useCallback((sessionId: string, messages: UIMessage[]) => {
    saveMessages(sessionId, messages);
  }, []);

  return {
    sessions,
    activeSessionId,
    activeSession,
    newChat,
    switchSession,
    deleteSession,
    updateSessionTitle,
    loadMessages,
    persistMessages,
  };
}
```

- [ ] **Step 2: Commit**

```bash
git add app/hooks/use-chat-sessions.ts
git commit -m "feat: add useChatSessions hook with localStorage persistence"
```

---

### Task 4: MarkdownContent Component

**Files:**
- Create: `app/components/chat/MarkdownContent.tsx`

- [ ] **Step 1: Create MarkdownContent component**

Create `app/components/chat/MarkdownContent.tsx`:

```tsx
import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/github-dark.min.css';

interface MarkdownContentProps {
  content: string;
}

export function MarkdownContent({ content }: MarkdownContentProps) {
  return (
    <div className="prose prose-sm dark:prose-invert max-w-none break-words">
      <ReactMarkdown rehypePlugins={[rehypeHighlight]}>{content}</ReactMarkdown>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add app/components/chat/MarkdownContent.tsx
git commit -m "feat: add MarkdownContent component with syntax highlighting"
```

---

### Task 5: ToolCard Component

**Files:**
- Create: `app/components/chat/ToolCard.tsx`

- [ ] **Step 1: Create ToolCard component**

Create `app/components/chat/ToolCard.tsx`:

```tsx
'use client';

import { useState } from 'react';

interface ToolCardProps {
  toolName: string;
  state: string;
  input: unknown;
  output: unknown;
  approval?: { id: string };
  onApprove?: (id: string) => void;
  onDeny?: (id: string) => void;
}

export function ToolCard({
  toolName,
  state,
  input,
  output,
  approval,
  onApprove,
  onDeny,
}: ToolCardProps) {
  const needsApproval = state === 'approval-requested';
  const [expanded, setExpanded] = useState(needsApproval);

  const statusIcon =
    state === 'output-available'
      ? '\u2705'
      : state === 'output-error'
        ? '\u274C'
        : state === 'approval-requested'
          ? '\u270B'
          : state === 'output-denied'
            ? '\uD83D\uDEAB'
            : '\u23F3';

  return (
    <div className="my-2 border border-zinc-200 dark:border-zinc-700 rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={() => !needsApproval && setExpanded(e => !e)}
        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-zinc-50 dark:hover:bg-zinc-800"
      >
        <span>{statusIcon}</span>
        <span className="font-medium">{toolName}</span>
        <span className="ml-auto text-zinc-400 text-xs">
          {expanded ? '\u25B2' : '\u25BC'}
        </span>
      </button>

      {expanded && (
        <div className="px-3 pb-3 text-sm">
          {input != null && (
            <div className="mb-2">
              <div className="text-xs text-zinc-500 mb-1">Input</div>
              <pre className="bg-zinc-100 dark:bg-zinc-800 p-2 rounded text-xs overflow-x-auto">
                {JSON.stringify(input, null, 2)}
              </pre>
            </div>
          )}

          {needsApproval && approval && onApprove && onDeny && (
            <div className="flex gap-2 my-2">
              <button
                type="button"
                onClick={() => onApprove(approval.id)}
                className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700"
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => onDeny(approval.id)}
                className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700"
              >
                Deny
              </button>
            </div>
          )}

          {state === 'output-available' && output != null && (
            <div>
              <div className="text-xs text-zinc-500 mb-1">Output</div>
              <pre className="bg-zinc-100 dark:bg-zinc-800 p-2 rounded text-xs overflow-x-auto">
                {JSON.stringify(output, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add app/components/chat/ToolCard.tsx
git commit -m "feat: add collapsible ToolCard component with approval UI"
```

---

### Task 6: UserMessage and AssistantMessage Components

**Files:**
- Create: `app/components/chat/UserMessage.tsx`
- Create: `app/components/chat/AssistantMessage.tsx`

- [ ] **Step 1: Create UserMessage component**

Create `app/components/chat/UserMessage.tsx`:

```tsx
interface UserMessageProps {
  text: string;
}

export function UserMessage({ text }: UserMessageProps) {
  return (
    <div className="flex justify-end mb-3">
      <div className="max-w-[85%] px-3 py-2 rounded-lg bg-blue-600 text-white text-sm whitespace-pre-wrap">
        {text}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create AssistantMessage component**

Create `app/components/chat/AssistantMessage.tsx`:

```tsx
'use client';

import type { UIMessage } from '@ai-sdk/react';
import { MarkdownContent } from './MarkdownContent';
import { ToolCard } from './ToolCard';

interface AssistantMessageProps {
  message: UIMessage;
  onApprove: (approvalId: string) => void;
  onDeny: (approvalId: string) => void;
}

export function AssistantMessage({ message, onApprove, onDeny }: AssistantMessageProps) {
  return (
    <div className="flex justify-start mb-3">
      <div className="max-w-[85%] text-sm">
        {message.parts.map((part, i) => {
          if (part.type === 'text') {
            return <MarkdownContent key={`${message.id}-${i}`} content={part.text} />;
          }

          // Handle tool parts: type starts with "tool-" or is "dynamic-tool"
          if (part.type === 'dynamic-tool' || part.type.startsWith('tool-')) {
            const toolName =
              part.type === 'dynamic-tool'
                ? (part as { toolName: string }).toolName
                : part.type.replace('tool-', '');
            return (
              <ToolCard
                key={`${message.id}-${i}`}
                toolName={toolName}
                state={(part as { state: string }).state}
                input={(part as { input: unknown }).input}
                output={(part as { output: unknown }).output}
                approval={(part as { approval?: { id: string } }).approval}
                onApprove={onApprove}
                onDeny={onDeny}
              />
            );
          }

          return null;
        })}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add app/components/chat/UserMessage.tsx app/components/chat/AssistantMessage.tsx
git commit -m "feat: add UserMessage and AssistantMessage components"
```

---

### Task 7: MessageList Component

**Files:**
- Create: `app/components/chat/MessageList.tsx`

- [ ] **Step 1: Create MessageList component**

Create `app/components/chat/MessageList.tsx`:

```tsx
'use client';

import { useEffect, useRef } from 'react';
import type { UIMessage } from '@ai-sdk/react';
import { UserMessage } from './UserMessage';
import { AssistantMessage } from './AssistantMessage';

interface MessageListProps {
  messages: UIMessage[];
  onApprove: (approvalId: string) => void;
  onDeny: (approvalId: string) => void;
}

export function MessageList({ messages, onApprove, onDeny }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-zinc-400 text-sm">
        Start a conversation...
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-3">
      {messages.map(message => {
        if (message.role === 'user') {
          const textPart = message.parts.find(p => p.type === 'text');
          const text = textPart && textPart.type === 'text' ? textPart.text : '';
          return <UserMessage key={message.id} text={text} />;
        }
        return (
          <AssistantMessage
            key={message.id}
            message={message}
            onApprove={onApprove}
            onDeny={onDeny}
          />
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add app/components/chat/MessageList.tsx
git commit -m "feat: add MessageList component with auto-scroll"
```

---

### Task 8: ChatInput and QuickActions Components

**Files:**
- Create: `app/components/chat/ChatInput.tsx`
- Create: `app/components/chat/QuickActions.tsx`

- [ ] **Step 1: Create ChatInput component**

Create `app/components/chat/ChatInput.tsx`:

```tsx
'use client';

import { useRef, useCallback } from 'react';

interface ChatInputProps {
  disabled: boolean;
  onSend: (text: string) => void;
}

export function ChatInput({ disabled, onSend }: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 120) + 'px'; // max ~5 lines
  }, []);

  const handleSubmit = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    const text = el.value.trim();
    if (!text || disabled) return;
    onSend(text);
    el.value = '';
    el.style.height = 'auto';
  }, [disabled, onSend]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit],
  );

  return (
    <div className="px-4 py-2 border-t border-zinc-200 dark:border-zinc-700">
      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          rows={1}
          placeholder="How can I help you today?"
          disabled={disabled}
          onInput={adjustHeight}
          onKeyDown={handleKeyDown}
          className="flex-1 resize-none bg-zinc-100 dark:bg-zinc-800 rounded-lg px-3 py-2 text-sm outline-none placeholder:text-zinc-400 disabled:opacity-50"
        />
        <button
          type="button"
          onClick={handleSubmit}
          disabled={disabled}
          className="p-2 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 disabled:opacity-50"
          aria-label="Send"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M1 8L14 1L7 15L6 9L1 8Z" fill="currentColor" />
          </svg>
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create QuickActions component**

Create `app/components/chat/QuickActions.tsx`:

```tsx
import type { QuickAction } from '@/app/lib/types';

interface QuickActionsProps {
  actions: QuickAction[];
  disabled: boolean;
  onAction: (prompt: string) => void;
}

export function QuickActions({ actions, disabled, onAction }: QuickActionsProps) {
  if (actions.length === 0) return null;

  return (
    <div className="px-4 py-2 flex flex-wrap gap-2">
      {actions.map(action => (
        <button
          key={action.label}
          type="button"
          disabled={disabled}
          onClick={() => onAction(action.prompt)}
          className="px-3 py-1 text-xs border border-zinc-300 dark:border-zinc-600 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50"
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add app/components/chat/ChatInput.tsx app/components/chat/QuickActions.tsx
git commit -m "feat: add ChatInput and QuickActions components"
```

---

### Task 9: ChatHeader Component

**Files:**
- Create: `app/components/chat/ChatHeader.tsx`

- [ ] **Step 1: Create ChatHeader component**

Create `app/components/chat/ChatHeader.tsx`:

```tsx
'use client';

import { useState, useRef, useEffect } from 'react';
import type { ChatSession } from '@/app/lib/types';

interface ChatHeaderProps {
  sessions: ChatSession[];
  activeSessionId: string;
  onNewChat: () => void;
  onSwitchSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
}

export function ChatHeader({
  sessions,
  activeSessionId,
  onNewChat,
  onSwitchSession,
  onDeleteSession,
}: ChatHeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-700">
      <h2 className="text-base font-semibold">Assistant</h2>

      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setDropdownOpen(o => !o)}
          className="flex items-center gap-1 px-3 py-1 text-sm border border-zinc-300 dark:border-zinc-600 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          New Chat
          <span className="text-xs">{dropdownOpen ? '\u25B2' : '\u25BC'}</span>
        </button>

        {dropdownOpen && (
          <div className="absolute right-0 top-full mt-1 w-56 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto">
            <button
              type="button"
              onClick={() => {
                onNewChat();
                setDropdownOpen(false);
              }}
              className="w-full px-3 py-2 text-sm text-left text-blue-600 hover:bg-zinc-50 dark:hover:bg-zinc-800 border-b border-zinc-100 dark:border-zinc-700"
            >
              + New Chat
            </button>
            {sessions.map(session => (
              <div
                key={session.id}
                className={`flex items-center px-3 py-2 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800 ${
                  session.id === activeSessionId ? 'bg-zinc-100 dark:bg-zinc-800' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSwitchSession(session.id);
                    setDropdownOpen(false);
                  }}
                  className="flex-1 text-left truncate"
                >
                  {session.title}
                </button>
                {sessions.length > 1 && (
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      onDeleteSession(session.id);
                    }}
                    className="ml-2 text-zinc-400 hover:text-red-500 text-xs"
                    aria-label="Delete session"
                  >
                    \u2715
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add app/components/chat/ChatHeader.tsx
git commit -m "feat: add ChatHeader component with session dropdown"
```

---

### Task 10: FloatingToggle Component

**Files:**
- Create: `app/components/chat/FloatingToggle.tsx`

- [ ] **Step 1: Create FloatingToggle component**

Create `app/components/chat/FloatingToggle.tsx`:

```tsx
interface FloatingToggleProps {
  open: boolean;
  onClick: () => void;
}

export function FloatingToggle({ open, onClick }: FloatingToggleProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="fixed bottom-6 right-6 z-50 w-12 h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg flex items-center justify-center transition-transform"
      aria-label={open ? 'Close assistant' : 'Open assistant'}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        className={`transition-transform ${open ? 'rotate-180' : ''}`}
      >
        <path d="M5 8L10 13L15 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add app/components/chat/FloatingToggle.tsx
git commit -m "feat: add FloatingToggle button component"
```

---

### Task 11: ChatPanel — Main Container

**Files:**
- Create: `app/components/chat/ChatPanel.tsx`

This is the main orchestrator. It wires `useChat` from AI SDK with `useChatSessions`, handles message persistence, and assembles all child components.

- [ ] **Step 1: Create ChatPanel component**

Create `app/components/chat/ChatPanel.tsx`:

```tsx
'use client';

import { useEffect, useCallback, useRef } from 'react';
import { useChat } from '@ai-sdk/react';
import { lastAssistantMessageIsCompleteWithApprovalResponses } from 'ai';
import { useChatSessions } from '@/app/hooks/use-chat-sessions';
import type { QuickAction } from '@/app/lib/types';
import { ChatHeader } from './ChatHeader';
import { MessageList } from './MessageList';
import { ChatInput } from './ChatInput';
import { QuickActions } from './QuickActions';

interface ChatPanelProps {
  open: boolean;
  quickActions?: QuickAction[];
}

export function ChatPanel({ open, quickActions = [] }: ChatPanelProps) {
  const {
    sessions,
    activeSessionId,
    newChat,
    switchSession,
    deleteSession,
    updateSessionTitle,
    loadMessages,
    persistMessages,
  } = useChatSessions();

  const {
    messages,
    setMessages,
    sendMessage,
    addToolApprovalResponse,
    status,
  } = useChat({
    id: activeSessionId,
    initialMessages: [],
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });

  // Track previous session to save messages before switching
  const prevSessionRef = useRef<string>(activeSessionId);

  // Load messages when session changes
  useEffect(() => {
    if (!activeSessionId) return;

    // Save messages from previous session
    if (prevSessionRef.current && prevSessionRef.current !== activeSessionId) {
      // Previous session messages are already persisted via the other effect
    }

    const stored = loadMessages(activeSessionId);
    setMessages(stored);
    prevSessionRef.current = activeSessionId;
  }, [activeSessionId, loadMessages, setMessages]);

  // Persist messages whenever they change
  useEffect(() => {
    if (!activeSessionId || messages.length === 0) return;
    persistMessages(activeSessionId, messages);

    // Auto-set session title from first user message
    const firstUserMsg = messages.find(m => m.role === 'user');
    if (firstUserMsg) {
      const textPart = firstUserMsg.parts.find(p => p.type === 'text');
      if (textPart && textPart.type === 'text') {
        updateSessionTitle(activeSessionId, textPart.text);
      }
    }
  }, [messages, activeSessionId, persistMessages, updateSessionTitle]);

  const handleSend = useCallback(
    (text: string) => {
      sendMessage({ text });
    },
    [sendMessage],
  );

  const handleApprove = useCallback(
    (approvalId: string) => {
      addToolApprovalResponse({ id: approvalId, approved: true });
    },
    [addToolApprovalResponse],
  );

  const handleDeny = useCallback(
    (approvalId: string) => {
      addToolApprovalResponse({ id: approvalId, approved: false });
    },
    [addToolApprovalResponse],
  );

  const handleNewChat = useCallback(() => {
    // Persist current messages before switching
    if (activeSessionId && messages.length > 0) {
      persistMessages(activeSessionId, messages);
    }
    newChat();
  }, [activeSessionId, messages, persistMessages, newChat]);

  const handleSwitchSession = useCallback(
    (id: string) => {
      // Persist current messages before switching
      if (activeSessionId && messages.length > 0) {
        persistMessages(activeSessionId, messages);
      }
      switchSession(id);
    },
    [activeSessionId, messages, persistMessages, switchSession],
  );

  const isStreaming = status === 'streaming' || status === 'submitted';

  return (
    <div
      className={`fixed top-0 right-0 h-full w-[400px] bg-white dark:bg-zinc-900 border-l border-zinc-200 dark:border-zinc-700 shadow-xl z-40 flex flex-col transition-transform duration-300 ${
        open ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      <ChatHeader
        sessions={sessions}
        activeSessionId={activeSessionId}
        onNewChat={handleNewChat}
        onSwitchSession={handleSwitchSession}
        onDeleteSession={deleteSession}
      />

      <MessageList
        messages={messages}
        onApprove={handleApprove}
        onDeny={handleDeny}
      />

      <QuickActions
        actions={quickActions}
        disabled={isStreaming}
        onAction={handleSend}
      />

      <ChatInput disabled={isStreaming} onSend={handleSend} />

      <div className="px-4 py-1 text-[10px] text-zinc-400 text-center">
        This feature is in beta. Please review responses carefully.
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add app/components/chat/ChatPanel.tsx
git commit -m "feat: add ChatPanel main container component"
```

---

### Task 12: Update page.tsx — Demo Page

**Files:**
- Modify: `app/page.tsx`

Replace the existing page with a demo that renders the `FloatingToggle` and `ChatPanel`.

- [ ] **Step 1: Rewrite page.tsx**

Replace the entire content of `app/page.tsx` with:

```tsx
'use client';

import { useState } from 'react';
import { ChatPanel } from './components/chat/ChatPanel';
import { FloatingToggle } from './components/chat/FloatingToggle';
import type { QuickAction } from './lib/types';

const quickActions: QuickAction[] = [
  { label: 'Generate CSV', prompt: 'Generate a CSV file from the current data' },
  { label: 'Create List From Jira', prompt: 'Create a list from Jira tickets' },
  { label: 'Add Item To List', prompt: 'Add a new item to the list' },
  { label: 'Assign Task', prompt: 'Assign a task to a team member' },
];

export default function Page() {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black p-8">
      <h1 className="text-2xl font-bold mb-4">My App</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Click the button in the bottom-right corner to open the assistant.
      </p>

      <FloatingToggle open={open} onClick={() => setOpen(o => !o)} />
      <ChatPanel open={open} quickActions={quickActions} />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add app/page.tsx
git commit -m "feat: update page.tsx with ChatPanel and FloatingToggle demo"
```

---

### Task 13: Add Tailwind Typography Plugin

The `MarkdownContent` component uses `prose` classes from Tailwind Typography for Markdown styling.

**Files:**
- Modify: `app/globals.css`

- [ ] **Step 1: Install @tailwindcss/typography**

```bash
cd /Users/dev/Desktop/ChanceTop/my-ai-chat && pnpm add @tailwindcss/typography
```

- [ ] **Step 2: Add the plugin import to globals.css**

Add `@import "tailwindcss";` is already present. Add the typography plugin import right after it:

In `app/globals.css`, add after the first line (`@import "tailwindcss";`):

```css
@plugin "@tailwindcss/typography";
```

- [ ] **Step 3: Commit**

```bash
git add app/globals.css package.json pnpm-lock.yaml
git commit -m "chore: add @tailwindcss/typography plugin"
```

---

### Task 14: Smoke Test

**Files:** None (manual verification)

- [ ] **Step 1: Start dev server**

```bash
cd /Users/dev/Desktop/ChanceTop/my-ai-chat && pnpm dev
```

- [ ] **Step 2: Verify in browser**

Open `http://localhost:3000`. Check:

1. Blue floating button appears at bottom-right
2. Clicking it slides open the chat panel from the right
3. Panel shows "Assistant" header with "New Chat" dropdown
4. Quick action buttons are visible at the bottom
5. Typing a message and pressing Enter sends it
6. AI responds with streaming text, rendered as Markdown
7. Tool calls appear as collapsible cards
8. Weather tool shows Approve/Deny buttons (human-in-the-loop)
9. Creating a new chat clears messages; switching back restores them
10. Refreshing the page preserves sessions and messages

- [ ] **Step 3: Fix any issues found during testing**

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "fix: address issues found during smoke test"
```
