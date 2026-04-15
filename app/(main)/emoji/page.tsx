'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

interface EmojiItem {
  emoji: string;
  label: string;
}

const emojiGroups: { title: string; items: EmojiItem[] }[] = [
  {
    title: 'Animals',
    items: [
      { emoji: '🐱', label: 'Cat' },
      { emoji: '🐶', label: 'Dog' },
      { emoji: '🐼', label: 'Panda' },
      { emoji: '🐰', label: 'Bunny' },
      { emoji: '🦊', label: 'Fox' },
      { emoji: '🐨', label: 'Koala' },
      { emoji: '🦁', label: 'Lion' },
      { emoji: '🐸', label: 'Frog' },
      { emoji: '🐧', label: 'Penguin' },
      { emoji: '🦄', label: 'Unicorn' },
      { emoji: '🐝', label: 'Bee' },
      { emoji: '🦋', label: 'Butterfly' },
    ],
  },
  {
    title: 'Smileys',
    items: [
      { emoji: '😊', label: 'Smiling' },
      { emoji: '🥰', label: 'Love' },
      { emoji: '😎', label: 'Cool' },
      { emoji: '🤗', label: 'Hugging' },
      { emoji: '😇', label: 'Angel' },
      { emoji: '🤩', label: 'Star Eyes' },
      { emoji: '😋', label: 'Yummy' },
      { emoji: '🥳', label: 'Party' },
      { emoji: '😴', label: 'Sleepy' },
      { emoji: '🤭', label: 'Shy' },
      { emoji: '😺', label: 'Cat Smile' },
      { emoji: '🫶', label: 'Heart Hands' },
    ],
  },
  {
    title: 'Nature',
    items: [
      { emoji: '🌸', label: 'Cherry Blossom' },
      { emoji: '🌻', label: 'Sunflower' },
      { emoji: '🌈', label: 'Rainbow' },
      { emoji: '⭐', label: 'Star' },
      { emoji: '🌙', label: 'Moon' },
      { emoji: '☀️', label: 'Sun' },
      { emoji: '🍀', label: 'Clover' },
      { emoji: '🌺', label: 'Hibiscus' },
      { emoji: '🍄', label: 'Mushroom' },
      { emoji: '🌵', label: 'Cactus' },
      { emoji: '🍁', label: 'Maple Leaf' },
      { emoji: '❄️', label: 'Snowflake' },
    ],
  },
  {
    title: 'Food',
    items: [
      { emoji: '🍰', label: 'Cake' },
      { emoji: '🧁', label: 'Cupcake' },
      { emoji: '🍩', label: 'Donut' },
      { emoji: '🍪', label: 'Cookie' },
      { emoji: '🍓', label: 'Strawberry' },
      { emoji: '🍑', label: 'Peach' },
      { emoji: '🍭', label: 'Lollipop' },
      { emoji: '🍫', label: 'Chocolate' },
      { emoji: '🧋', label: 'Bubble Tea' },
      { emoji: '🍿', label: 'Popcorn' },
      { emoji: '🥐', label: 'Croissant' },
      { emoji: '🍉', label: 'Watermelon' },
    ],
  },
];

function EmojiCard({ emoji, label }: EmojiItem) {
  const [active, setActive] = useState(false);

  return (
    <button
      type="button"
      className={cn(
        'flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-4 transition-all duration-200 hover:scale-110 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active && 'scale-110 shadow-lg ring-2 ring-primary',
      )}
      onClick={() => setActive((prev) => !prev)}
    >
      <span className={cn('text-4xl transition-transform duration-200', active && 'animate-bounce')}>
        {emoji}
      </span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </button>
  );
}

export default function EmojiPage() {
  return (
    <div className="min-h-screen p-8">
      <div className="mx-auto max-w-4xl">
        <header className="mb-10 text-center">
          <h1 className="text-3xl font-bold tracking-tight">Cute Emoji Collection</h1>
          <p className="mt-2 text-muted-foreground">
            Click on any emoji to make it bounce!
          </p>
        </header>

        <div className="space-y-10">
          {emojiGroups.map((group) => (
            <section key={group.title}>
              <h2 className="mb-4 text-lg font-semibold">{group.title}</h2>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                {group.items.map((item) => (
                  <EmojiCard key={item.label} emoji={item.emoji} label={item.label} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
