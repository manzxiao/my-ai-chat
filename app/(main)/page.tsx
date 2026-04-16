'use client';

import { ChatWidget } from '@/app/components/chat';
import { Button } from '@/components/ui/button';

const quickActions = [
  { label: 'Generate CSV', prompt: 'Generate a CSV file from the current data' },
  { label: 'Create List From Jira', prompt: 'Create a list from Jira tickets' },
  { label: 'Add Item To List', prompt: 'Add a new item to the list' },
  { label: 'Assign Task', prompt: 'Assign a task to a team member' },
];

export default function Page() {
  return (
    <div className="min-h-screen p-8">
      <h1 className="text-2xl font-bold mb-4">My App</h1>
      <p className="text-muted-foreground">
        Click the button in the bottom-right corner to open the assistant.
      </p>

      <div className="mt-4">
        <Button variant="outline">xixi</Button>
      </div>

      <ChatWidget quickActions={quickActions} />
    </div>
  );
}
