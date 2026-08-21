# Progress Report

## Phase 1: Initialization & UI Scaffolding ✅
**Status:** COMPLETED
**Date:** 2026-08-21

### Completed Tasks
- [x] Initialize Next.js project with TypeScript
- [x] Configure Tailwind CSS v4
- [x] Set up shadcn/ui component library
- [x] Create memory bank directory structure
- [x] Create memory bank files (project-overview, architecture, progress, api-contracts)
- [x] Create basic UI layout with Vietnamese text

---

## Phase 2: Database Setup & Authentication ✅
**Status:** COMPLETED
**Date:** 2026-08-21

### Completed Tasks

#### Prisma & Database Setup
- [x] Install Prisma 7.x and configure for PostgreSQL/Supabase
- [x] Create `prisma/schema.prisma` with NextAuth v5 + Chat models
- [x] Configure `prisma.config.ts` for Supabase connection
- [x] Run migration successfully
- [x] Generate Prisma client to `src/generated/prisma`

#### NextAuth.js v5 Configuration
- [x] Install next-auth@beta and @auth/prisma-adapter
- [x] Create `src/auth.ts` with **Google OAuth provider only**
- [x] Create `src/proxy.ts` for route protection
- [x] Create login page with Vietnamese UI

#### Login Page & UI Integration
- [x] Create `src/components/auth/LoginPage.tsx`
- [x] "Đăng nhập với Google" button
- [x] Session integration with ChatLayout

---

## Phase 3: Channels Feature & Messaging ✅
**Status:** COMPLETED
**Date:** 2026-08-21

### Completed Tasks

#### Channels API
- [x] `GET /api/channels` - Fetch user's channels
- [x] `POST /api/channels` - Create new channel
- [x] `GET /api/channels/[channelId]` - Get channel details
- [x] `POST /api/channels/[channelId]` - Join channel
- [x] `DELETE /api/channels/[channelId]` - Leave channel

#### Messages API
- [x] `GET /api/channels/[channelId]/messages` - Fetch messages with pagination
- [x] `POST /api/channels/[channelId]/messages` - Send message

#### Setup API
- [x] `POST /api/setup` - Auto-create/join default "general" channel for new users

#### UI Components
- [x] ChannelDialog - Modal to create new channels
- [x] Updated ChatLayout with channel fetching
- [x] Updated MessageList with Vietnamese formatting
- [x] Updated MessageInput

---

## Phase 4: Real-time Messaging & Presence ✅
**Status:** COMPLETED
**Date:** 2026-08-21

### Completed Tasks

#### Supabase Realtime Integration
- [x] Install `@supabase/supabase-js`
- [x] Create `src/lib/supabase-client.ts`
- [x] Create `src/hooks/useRealtime.ts`

#### Real-time Features
- [x] Postgres Changes subscription for new messages
- [x] Broadcast for typing indicators (2-second throttle)
- [x] Presence for online status
- [x] Connection status indicator in header

#### UI Updates
- [x] ChatHeader shows connection status
- [x] Sidebar shows online users
- [x] MessageList shows typing indicators in Vietnamese

---

## Phase 5: Direct Messages & File Attachments ✅
**Status:** COMPLETED
**Date:** 2026-08-21

### Completed Tasks

#### Prisma Schema Updates
- [x] Added `DmConversation` model for 1-on-1 conversations
- [x] Added `DmParticipant` model for conversation membership
- [x] Added attachment fields to `Message` model
- [x] Ran migration: `add_dm_conversations_and_attachments`

#### DM Backend (API Routes)
- [x] `GET /api/users` - List all users for DM selection
- [x] `GET /api/dm` - List all DM conversations
- [x] `POST /api/dm` - Find or create DM conversation
- [x] `GET /api/dm/[conversationId]/messages` - Get DM messages
- [x] `POST /api/dm/[conversationId]/messages` - Send DM message

#### File Upload System
- [x] Created `src/lib/file-upload.ts` with:
  - File validation (type, size)
  - Supabase Storage upload helper
  - Support for images and documents
- [x] Updated MessageInput with:
  - Image upload button (🖼️)
  - File attachment button (📎)
  - Upload progress indicator
  - Preview before send

#### UI Components
- [x] Created `UserDialog.tsx` for selecting users to DM
- [x] Updated `Sidebar.tsx`:
  - DM conversations list with last message preview
  - "Người dùng" section for starting new DMs
  - Online status indicators
- [x] Updated `ChatHeader.tsx`:
  - Shows other user's avatar and online status for DMs
- [x] Updated `MessageList.tsx`:
  - Image attachments with inline preview
  - File attachments with download card
- [x] Updated `ChatLayout.tsx`:
  - DM conversation selection
  - File upload integration
  - Welcome screen text

---

## Phase 6: User Experience Enhancements ✅
**Status:** COMPLETED
**Date:** 2026-08-21

### Completed Tasks

#### Task A: Unread Messages Counter
- [x] Updated Prisma Schema:
  - Added `lastReadAt` to `ChannelMember` model
  - Added `lastReadAt` to `DmParticipant` model
- [x] Created API endpoints:
  - `POST /api/channels/[channelId]/read` - Mark channel as read
  - `POST /api/dm/[conversationId]/read` - Mark DM as read
- [x] Updated channels API to include `unreadCount` calculation
- [x] Updated DM API to include `unreadCount` calculation
- [x] Updated Sidebar UI:
  - Unread badge with red circle and number
  - Bold channel/conversation name when unread
  - Last message preview text darker when unread
- [x] Updated ChatLayout to:
  - Mark channel/DM as read when opened
  - Clear unread count locally when channel/DM selected
  - Refresh unread counts on channel switch

#### Task B: Browser Push Notifications
- [x] Added notification toggle button in sidebar header (Bell/BellOff icon)
- [x] Request browser notification permission gracefully
- [x] Show browser notification when:
  - Notifications are enabled
  - Message is not from current user
  - User is not viewing the channel/conversation
  - Browser tab is not focused
- [x] Notification shows sender name + message preview
- [x] Disabled state when browser blocks notifications

#### Task C: Edit & Delete Messages
- [x] Created message API endpoints:
  - `PATCH /api/messages/[messageId]` - Edit message (with auth check)
  - `DELETE /api/messages/[messageId]` - Soft delete message (with auth check)
- [x] Updated Message model with:
  - `deleted` boolean field (soft delete)
  - `updatedAt` DateTime field
- [x] Updated message APIs to:
  - Exclude deleted messages from fetches
  - Clear content on soft delete
- [x] Updated MessageList UI:
  - Three-dot menu on hover for own messages
  - "Chỉnh sửa" (Edit) option
  - "Xóa" (Delete) option
  - Edit mode: textarea with Save/Cancel buttons
  - Shows "(đã chỉnh sửa)" indicator
- [x] Updated useRealtime hook:
  - Handle UPDATE events for edited messages
  - Handle DELETE events for deleted messages
  - Support both channel and DM message subscriptions

#### Database Migration Applied
- `20260821134311_add_unread_tracking_and_soft_delete/`

### New API Endpoints Added
- `POST /api/channels/[channelId]/read` - Mark channel as read
- `POST /api/dm/[conversationId]/read` - Mark DM as read
- `PATCH /api/messages/[messageId]` - Edit message
- `DELETE /api/messages/[messageId]` - Delete message (soft delete)

### Files Created/Modified in Phase 6

#### New Files
- `src/app/api/channels/[channelId]/read/route.ts` - Mark channel as read
- `src/app/api/dm/[conversationId]/read/route.ts` - Mark DM as read
- `src/app/api/messages/[messageId]/route.ts` - Edit/delete message

#### Modified Files
- `prisma/schema.prisma` - Added lastReadAt, deleted, updatedAt fields
- `src/lib/supabase-client.ts` - Added UPDATE/DELETE payload types
- `src/hooks/useRealtime.ts` - Full rewrite for DM support + UPDATE/DELETE
- `src/components/chat/ChatLayout.tsx` - Notifications, mark-as-read, edit/delete
- `src/components/chat/Sidebar.tsx` - Notification toggle, unread badges, bold names
- `src/components/chat/MessageList.tsx` - Edit/delete menus, edit mode
- `src/app/api/channels/route.ts` - Unread count calculation
- `src/app/api/dm/route.ts` - Unread count calculation
- `src/app/api/channels/[channelId]/messages/route.ts` - Exclude deleted messages
- `src/app/api/dm/[conversationId]/messages/route.ts` - Exclude deleted messages
- `src/types/index.ts` - Added updatedAt to Message type
- `docs/memory-bank/architecture.md` - Updated schema docs
- `docs/memory-bank/progress.md` - This file

---

## Phase 7: Global Search, User Profile & UI Polish ✅
**Status:** COMPLETED
**Date:** 2026-08-21

### Completed Tasks

#### Task A: Global Search
- [x] Created API Route `GET /api/search?q=query`:
  - Searches users by name and email
  - Searches channels by name (user must be a member)
  - Searches messages by content (in accessible channels/DMs)
  - Returns up to 10 results per category
  - Creates snippets with context around matching text
- [x] Created SearchDialog component:
  - Debounced search (300ms delay)
  - Tabbed results (All, Users, Channels, Messages)
  - Clickable results navigate to channel/DM
  - Vietnamese placeholder and empty states
- [x] Added search button in Sidebar header
- [x] Added keyboard shortcut: `Ctrl+K` to open search

#### Task B: User Profile Management
- [x] Created API Route `PATCH /api/user/profile`:
  - Update user name and image
  - Owner-only with auth verification
  - Validates name length (max 100 chars)
- [x] Created ProfileDialog component:
  - Displays current avatar and name
  - Click avatar to upload new image
  - Upload uses existing `chat-attachments` bucket
  - Email shown but read-only
  - Updates session immediately on save

#### Task C: UI Polish & Dark Mode
- [x] Installed and configured `next-themes`
- [x] Created ThemeProvider component
- [x] Added dark mode CSS variables in globals.css
- [x] Added theme toggle button (Sun/Moon icon) in Sidebar
- [x] Default follows system preference
- [x] Theme persists across sessions

### New API Endpoints Added
- `GET /api/search?q=query` - Global search across users, channels, messages
- `GET /api/user/profile` - Get current user profile
- `PATCH /api/user/profile` - Update user profile

### Files Created in Phase 7
- `src/components/providers/ThemeProvider.tsx` - Next-themes provider
- `src/components/chat/SearchDialog.tsx` - Search modal with debounce
- `src/components/chat/ProfileDialog.tsx` - Profile edit modal
- `src/app/api/search/route.ts` - Search API
- `src/app/api/user/profile/route.ts` - Profile update API

### Modified Files
- `src/app/layout.tsx` - Added ThemeProvider
- `src/app/globals.css` - Added dark mode CSS variables
- `src/components/chat/Sidebar.tsx` - Search button, theme toggle, profile click
- `src/components/chat/ChatLayout.tsx` - Search, profile, theme integration

---

## Hotfix: Infinite Loading & Middleware Deprecation ✅
**Status:** FIXED
**Date:** 2026-08-21

### Issues Fixed

#### 1. Middleware Deprecation Warning
**Problem:** "The 'middleware' file convention is deprecated. Please use 'proxy' instead."

**Solution:** Renamed `src/middleware.ts` to `src/proxy.ts` and updated export.

#### 2. Infinite Loading / Session Loop
**Root Causes:**
1. Session polling enabled by default in NextAuth SessionProvider
2. ChatLayout didn't handle `unauthenticated` state
3. Duplicate `html/body` tags in auth layout

**Solutions:**
1. Disabled session polling in SessionProvider
2. Added proper unauthenticated handling in ChatLayout
3. Removed duplicate html/body tags

---

## Hotfix: UI Overhaul & Logout Fix ✅
**Status:** COMPLETED
**Date:** 2026-08-21

### UI Overhaul

#### Sidebar Redesign
- Fixed width: 260px with dark background (slate-900)
- Clear visual separation with proper padding (px-2, py-3)
- Section headers: "KÊNH THẢO LUẬN", "TIN NHẮN TRỰC TIẾP" - small, uppercase, muted
- Channel items with hover states (bg-slate-800), rounded corners, active highlight (bg-blue-600)
- User profile section at bottom with border-top and proper card-like container
- Logout button with red hover state (hover:bg-red-600/20 hover:text-red-400)
- Blue accent for active states and unread badges

#### Welcome Screen Polish
- Centered both horizontally and vertically
- Large logo/icon with gradient and shadow (w-20 h-20)
- Large bold title (text-2xl)
- Muted subtitle text
- Styled keyboard shortcut badge (Ctrl+K) in pill/badge format

#### Additional Polish
- Updated ChatHeader with consistent styling
- Updated LoginPage with gradient background and shadow
- All components use Shadcn UI primitives consistently
- Proper borders, shadows, and transitions for premium feel
- Light/dark mode support throughout

### Logout Fix
- Verified `signOut({ callbackUrl: "/login" })` is properly called from handleLogout
- Button has proper onClick handler that fires correctly
- User is redirected to `/login` after logout

### Database Verification
- Ran `npx prisma generate` - Client generated successfully
- Ran `npx prisma db push` - Database schema in sync

---

## Migration: Google OAuth → Credentials ✅
**Status:** COMPLETED
**Date:** 2026-08-21

### Reason for Migration
- Google OAuth had persistent `redirect_uri_mismatch` and `client_id` issues on Vercel Preview deployments
- For internal company app, manual login is acceptable and more stable

### Changes Made

#### 1. Database Schema (`prisma/schema.prisma`)
- Added `password` field (String?) to User model
- Changed `email` from optional to required (unique)
- Ran `npx prisma db push` - schema synced
- Ran `npx prisma generate` - client updated

#### 2. Authentication (`src/auth.ts`)
- Removed Google Provider
- Added Credentials Provider with bcrypt password verification
- Vietnamese error messages for auth failures
- JWT session strategy maintained

#### 3. Registration System
- Created `POST /api/auth/register` endpoint
- Created `/register` page with form validation
- Password hashing with bcrypt (cost factor 10)
- Email uniqueness validation

#### 4. Login Page
- Removed Google sign-in button
- Added Email/Password form
- Show/hide password toggle
- Link to registration page

### New Dependencies
- `bcrypt` - Password hashing
- `@types/bcrypt` - TypeScript types

### Files Created
- `src/app/(auth)/login/page.tsx` - New login page (moved from component)
- `src/app/(auth)/register/page.tsx` - Registration page
- `src/app/api/auth/register/route.ts` - Registration API

### Files Modified
- `prisma/schema.prisma` - Added password field
- `src/auth.ts` - Switched to Credentials provider

### Files Removed
- `src/components/auth/LoginPage.tsx` - Replaced by page.tsx

---

## Production Cleanup & Audit ✅
**Status:** COMPLETED
**Date:** 2026-08-21

### Code Quality Audit

#### 1. Console Logs
- ✅ No `console.log` statements in production code
- ✅ `console.error` used only for error tracking (catch blocks)
- ✅ All errors logged with proper context

#### 2. TypeScript Types
- ✅ All API routes have proper TypeScript types
- ✅ All React components use proper interfaces
- ✅ No `any` types in application code (only in generated Prisma client)

#### 3. API Route Consistency
- ✅ All routes have try-catch blocks
- ✅ All routes return consistent JSON error responses
- ✅ All errors in Vietnamese
- ✅ Proper HTTP status codes (401, 403, 404, 500)

#### 4. Security Check
- ✅ All API routes check for authentication (`auth()`)
- ✅ Users can only edit/delete THEIR OWN messages (verified in `/api/messages/[messageId]`)
- ✅ Users cannot fetch messages from unauthorized channels/DMs
- ✅ Channel message routes check membership
- ✅ DM message routes check participation

#### 5. Build Status
- ✅ `npm run build` completes with zero errors
- ✅ All TypeScript types resolve correctly
- ✅ All imports are valid

---

## Hotfix: Vercel Build - Prisma Client Generation ✅
**Status:** FIXED
**Date:** 2026-08-21

### Issue
**Error:** `Module not found: Can't resolve '@/generated/prisma/client'`

**Root Cause:** The Prisma Client was not being generated on the Vercel build server because `allow-scripts` was blocking automatic generation during `npm install`.

### Solution
1. Updated `package.json` build script:
   - From: `"build": "next build"`
   - To: `"build": "prisma generate && next build"`

2. Verified `.gitignore` keeps `src/generated/prisma` ignored (correct - don't commit generated files)

3. Verified `tsconfig.json` path alias `@/*` → `./src/*` correctly resolves `@/generated/prisma/client`

4. Ran `npm run build` locally - ✅ **Build passes with zero errors**

### Why This Works
- `prisma generate` runs BEFORE `next build`, ensuring the client exists
- The generated files are created in `src/generated/prisma` during build time
- This happens on Vercel's build server, not during `npm install`

---

## 🚀 PRODUCTION DEPLOYMENT READY 🚀

**Deployment Date:** Ready to deploy
**Status:** ✅ VERIFIED & AUDITED

### Features Completed
- ✅ **Credentials Authentication** (Email/Password) - No OAuth complexity
- ✅ Channels with real-time messaging
- ✅ Direct Messages (DMs)
- ✅ File and image attachments
- ✅ Real-time updates (Supabase Realtime)
- ✅ Online presence indicators
- ✅ Typing indicators
- ✅ Unread message badges
- ✅ Browser push notifications
- ✅ Edit and delete messages
- ✅ Global search (Ctrl+K)
- ✅ User profile management
- ✅ Dark mode toggle
- ✅ All UI text in Vietnamese
- ✅ Professional UI design
- ✅ User registration with password

### Pre-Deployment Checklist

#### Supabase Dashboard (Manual Setup Required)
1. ☐ Enable Realtime on `Message` table (INSERT, UPDATE, DELETE)
2. ☐ Create `chat-attachments` storage bucket (public)
3. ☐ Add storage RLS policies for uploads

#### Environment Variables (Set in Vercel)
```
DATABASE_URL=postgresql://...
DIRECT_URL=postgresql://...
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
AUTH_SECRET=generate-a-random-secret
AUTH_URL=https://your-app.vercel.app
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
```

#### Vercel Deployment Steps
1. Connect repository to Vercel
2. Add environment variables (NO GOOGLE credentials needed)
3. Deploy with `vercel --prod`

### Notes
- All UI text in Vietnamese
- Supabase Storage bucket must be created manually
- Browser notifications require user permission
- Build: Zero errors, zero warnings
- No OAuth/Google setup required - simple email/password login
