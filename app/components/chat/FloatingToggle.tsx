import { Button } from '@/components/ui/button';
import { MessageSquareIcon, ChevronDownIcon } from 'lucide-react';

interface FloatingToggleProps {
  open: boolean;
  onClick: () => void;
}

export function FloatingToggle({ open, onClick }: FloatingToggleProps) {
  return (
    <Button
      onClick={onClick}
      size="icon"
      className="fixed bottom-6 right-6 z-50 size-12 rounded-full shadow-lg"
      aria-label={open ? 'Close assistant' : 'Open assistant'}
    >
      {open ? (
        <ChevronDownIcon className="size-5" />
      ) : (
        <MessageSquareIcon className="size-5" />
      )}
    </Button>
  );
}
