"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useCallback, useEffect, useRef } from "react";
import { Sidebar } from "./Sidebar";
import { ChatHeader } from "./ChatHeader";
import { MessageList } from "./MessageList";
import { MessageInput } from "./MessageInput";
import { ChannelDialog } from "./ChannelDialog";
import { UserDialog } from "./UserDialog";
import { SearchDialog } from "./SearchDialog";
import { ProfileDialog } from "./ProfileDialog";
import { ManageMembersDialog } from "./ManageMembersDialog";
import { FriendRequestsDialog } from "./FriendRequestsDialog";
import { useRealtime, useTypingBroadcast } from "@/hooks/useRealtime";
import type { Channel, UserPreview, Message, DmConversation } from "@/types";
import type { UploadResult } from "@/lib/file-upload";
import { cn } from "@/lib/utils";

// Fetch functions
async function fetchChannelsAPI(): Promise<Channel[]> {
  const response = await fetch("/api/channels");
  if (!response.ok) throw new Error("Lỗi khi lấy danh sách kênh");
  const data = await response.json();
  return data.channels || [];
}

async function fetchDmConversationsAPI(): Promise<DmConversation[]> {
  const response = await fetch("/api/dm");
  if (!response.ok) throw new Error("Lỗi khi lấy tin nhắn trực tiếp");
  const data = await response.json();
  return data.conversations || [];
}

async function fetchUsersAPI(): Promise<UserPreview[]> {
  const response = await fetch("/api/users");
  if (!response.ok) throw new Error("Lỗi khi lấy danh sách người dùng");
  const data = await response.json();
  return data.users || [];
}

async function fetchChannelMessagesAPI(channelId: string): Promise<Message[]> {
  const response = await fetch(`/api/channels/${channelId}/messages`);
  if (!response.ok) throw new Error("Lỗi khi lấy tin nhắn");
  const data = await response.json();
  return data.messages || [];
}

async function fetchDmMessagesAPI(conversationId: string): Promise<Message[]> {
  const response = await fetch(`/api/dm/${conversationId}/messages`);
  if (!response.ok) throw new Error("Lỗi khi lấy tin nhắn");
  const data = await response.json();
  return data.messages || [];
}

async function markChannelAsReadAPI(channelId: string): Promise<void> {
  await fetch(`/api/channels/${channelId}/read`, { method: "POST" });
}

async function markDmAsReadAPI(conversationId: string): Promise<void> {
  await fetch(`/api/dm/${conversationId}/read`, { method: "POST" });
}

async function editMessageAPI(messageId: string, content: string): Promise<Message> {
  const response = await fetch(`/api/messages/${messageId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
  });
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error || "Lỗi khi chỉnh sửa tin nhắn");
  }
  const data = await response.json();
  return data.message;
}

async function deleteMessageAPI(messageId: string): Promise<void> {
  const response = await fetch(`/api/messages/${messageId}`, {
    method: "DELETE",
  });
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error || "Lỗi khi xóa tin nhắn");
  }
}

export function ChatLayout() {
  const { data: session, status, update: updateSession } = useSession();
  const router = useRouter();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [dmConversations, setDmConversations] = useState<DmConversation[]>([]);
  const [allUsers, setAllUsers] = useState<UserPreview[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [typingUsers, setTypingUsers] = useState<UserPreview[]>([]);
  const [isLoadingChannels, setIsLoadingChannels] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isChannelDialogOpen, setIsChannelDialogOpen] = useState(false);
  const [isUserDialogOpen, setIsUserDialogOpen] = useState(false);
  const [isSearchDialogOpen, setIsSearchDialogOpen] = useState(false);
  const [isProfileDialogOpen, setIsProfileDialogOpen] = useState(false);
  const [isFriendsDialogOpen, setIsFriendsDialogOpen] = useState(false);
  const [manageMembersChannel, setManageMembersChannel] = useState<{ id: string; name: string } | null>(null);
  const [pendingFriendRequests, setPendingFriendRequests] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Mobile view state - on mobile, show either sidebar or chat, not both
  const [isMobileChatOpen, setIsMobileChatOpen] = useState(false);

  // Notification state
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>("default");
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  const hasSetup = useRef(false);

  const currentUser = {
    id: session?.user?.id || "",
    name: session?.user?.name || "Người dùng",
    email: session?.user?.email || "",
    avatar: session?.user?.image || undefined,
    status: "ONLINE" as const,
  };

  // Determine which channel/conversation ID to use for realtime
  const realtimeTargetId = activeChannelId || activeConversationId;

  // Typing broadcast hook
  const { broadcastTyping } = useTypingBroadcast(realtimeTargetId);

  // Handle new messages from realtime subscription
  const handleNewMessage = useCallback((message: Message) => {
    setMessages((prev) => {
      // Avoid duplicates
      if (prev.some((m) => m.id === message.id)) return prev;
      return [...prev, message];
    });

    // Trigger browser notification if conditions are met
    if (notificationsEnabled && message.userId !== currentUser.id) {
      const isInChannel = message.channelId === activeChannelId;
      const isInConversation = message.conversationId === activeConversationId;

      // Only notify if user is not viewing this channel/conversation
      if (!isInChannel && !isInConversation) {
        const isTabVisible = !document.hidden;
        if (!isTabVisible) {
          // Show browser notification
          const title = "ChatBox nội bộ";
          const body = `${message.user.name}: ${message.content.substring(0, 50)}${message.content.length > 50 ? "..." : ""}`;
          showBrowserNotification(title, body);
        }
      }
    }
  }, [currentUser.id, activeChannelId, activeConversationId, notificationsEnabled]);

  // Handle message updates (edit)
  const handleUpdateMessage = useCallback((updatedMessage: Message) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === updatedMessage.id ? updatedMessage : m))
    );
  }, []);

  // Handle message deletion
  const handleDeleteMessage = useCallback((messageId: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== messageId));
  }, []);

  // Supabase Realtime subscription
  const { isConnected, typingUsers: realtimeTypingUsers, onlineUsers } = useRealtime({
    channelId: activeChannelId,
    conversationId: activeConversationId,
    currentUserId: currentUser.id,
    currentUserName: currentUser.name,
    onNewMessage: handleNewMessage,
    onUpdateMessage: handleUpdateMessage,
    onDeleteMessage: handleDeleteMessage,
  });

  // Browser notification helper
  const showBrowserNotification = (title: string, body: string) => {
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      new window.Notification(title, {
        body,
        icon: "/favicon.ico",
      });
    }
  };

  // Request notification permission
  const requestNotificationPermission = async () => {
    if (typeof window !== "undefined" && "Notification" in window) {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      setNotificationsEnabled(permission === "granted");
    }
  };

  // Toggle notifications
  const toggleNotifications = () => {
    if (notificationPermission !== "granted") {
      requestNotificationPermission();
    } else {
      setNotificationsEnabled((prev) => !prev);
    }
  };

  // Check notification permission on mount
  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotificationPermission(Notification.permission);
      setNotificationsEnabled(Notification.permission === "granted");
    }
  }, []);

  // Merge typing users from realtime with local state
  useEffect(() => {
    setTypingUsers(realtimeTypingUsers);
  }, [realtimeTypingUsers]);

  // Handle keyboard shortcut for search (Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setIsSearchDialogOpen(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Handle unauthenticated state - redirect to login
  useEffect(() => {
    if (status === "unauthenticated") {
      // Small delay to avoid flash
      const timer = setTimeout(() => {
        router.push("/login");
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [status, router]);

  // Initial setup - add user to default channel
  useEffect(() => {
    // Don't start setup if not authenticated
    if (status !== "authenticated" || !session?.user?.id) {
      return;
    }

    if (!hasSetup.current) {
      hasSetup.current = true;
      fetch("/api/setup", { method: "POST" })
        .then(async () => {
          const [channelsData, dmData, usersData] = await Promise.all([
            fetchChannelsAPI(),
            fetchDmConversationsAPI(),
            fetchUsersAPI(),
          ]);
          setChannels(channelsData);
          setDmConversations(dmData);
          setAllUsers(usersData);
        })
        .catch(console.error)
        .finally(() => setIsLoadingChannels(false));
    }
  }, [session?.user?.id]);

  // Handle channel selection
  const handleChannelSelect = useCallback((channelId: string) => {
    // Mark previous channel as read
    if (activeChannelId) {
      markChannelAsReadAPI(activeChannelId).catch(console.error);
      // Update local unread count
      setChannels((prev) =>
        prev.map((c) => (c.id === activeChannelId ? { ...c, unreadCount: undefined } : c))
      );
    }

    setActiveChannelId(channelId);
    setActiveConversationId(null);
    setMessages([]);
    setTypingUsers([]);
    setError(null);

    // On mobile, open the chat view
    setIsMobileChatOpen(true);

    setIsLoadingMessages(true);
    fetchChannelMessagesAPI(channelId)
      .then(setMessages)
      .catch((err) => {
        console.error(err);
        setError("Không thể tải tin nhắn");
        setMessages([]);
      })
      .finally(() => {
        setIsLoadingMessages(false);
        // Mark this channel as read after loading
        markChannelAsReadAPI(channelId).catch(console.error);
        setChannels((prev) =>
          prev.map((c) => (c.id === channelId ? { ...c, unreadCount: undefined } : c))
        );
      });
  }, [activeChannelId]);

  // Handle DM conversation selection
  const handleDmSelect = useCallback((conversationId: string) => {
    // Mark previous DM as read
    if (activeConversationId) {
      markDmAsReadAPI(activeConversationId).catch(console.error);
      // Update local unread count
      setDmConversations((prev) =>
        prev.map((c) => (c.id === activeConversationId ? { ...c, unreadCount: undefined } : c))
      );
    }

    setActiveConversationId(conversationId);
    setActiveChannelId(null);
    setMessages([]);
    setTypingUsers([]);
    setError(null);

    // On mobile, open the chat view
    setIsMobileChatOpen(true);

    setIsLoadingMessages(true);
    fetchDmMessagesAPI(conversationId)
      .then(setMessages)
      .catch((err) => {
        console.error(err);
        setError("Không thể tải tin nhắn");
        setMessages([]);
      })
      .finally(() => {
        setIsLoadingMessages(false);
        // Mark this DM as read after loading
        markDmAsReadAPI(conversationId).catch(console.error);
        setDmConversations((prev) =>
          prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: undefined } : c))
        );
      });
  }, [activeConversationId]);

  // Handle opening user dialog to start new DM
  const handleUserSelect = useCallback(async (userId: string) => {
    setIsUserDialogOpen(false);

    try {
      const response = await fetch("/api/dm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId: userId }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Lỗi khi tạo cuộc trò chuyện");
      }

      const data = await response.json();
      const conversation = data.conversation;

      // Refresh conversations list
      const updatedConversations = await fetchDmConversationsAPI();
      setDmConversations(updatedConversations);

      // Open the conversation
      handleDmSelect(conversation.id);
    } catch (err) {
      console.error("Error creating DM:", err);
      setError(err instanceof Error ? err.message : "Lỗi khi tạo cuộc trò chuyện");
    }
  }, [handleDmSelect]);

  // Handle sending messages
  const handleSendMessage = useCallback(async (content: string, attachment?: UploadResult) => {
    if (!content.trim() && !attachment) return;

    if (activeChannelId) {
      try {
        const response = await fetch(`/api/channels/${activeChannelId}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content,
            ...(attachment && {
              attachmentUrl: attachment.url,
              attachmentType: attachment.type,
              attachmentName: attachment.name,
            }),
          }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Lỗi khi gửi tin nhắn");
        }

        const data = await response.json();
        setMessages((prev) => {
          if (prev.some((m) => m.id === data.message.id)) return prev;
          return [...prev, data.message];
        });
      } catch (err) {
        console.error(err);
        setError(err instanceof Error ? err.message : "Lỗi khi gửi tin nhắn");
      }
    } else if (activeConversationId) {
      try {
        const response = await fetch(`/api/dm/${activeConversationId}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content,
            ...(attachment && {
              attachmentUrl: attachment.url,
              attachmentType: attachment.type,
              attachmentName: attachment.name,
            }),
          }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Lỗi khi gửi tin nhắn");
        }

        const data = await response.json();
        setMessages((prev) => {
          if (prev.some((m) => m.id === data.message.id)) return prev;
          return [...prev, data.message];
        });
      } catch (err) {
        console.error(err);
        setError(err instanceof Error ? err.message : "Lỗi khi gửi tin nhắn");
      }
    }
  }, [activeChannelId, activeConversationId]);

  // Handle editing messages
  const handleEditMessage = useCallback(async (messageId: string, content: string) => {
    try {
      const updatedMessage = await editMessageAPI(messageId, content);
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? updatedMessage : m))
      );
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Lỗi khi chỉnh sửa tin nhắn");
    }
  }, []);

  // Handle deleting messages
  const handleDeleteMessageAction = useCallback(async (messageId: string) => {
    try {
      await deleteMessageAPI(messageId);
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Lỗi khi xóa tin nhắn");
    }
  }, []);

  // Handle profile update
  const handleProfileUpdate = useCallback(async (updatedUser: { name: string; image?: string }) => {
    // Update local user state
    // This will cause a re-render with the new user info
    // We also need to update the session
    await updateSession({
      user: {
        ...session?.user,
        name: updatedUser.name,
        image: updatedUser.image,
      },
    });

    // Force refresh channels and DMs to get updated user info
    const [channelsData, dmData] = await Promise.all([
      fetchChannelsAPI(),
      fetchDmConversationsAPI(),
    ]);
    setChannels(channelsData);
    setDmConversations(dmData);
  }, [session?.user, updateSession]);

  // Typing handlers
  const handleTypingStart = useCallback(() => {
    if (session?.user?.id) {
      broadcastTyping(session.user.id, currentUser.name, true);
    }
  }, [session?.user?.id, currentUser.name, broadcastTyping]);

  const handleTypingStop = useCallback(() => {
    if (session?.user?.id) {
      broadcastTyping(session.user.id, currentUser.name, false);
    }
  }, [session?.user?.id, currentUser.name, broadcastTyping]);

  // Create channel handler
  const handleCreateChannelClick = useCallback(() => {
    setIsChannelDialogOpen(true);
  }, []);

  // Open new DM dialog
  const handleNewDmClick = useCallback(() => {
    setIsUserDialogOpen(true);
  }, []);

  // Handle channel created
  const handleChannelCreated = useCallback(async (channel: { id: string; name: string }) => {
    const updatedChannels = await fetchChannelsAPI();
    setChannels(updatedChannels);
    handleChannelSelect(channel.id);
  }, [handleChannelSelect]);

  // Settings handler
  const handleSettings = useCallback(() => {
    setIsProfileDialogOpen(true);
  }, []);

  // Logout handler
  const handleLogout = useCallback(() => {
    signOut({ callbackUrl: "/login" });
  }, []);

  // Search handlers
  const handleOpenSearch = useCallback(() => {
    setIsSearchDialogOpen(true);
  }, []);

  // Friends handlers
  const fetchFriendRequests = useCallback(async () => {
    try {
      const response = await fetch("/api/friends");
      if (response.ok) {
        const data = await response.json();
        setPendingFriendRequests(data.received?.length || 0);
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated") {
      fetchFriendRequests();
      // Poll for friend requests every 30 seconds
      const interval = setInterval(fetchFriendRequests, 30000);
      return () => clearInterval(interval);
    }
  }, [status, fetchFriendRequests]);

  const handleSearchSelectChannel = useCallback((channelId: string) => {
    setIsSearchDialogOpen(false);
    handleChannelSelect(channelId);
  }, [handleChannelSelect]);

  const handleSearchSelectDm = useCallback(async (userId: string) => {
    setIsSearchDialogOpen(false);

    try {
      const response = await fetch("/api/dm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId: userId }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Lỗi khi tạo cuộc trò chuyện");
      }

      const data = await response.json();
      const conversation = data.conversation;

      // Refresh conversations list
      const updatedConversations = await fetchDmConversationsAPI();
      setDmConversations(updatedConversations);

      // Open the conversation
      handleDmSelect(conversation.id);
    } catch (err) {
      console.error("Error creating DM:", err);
      setError(err instanceof Error ? err.message : "Lỗi khi tạo cuộc trò chuyện");
    }
  }, [handleDmSelect]);

  // Determine what to show
  const showMainChat = activeChannelId || activeConversationId;

  // Channel leave handler
  const handleChannelLeave = useCallback(async (channelId: string) => {
    if (!confirm("Bạn có chắc muốn rời khỏi kênh này?")) return;

    try {
      const response = await fetch(`/api/channels/${channelId}/leave`, {
        method: "POST",
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Lỗi khi rời kênh");
      }

      // Refresh channels list
      const updatedChannels = await fetchChannelsAPI();
      setChannels(updatedChannels);

      // If user was viewing this channel, go back to sidebar
      if (activeChannelId === channelId) {
        handleBackToSidebar();
      }
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Lỗi khi rời kênh");
    }
  }, [activeChannelId]);

  // Channel manage members handler
  const handleChannelManageMembers = useCallback((channelId: string, channelName: string) => {
    setManageMembersChannel({ id: channelId, name: channelName });
  }, []);

  // DM delete handler
  const handleDmDelete = useCallback(async (conversationId: string) => {
    if (!confirm("Bạn có chắc muốn xóa cuộc trò chuyện này?")) return;

    try {
      const response = await fetch(`/api/dm/${conversationId}/leave`, {
        method: "POST",
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Lỗi khi xóa cuộc trò chuyện");
      }

      // Refresh conversations list
      const updatedConversations = await fetchDmConversationsAPI();
      setDmConversations(updatedConversations);

      // If user was viewing this conversation, go back to sidebar
      if (activeConversationId === conversationId) {
        handleBackToSidebar();
      }
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Lỗi khi xóa cuộc trò chuyện");
    }
  }, [activeConversationId]);

  // Go back to sidebar on mobile
  const handleBackToSidebar = useCallback(() => {
    setIsMobileChatOpen(false);
    setActiveChannelId(null);
    setActiveConversationId(null);
    setMessages([]);
  }, []);

  // Get active info
  const activeChannel = channels.find((c) => c.id === activeChannelId);
  const activeConversation = dmConversations.find((c) => c.id === activeConversationId);
  const otherUser = activeConversation?.otherUser;

  // Input placeholder
  const inputPlaceholder = activeChannelId
    ? `Nhắn tin trong #${activeChannel?.name}...`
    : activeConversationId && otherUser
    ? `Nhắn tin cho ${otherUser.name}...`
    : "Nhập tin nhắn...";

  // Only show loading spinner while session is being fetched
  // Once authenticated, show content (redirect happens via useEffect)
  // Once unauthenticated, we redirect to /login
  if (status === "loading") {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Đang tải...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex h-screen bg-background">
        {/* Sidebar - hidden on mobile when chat is open */}
        <div className={cn(
          "h-full transition-transform duration-300 ease-in-out",
          // On mobile: slide out when chat is open
          "md:relative",
          isMobileChatOpen && "hidden md:flex"
        )}>
          <Sidebar
            channels={channels}
            dmConversations={dmConversations}
            allUsers={allUsers}
            currentUser={currentUser}
            activeChannelId={activeChannelId || undefined}
            activeConversationId={activeConversationId || undefined}
            onChannelSelect={handleChannelSelect}
            onConversationSelect={handleDmSelect}
            onCreateChannel={handleCreateChannelClick}
            onNewDm={handleNewDmClick}
            onUserSelect={handleUserSelect}
            onSettings={handleSettings}
            onLogout={handleLogout}
            onSearch={handleOpenSearch}
            onProfileClick={() => setIsProfileDialogOpen(true)}
            onOpenFriends={() => setIsFriendsDialogOpen(true)}
            onChannelManageMembers={handleChannelManageMembers}
            onChannelLeave={handleChannelLeave}
            onDmDelete={handleDmDelete}
            onlineUsers={onlineUsers}
            notificationsEnabled={notificationsEnabled}
            onToggleNotifications={toggleNotifications}
            notificationPermission={notificationPermission}
            pendingFriendRequests={pendingFriendRequests}
          />
        </div>

        {/* Main Chat Area */}
        <div className={cn(
          "flex-1 flex flex-col h-full",
          // On mobile: show chat when isMobileChatOpen is true
          isMobileChatOpen ? "flex" : "hidden md:flex"
        )}>
          {showMainChat ? (
            <>
              <ChatHeader
                type={activeChannelId ? "channel" : "dm"}
                name={activeChannel?.name || otherUser?.name || ""}
                description={activeChannel?.description || undefined}
                memberCount={activeChannel?.memberCount}
                otherUser={otherUser}
                isConnected={isConnected}
                showBackButton={true}
                onBack={handleBackToSidebar}
              />

              {error && (
                <div className="px-4 py-2 bg-destructive/10 text-destructive text-sm">
                  {error}
                  <button onClick={() => setError(null)} className="ml-2 underline">
                    Đóng
                  </button>
                </div>
              )}

              <MessageList
                messages={messages}
                currentUserId={currentUser.id}
                typingUsers={typingUsers}
                isLoading={isLoadingMessages}
                onEditMessage={handleEditMessage}
                onDeleteMessage={handleDeleteMessageAction}
              />

              <MessageInput
                placeholder={inputPlaceholder}
                onSend={handleSendMessage}
                onTypingStart={handleTypingStart}
                onTypingStop={handleTypingStop}
                channelId={activeChannelId}
                conversationId={activeConversationId}
              />
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-slate-50 dark:bg-slate-900/50">
              <div className="text-center max-w-md px-8">
                {/* Logo */}
                <div className="mx-auto w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center shadow-xl shadow-blue-600/20 mb-6">
                  <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>

                {/* Title */}
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
                  Chào mừng đến với ChatBox nội bộ!
                </h2>

                {/* Subtitle */}
                <p className="text-slate-500 dark:text-slate-400 mb-8 leading-relaxed">
                  Hãy chọn một kênh hoặc bắt đầu tin nhắn trực tiếp với đồng nghiệp để bắt đầu cuộc trò chuyện
                </p>

                {/* Keyboard shortcut */}
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                  <kbd className="px-2 py-1 bg-white dark:bg-slate-700 rounded text-xs font-semibold text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-600">
                    Ctrl
                  </kbd>
                  <span className="text-slate-400">+</span>
                  <kbd className="px-2 py-1 bg-white dark:bg-slate-700 rounded text-xs font-semibold text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-600">
                    K
                  </kbd>
                  <span className="ml-1 text-sm text-slate-500 dark:text-slate-400">để tìm kiếm</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Dialogs */}
      <ChannelDialog
        open={isChannelDialogOpen}
        onOpenChange={setIsChannelDialogOpen}
        onChannelCreated={handleChannelCreated}
      />

      <UserDialog
        open={isUserDialogOpen}
        onOpenChange={setIsUserDialogOpen}
        users={allUsers}
        onUserSelect={handleUserSelect}
        onlineUsers={onlineUsers}
      />

      <SearchDialog
        open={isSearchDialogOpen}
        onOpenChange={setIsSearchDialogOpen}
        onSelectChannel={handleSearchSelectChannel}
        onSelectDm={handleSearchSelectDm}
      />

      <ProfileDialog
        open={isProfileDialogOpen}
        onOpenChange={setIsProfileDialogOpen}
        currentUser={currentUser}
        onProfileUpdated={handleProfileUpdate}
      />

      <ManageMembersDialog
        open={!!manageMembersChannel}
        onOpenChange={(open) => !open && setManageMembersChannel(null)}
        channelId={manageMembersChannel?.id || ""}
        channelName={manageMembersChannel?.name || ""}
        currentUserId={currentUser.id}
      />

      <FriendRequestsDialog
        open={isFriendsDialogOpen}
        onOpenChange={setIsFriendsDialogOpen}
      />
    </>
  );
}
