# API Contracts

## REST API Endpoints

### Authentication (Handled by NextAuth v5)
- `/api/auth/*` - NextAuth routes (signin, callback, session, signout)

### Registration

#### POST /api/auth/register
**Description:** Create a new user account with email/password

**Request:**
```json
{
  "name": "string (required, max 100 chars)",
  "email": "string (required, valid email)",
  "password": "string (required, min 6 chars, max 100 chars)"
}
```

**Response (201):**
```json
{
  "message": "Đăng ký thành công",
  "user": {
    "id": "string",
    "name": "string",
    "email": "string"
  }
}
```

**Errors:**
- 400: Validation error (missing fields, invalid email, password too short)
- 400: Email already exists ("Email đã được sử dụng")
- 500: Server error

---

### POST /api/setup
**Description:** Initial setup for new users - creates/joins default "general" channel

**Response (200):**
```json
{
  "success": true,
  "message": "Người dùng đã có kênh",
  "channelId": "optional - id of general channel"
}
```

**Errors:**
- 401: Unauthorized

---

## User Profile

### GET /api/user/profile
**Description:** Get current user's profile

**Response (200):**
```json
{
  "user": {
    "id": "string",
    "name": "string|null",
    "email": "string|null",
    "image": "string|null",
    "createdAt": "ISO8601"
  }
}
```

**Errors:**
- 401: Unauthorized

---

### PATCH /api/user/profile
**Description:** Update user profile (name, image)

**Request:**
```json
{
  "name": "string (optional)",
  "image": "string (optional, URL)"
}
```

**Response (200):**
```json
{
  "user": {
    "id": "string",
    "name": "string|null",
    "email": "string|null",
    "image": "string|null"
  }
}
```

**Errors:**
- 400: Name too long (max 100 chars)
- 401: Unauthorized

---

## Search

### GET /api/search
**Description:** Global search across users, channels, and messages

**Query Parameters:**
- `q` (required) - Search query (min 2 characters)

**Response (200):**
```json
{
  "users": [
    {
      "id": "string",
      "name": "string|null",
      "email": "string|null",
      "image": "string|null",
      "onlineStatus": "ONLINE|OFFLINE|AWAY|BUSY"
    }
  ],
  "channels": [
    {
      "id": "string",
      "name": "string",
      "description": "string|null",
      "memberCount": 5
    }
  ],
  "messages": [
    {
      "id": "string",
      "content": "string",
      "snippet": "string (with context)",
      "createdAt": "ISO8601",
      "user": {
        "id": "string",
        "name": "string|null",
        "image": "string|null"
      },
      "context": {
        "type": "channel|dm",
        "name": "string",
        "id": "string"
      }
    }
  ]
}
```

**Errors:**
- 401: Unauthorized

---

### Channels

#### GET /api/channels
**Description:** Get all channels the logged-in user has access to

**Response (200):**
```json
{
  "channels": [
    {
      "id": "string",
      "name": "string",
      "description": "string|null",
      "isPrivate": false,
      "memberCount": 5,
      "messageCount": 42,
      "lastMessage": { ... } | null,
      "unreadCount": 3 | undefined,
      "createdAt": "ISO8601",
      "updatedAt": "ISO8601"
    }
  ]
}
```

**Errors:**
- 401: Unauthorized

---

#### POST /api/channels
**Description:** Create a new channel and add creator as admin

**Request:**
```json
{
  "name": "string",
  "description": "string|null",
  "isPrivate": false
}
```

**Response (201):**
```json
{
  "channel": {
    "id": "string",
    "name": "string",
    "description": "string|null",
    "isPrivate": false,
    "memberCount": 1,
    "messageCount": 0,
    "createdAt": "ISO8601",
    "updatedAt": "ISO8601"
  }
}
```

**Errors:**
- 400: Invalid input (name required, max 100 chars)
- 401: Unauthorized
- 409: Channel name already exists

---

#### GET /api/channels/[channelId]
**Description:** Get channel details including members

**Response (200):**
```json
{
  "channel": {
    "id": "string",
    "name": "string",
    "description": "string|null",
    "isPrivate": false,
    "members": [
      {
        "id": "string",
        "role": "member|admin",
        "joinedAt": "ISO8601",
        "user": {
          "id": "string",
          "name": "string|null",
          "image": "string|null",
          "onlineStatus": "ONLINE|OFFLINE|AWAY|BUSY"
        }
      }
    ],
    "createdAt": "ISO8601",
    "updatedAt": "ISO8601"
  }
}
```

**Errors:**
- 401: Unauthorized
- 403: Not a member of channel
- 404: Channel not found

---

#### POST /api/channels/[channelId]
**Description:** Join a channel (used as /api/channels/[channelId]/join)

**Response (200):**
```json
{
  "success": true
}
```

**Errors:**
- 401: Unauthorized
- 404: Channel not found
- 409: Already a member

---

#### DELETE /api/channels/[channelId]
**Description:** Leave a channel (used as /api/channels/[channelId]/leave)

**Response (200):**
```json
{
  "success": true
}
```

**Errors:**
- 401: Unauthorized
- 404: Not a member

---

#### POST /api/channels/[channelId]/read
**Description:** Mark all messages in a channel as read

**Response (200):**
```json
{
  "success": true
}
```

**Errors:**
- 401: Unauthorized
- 403: Not a member of channel

---

### Messages

#### GET /api/channels/[channelId]/messages
**Description:** Get messages for a channel with pagination

**Query Parameters:**
- `limit` (default: 50, max: 100)
- `cursor` (message ID for cursor pagination)

**Response (200):**
```json
{
  "messages": [
    {
      "id": "string",
      "content": "string",
      "createdAt": "ISO8601",
      "userId": "string",
      "user": {
        "id": "string",
        "name": "string|null",
        "image": "string|null"
      },
      "channelId": "string"
    }
  ],
  "hasMore": true
}
```

**Errors:**
- 401: Unauthorized
- 403: Not a member of channel

---

#### POST /api/channels/[channelId]/messages
**Description:** Send a message to a channel

**Request:**
```json
{
  "content": "string"
}
```

**Response (201):**
```json
{
  "message": {
    "id": "string",
    "content": "string",
    "createdAt": "ISO8601",
    "userId": "string",
    "user": {
      "id": "string",
      "name": "string|null",
      "image": "string|null"
    },
    "channelId": "string"
  }
}
```

**Errors:**
- 400: Invalid input (content required, max 4000 chars)
- 401: Unauthorized
- 403: Not a member of channel

---

## Messages (Edit/Delete)

#### PATCH /api/messages/[messageId]
**Description:** Edit a message (owner only)

**Request:**
```json
{
  "content": "string"
}
```

**Response (200):**
```json
{
  "message": {
    "id": "string",
    "content": "string",
    "createdAt": "ISO8601",
    "updatedAt": "ISO8601",
    "userId": "string",
    "user": {
      "id": "string",
      "name": "string|null",
      "image": "string|null"
    },
    "channelId": "string|null",
    "conversationId": "string|null",
    "attachmentUrl": "string|null",
    "attachmentType": "image|file|null",
    "attachmentName": "string|null"
  }
}
```

**Errors:**
- 400: Content empty or too long (max 4000 chars)
- 401: Unauthorized
- 403: Not the message owner
- 404: Message not found
- 400: Message was already deleted

---

#### DELETE /api/messages/[messageId]
**Description:** Soft delete a message (owner only)

**Response (200):**
```json
{
  "success": true
}
```

**Errors:**
- 401: Unauthorized
- 403: Not the message owner
- 404: Message not found
- 400: Message was already deleted

---

## Users

### GET /api/users
**Description:** Get all users (for DM selection), excluding the current user

**Response (200):**
```json
{
  "users": [
    {
      "id": "string",
      "name": "string|null",
      "email": "string|null",
      "image": "string|null",
      "onlineStatus": "ONLINE|OFFLINE|AWAY|BUSY"
    }
  ]
}
```

**Errors:**
- 401: Unauthorized

---

## Direct Messages (DMs)

### GET /api/dm
**Description:** Get all DM conversations for the current user

**Response (200):**
```json
{
  "conversations": [
    {
      "id": "string",
      "createdAt": "ISO8601",
      "updatedAt": "ISO8601",
      "otherUser": {
        "id": "string",
        "name": "string|null",
        "email": "string|null",
        "image": "string|null",
        "onlineStatus": "ONLINE|OFFLINE|AWAY|BUSY"
      },
      "lastMessage": {
        "id": "string",
        "content": "string",
        "createdAt": "ISO8601",
        "attachmentUrl": "string|null",
        "attachmentType": "image|file|null",
        "attachmentName": "string|null"
      } | null,
      "unreadCount": 3 | undefined
    }
  ]
}
```

**Errors:**
- 401: Unauthorized

---

### POST /api/dm
**Description:** Find or create a DM conversation with another user

**Request:**
```json
{
  "targetUserId": "string"
}
```

**Response (200):**
```json
{
  "conversation": {
    "id": "string",
    "createdAt": "ISO8601",
    "updatedAt": "ISO8601",
    "otherUser": {
      "id": "string",
      "name": "string|null",
      "image": "string|null",
      "onlineStatus": "ONLINE|OFFLINE"
    },
    "lastMessage": null
  }
}
```

**Errors:**
- 400: targetUserId required, Cannot DM yourself
- 401: Unauthorized
- 404: Target user not found

---

### GET /api/dm/[conversationId]/messages
**Description:** Get messages for a DM conversation with pagination

**Query Parameters:**
- `limit` (default: 50, max: 100)
- `cursor` (message ID for cursor pagination)

**Response (200):**
```json
{
  "messages": [
    {
      "id": "string",
      "content": "string",
      "createdAt": "ISO8601",
      "userId": "string",
      "conversationId": "string",
      "attachmentUrl": "string|null",
      "attachmentType": "image|file|null",
      "attachmentName": "string|null",
      "user": {
        "id": "string",
        "name": "string|null",
        "image": "string|null"
      }
    }
  ],
  "hasMore": true,
  "nextCursor": "string|null"
}
```

**Errors:**
- 401: Unauthorized
- 403: Not a participant of this conversation

---

### POST /api/dm/[conversationId]/messages
**Description:** Send a message to a DM conversation

**Request:**
```json
{
  "content": "string",
  "attachmentUrl": "string (optional)",
  "attachmentType": "image|file (optional)",
  "attachmentName": "string (optional)"
}
```

**Response (201):**
```json
{
  "message": {
    "id": "string",
    "content": "string",
    "createdAt": "ISO8601",
    "userId": "string",
    "conversationId": "string",
    "attachmentUrl": "string|null",
    "attachmentType": "image|file|null",
    "attachmentName": "string|null",
    "user": {
      "id": "string",
      "name": "string|null",
      "image": "string|null"
    }
  }
}
```

**Errors:**
- 400: Content required (or attachment must be present), Content too long (max 4000)
- 401: Unauthorized
- 403: Not a participant of this conversation

---

### POST /api/dm/[conversationId]/read
**Description:** Mark all messages in a DM conversation as read

**Response (200):**
```json
{
  "success": true
}
```

**Errors:**
- 401: Unauthorized
- 403: Not a participant of this conversation

---

## File Uploads

### File Upload Flow

1. User selects file via MessageInput component
2. Client validates file type and size
3. Client uploads to Supabase Storage via `uploadFile()` helper
4. Server returns public URL
5. Client sends message with attachment fields

### Client-side Upload (src/lib/file-upload.ts)

```typescript
import { uploadFile, validateFile } from "@/lib/file-upload";

// Validate before upload
const result = validateFile(file, isImage);
if (!result.valid) {
  // Show error: result.error
}

// Upload file
const uploadResult = await uploadFile(file, channelId, conversationId);
// uploadResult: { url, type: "image"|"file", name }
```

### Validation Rules
- **Images:** JPEG, PNG, GIF, WebP (max 5MB)
- **Files:** PDF, DOC, DOCX, XLS, XLSX, TXT, ZIP (max 10MB)

### Supabase Storage API (Reference)

Files are uploaded to the `chat-attachments` bucket using the Supabase Storage API.

**Storage Path Format:**
```
channels/{channelId}/{timestamp}_{filename}
dm/{conversationId}/{timestamp}_{filename}
```

**Public URL Format:**
```
https://{project}.supabase.co/storage/v1/object/public/chat-attachments/{path}
```

---

## Supabase Realtime Events

### Overview

Supabase Realtime provides three main features used in this application:

1. **Postgres Changes** - Listen to database INSERT/UPDATE/DELETE events
2. **Broadcast** - Pub/sub for ephemeral events (typing indicators)
3. **Presence** - Track online/offline status of users

### Prerequisites

Before using Supabase Realtime, you must enable Realtime on the `Message` table:
1. Go to Supabase Dashboard → Database → Tables → Message
2. Navigate to "Replication" tab
3. Enable Realtime for **INSERT**, **UPDATE**, and **DELETE** events

---

### Postgres Changes (Messages)

Channel: `messages:{channelId}` or `messages:{conversationId}`

#### INSERT Event
Triggered when a new message is inserted into the database.

**Subscription:**
```typescript
supabase
  .channel(`messages:${targetId}`)
  .on(
    "postgres_changes",
    {
      event: "INSERT",
      schema: "public",
      table: "Message",
      filter: `channelId=eq.${channelId}`, // or conversationId=eq.${conversationId}
    },
    (payload) => {
      // payload.new contains the new message
    }
  )
  .subscribe()
```

#### UPDATE Event
Triggered when a message is edited or soft-deleted.

**Subscription:**
```typescript
.on(
  "postgres_changes",
  {
    event: "UPDATE",
    schema: "public",
    table: "Message",
    filter: `channelId=eq.${channelId}`,
  },
  (payload) => {
    // payload.new contains the updated message
    // Check payload.new.deleted === true for soft deletes
  }
)
```

#### DELETE Event
Triggered when a message is hard-deleted.

**Subscription:**
```typescript
.on(
  "postgres_changes",
  {
    event: "DELETE",
    schema: "public",
    table: "Message",
    filter: `channelId=eq.${channelId}`,
  },
  (payload) => {
    // payload.old contains the deleted message ID
  }
)
```

---

### Broadcast (Typing Indicators)

Channel: `typing:{channelId}`

#### Typing Event
Ephemeral event for typing indicators. Not persisted to database.

**Sending a typing event:**
```typescript
channel.send({
  type: "broadcast",
  event: "typing",
  payload: {
    userId: string;
    userName: string;
    channelId: string;
    isTyping: boolean;
  }
});
```

**Listening for typing events:**
```typescript
supabase
  .channel(`typing:${channelId}`, {
    config: {
      broadcast: { self: false }, // Don't receive own events
    },
  })
  .on("broadcast", { event: "typing" }, (payload) => {
    // payload.payload contains the typing data
  })
  .subscribe();
```

**Typing Payload Structure:**
```typescript
interface TypingPayload {
  userId: string;
  userName: string;
  channelId: string;
  isTyping: boolean;
}
```

**Throttling:** Typing events should be throttled to max 1 event per 2 seconds per user.

---

### Presence (Online Status)

Channel: `presence`

#### Presence State Structure
```typescript
interface PresenceState {
  userId: string;
  userName: string;
  status: "ONLINE" | "OFFLINE" | "AWAY" | "BUSY";
  onlineAt: string;
}
```

#### Events

| Event | Description |
|-------|-------------|
| `sync` | Full presence state synchronization |
| `join` | User came online |
| `leave` | User went offline |

**Usage:**
```typescript
const channel = supabase.channel("presence", {
  config: {
    presence: {
      key: currentUserId,
    },
  },
});

channel
  .on("presence", { event: "sync" }, () => {
    const state = channel.presenceState();
    // Update online users
  })
  .on("presence", { event: "join" }, ({ key, newPresences }) => {
    // User joined
  })
  .on("presence", { event: "leave" }, ({ key }) => {
    // User left
  })
  .subscribe(async (status) => {
    if (status === "SUBSCRIBED") {
      await channel.track({
        userId: currentUserId,
        userName: currentUserName,
        status: "ONLINE",
        onlineAt: new Date().toISOString(),
      });
    }
  });
```

---

## Client Hooks

### useRealtime

Main hook for subscribing to realtime events.

```typescript
const { isConnected, typingUsers, onlineUsers } = useRealtime({
  channelId: string | null;
  conversationId: string | null;
  currentUserId: string;
  currentUserName: string;
  onNewMessage?: (message: Message) => void;
  onUpdateMessage?: (message: Message) => void;
  onDeleteMessage?: (messageId: string) => void;
});
```

**Parameters:**
- `channelId` - If provided, subscribes to that channel's messages
- `conversationId` - If provided, subscribes to that DM's messages
- `onNewMessage` - Callback when a new message arrives
- `onUpdateMessage` - Callback when a message is edited
- `onDeleteMessage` - Callback when a message is deleted

**Returns:**
- `isConnected: boolean` - Realtime connection status
- `typingUsers: UserPreview[]` - Users currently typing
- `onlineUsers: Record<string, PresenceState>` - Online users by ID

### useTypingBroadcast

Hook for broadcasting typing events.

```typescript
const { broadcastTyping } = useTypingBroadcast(channelId);

broadcastTyping(userId, userName, true);  // User started typing
broadcastTyping(userId, userName, false); // User stopped typing
```

---

## Connection Status UI

The `ChatHeader` component displays a connection status indicator:

| Status | Visual | Vietnamese Text |
|--------|--------|----------------|
| Connected | Green pulsing dot | None (hidden) |
| Disconnected | Red dot | "Mất kết nối" |

This is passed via the `isConnected` prop to `ChatHeader`.
