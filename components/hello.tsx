"use client"

import { cn } from "@/lib/utils"

interface HelloProps {
  name?: string
  className?: string
}

function Hello({ name = "World", className }: HelloProps) {
  return (
    <div
      data-slot="hello"
      className={cn(
        "rounded-lg border border-border bg-background p-4 text-foreground",
        className
      )}
    >
      <h2 className="text-lg font-semibold">Hello, {name}!</h2>
      <p className="text-sm text-muted-foreground">
        Welcome to my-ai-chat.
      </p>
    </div>
  )
}

export { Hello }
export type { HelloProps }
