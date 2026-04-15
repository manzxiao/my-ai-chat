'use client';

import { useState } from 'react';
import { ChatPanel } from './ChatPanel';
import { FloatingToggle } from './FloatingToggle';
import type { QuickAction } from '@/app/lib/types';

export interface ChatWidgetProps {
  /** API endpoint for chat (default: "/api/chat") */
  apiEndpoint?: string;
  /** Quick action buttons shown above the input */
  quickActions?: QuickAction[];
  /** Controlled open state — when provided, the widget is fully controlled */
  open?: boolean;
  /** Callback when the open state changes (for controlled mode) */
  onOpenChange?: (open: boolean) => void;
  /** Whether the panel starts open (uncontrolled mode) */
  defaultOpen?: boolean;
  /** Hide the floating toggle button (for iframe embed mode) */
  embed?: boolean;
  /** Session ID for API authentication */
  sessionId?: string;
}

/**
 * Self-contained chat widget — drop into any page to get the full chat experience.
 *
 * Supports both controlled and uncontrolled modes:
 *   <ChatWidget quickActions={[...]} />
 *   <ChatWidget open={isOpen} onOpenChange={setIsOpen} quickActions={[...]} />
 */
export function ChatWidget({
  quickActions = [],
  open: controlledOpen,
  onOpenChange,
  defaultOpen = false,
  embed = false,
  sessionId,
}: ChatWidgetProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(embed ? true : defaultOpen);

  const isOpen = controlledOpen ?? uncontrolledOpen;
  const setOpen = onOpenChange ?? setUncontrolledOpen;

  if (embed) {
    return <ChatPanel open={true} quickActions={quickActions} embed={true} sessionId={sessionId} />;
  }

  return (
    <>
      <FloatingToggle open={isOpen} onClick={() => setOpen(!isOpen)} />
      <ChatPanel open={isOpen} quickActions={quickActions} sessionId={sessionId} />
    </>
  );
}
