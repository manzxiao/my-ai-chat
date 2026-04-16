'use client';

export function Hello() {
  return (
    <div className="rounded-lg border bg-card p-6 text-card-foreground shadow-sm">
      <h2 className="text-xl font-semibold mb-2">Hello</h2>
      <p className="text-muted-foreground">
        Welcome to My App! Get started by using the assistant below.
      </p>
    </div>
  );
}
