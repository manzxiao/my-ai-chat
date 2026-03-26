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
    <div className="min-h-screen p-8">
      <h1 className="text-2xl font-bold mb-4">My App</h1>
      <p className="text-muted-foreground">
        Click the button in the bottom-right corner to open the assistant.
      </p>

      <FloatingToggle open={open} onClick={() => setOpen(o => !o)} />
      <ChatPanel open={open} quickActions={quickActions} />
    </div>
  );
}
