"use client";

import { useState, useMemo } from "react";
import { Hash, ChevronDown, ChevronRight, Plus, Settings, LogOut, Bell, BellOff, Search, Sun, Moon, MessageCircle, X, Users as UsersIcon, UserPlus, MoreHorizontal } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import type { Channel, UserPreview, DmConversation } from "@/types";
import type { PresenceState } from "@/lib/supabase-client";
import { SidebarContextMenu, getChannelContextMenuItems, getDmContextMenuItems } from "./SidebarContextMenu";

interface SidebarProps {
  channels: Channel[];
  dmConversations: DmConversation[];
  allUsers: UserPreview[];
  currentUser: {
    name: string;
    status: string;
    avatar?: string;
  };
  activeChannelId?: string;
  activeConversationId?: string;
  onChannelSelect: (channelId: string) => void;
  onConversationSelect: (conversationId: string) => void;
  onCreateChannel: () => void;
  onNewDm: () => void;
  onUserSelect: (userId: string) => void;
  onSettings: () => void;
  onLogout: () => void;
  onSearch: () => void;
  onProfileClick: () => void;
  onOpenFriends: () => void;
  onChannelManageMembers?: (channelId: string, channelName: string) => void;
  onChannelLeave?: (channelId: string) => void;
  onDmDelete?: (conversationId: string) => void;
  onlineUsers?: Record<string, PresenceState>;
  notificationsEnabled?: boolean;
  onToggleNotifications?: () => void;
  notificationPermission?: NotificationPermission;
  pendingFriendRequests?: number;
}

export function Sidebar({
  channels,
  dmConversations,
  allUsers,
  currentUser,
  activeChannelId,
  activeConversationId,
  onChannelSelect,
  onConversationSelect,
  onCreateChannel,
  onNewDm,
  onUserSelect,
  onSettings,
  onLogout,
  onSearch,
  onProfileClick,
  onOpenFriends,
  onChannelManageMembers,
  onChannelLeave,
  onDmDelete,
  onlineUsers = {},
  notificationsEnabled = false,
  onToggleNotifications,
  notificationPermission = "default",
  pendingFriendRequests = 0,
}: SidebarProps) {
  const [channelsExpanded, setChannelsExpanded] = useState(true);
  const [dmExpanded, setDmExpanded] = useState(true);
  const [usersExpanded, setUsersExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { theme, setTheme } = useTheme();

  // Filter channels by search
  const filteredChannels = useMemo(() => {
    if (!searchQuery.trim()) return channels;
    const query = searchQuery.toLowerCase();
    return channels.filter(ch => ch.name.toLowerCase().includes(query));
  }, [channels, searchQuery]);

  // Filter DM conversations by search
  const filteredDmConversations = useMemo(() => {
    if (!searchQuery.trim()) return dmConversations;
    const query = searchQuery.toLowerCase();
    return dmConversations.filter(conv =>
      conv.otherUser.name?.toLowerCase().includes(query)
    );
  }, [dmConversations, searchQuery]);

  // Check if a user is online based on presence state
  const isUserOnline = (userId: string): boolean => {
    return !!onlineUsers[userId];
  };

  // Format last message preview
  const formatLastMessage = (message: { content: string } | null) => {
    if (!message) return "";
    return message.content.length > 30
      ? message.content.substring(0, 30) + "..."
      : message.content;
  };

  // Toggle dark/light mode
  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <div className="flex flex-col h-full w-full md:w-[320px] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-700">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-md">
              <MessageCircle className="h-5 w-5 text-white" />
            </div>
            <h1 className="font-semibold text-slate-900 dark:text-white text-lg">ChatBox</h1>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors"
              title={theme === "dark" ? "Chế độ sáng" : "Chế độ tối"}
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm..."
            className="w-full pl-10 pr-10 py-2 bg-slate-100 dark:bg-slate-800 rounded-full text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"
            >
              <X className="h-3.5 w-3.5 text-slate-400" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto py-2">
        {/* Channels Section */}
        <div className="mb-2">
          <button
            onClick={() => setChannelsExpanded(!channelsExpanded)}
            className="flex items-center gap-2 px-4 py-2 w-full text-xs font-semibold text-slate-500 uppercase tracking-wider hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
          >
            {channelsExpanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
            Kênh ({filteredChannels.length})
          </button>

          {channelsExpanded && (
            <div className="mt-1 space-y-0.5 px-2">
              {filteredChannels.map((channel) => {
                const hasUnread = channel.unreadCount && channel.unreadCount > 0;
                const isActive = activeChannelId === channel.id;
                return (
                  <div
                    key={channel.id}
                    className="group relative"
                  >
                    <button
                      onClick={() => onChannelSelect(channel.id)}
                      className={cn(
                        "flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm transition-all duration-150",
                        isActive
                          ? "bg-blue-500 text-white shadow-md"
                          : hasUnread
                          ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700"
                          : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      )}
                    >
                      <Hash className={cn("h-4 w-4 flex-shrink-0", isActive ? "text-white/80" : "text-slate-400")} />
                      <span className={cn("truncate flex-1 text-left font-medium", hasUnread && !isActive && "text-slate-900 dark:text-white")}>
                        {channel.name}
                      </span>
                      {hasUnread && !isActive && (
                        <span className="bg-blue-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full min-w-[20px] text-center">
                          {channel.unreadCount}
                        </span>
                      )}
                    </button>
                    <div className="absolute right-1 top-1/2 -translate-y-1/2">
                      <SidebarContextMenu
                        trigger={<MoreHorizontal className="h-4 w-4 text-slate-500" />}
                        items={getChannelContextMenuItems(
                          () => onChannelLeave?.(channel.id),
                          () => onChannelManageMembers?.(channel.id, channel.name)
                        )}
                      />
                    </div>
                  </div>
                );
              })}
              {filteredChannels.length === 0 && searchQuery && (
                <p className="px-3 py-2 text-xs text-slate-400 italic">
                  Không tìm thấy kênh
                </p>
              )}
              <button
                onClick={onCreateChannel}
                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <Plus className="h-4 w-4" />
                <span className="font-medium">Thêm kênh mới</span>
              </button>
            </div>
          )}
        </div>

        {/* DM Conversations Section */}
        <div className="mb-2">
          <button
            onClick={() => setDmExpanded(!dmExpanded)}
            className="flex items-center gap-2 px-4 py-2 w-full text-xs font-semibold text-slate-500 uppercase tracking-wider hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
          >
            {dmExpanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
            Tin nhắn ({filteredDmConversations.length})
          </button>

          {dmExpanded && (
            <div className="mt-1 space-y-0.5 px-2">
              {filteredDmConversations.length === 0 ? (
                <p className="px-3 py-2 text-xs text-slate-400 italic">
                  {searchQuery ? "Không tìm thấy cuộc trò chuyện" : "Chưa có cuộc trò chuyện"}
                </p>
              ) : (
                filteredDmConversations.map((conv) => {
                  const isOnline = isUserOnline(conv.otherUser.id);
                  const hasUnread = conv.unreadCount && conv.unreadCount > 0;
                  const isActive = activeConversationId === conv.id;
                  return (
                    <div
                      key={conv.id}
                      className="group relative"
                    >
                      <button
                        onClick={() => onConversationSelect(conv.id)}
                        className={cn(
                          "flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm transition-all duration-150",
                          isActive
                            ? "bg-blue-500 text-white shadow-md"
                            : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        )}
                      >
                        <div className="relative flex-shrink-0">
                          <div className={cn(
                            "h-10 w-10 rounded-full flex items-center justify-center overflow-hidden transition-colors",
                            isActive ? "bg-blue-400" : "bg-slate-100 dark:bg-slate-800"
                          )}>
                            {conv.otherUser.image ? (
                              <img
                                src={conv.otherUser.image}
                                alt=""
                                className="h-full w-full object-cover rounded-full"
                              />
                            ) : (
                              <span className={cn("text-sm font-semibold", isActive ? "text-white" : "text-slate-600 dark:text-slate-300")}>
                                {(conv.otherUser.name || "?").charAt(0).toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div
                            className={cn(
                              "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white dark:border-slate-900 transition-colors",
                              isOnline ? "bg-green-500" : "bg-slate-400"
                            )}
                          />
                        </div>
                        <div className="flex-1 min-w-0 text-left">
                          <p className={cn(
                            "truncate text-sm font-medium",
                            isActive ? "text-white" : "text-slate-900 dark:text-white"
                          )}>
                            {conv.otherUser.name || "Người dùng"}
                          </p>
                          {conv.lastMessage && (
                            <p className={cn(
                              "text-xs truncate",
                              isActive ? "text-blue-100" : "text-slate-500 dark:text-slate-400"
                            )}>
                              {formatLastMessage(conv.lastMessage)}
                            </p>
                          )}
                        </div>
                        {hasUnread && !isActive && (
                          <span className="bg-blue-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full min-w-[20px] text-center">
                            {conv.unreadCount}
                          </span>
                        )}
                      </button>
                      <div className="absolute right-1 top-1/2 -translate-y-1/2">
                        <SidebarContextMenu
                          trigger={<MoreHorizontal className="h-4 w-4 text-slate-500" />}
                          items={getDmContextMenuItems(() => onDmDelete?.(conv.id))}
                        />
                      </div>
                    </div>
                  );
                })
              )}
              <button
                onClick={onNewDm}
                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <Plus className="h-4 w-4" />
                <span className="font-medium">Tin nhắn mới</span>
              </button>
            </div>
          )}
        </div>

        {/* Friend Requests Section */}
        {pendingFriendRequests > 0 && (
          <div className="mb-2 px-2">
            <button
              onClick={onOpenFriends}
              className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
            >
              <UserPlus className="h-4 w-4" />
              <span className="font-medium flex-1 text-left">Lời mời kết bạn</span>
              <span className="bg-blue-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full min-w-[20px] text-center">
                {pendingFriendRequests}
              </span>
            </button>
          </div>
        )}

        {/* Users Section */}
        <div className="mb-2">
          <button
            onClick={() => setUsersExpanded(!usersExpanded)}
            className="flex items-center gap-2 px-4 py-2 w-full text-xs font-semibold text-slate-500 uppercase tracking-wider hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
          >
            {usersExpanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
            Người dùng
            {Object.keys(onlineUsers).length > 0 && (
              <span className="ml-1 text-[10px] bg-green-500/20 text-green-600 dark:text-green-400 px-2 py-0.5 rounded-full">
                {Object.keys(onlineUsers).length} online
              </span>
            )}
          </button>

          {usersExpanded && (
            <div className="mt-1 space-y-0.5 px-2">
              {allUsers.length === 0 ? (
                <p className="px-3 py-2 text-xs text-slate-400 italic">
                  Không có người dùng
                </p>
              ) : (
                allUsers.map((user) => {
                  const isOnline = isUserOnline(user.id);
                  return (
                    <button
                      key={user.id}
                      onClick={() => onUserSelect(user.id)}
                      className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group"
                    >
                      <div className="relative flex-shrink-0">
                        <div className="h-9 w-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
                          {user.image ? (
                            <img
                              src={user.image}
                              alt=""
                              className="h-full w-full object-cover rounded-full"
                            />
                          ) : (
                            <span className="text-sm font-semibold text-slate-500">
                              {(user.name || "?").charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div
                          className={cn(
                            "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-slate-900 transition-colors",
                            isOnline ? "bg-green-500" : "bg-slate-400"
                          )}
                        />
                      </div>
                      <span className="truncate text-sm font-medium text-slate-900 dark:text-white group-hover:text-blue-500">
                        {user.name || "Người dùng"}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* User Profile Section */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
        <div className="flex items-center gap-3">
          <button
            onClick={onProfileClick}
            className="relative group flex-shrink-0"
            title="Hồ sơ cá nhân"
          >
            <div className="h-11 w-11 rounded-full flex items-center justify-center overflow-hidden transition-all duration-200 ring-2 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 bg-blue-500 group-hover:ring-blue-400">
              {currentUser.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt=""
                  className="h-full w-full object-cover rounded-full"
                />
              ) : (
                <span className="text-sm font-semibold text-white">
                  {currentUser.name?.charAt(0).toUpperCase() || "?"}
                </span>
              )}
            </div>
            <div
              className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 border-2 border-white dark:border-slate-900"
              title="Đang hoạt động"
            />
          </button>
          <div className="flex-1 min-w-0">
            <button
              onClick={onProfileClick}
              className="block w-full text-left hover:opacity-80 transition-opacity"
            >
              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {currentUser.name}
              </p>
              <p className="text-xs text-green-600 dark:text-green-400 truncate flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-green-500 inline-block"></span>
                Đang hoạt động
              </p>
            </button>
          </div>
          <div className="flex items-center gap-1">
            {/* Notifications */}
            {onToggleNotifications && (
              <button
                onClick={onToggleNotifications}
                className={cn(
                  "p-2 rounded-full transition-all duration-200",
                  notificationsEnabled
                    ? "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
                    : "text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                )}
                title={
                  notificationsEnabled
                    ? "Tắt thông báo"
                    : notificationPermission === "denied"
                    ? "Thông báo bị chặn"
                    : "Bật thông báo"
                }
                disabled={notificationPermission === "denied"}
              >
                {notificationsEnabled ? (
                  <Bell className="h-4 w-4" />
                ) : (
                  <BellOff className="h-4 w-4" />
                )}
              </button>
            )}
            <button
              onClick={onSearch}
              className="p-2 rounded-full text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              title="Tìm kiếm (Ctrl+K)"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              onClick={onSettings}
              className="p-2 rounded-full text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              title="Cài đặt"
            >
              <Settings className="h-4 w-4" />
            </button>
            <button
              onClick={onLogout}
              className="p-2 rounded-full text-slate-400 hover:bg-red-100 dark:hover:bg-red-900/20 hover:text-red-500 transition-colors"
              title="Đăng xuất"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
