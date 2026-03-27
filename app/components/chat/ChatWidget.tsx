'use client';

import { useState, useEffect } from 'react';
import { ChatPanel } from './ChatPanel';
import { FloatingToggle } from './FloatingToggle';
import type { QuickAction } from '@/app/lib/types';

export interface ChatWidgetProps {
  /** API endpoint for chat (default: "/api/chat") */
  apiEndpoint?: string;
  /** Quick action buttons shown above the input */
  quickActions?: QuickAction[];
  /** Whether the panel starts open */
  defaultOpen?: boolean;
  /** Hide the floating toggle button (for iframe embed mode) */
  embed?: boolean;
  /** Session ID for API authentication */
  sessionId?: string;
}

/**
 * Self-contained chat widget — drop into any page to get the full chat experience.
 *
 * Usage:
 *   <ChatWidget quickActions={[{ label: 'Help', prompt: 'Help me' }]} />
 */
export function ChatWidget({
  quickActions = [],
  defaultOpen = false,
  embed = false,
  sessionId,
}: ChatWidgetProps) {
  const [open, setOpen] = useState(embed ? true : defaultOpen);

  if (embed) {
    return <ChatPanel open={true} quickActions={quickActions} embed={true} sessionId={sessionId} />;
  }

  return (
    <>
      <FloatingToggle open={open} onClick={() => setOpen(o => !o)} />
      <ChatPanel open={open} quickActions={quickActions} sessionId={sessionId} />
    </>
  );
}
