"use client";

import { useRef, useEffect, useState } from "react";
import { FileText, Download, Image as ImageIcon, ExternalLink, MoreHorizontal, Edit, Trash2, X, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Message, UserPreview } from "@/types";

interface MessageListProps {
  messages: Message[];
  currentUserId: string;
  typingUsers: UserPreview[];
  isLoading?: boolean;
  onEditMessage?: (messageId: string, content: string) => void;
  onDeleteMessage?: (messageId: string) => void;
}

export function MessageList({
  messages,
  currentUserId,
  typingUsers,
  isLoading,
  onEditMessage,
  onDeleteMessage,
}: MessageListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);

  // Track which message is being edited
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [hoveredMessageId, setHoveredMessageId] = useState<string | null>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (containerRef.current && !showScrollButton) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages, showScrollButton]);

  // Handle scroll to show/hide scroll button
  const handleScroll = () => {
    if (containerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
      setShowScrollButton(!isNearBottom);
    }
  };

  // Scroll to bottom
  const scrollToBottom = () => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
      setShowScrollButton(false);
    }
  };

  const formatTime = (date: Date | string) => {
    return new Intl.DateTimeFormat("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(date));
  };

  const formatDate = (date: Date | string) => {
    const today = new Date();
    const messageDate = new Date(date);

    if (messageDate.toDateString() === today.toDateString()) {
      return "Hôm nay";
    }

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (messageDate.toDateString() === yesterday.toDateString()) {
      return "Hôm qua";
    }

    return new Intl.DateTimeFormat("vi-VN", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(messageDate);
  };

  // Start editing a message
  const startEditing = (message: Message) => {
    setEditingMessageId(message.id);
    setEditContent(message.content);
    setHoveredMessageId(null);
  };

  // Cancel editing
  const cancelEditing = () => {
    setEditingMessageId(null);
    setEditContent("");
  };

  // Save edited message
  const saveEdit = () => {
    if (editingMessageId && editContent.trim() && onEditMessage) {
      onEditMessage(editingMessageId, editContent.trim());
      setEditingMessageId(null);
      setEditContent("");
    }
  };

  // Handle delete
  const handleDelete = (messageId: string) => {
    if (onDeleteMessage) {
      onDeleteMessage(messageId);
    }
    setHoveredMessageId(null);
  };

  // Group messages by date
  const groupedMessages: { date: string; messages: Message[] }[] = [];
  let currentDate = "";

  messages.forEach((message) => {
    const messageDate = new Date(message.createdAt).toDateString();
    if (messageDate !== currentDate) {
      currentDate = messageDate;
      groupedMessages.push({
        date: formatDate(message.createdAt),
        messages: [message],
      });
    } else {
      groupedMessages[groupedMessages.length - 1].messages.push(message);
    }
  });

  return (
    <div className="relative flex-1 flex flex-col">
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto px-3 py-4"
        onScroll={handleScroll}
      >
        {isLoading && messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Đang tải tin nhắn...</p>
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <p className="text-muted-foreground mb-2">Chưa có tin nhắn nào</p>
            <p className="text-sm text-muted-foreground">
              Hãy bắt đầu trò chuyện!
            </p>
          </div>
        ) : (
          <>
            {groupedMessages.map((group, groupIndex) => (
              <div key={groupIndex}>
                {/* Date Divider */}
                <div className="flex items-center my-4">
                  <div className="flex-1 h-px bg-transparent" />
                  <span className="px-4 text-xs text-muted-foreground font-medium">
                    {group.date}
                  </span>
                  <div className="flex-1 h-px bg-transparent" />
                </div>

                {/* Messages */}
                <div className="space-y-1">
                  {group.messages.map((message, messageIndex) => {
                    const isCurrentUser = message.userId === currentUserId;
                    const showAvatar =
                      messageIndex === 0 ||
                      group.messages[messageIndex - 1]?.userId !== message.userId ||
                      new Date(message.createdAt).getTime() -
                        new Date(group.messages[messageIndex - 1]?.createdAt).getTime() >
                        300000; // 5 minutes gap

                    const isEditing = editingMessageId === message.id;
                    const isHovered = hoveredMessageId === message.id && !isEditing;

                    return (
                      <div
                        key={message.id}
                        className="group relative"
                        onMouseEnter={() => setHoveredMessageId(message.id)}
                        onMouseLeave={() => setHoveredMessageId(null)}
                      >
                        {/* Messenger-style message layout */}
                        <div className={cn("flex gap-2 px-2", isCurrentUser && "flex-row-reverse")}>
                          {/* Avatar for other users */}
                          {!isCurrentUser && (
                            <div className="flex-shrink-0 w-8">
                              {showAvatar ? (
                                <div className="h-8 w-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center overflow-hidden">
                                  {message.user.image ? (
                                    <img
                                      src={message.user.image}
                                      alt=""
                                      className="h-full w-full object-cover rounded-full"
                                    />
                                  ) : (
                                    <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                                      {(message.user.name || "?").charAt(0).toUpperCase()}
                                    </span>
                                  )}
                                </div>
                              ) : null}
                            </div>
                          )}

                          {/* Message content */}
                          <div className={cn("max-w-[75%] flex flex-col", isCurrentUser && "items-end")}>
                            {/* Sender name and time */}
                            {showAvatar && !isCurrentUser && (
                              <div className="flex items-baseline gap-2 mb-1 ml-1">
                                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                  {message.user.name || "Người dùng"}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {formatTime(message.createdAt)}
                                </span>
                                {message.updatedAt && message.updatedAt !== message.createdAt && (
                                  <span className="text-[10px] text-slate-400 italic">
                                    (đã sửa)
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Action menu for current user's messages */}
                            {isCurrentUser && isHovered && onEditMessage && onDeleteMessage && (
                              <div className="absolute -top-8 right-2 z-10 flex items-center gap-1 bg-white dark:bg-slate-800 rounded-full shadow-lg px-2 py-1 border border-slate-200 dark:border-slate-700">
                                <button
                                  onClick={() => startEditing(message)}
                                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors"
                                  title="Chỉnh sửa"
                                >
                                  <Edit className="h-3.5 w-3.5 text-slate-500" />
                                </button>
                                <button
                                  onClick={() => handleDelete(message.id)}
                                  className="p-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
                                  title="Xóa"
                                >
                                  <Trash2 className="h-3.5 w-3.5 text-red-500" />
                                </button>
                              </div>
                            )}

                            {/* Edit Mode */}
                            {isEditing ? (
                              <div className="space-y-2 max-w-[100%]">
                                <textarea
                                  value={editContent}
                                  onChange={(e) => setEditContent(e.target.value)}
                                  className="w-full px-3 py-2 rounded-2xl bg-slate-100 dark:bg-slate-700 border-0 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  rows={2}
                                  autoFocus
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" && !e.shiftKey) {
                                      e.preventDefault();
                                      saveEdit();
                                    }
                                    if (e.key === "Escape") {
                                      cancelEditing();
                                    }
                                  }}
                                />
                                <div className="flex gap-2 justify-end">
                                  <button
                                    onClick={cancelEditing}
                                    className="flex items-center gap-1 px-3 py-1.5 text-sm rounded-full bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 transition-colors"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    Hủy
                                  </button>
                                  <button
                                    onClick={saveEdit}
                                    disabled={!editContent.trim()}
                                    className="flex items-center gap-1 px-3 py-1.5 text-sm rounded-full bg-blue-500 text-white hover:bg-blue-600 transition-colors disabled:opacity-50"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    Lưu
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                {/* Image Attachment */}
                                {message.attachmentType === "image" && message.attachmentUrl && (
                                  <a
                                    href={message.attachmentUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block relative group/image"
                                  >
                                    <img
                                      src={message.attachmentUrl}
                                      alt={message.attachmentName || "Hình ảnh"}
                                      className={cn(
                                        "max-w-full max-h-64 object-cover rounded-2xl",
                                        isCurrentUser ? "rounded-br-sm" : "rounded-bl-sm"
                                      )}
                                    />
                                    <div className="absolute inset-0 bg-black/0 group-hover/image:bg-black/10 transition-colors rounded-2xl" />
                                  </a>
                                )}

                                {/* File Attachment */}
                                {message.attachmentType === "file" && message.attachmentUrl && (
                                  <a
                                    href={message.attachmentUrl}
                                    download={message.attachmentName || "file"}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={cn(
                                      "flex items-center gap-3 p-3 rounded-2xl transition-colors max-w-[250px]",
                                      isCurrentUser
                                        ? "bg-blue-500 text-white hover:bg-blue-600 rounded-br-sm"
                                        : "bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-bl-sm"
                                    )}
                                  >
                                    <div className={cn(
                                      "h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0",
                                      isCurrentUser ? "bg-blue-400" : "bg-slate-200 dark:bg-slate-700"
                                    )}>
                                      <FileText className={cn("h-5 w-5", isCurrentUser ? "text-white" : "text-slate-500")} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-medium truncate">
                                        {message.attachmentName || "File đính kèm"}
                                      </p>
                                      <p className={cn(
                                        "text-xs flex items-center gap-1",
                                        isCurrentUser ? "text-blue-100" : "text-slate-500 dark:text-slate-400"
                                      )}>
                                        Nhấn để tải xuống
                                        <Download className="h-3 w-3" />
                                      </p>
                                    </div>
                                  </a>
                                )}

                                {/* Text Content - Messenger style bubbles */}
                                {message.content && (
                                  <div
                                    className={cn(
                                      "px-3 py-2 text-sm whitespace-pre-wrap break-words leading-relaxed",
                                      isCurrentUser
                                        ? "bg-blue-500 text-white rounded-2xl rounded-br-sm"
                                        : "bg-slate-100 dark:bg-slate-800 rounded-2xl rounded-bl-sm"
                                    )}
                                  >
                                    {message.content}
                                  </div>
                                )}

                                {/* Time for own messages (shown below bubble) */}
                                {isCurrentUser && (
                                  <div className="flex items-center justify-end gap-1 mt-0.5 mr-1">
                                    <span className="text-[10px] text-slate-400">
                                      {formatTime(message.createdAt)}
                                    </span>
                                    {message.updatedAt && message.updatedAt !== message.createdAt && (
                                      <span className="text-[10px] text-slate-400 italic">
                                        (đã sửa)
                                      </span>
                                    )}
                                  </div>
                                )}
                              </>
                            )}
                          </div>

                          {/* Spacer for own messages to balance layout */}
                          {isCurrentUser && <div className="w-8 flex-shrink-0" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Typing Indicator */}
            {typingUsers.length > 0 && (
              <div className="flex items-center gap-2 mt-4 ml-10">
                <div className="flex gap-1 px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-2xl rounded-bl-sm">
                  <span className="animate-bounce text-slate-500">●</span>
                  <span className="animate-bounce delay-75 text-slate-500">●</span>
                  <span className="animate-bounce delay-150 text-slate-500">●</span>
                </div>
                <span className="text-xs text-slate-500">
                  {typingUsers.length === 1
                    ? `${typingUsers[0].name || "Người dùng"} đang nhập...`
                    : typingUsers.length === 2
                    ? `${typingUsers[0].name || "Người dùng"} và ${typingUsers[1].name || "Người dùng"} đang nhập...`
                    : `${typingUsers[0].name || "Người dùng"} và ${typingUsers.length - 1} người khác đang nhập...`}
                </span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Scroll to bottom button */}
      {showScrollButton && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-4 right-4 p-2 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full shadow-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border border-slate-200 dark:border-slate-700"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 14l-7 7m0 0l-7-7m7 7V3"
            />
          </svg>
        </button>
      )}
    </div>
  );
}
