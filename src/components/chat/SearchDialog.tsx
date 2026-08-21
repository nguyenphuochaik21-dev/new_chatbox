"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Search, Hash, User, MessageSquare, Loader2, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface SearchResult {
  id: string;
  name: string;
  type: "user" | "channel" | "message";
  description?: string;
  snippet?: string;
  memberCount?: number;
  context?: { type: "channel" | "dm"; name: string };
  user?: { id: string; name: string | null; image?: string | null };
  createdAt?: Date | string;
}

interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectChannel: (channelId: string) => void;
  onSelectDm: (userId: string) => void;
  onSelectMessage?: (messageId: string, context?: { type: string; id: string }) => void;
}

export function SearchDialog({
  open,
  onOpenChange,
  onSelectChannel,
  onSelectDm,
}: SearchDialogProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{
    users: SearchResult[];
    channels: SearchResult[];
    messages: SearchResult[];
  }>({ users: [], channels: [], messages: [] });
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "users" | "channels" | "messages">("all");

  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input when dialog opens
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 0);
    } else {
      setQuery("");
      setResults({ users: [], channels: [], messages: [] });
    }
  }, [open]);

  // Debounced search
  const performSearch = useCallback(async (searchQuery: string) => {
    if (searchQuery.length < 2) {
      setResults({ users: [], channels: [], messages: [] });
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`);
      if (!response.ok) throw new Error("Search failed");

      const data = await response.json();
      setResults({
        users: data.users.map((u: { id: string; name: string | null; email?: string; image?: string | null }) => ({
          id: u.id,
          name: u.name || "Người dùng",
          type: "user" as const,
          description: u.email || undefined,
          user: { id: u.id, name: u.name, image: u.image },
        })),
        channels: data.channels.map((c: { id: string; name: string; description?: string | null; memberCount: number }) => ({
          id: c.id,
          name: c.name,
          type: "channel" as const,
          description: c.description || undefined,
          memberCount: c.memberCount,
        })),
        messages: data.messages.map((m: { id: string; content: string; snippet: string; createdAt: string; user: { id: string; name: string | null; image?: string | null }; context: { type: "channel" | "dm"; name: string; id: string } | null }) => ({
          id: m.id,
          name: m.snippet || m.content.substring(0, 50),
          type: "message" as const,
          snippet: m.snippet,
          user: m.user,
          createdAt: m.createdAt,
          context: m.context || undefined,
        })),
      });
    } catch (err) {
      console.error("Search error:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Handle query change with debounce
  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newQuery = e.target.value;
    setQuery(newQuery);

    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Debounce search
    searchTimeoutRef.current = setTimeout(() => {
      performSearch(newQuery);
    }, 300);
  };

  // Handle result click
  const handleResultClick = (result: SearchResult) => {
    if (result.type === "user") {
      onSelectDm(result.id);
    } else if (result.type === "channel") {
      onSelectChannel(result.id);
    }
    // Messages would require navigating to the message's context
    onOpenChange(false);
  };

  // Get total result count
  const totalResults =
    results.users.length + results.channels.length + results.messages.length;

  // Filter results based on active tab
  const filteredResults = {
    users: activeTab === "all" || activeTab === "users" ? results.users : [],
    channels: activeTab === "all" || activeTab === "channels" ? results.channels : [],
    messages: activeTab === "all" || activeTab === "messages" ? results.messages : [],
  };

  const formatDate = (date: Date | string) => {
    return new Intl.DateTimeFormat("vi-VN", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(date));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[80vh] flex flex-col p-0">
        <DialogHeader className="p-4 pb-0">
          <DialogTitle className="sr-only">Tìm kiếm</DialogTitle>
        </DialogHeader>

        {/* Search Input */}
        <div className="px-4 pb-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={handleQueryChange}
              placeholder="Tìm kiếm tin nhắn, người dùng, kênh..."
              className="w-full pl-10 pr-10 py-2 bg-muted rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary text-sm"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-muted-foreground/20 rounded"
              >
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        {query.length >= 2 && (
          <div className="px-4 pb-2 flex gap-1 border-b border-border">
            {(["all", "users", "channels", "messages"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "px-3 py-1.5 text-sm rounded-t-md transition-colors",
                  activeTab === tab
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab === "all"
                  ? "Tất cả"
                  : tab === "users"
                  ? "Người dùng"
                  : tab === "channels"
                  ? "Kênh"
                  : "Tin nhắn"}
              </button>
            ))}
          </div>
        )}

        {/* Results */}
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : query.length < 2 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Search className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>Nhập ít nhất 2 ký tự để tìm kiếm</p>
            </div>
          ) : totalResults === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Search className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>Không tìm thấy kết quả nào</p>
              <p className="text-sm">Thử từ khóa khác</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Users */}
              {filteredResults.users.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-2">
                    <User className="h-3.5 w-3.5" />
                    Người dùng
                  </h3>
                  <div className="space-y-1">
                    {filteredResults.users.map((user) => (
                      <button
                        key={user.id}
                        onClick={() => handleResultClick(user)}
                        className="flex items-center gap-3 w-full p-2 rounded-lg hover:bg-muted transition-colors text-left"
                      >
                        <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center overflow-hidden flex-shrink-0">
                          {user.user?.image ? (
                            <img
                              src={user.user.image}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="text-sm font-medium">
                              {(user.name || "?").charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{user.name}</p>
                          {user.description && (
                            <p className="text-xs text-muted-foreground truncate">
                              {user.description}
                            </p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Channels */}
              {filteredResults.channels.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-2">
                    <Hash className="h-3.5 w-3.5" />
                    Kênh
                  </h3>
                  <div className="space-y-1">
                    {filteredResults.channels.map((channel) => (
                      <button
                        key={channel.id}
                        onClick={() => handleResultClick(channel)}
                        className="flex items-center gap-3 w-full p-2 rounded-lg hover:bg-muted transition-colors text-left"
                      >
                        <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                          <Hash className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {channel.name}
                          </p>
                          {channel.memberCount !== undefined && (
                            <p className="text-xs text-muted-foreground">
                              {channel.memberCount} thành viên
                            </p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Messages */}
              {filteredResults.messages.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-2">
                    <MessageSquare className="h-3.5 w-3.5" />
                    Tin nhắn
                  </h3>
                  <div className="space-y-1">
                    {filteredResults.messages.map((message) => (
                      <button
                        key={message.id}
                        onClick={() => handleResultClick(message)}
                        className="flex items-start gap-3 w-full p-2 rounded-lg hover:bg-muted transition-colors text-left"
                      >
                        <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0 mt-0.5">
                          {message.user?.image ? (
                            <img
                              src={message.user.image}
                              alt=""
                              className="h-full w-full object-cover rounded-full"
                            />
                          ) : (
                            <span className="text-sm font-medium">
                              {(message.user?.name || "?").charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium">
                              {message.user?.name || "Người dùng"}
                            </p>
                            {message.context && (
                              <span className="text-xs text-muted-foreground">
                                trong {message.context.type === "channel" ? "#" : ""}
                                {message.context.name}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground truncate">
                            {message.snippet || message.name}
                          </p>
                          {message.createdAt && (
                            <p className="text-xs text-muted-foreground">
                              {formatDate(message.createdAt)}
                            </p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
