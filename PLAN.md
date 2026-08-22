# Implementation Plan: ChatBox Realtime Fix & Messenger UI Overhaul

## Context

The app is live on Vercel but has two critical issues to address first:

1. **Realtime Bug**: Users must press F5 to see new messages - Supabase Realtime is not pushing updates instantly
2. **UI Overhaul**: Current UI needs a complete redesign to look like Facebook Messenger with mobile-first approach

After initial feedback, the priority is: **Realtime Fix + UI Overhaul first**

---

## Phase 1: Fix Realtime Messages (Critical)

### Problem Analysis

The current `useRealtime.ts` implementation appears correct on the surface:
- Uses `postgres_changes` with `INSERT` events
- Has `schema: "public"` and `table: "Message"` configured
- Filters by `channelId` or `conversationId`

**Likely root causes:**
1. Supabase Realtime not enabled on the `Message` table in the Supabase Dashboard
2. RLS (Row Level Security) policies blocking realtime subscriptions
3. Client-side connection issues

### Files to Modify

1. **`src/hooks/useRealtime.ts`** - Add connection status logging and retry logic
2. **Documentation** - Add troubleshooting section to memory bank

### Changes

```typescript
// In useRealtime.ts:
// 1. Add console logging for debugging
// 2. Add automatic reconnection on disconnect
// 3. Add error handling with retry mechanism
// 4. Ensure proper cleanup to prevent duplicate subscriptions
```

### Verification

- Deploy and test with two browser tabs
- Send message in Tab A → should appear in Tab B without refresh

---

## Phase 2: UI Overhaul (Messenger Style & Mobile First)

### Layout Changes

#### Mobile (< md):
- Sidebar and Chat Area are separate full-screen views
- Click chat → transition to Chat Area with back button (←)
- Back button returns to Sidebar

#### Desktop (md+):
- Keep 2-column layout (Sidebar left, Chat right)
- Same functionality as current

### Files to Modify

1. **`src/components/chat/ChatLayout.tsx`** - Add mobile view state management
2. **`src/components/chat/Sidebar.tsx`** - Refactor for mobile sidebar
3. **`src/components/chat/MessageList.tsx`** - Messenger-style message bubbles
4. **`src/components/chat/MessageInput.tsx`** - Refined input design
5. **`src/components/chat/ChatHeader.tsx`** - Add back button for mobile
6. **`src/app/globals.css`** - Add Messenger-style CSS variables

### Specific UI Changes

#### Message Bubbles (Messenger Style)
```tsx
// Own messages: Right-aligned, blue background
<div className="bg-blue-500 text-white rounded-2xl rounded-tr-sm px-4 py-2 max-w-[75%]">
  {content}
</div>

// Others' messages: Left-aligned, gray background, show avatar
<div className="flex gap-2">
  <Avatar />
  <div className="bg-slate-200 dark:bg-slate-700 rounded-2xl rounded-tl-sm px-4 py-2 max-w-[75%]">
    {content}
  </div>
</div>
```

#### Sidebar (Rounded List Items)
```tsx
// Active item with light gray/blue highlight
<div className="bg-blue-50 dark:bg-blue-900/30 rounded-xl">
  {/* active channel */}
</div>

// Search bar at top
<div className="p-3">
  <input type="text" placeholder="Tìm kiếm..." className="w-full rounded-full bg-slate-100 dark:bg-slate-800" />
</div>
```

#### MessageInput (Fixed Bottom, Rounded)
```tsx
// Fixed at bottom with rounded input field
<div className="fixed bottom-0 left-0 right-0 p-3 bg-white dark:bg-slate-900">
  <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 rounded-full px-4 py-2">
    <Paperclip className="h-5 w-5 text-slate-500" />
    <input className="flex-1 bg-transparent outline-none" />
    <Send className="h-5 w-5 text-blue-500" />
  </div>
</div>
```

### Component State Changes

#### ChatLayout.tsx
```tsx
// Add mobile view state
const [isMobileView, setIsMobileView] = useState(false);

// Mobile: show chat when conversation/channel selected
// Desktop: always show both sidebar and chat
```

#### Sidebar.tsx
```tsx
// Add onBack prop for mobile
interface SidebarProps {
  // ... existing props
  showBackButton?: boolean;
  onBack?: () => void;
}

// Search bar at top
<div className="p-3 border-b">
  <input placeholder="Tìm kiếm..." />
</div>
```

#### ChatHeader.tsx
```tsx
// Add back button for mobile
interface ChatHeaderProps {
  // ... existing props
  showBackButton?: boolean;
  onBack?: () => void;
}

// On mobile: show back button
{showBackButton && (
  <button onClick={onBack} className="p-2">
    <ChevronLeft />
  </button>
)}
```

---

## Implementation Order

### Step 1: Fix Realtime Hook
1. Add logging and error handling to `useRealtime.ts`
2. Add automatic reconnection logic
3. Test realtime functionality

### Step 2: Update Types
1. Add `Friendship` type to `src/types/index.ts`
2. Add friend request types

### Step 3: UI Overhaul - Layout
1. Update `ChatLayout.tsx` with mobile/desktop responsive layout
2. Add state management for mobile view navigation
3. Add back button logic

### Step 4: UI Overhaul - Sidebar
1. Refactor for cleaner Messenger-style design
2. Add search bar
3. Rounded list items with proper highlighting

### Step 5: UI Overhaul - Message Bubbles
1. Update `MessageList.tsx` with Messenger-style bubbles
2. Blue bubbles for own messages (right-aligned)
3. Gray bubbles for others (left-aligned with avatar)
4. Remove unnecessary borders

### Step 6: UI Overhaul - MessageInput
1. Refine input design with rounded corners
2. Icons for file upload and send
3. Fixed at bottom positioning

### Step 7: Update Memory Bank
1. Update `docs/memory-bank/architecture.md`
2. Update `docs/memory-bank/api-contracts.md`
3. Document the new UI patterns

---

## Files to Create/Modify

### New Files
- `src/types/index.ts` (update) - Add friendship types

### Modified Files
- `src/hooks/useRealtime.ts` - Fix realtime, add logging
- `src/components/chat/ChatLayout.tsx` - Mobile responsive layout
- `src/components/chat/Sidebar.tsx` - Messenger-style sidebar
- `src/components/chat/ChatHeader.tsx` - Add back button
- `src/components/chat/MessageList.tsx` - Messenger message bubbles
- `src/components/chat/MessageInput.tsx` - Refined input design
- `src/app/globals.css` - Messenger-style CSS variables
- `docs/memory-bank/architecture.md` - Update documentation
- `docs/memory-bank/api-contracts.md` - Update API docs

---

## Testing Plan

1. **Realtime Test**: Open two browser tabs, send message in one, verify instant update in other
2. **Mobile Layout Test**: Use browser DevTools mobile view, verify sidebar → chat transition
3. **Desktop Layout Test**: Verify 2-column layout still works correctly
4. **Message Bubbles Test**: Verify own messages are blue/right, others are gray/left with avatar
5. **MessageInput Test**: Verify rounded input, icons, fixed bottom positioning

---

## Key Design Decisions

1. **Mobile-first approach**: Design for mobile first, then add desktop breakpoints
2. **CSS-first animations**: Use CSS transitions instead of JavaScript for view changes
3. **Preserve functionality**: All existing features (typing indicators, file uploads, etc.) remain
4. **Incremental updates**: Make changes in phases for easier debugging
