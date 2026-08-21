# Architecture Document

## Tech Stack

### Frontend
- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4 with shadcn UI
- **Dark Mode:** next-themes with system preference
- **Real-time:** Supabase Realtime (Postgres Changes + Broadcast + Presence)
- **State Management:** React Context + Hooks

### Backend
- **Runtime:** Node.js
- **Framework:** Next.js API Routes
- **Real-time:** Supabase Realtime
- **Language:** TypeScript

### Database
- **Database:** PostgreSQL (Supabase)
- **ORM:** Prisma 7.x
- **Connection:** PgBouncer (transaction pooler) for app, direct for migrations

### Storage
- **Storage:** Supabase Storage
- **Bucket:** `chat-attachments`
- **Purpose:** File and image uploads for messages

### Authentication
- **Solution:** NextAuth.js v5 (Auth.js)
- **Providers:** Credentials (Email/Password) - More stable for internal apps
- **Sessions:** JWT tokens
- **Adapter:** Prisma Adapter
- **Password Hashing:** bcrypt (cost factor 10)

## Real-time Architecture: Supabase Realtime

### Why Supabase Realtime instead of Socket.io?

**Deployment Constraint:** Socket.io requires a persistent WebSocket server. On Vercel (serverless functions), standard Socket.io will not work natively because:
- Serverless functions are stateless and don't maintain persistent connections
- WebSocket connections can't be maintained across function invocations
- Vercel's architecture doesn't support long-running WebSocket servers

**Supabase Realtime Solution:**
- Handles WebSockets natively on the Supabase infrastructure
- Works perfectly with serverless deployments (Vercel, etc.)
- Integrates directly with our Prisma database (PostgreSQL)
- Three features used:
  1. **Postgres Changes:** Listen to database INSERT/UPDATE/DELETE events
  2. **Broadcast:** Pub/sub for typing indicators (ephemeral events)
  3. **Presence:** Track online/offline status of users

### Realtime Event Flow

```
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│   Browser   │      │   Supabase  │      │  PostgreSQL  │
│   Client    │◄────►│   Realtime  │◄────►│   Database   │
└─────────────┘      └─────────────┘      └─────────────┘
       │                    │
       │  Broadcast         │
       │  (typing)         │
       ├────────────────────┤
       │  Presence          │
       │  (online status)  │
       ├────────────────────┤
       │  Postgres Changes  │
       │  (new messages)   │
       └────────────────────┘
```

## Folder Structure
```
chatbox_realtime/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (auth)/            # Auth pages
│   │   │   ├── login/
│   │   │   └── layout.tsx
│   │   ├── api/               # API routes
│   │   │   ├── auth/[...nextauth]/
│   │   │   ├── channels/
│   │   │   ├── dm/
│   │   │   ├── users/
│   │   │   └── setup/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── ui/                # shadcn UI components
│   │   ├── chat/              # Chat components
│   │   │   ├── ChatLayout.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   ├── ChatHeader.tsx
│   │   │   ├── MessageList.tsx
│   │   │   ├── MessageInput.tsx
│   │   │   ├── ChannelDialog.tsx
│   │   │   ├── UserDialog.tsx
│   │   │   ├── SearchDialog.tsx
│   │   │   └── ProfileDialog.tsx
│   │   ├── auth/              # Auth components
│   │   │   └── LoginPage.tsx
│   │   └── providers/
│   │       ├── SessionProvider.tsx
│   │       └── ThemeProvider.tsx
│   │       └── SessionProvider.tsx
│   ├── hooks/                  # Custom hooks
│   │   └── useRealtime.ts    # Supabase Realtime hooks
│   ├── lib/                    # Utilities
│   │   ├── prisma.ts         # Prisma client singleton
│   │   ├── supabase-client.ts # Supabase client
│   │   ├── file-upload.ts    # File upload utilities
│   │   └── utils.ts
│   ├── types/                  # TypeScript types
│   │   └── index.ts
│   ├── auth.ts                 # NextAuth configuration
│   ├── proxy.ts                # Next.js 16 proxy-based auth (replaces middleware)
│   └── generated/              # Prisma generated code
│       └── prisma/
├── prisma/
│   ├── schema.prisma           # Database schema
│   ├── config.ts               # Prisma config
│   └── migrations/             # Database migrations
├── docs/
│   └── memory-bank/            # Project documentation
└── ...config files
```

## Database Schema (Prisma)

### Models

```prisma
// ============================================
// NextAuth.js v5 Models
// ============================================

model User {
  id            String    @id @default(cuid())
  name          String?
  email         String?   @unique
  emailVerified DateTime?
  image         String?
  role          String    @default("user")
  onlineStatus  String    @default("OFFLINE")
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  accounts        Account[]
  sessions        Session[]
  channels        ChannelMember[]
  messages        Message[]
  dmParticipations DmParticipant[]
}

// ============================================
// Chat App Models
// ============================================

// DM Conversation - represents a 1-on-1 conversation
model DmConversation {
  id        String   @id @default(cuid())
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  participants DmParticipant[]
  messages    Message[]
}

// DM Participant - links users to their DM conversations
model DmParticipant {
  id             String   @id @default(cuid())
  joinedAt       DateTime @default(now())
  lastReadAt     DateTime @default(now())

  userId         String
  user           User           @relation(fields: [userId], references: [id], onDelete: Cascade)

  conversationId String
  conversation  DmConversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)

  @@unique([userId, conversationId])
}

model Channel {
  id          String   @id @default(cuid())
  name        String
  description String?
  isPrivate   Boolean  @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  members     ChannelMember[]
  messages    Message[]
}

model ChannelMember {
  id        String   @id @default(cuid())
  role      String   @default("member")
  joinedAt  DateTime @default(now())
  lastReadAt DateTime @default(now())

  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  channelId String
  channel   Channel  @relation(fields: [channelId], references: [id], onDelete: Cascade)

  @@unique([userId, channelId])
}

model Message {
  id        String   @id @default(cuid())
  content   String   @db.Text
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Soft delete support
  deleted   Boolean  @default(false)

  // Attachment fields
  attachmentUrl  String?   // URL from Supabase Storage
  attachmentType String?   // 'image' | 'file' | null
  attachmentName String?   // Original filename

  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  // Either channelId OR conversationId is set (not both)
  channelId     String?
  channel       Channel?       @relation(fields: [channelId], references: [id], onDelete: Cascade)

  conversationId String?
  conversation  DmConversation? @relation(fields: [conversationId], references: [id], onDelete: Cascade)

  @@index([channelId, createdAt])
  @@index([conversationId, createdAt])
}
```

## Environment Variables

```env
# Supabase PostgreSQL
DATABASE_URL="postgresql://...@pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://...@pooler.supabase.com:5432/postgres"

# Supabase Realtime & Storage (Public - for client-side)
NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"

# NextAuth
AUTH_SECRET="<generated>"
AUTH_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# Google OAuth (Required)
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
```

## Supabase Dashboard Setup (Required)

### 1. Enable Realtime on Message Table
1. Go to Supabase Dashboard → Database → Tables
2. Select the `Message` table
3. Go to "Replication" tab
4. Enable Realtime for **INSERT**, **UPDATE**, and **DELETE** events
5. This allows clients to subscribe to message changes (new, edited, deleted)

### 2. Create Storage Bucket for Attachments
1. Go to Supabase Dashboard → Storage
2. Click "New bucket"
3. Bucket name: `chat-attachments`
4. Public bucket: **Yes** (check "Public bucket")
5. This will be used to store file and image attachments

### 3. Storage RLS Policies
The following RLS policies are required for the `chat-attachments` bucket:

```sql
-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'chat-attachments');

-- Allow anyone with link to view files (public bucket)
CREATE POLICY "Public access to view files"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'chat-attachments');

-- Allow file owners to update their files
CREATE POLICY "Users can update own files"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'chat-attachments' AND auth.uid()::text = (storage.foldername(name))[1]);
```

## File Upload Specifications

### Supported File Types
- **Images:** JPEG, PNG, GIF, WebP
- **Documents:** PDF, DOC, DOCX, XLS, XLSX, TXT
- **Archives:** ZIP

### File Size Limits
- **Images:** Max 5MB
- **Other files:** Max 10MB

### Storage Path Structure
```
chat-attachments/
├── channels/
│   └── {channelId}/
│       └── {timestamp}_{filename}
└── dm/
    └── {conversationId}/
        └── {timestamp}_{filename}
```

## Authentication Flow

1. User visits app → Middleware checks for session cookie
2. No session → Redirect to `/login`
3. User clicks "Đăng nhập với Google" → NextAuth redirects to Google
4. Google OAuth callback → NextAuth creates session
5. Session stored in JWT cookie → User redirected to `/`
6. Chat app uses `useSession()` to get user info

## Supabase Realtime Events

### Postgres Changes (Messages)
| Event | Payload | Description |
|-------|---------|-------------|
| `INSERT` | `{ message }` | New message in channel/DM |
| `UPDATE` | `{ message }` | Message edited (or soft deleted) |
| `DELETE` | `{ old }` | Message hard deleted |

### Broadcast (Typing Indicators)
| Event | Payload | Description |
|-------|---------|-------------|
| `typing` | `{ userId, userName, channelId, isTyping }` | User typing status |

### Presence (Online Status)
| Event | Payload | Description |
|-------|---------|-------------|
| `sync` | `{ [userId]: presence }` | Full presence state |
| `join` | `{ key, newPresences }` | User came online |
| `leave` | `{ key }` | User went offline |

## Browser Notifications

The app supports browser push notifications for new messages:
- Bell icon in sidebar header toggles notifications
- Permission is requested from browser when enabled
- Notifications only fire when:
  - Notifications are enabled by user
  - Message is from another user
  - User is not viewing that channel/DM
  - Browser tab is not focused

## API Endpoints

### Authentication (Handled by NextAuth)
- `/api/auth/*` - NextAuth routes (signin, callback, session, etc.)

### Users
- `GET /api/users` - List all users (for DM selection)

### User Profile
- `GET /api/user/profile` - Get current user profile
- `PATCH /api/user/profile` - Update name and image

### Search
- `GET /api/search?q=query` - Global search across users, channels, messages

### Channels
- `GET /api/channels` - List user's channels (includes unreadCount)
- `POST /api/channels` - Create new channel
- `GET /api/channels/:id` - Get channel details
- `POST /api/channels/:id` - Join channel
- `DELETE /api/channels/:id` - Leave channel
- `POST /api/channels/:id/read` - Mark channel messages as read

### Messages
- `GET /api/channels/:id/messages` - Get channel messages
- `POST /api/channels/:id/messages` - Send channel message (with optional attachment)
- `PATCH /api/messages/:id` - Edit message (owner only)
- `DELETE /api/messages/:id` - Soft delete message (owner only)

### Direct Messages
- `GET /api/dm` - List all DM conversations (includes unreadCount)
- `POST /api/dm` - Find or create DM conversation
- `GET /api/dm/:conversationId/messages` - Get DM messages
- `POST /api/dm/:conversationId/messages` - Send DM message (with optional attachment)
- `POST /api/dm/:conversationId/read` - Mark DM messages as read

### Setup
- `POST /api/setup` - Initial setup for new users
