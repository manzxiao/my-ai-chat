## Why

The main page currently only contains a heading, a description paragraph, and the ChatWidget. A new "xixi" button is requested to be added to the page UI, providing an additional interactive element on the homepage.

## What Changes

- Add a new button labeled "xixi" to the main page (`app/(main)/page.tsx`)
- The button uses the existing `Button` component from `components/ui/button.tsx`
- Follows existing project patterns for styling and variant usage

## Capabilities

### New Capabilities
- `xixi-button`: A visible button labeled "xixi" on the main homepage

### Modified Capabilities
<!-- No existing capabilities are modified -->

## Impact

- **Code**: `app/(main)/page.tsx` — adds a Button import and renders the new button element
- **Dependencies**: None — uses existing `Button` component already in the project
- **APIs**: No API changes
- **Systems**: No infrastructure impact
