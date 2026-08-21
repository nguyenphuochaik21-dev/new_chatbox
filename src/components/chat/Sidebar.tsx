"use client";

import { useState } from "react";
import { Hash, ChevronDown, ChevronRight, Plus, Settings, LogOut, Bell, BellOff, Search, Sun, Moon, MessageCircle } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import type { Channel, UserPreview, DmConversation } from "@/types";
import type { PresenceState } from "@/lib/supabase-client";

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
  onlineUsers?: Record<string, PresenceState>;
  notificationsEnabled?: boolean;
  onToggleNotifications?: () => void;
  notificationPermission?: NotificationPermission;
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
  onlineUsers = {},
  notificationsEnabled = false,
  onToggleNotifications,
  notificationPermission = "default",
}: SidebarProps) {
  const [channelsExpanded, setChannelsExpanded] = useState(true);
  const [dmExpanded, setDmExpanded] = useState(true);
  const [usersExpanded, setUsersExpanded] = useState(false);
  const { theme, setTheme } = useTheme();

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
    <div className="flex flex-col h-full w-[260px] bg-slate-900 dark:bg-slate-900 border-r border-slate-700/50">
      {/* Workspace Header */}
      <div className="h-14 px-4 flex items-center justify-between gap-2 border-b border-slate-700/50 bg-slate-800/50">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <MessageCircle className="h-5 w-5 text-white" />
          </div>
          <h1 className="font-semibold text-white truncate">ChatBox nội bộ</h1>
        </div>
        <div className="flex items-center gap-1">
          {/* Search Button */}
          <button
            onClick={onSearch}
            className="p-2 rounded-md hover:bg-slate-700 text-slate-400 hover:text-white transition-all duration-200"
            title="Tìm kiếm (Ctrl+K)"
          >
            <Search className="h-4 w-4" />
          </button>

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-md hover:bg-slate-700 text-slate-400 hover:text-white transition-all duration-200"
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

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto py-3 px-2">
        {/* Channels Section */}
        <div className="mb-4">
          <button
            onClick={() => setChannelsExpanded(!channelsExpanded)}
            className="flex items-center gap-2 px-2 py-1.5 w-full text-[11px] font-semibold text-slate-500 uppercase tracking-wider hover:text-slate-300 transition-colors"
          >
            {channelsExpanded ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
            Kênh thảo luận
          </button>

          {channelsExpanded && (
            <div className="mt-1 space-y-0.5 pl-0">
              {channels.map((channel) => {
                const hasUnread = channel.unreadCount && channel.unreadCount > 0;
                const isActive = activeChannelId === channel.id;
                return (
                  <button
                    key={channel.id}
                    onClick={() => onChannelSelect(channel.id)}
                    className={cn(
                      "flex items-center gap-2 w-full px-2 py-1.5 rounded-md text-sm transition-all duration-150 group",
                      isActive
                        ? "bg-blue-600 text-white shadow-md shadow-blue-900/20"
                        : hasUnread
                        ? "bg-slate-800 text-slate-100 hover:bg-slate-700"
                        : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                    )}
                  >
                    <Hash className={cn("h-4 w-4 flex-shrink-0", isActive ? "text-white/80" : "text-slate-500 group-hover:text-slate-400")} />
                    <span className={cn("truncate flex-1 text-left", hasUnread && !isActive && "font-semibold text-slate-200")}>
                      {channel.name}
                    </span>
                    {hasUnread && !isActive && (
                      <span className="ml-auto bg-blue-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                        {channel.unreadCount}
                      </span>
                    )}
                  </button>
                );
              })}
              <button
                onClick={onCreateChannel}
                className="flex items-center gap-2 w-full px-2 py-1.5 rounded-md text-sm text-slate-500 hover:text-slate-300 hover:bg-slate-800/50 transition-all duration-150"
              >
                <Plus className="h-4 w-4" />
                Thêm kênh mới
              </button>
            </div>
          )}
        </div>

        {/* DM Conversations Section */}
        <div className="mb-4">
          <button
            onClick={() => setDmExpanded(!dmExpanded)}
            className="flex items-center gap-2 px-2 py-1.5 w-full text-[11px] font-semibold text-slate-500 uppercase tracking-wider hover:text-slate-300 transition-colors"
          >
            {dmExpanded ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
            Tin nhắn trực tiếp
          </button>

          {dmExpanded && (
            <div className="mt-1 space-y-0.5">
              {dmConversations.length === 0 ? (
                <p className="px-3 py-2 text-xs text-slate-600 italic">
                  Chưa có cuộc trò chuyện
                </p>
              ) : (
                dmConversations.map((conv) => {
                  const isOnline = isUserOnline(conv.otherUser.id);
                  const hasUnread = conv.unreadCount && conv.unreadCount > 0;
                  const isActive = activeConversationId === conv.id;
                  return (
                    <button
                      key={conv.id}
                      onClick={() => onConversationSelect(conv.id)}
                      className={cn(
                        "flex items-center gap-2 w-full px-2 py-2 rounded-md text-sm transition-all duration-150 group",
                        isActive
                          ? "bg-blue-600 text-white shadow-md shadow-blue-900/20"
                          : "hover:bg-slate-800"
                      )}
                    >
                      <div className="relative flex-shrink-0">
                        <div className={cn(
                          "h-7 w-7 rounded-full flex items-center justify-center overflow-hidden transition-colors",
                          isActive ? "bg-blue-500" : "bg-slate-700"
                        )}>
                          {conv.otherUser.image ? (
                            <img
                              src={conv.otherUser.image}
                              alt=""
                              className="h-full w-full object-cover rounded-full"
                            />
                          ) : (
                            <span className={cn("text-xs font-medium", isActive ? "text-white" : "text-slate-300")}>
                              {(conv.otherUser.name || "?").charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div
                          className={cn(
                            "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-slate-900 transition-colors",
                            isOnline ? "bg-green-500" : "bg-slate-600"
                          )}
                        />
                      </div>
                      <div className="flex-1 min-w-0 text-left">
                        <p className={cn(
                          "truncate text-sm",
                          hasUnread && !isActive ? "font-semibold text-slate-200" : "",
                          isActive ? "text-white" : "text-slate-400 group-hover:text-slate-200"
                        )}>
                          {conv.otherUser.name || "Người dùng"}
                        </p>
                        {conv.lastMessage && (
                          <p className={cn(
                            "text-[11px] truncate",
                            hasUnread && !isActive ? "text-slate-400" : "text-slate-600"
                          )}>
                            {formatLastMessage(conv.lastMessage)}
                          </p>
                        )}
                      </div>
                      {hasUnread && !isActive && (
                        <span className="bg-blue-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                          {conv.unreadCount}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
              <button
                onClick={onNewDm}
                className="flex items-center gap-2 w-full px-2 py-1.5 rounded-md text-sm text-slate-500 hover:text-slate-300 hover:bg-slate-800/50 transition-all duration-150"
              >
                <Plus className="h-4 w-4" />
                Tin nhắn mới
              </button>
            </div>
          )}
        </div>

        {/* Users Section */}
        <div className="mb-4">
          <button
            onClick={() => setUsersExpanded(!usersExpanded)}
            className="flex items-center gap-2 px-2 py-1.5 w-full text-[11px] font-semibold text-slate-500 uppercase tracking-wider hover:text-slate-300 transition-colors"
          >
            {usersExpanded ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
            Người dùng
            {Object.keys(onlineUsers).length > 0 && (
              <span className="ml-1 text-[10px] bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded-full">
                {Object.keys(onlineUsers).length} online
              </span>
            )}
          </button>

          {usersExpanded && (
            <div className="mt-1 space-y-0.5">
              {allUsers.length === 0 ? (
                <p className="px-3 py-2 text-xs text-slate-600 italic">
                  Không có người dùng
                </p>
              ) : (
                allUsers.map((user) => {
                  const isOnline = isUserOnline(user.id);
                  return (
                    <button
                      key={user.id}
                      onClick={() => onUserSelect(user.id)}
                      className="flex items-center gap-2 w-full px-2 py-1.5 rounded-md text-sm text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-all duration-150 group"
                    >
                      <div className="relative flex-shrink-0">
                        <div className="h-6 w-6 rounded-full bg-slate-700 flex items-center justify-center overflow-hidden">
                          {user.image ? (
                            <img
                              src={user.image}
                              alt=""
                              className="h-full w-full object-cover rounded-full"
                            />
                          ) : (
                            <span className="text-[11px] font-medium text-slate-400 group-hover:text-slate-300">
                              {(user.name || "?").charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div
                          className={cn(
                            "absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-slate-900 transition-colors",
                            isOnline ? "bg-green-500" : "bg-slate-600"
                          )}
                        />
                      </div>
                      <span className="truncate text-sm">{user.name || "Người dùng"}</span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* User Profile Section */}
      <div className="p-3 border-t border-slate-700/50 bg-slate-800/30">
        <div className="flex items-center gap-3">
          <button
            onClick={onProfileClick}
            className="relative group flex-shrink-0"
            title="Hồ sơ cá nhân"
          >
            <div className={cn(
              "h-10 w-10 rounded-full flex items-center justify-center overflow-hidden transition-all duration-200 ring-2 ring-offset-2 ring-offset-slate-900",
              "ring-slate-700 group-hover:ring-blue-500 group-hover:ring-offset-slate-800"
            )}>
              {currentUser.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt=""
                  className="h-full w-full object-cover rounded-full"
                />
              ) : (
                <span className="text-sm font-semibold text-white bg-blue-600 h-full w-full flex items-center justify-center">
                  {currentUser.name?.charAt(0).toUpperCase() || "?"}
                </span>
              )}
            </div>
            <div
              className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 border-2 border-slate-900"
              title="Đang hoạt động"
            />
          </button>
          <div className="flex-1 min-w-0">
            <button
              onClick={onProfileClick}
              className="block w-full text-left hover:opacity-80 transition-opacity"
            >
              <p className="text-sm font-medium text-white truncate">
                {currentUser.name}
              </p>
              <p className="text-[11px] text-green-500 truncate flex items-center gap-1">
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
                  "p-1.5 rounded-md transition-all duration-200",
                  notificationsEnabled
                    ? "bg-blue-600/20 text-blue-400"
                    : "text-slate-500 hover:bg-slate-700 hover:text-slate-300"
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
              onClick={onSettings}
              className="p-1.5 rounded-md text-slate-500 hover:bg-slate-700 hover:text-slate-300 transition-all duration-200"
              title="Cài đặt"
            >
              <Settings className="h-4 w-4" />
            </button>
            <button
              onClick={onLogout}
              className="p-1.5 rounded-md text-slate-500 hover:bg-red-600/20 hover:text-red-400 transition-all duration-200"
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
