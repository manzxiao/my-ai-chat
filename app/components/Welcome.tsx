'use client';

import { MessageSquare, Sparkles, Zap, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface WelcomeProps {
  onOpenChat?: () => void;
}

const features = [
  {
    icon: MessageSquare,
    title: 'Chat with AI',
    description: 'Ask questions, get answers, and have natural conversations with your AI assistant.',
  },
  {
    icon: Zap,
    title: 'Quick Actions',
    description: 'Generate CSV files, manage Jira tickets, assign tasks, and more with one click.',
  },
  {
    icon: FileText,
    title: 'Tool Integration',
    description: 'Connect to your favorite tools and services for a seamless workflow.',
  },
];

export function Welcome({ onOpenChat }: WelcomeProps) {
  return (
    <main className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] px-4">
      <div className="max-w-2xl w-full text-center space-y-8">
        <header className="space-y-4">
          <div
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10"
            aria-hidden="true"
          >
            <Sparkles className="size-8 text-primary" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight">
            Welcome to AI Chat
          </h1>
          <p className="text-lg text-muted-foreground max-w-md mx-auto">
            Your intelligent assistant is ready to help. Start a conversation or
            explore the features below.
          </p>
        </header>

        <Button size="lg" onClick={onOpenChat} className="px-6">
          <MessageSquare className="size-4" aria-hidden="true" />
          Start a Conversation
        </Button>

        <section className="grid gap-4 sm:grid-cols-3 pt-4" aria-label="Features">
          {features.map((feature) => (
            <article
              key={feature.title}
              className="rounded-xl border border-border bg-card p-5 text-left space-y-2 transition-colors hover:bg-accent/50"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                <feature.icon className="size-4 text-muted-foreground" aria-hidden="true" />
              </div>
              <h2 className="text-sm font-semibold">{feature.title}</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </article>
          ))}
        </section>

        <p className="text-xs text-muted-foreground pt-2">
          You can also open the assistant anytime using the button in the
          bottom-right corner.
        </p>
      </div>
    </main>
  );
}
