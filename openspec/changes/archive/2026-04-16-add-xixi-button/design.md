## Context

The main page (`app/(main)/page.tsx`) currently renders a heading, description text, and a `ChatWidget`. The project uses a `Button` component from `components/ui/button.tsx` built on Base UI primitives with CVA variants. The task is to add a new button labeled "xixi" to the homepage.

## Goals / Non-Goals

**Goals:**
- Add a visible "xixi" button on the main page
- Follow existing project conventions for button styling

**Non-Goals:**
- Adding business logic or navigation behavior to the button
- Modifying the Button component itself
- Changing any other pages or components

## Decisions

- **Placement**: Render the button on the main page below the description paragraph and above the ChatWidget. This keeps it visible and accessible without interfering with the chat interface.
- **Variant**: Use `variant="outline"` and `size="default"` to match the secondary action pattern used elsewhere in the project (e.g., QuickActions, ChatHeader).
- **No handler**: Since the task only specifies adding the button by name, no click handler or navigation is added. A simple alert or no-op keeps it minimal.

## Risks / Trade-offs

- [Minimal scope] The button has no assigned functionality → This is intentional per the task requirements. Functionality can be added later.
