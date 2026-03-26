'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { ChatWidget } from '@/app/components/chat';

function EmbedInner() {
  const params = useSearchParams();

  const defaultOpen = params.get('open') === 'true';

  // Parse quick actions from URL: ?actions=Label1:Prompt1,Label2:Prompt2
  const actionsParam = params.get('actions');
  const quickActions = actionsParam
    ? actionsParam.split(',').map(a => {
        const [label, ...rest] = a.split(':');
        return { label: label.trim(), prompt: rest.join(':').trim() };
      })
    : [];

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
