# Chatbox Panel Design

## Overview

A right-side slide-out chatbox panel for internal company use. Supports multi-session management, Markdown rendering, tool calling with collapsible cards, and human-in-the-loop approval. Data is cached in browser localStorage. The component is designed to be embeddable in existing company pages.

## Tech Stack

- Next.js 16 + React 19
- AI SDK 6 (`ai`, `@ai-sdk/react`)
- Tailwind CSS 4
- `react-markdown` + `rehype-highlight` (Markdown rendering)
- `highlight.js` (code syntax highlighting)
- localStorage (session & message persistence)

## Component Architecture

```
FloatingToggleButton  -- bottom-right corner, opens/closes panel
ChatPanel (fixed right side, ~400px wide)
  ├── ChatHeader
  │     ├── Title ("Assistant")
  │     └── SessionDropdown (New Chat + session list)
  ├── MessageList
  │     ├── UserMessage (plain text bubble)
  │     └── AssistantMessage
  │           ├── MarkdownContent (rendered markdown with code highlighting)
  │           └── ToolCard (collapsible)
  │                 ├── Collapsed: tool name + status icon
  │                 ├── Expanded: input/output JSON
  │                 └── ApprovalButtons (if needsApproval, when state=approval-requested)
  ├── ChatInput
  │     ├── Textarea (auto-grow, submit on Enter, Shift+Enter for newline)
  │     └── SendButton
  └── QuickActions
        └── Configurable shortcut buttons (send preset prompts)
```

## File Structure

```
app/
  page.tsx                    -- demo page with embedded ChatPanel
  api/chat/route.ts           -- existing API route (add tools as needed)
  components/
    chat/
      ChatPanel.tsx            -- main panel container + slide animation
      ChatHeader.tsx           -- title + session dropdown
      MessageList.tsx          -- scrollable message list
      UserMessage.tsx          -- user message bubble
      AssistantMessage.tsx     -- assistant message with markdown + tool cards
      MarkdownContent.tsx      -- react-markdown wrapper
      ToolCard.tsx             -- collapsible tool call card + approval UI
      ChatInput.tsx            -- input textarea + send button
      QuickActions.tsx         -- configurable shortcut buttons
      FloatingToggle.tsx       -- bottom-right toggle button
  hooks/
    use-chat-sessions.ts       -- session CRUD + localStorage sync
  lib/
    chat-storage.ts            -- localStorage read/write helpers
    types.ts                   -- shared types
```

## Data Model

### Session Storage (localStorage)

Key: `chat-sessions`

```ts
interface ChatSession {
  id: string;           // crypto.randomUUID()
  title: string;        // first user message, truncated to 20 chars
  createdAt: number;    // Date.now()
  updatedAt: number;
}
```

Key: `chat-messages-{sessionId}`

```ts
// UIMessage[] from @ai-sdk/react, serialized as JSON
```

### Session Management

- **New Chat**: creates a new session, switches to it
- **Switch**: dropdown lists all sessions sorted by updatedAt desc
- **Delete**: swipe or button to remove a session (removes both session entry and messages)
- **Title**: auto-generated from first user message (first 20 chars), no manual editing needed

### Storage Limits

- Max 50 sessions. When exceeded, auto-delete the oldest session.
- No individual message limit (localStorage has ~5MB per origin, sufficient for text chat).

## UI Behavior

### Panel

- Fixed position on the right side of the viewport
- Width: 400px, height: 100vh
- Slide-in/out animation (CSS transform)
- FloatingToggleButton at bottom-right corner to open/close
- Panel overlays page content (does not push layout)

### Messages

- User messages: right-aligned, colored bubble
- Assistant messages: left-aligned, no bubble, markdown rendered
- Auto-scroll to bottom on new messages
- Show loading indicator (animated dots) while streaming

### Tool Cards

- Default state: collapsed, showing tool name + status icon
  - Spinner while executing
  - Check icon on success
  - X icon on error
- Click to expand: shows input params and output JSON
- For `needsApproval` tools in `approval-requested` state:
  - Card is expanded by default
  - Shows tool name, input params
  - Approve (green) and Deny (red) buttons
  - After approval/denial, card collapses to normal behavior

### Chat Input

- Textarea with auto-grow (max 5 lines, then scroll)
- Enter to send, Shift+Enter for newline
- Disabled while AI is streaming
- Clear after send

### Quick Actions

- Row of buttons below the input
- Each button has a label and a preset prompt string
- Clicking sends the prompt as a user message
- Configurable via props:

```ts
interface QuickAction {
  label: string;
  prompt: string;
}
```

Example actions:
- "Generate CSV"
- "Create List From Jira"
- "Add Item To List"
- "Assign Task"

## API Route

Existing `app/api/chat/route.ts` remains largely unchanged. Key points:

- Uses `streamText` with `toUIMessageStreamResponse()`
- Tools use `needsApproval` where appropriate
- New company tools will be added here over time
- System prompt should describe available tools and company context

## Dependencies to Add

```
pnpm add react-markdown rehype-highlight highlight.js
```

## Out of Scope

- Authentication/authorization (handled by the host application)
- Server-side session persistence (browser localStorage only)
- File upload
- Image generation/display
- Voice input
