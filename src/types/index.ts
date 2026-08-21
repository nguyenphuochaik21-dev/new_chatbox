// User types
export type UserStatus = "ONLINE" | "OFFLINE" | "AWAY" | "BUSY";

export interface User {
  id: string;
  email: string;
  name: string;
  image?: string;
  status: UserStatus;
  lastSeen?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserPreview {
  id: string;
  name: string;
  email?: string;
  image?: string;
  status?: UserStatus;
}

// Channel types
export interface Channel {
  id: string;
  name: string;
  description?: string | null;
  isPrivate: boolean;
  memberCount: number;
  messageCount?: number;
  unreadCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChannelMember {
  id: string;
  role: string;
  joinedAt?: Date;
  user: UserPreview;
}

export interface ChannelWithMembers extends Channel {
  members: ChannelMember[];
}

// Message types
export interface Message {
  id: string;
  content: string;
  createdAt: Date | string;
  updatedAt?: Date | string;
  userId: string;
  user: {
    id: string;
    name: string | null;
    image?: string | null;
  };
  channelId?: string;
  conversationId?: string;
  attachmentUrl?: string | null;
  attachmentType?: string | null;
  attachmentName?: string | null;
}

export interface DirectMessage {
  id: string;
  content: string;
  createdAt: Date | string;
  senderId: string;
  sender: {
    id: string;
    name: string | null;
    image?: string | null;
  };
  receiverId: string;
  receiver: {
    id: string;
    name: string | null;
    image?: string | null;
  };
}

// DM Conversation types
export interface DmConversation {
  id: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  otherUser: UserPreview;
  lastMessage: Message | null;
  unreadCount?: number;
}

// Socket event payloads
export interface SocketEvents {
  // Client to Server
  join_channel: { channelId: string };
  leave_channel: { channelId: string };
  send_message: { channelId: string; content: string };
  send_dm: { receiverId: string; content: string };
  typing_start: { channelId: string };
  typing_stop: { channelId: string };
  set_status: { status: UserStatus };

  // Server to Client
  new_message: Message;
  new_dm: DirectMessage;
  user_joined: { userId: string; userName: string; channelId: string };
  user_left: { userId: string; userName: string; channelId: string };
  typing: { userId: string; userName: string; channelId: string; isTyping: boolean };
  status_update: { userId: string; status: UserStatus };
  error: { message: string; code: string };
}

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  hasMore: boolean;
  total?: number;
}

// Auth types
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  image?: string;
  status: UserStatus;
}

// Chat context types
export interface TypingUser {
  userId: string;
  userName: string;
  channelId: string;
  timestamp: number;
}

export interface ChatState {
  currentChannelId: string | null;
  currentDmUserId: string | null;
  messages: Record<string, Message[]>;
  directMessages: Record<string, DirectMessage[]>;
  typingUsers: TypingUser[];
  onlineUsers: string[];
}

// File upload types
export interface UploadProgress {
  filename: string;
  progress: number;
  error?: string;
}
