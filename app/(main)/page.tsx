'use client';

import Link from 'next/link';
import { ChatWidget } from '@/app/components/chat';

const quickActions = [
  { label: 'Generate CSV', prompt: 'Generate a CSV file from the current data' },
  { label: 'Create List From Jira', prompt: 'Create a list from Jira tickets' },
  { label: 'Add Item To List', prompt: 'Add a new item to the list' },
  { label: 'Assign Task', prompt: 'Assign a task to a team member' },
];

export default function Page() {
  return (
    <div className="min-h-screen p-8">
      <div className="mb-6 rounded-md border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-700 dark:text-yellow-400">
        <strong>Notice:</strong> AI-generated responses may be inaccurate.{' '}
        <Link href="/warning" className="underline hover:no-underline">
          Read full disclaimer &rarr;
        </Link>
      </div>

      <h1 className="text-2xl font-bold mb-4">My App</h1>
      <p className="text-muted-foreground">
        Click the button in the bottom-right corner to open the assistant.
      </p>

      <ChatWidget quickActions={quickActions} />
    </div>
  );
}
