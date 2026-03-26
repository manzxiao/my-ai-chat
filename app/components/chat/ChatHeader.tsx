'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import type { ChatSession } from '@/app/lib/types';
import { ChevronDownIcon, PlusIcon, XIcon } from 'lucide-react';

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
    <div className="flex items-center justify-between px-4 py-3 border-b border-border">
      <h2 className="text-base font-semibold">Assistant</h2>
      <div className="relative" ref={dropdownRef}>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setDropdownOpen(o => !o)}
          className="gap-1"
        >
          New Chat
          <ChevronDownIcon className={`size-3 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
        </Button>
        {dropdownOpen && (
          <div className="absolute right-0 top-full mt-1 w-56 bg-popover border border-border rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto">
            <button
              type="button"
              onClick={() => { onNewChat(); setDropdownOpen(false); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-primary hover:bg-accent border-b border-border"
            >
              <PlusIcon className="size-3" /> New Chat
            </button>
            {sessions.map(session => (
              <div
                key={session.id}
                className={`flex items-center px-3 py-2 text-sm hover:bg-accent ${
                  session.id === activeSessionId ? 'bg-accent' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => { onSwitchSession(session.id); setDropdownOpen(false); }}
                  className="flex-1 text-left truncate"
                >
                  {session.title}
                </button>
                {sessions.length > 1 && (
                  <button
                    type="button"
                    onClick={e => { e.stopPropagation(); onDeleteSession(session.id); }}
                    className="ml-2 text-muted-foreground hover:text-destructive"
                  >
                    <XIcon className="size-3" />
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
