'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { ChatWidget } from '@/app/components/chat';

function EmbedInner() {
  const params = useSearchParams();

  const defaultOpen = params.get('open') === 'true';

  // Parse quick actions from URL: ?actions=Label1:Prompt1,Label2:Prompt2

  const quickActions = [
    { label: 'Generate CSV', prompt: 'Generate a CSV file from the current data' },
    { label: 'Create List From Jira', prompt: 'Create a list from Jira tickets' },
    { label: 'Add Item To List', prompt: 'Add a new item to the list' },
    { label: 'Assign Task', prompt: 'Assign a task to a team member' },
  ];

  const embed = params.get('embed') !== 'false';
  return <ChatWidget quickActions={quickActions} defaultOpen={defaultOpen} embed={embed} />;
}

export default function EmbedPage() {
  return (
    <Suspense>
      <EmbedInner />
    </Suspense>
  );
}
