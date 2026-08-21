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
        className="flex-1 overflow-y-auto px-4 py-4"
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
                  <div className="flex-1 h-px bg-border" />
                  <span className="px-4 text-xs text-muted-foreground font-medium">
                    {group.date}
                  </span>
                  <div className="flex-1 h-px bg-border" />
                </div>

                {/* Messages */}
                <div className="space-y-4">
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
                        className="group"
                        onMouseEnter={() => setHoveredMessageId(message.id)}
                        onMouseLeave={() => setHoveredMessageId(null)}
                      >
                        <div className={cn("flex gap-3", isCurrentUser && "flex-row-reverse")}>
                          {showAvatar ? (
                            <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0 overflow-hidden">
                              {message.user.image ? (
                                <img
                                  src={message.user.image}
                                  alt=""
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <span className="text-sm font-medium">
                                  {(message.user.name || "?").charAt(0).toUpperCase()}
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="w-8" />
                          )}

                          <div
                            className={cn(
                              "max-w-[70%] flex flex-col",
                              isCurrentUser && "items-end"
                            )}
                          >
                            {showAvatar && (
                              <div
                                className={cn(
                                  "flex items-baseline gap-2 mb-1",
                                  isCurrentUser && "flex-row-reverse"
                                )}
                              >
                                <span className="text-sm font-medium text-foreground">
                                  {message.user.name || "Người dùng"}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {formatTime(message.createdAt)}
                                </span>
                                {message.updatedAt && message.updatedAt !== message.createdAt && (
                                  <span className="text-xs text-muted-foreground italic">
                                    (đã chỉnh sửa)
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Message Content with Attachment */}
                            <div className="space-y-1 relative">
                              {/* Action menu for current user's messages */}
                              {isCurrentUser && onEditMessage && onDeleteMessage && (
                                <div
                                  className={cn(
                                    "absolute top-0 z-10",
                                    isCurrentUser ? "right-0 -translate-x-1" : "left-0 translate-x-1"
                                  )}
                                >
                                  <div className="relative">
                                    <button
                                      onClick={() => setHoveredMessageId(isHovered ? null : message.id)}
                                      className={cn(
                                        "p-1 rounded-full bg-muted/80 hover:bg-muted transition-colors opacity-0 group-hover:opacity-100",
                                        isHovered && "opacity-100"
                                      )}
                                    >
                                      <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                                    </button>

                                    {isHovered && (
                                      <div
                                        className={cn(
                                          "absolute top-full mt-1 bg-background border border-border rounded-md shadow-lg overflow-hidden min-w-[120px]",
                                          isCurrentUser ? "right-0" : "left-0"
                                        )}
                                      >
                                        <button
                                          onClick={() => startEditing(message)}
                                          className="flex items-center gap-2 w-full px-3 py-2 text-sm text-foreground hover:bg-muted transition-colors"
                                        >
                                          <Edit className="h-4 w-4" />
                                          Chỉnh sửa
                                        </button>
                                        <button
                                          onClick={() => handleDelete(message.id)}
                                          className="flex items-center gap-2 w-full px-3 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                                        >
                                          <Trash2 className="h-4 w-4" />
                                          Xóa
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}

                              {/* Edit Mode */}
                              {isEditing ? (
                                <div className="space-y-2">
                                  <textarea
                                    value={editContent}
                                    onChange={(e) => setEditContent(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg bg-background border border-border text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                                    rows={3}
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
                                      className="flex items-center gap-1 px-3 py-1.5 text-sm rounded-md bg-muted hover:bg-muted/80 transition-colors"
                                    >
                                      <X className="h-4 w-4" />
                                      Hủy
                                    </button>
                                    <button
                                      onClick={saveEdit}
                                      disabled={!editContent.trim()}
                                      className="flex items-center gap-1 px-3 py-1.5 text-sm rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                      <Check className="h-4 w-4" />
                                      Lưu
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  {/* Image Attachment */}
                                  {message.attachmentType === "image" && message.attachmentUrl && (
                                    <div
                                      className={cn(
                                        "rounded-lg overflow-hidden max-w-full",
                                        isCurrentUser ? "rounded-tr-none" : "rounded-tl-none"
                                      )}
                                    >
                                      <a
                                        href={message.attachmentUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="block relative group"
                                      >
                                        <img
                                          src={message.attachmentUrl}
                                          alt={message.attachmentName || "Hình ảnh"}
                                          className="max-w-full max-h-80 object-contain rounded-lg"
                                        />
                                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-lg">
                                          <ExternalLink className="h-6 w-6 text-white" />
                                        </div>
                                      </a>
                                    </div>
                                  )}

                                  {/* File Attachment */}
                                  {message.attachmentType === "file" && message.attachmentUrl && (
                                    <a
                                      href={message.attachmentUrl}
                                      download={message.attachmentName || "file"}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className={cn(
                                        "flex items-center gap-3 p-3 rounded-lg bg-muted hover:bg-muted/80 transition-colors max-w-xs",
                                        isCurrentUser
                                          ? "bg-primary/10 hover:bg-primary/20 rounded-tr-none"
                                          : "bg-muted rounded-tl-none"
                                      )}
                                    >
                                      <div className="h-10 w-10 rounded-lg bg-background flex items-center justify-center flex-shrink-0">
                                        <FileText className="h-5 w-5 text-muted-foreground" />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium truncate">
                                          {message.attachmentName || "File đính kèm"}
                                        </p>
                                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                                          Nhấn để tải xuống
                                          <Download className="h-3 w-3" />
                                        </p>
                                      </div>
                                    </a>
                                  )}

                                  {/* Text Content */}
                                  {message.content && (
                                    <div
                                      className={cn(
                                        "px-3 py-2 rounded-lg text-sm whitespace-pre-wrap break-words",
                                        isCurrentUser
                                          ? "bg-primary text-primary-foreground rounded-tr-none"
                                          : "bg-muted rounded-tl-none"
                                      )}
                                    >
                                      {message.content}
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Typing Indicator */}
            {typingUsers.length > 0 && (
              <div className="flex items-center gap-2 mt-4 text-sm text-muted-foreground">
                <div className="flex gap-1">
                  <span className="animate-bounce">.</span>
                  <span className="animate-bounce delay-100">.</span>
                  <span className="animate-bounce delay-200">.</span>
                </div>
                <span>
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
          className="absolute bottom-4 right-4 p-2 bg-primary text-primary-foreground rounded-full shadow-lg hover:bg-primary/90 transition-colors"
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
