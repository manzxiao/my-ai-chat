import { Button } from '@/components/ui/button';
import type { QuickAction } from '@/app/lib/types';

interface QuickActionsProps {
  actions: QuickAction[];
  disabled: boolean;
  onAction: (prompt: string) => void;
}

export function QuickActions({ actions, disabled, onAction }: QuickActionsProps) {
  if (actions.length === 0) return null;
  return (
    <div className="px-4 py-2 flex flex-wrap gap-2 border-t border-border">
      {actions.map(action => (
        <Button
          key={action.label}
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => onAction(action.prompt)}
          className="text-xs rounded-full"
        >
          {action.label}
        </Button>
      ))}
    </div>
  );
}
