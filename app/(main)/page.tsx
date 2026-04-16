'use client';

import { useState } from 'react';
import { ChatWidget } from '@/app/components/chat';
import { Welcome } from '@/app/components/Welcome';

const quickActions = [
  { label: 'Generate CSV', prompt: 'Generate a CSV file from the current data' },
  { label: 'Create List From Jira', prompt: 'Create a list from Jira tickets' },
  { label: 'Add Item To List', prompt: 'Add a new item to the list' },
  { label: 'Assign Task', prompt: 'Assign a task to a team member' },
];

export default function Page() {
  const [chatOpen, setChatOpen] = useState(false);

  return (
    <>
      <Welcome onOpenChat={() => setChatOpen(true)} />
      <ChatWidget
        open={chatOpen}
        onOpenChange={setChatOpen}
        quickActions={quickActions}
      />
    </>
  );
}
