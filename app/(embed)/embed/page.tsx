'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { ChatWidget } from '@/app/components/chat';
import type { AgentConfig, QuickAction } from '@/app/lib/types';
import { Spinner } from '@/components/ui/spinner';

const DEFAULT_QUICK_ACTIONS: QuickAction[] = [
  { label: 'Generate CSV', prompt: 'Generate a CSV file from the current data' },
  { label: 'Create List From Jira', prompt: 'Create a list from Jira tickets' },
  { label: 'Add Item To List', prompt: 'Add a new item to the list' },
  { label: 'Assign Task', prompt: 'Assign a task to a team member' },
];

function EmbedInner() {
  const params = useSearchParams();
  const defaultOpen = params.get('open') === 'true';
  const sessionId = params.get('sessionId') ?? undefined;
  const embed = params.get('embed') !== 'false';

  const [config, setConfig] = useState<AgentConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const url = sessionId
      ? `/api/agent-config?sessionId=${encodeURIComponent(sessionId)}`
      : '/api/agent-config';

    fetch(url)
      .then(res => res.json())
      .then((data: AgentConfig) => setConfig(data))
      .catch(() => setConfig(null))
      .finally(() => setLoading(false));
  }, [sessionId]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner className="size-6" />
      </div>
    );
  }

  const quickActions = config?.quickActions ?? DEFAULT_QUICK_ACTIONS;

  return (
    <ChatWidget
      quickActions={quickActions}
      defaultOpen={defaultOpen}
      embed={embed}
      sessionId={sessionId}
    />
  );
}

export default function EmbedPage() {
  return (
    <Suspense>
      <EmbedInner />
    </Suspense>
  );
}
