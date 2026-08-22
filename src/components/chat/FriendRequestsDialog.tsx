"use client";

import { useState, useEffect, useCallback } from "react";
import { X, UserCheck, UserX, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserPreview } from "@/types";

interface FriendRequest {
  id: string;
  user: UserPreview;
  status: string;
  createdAt: string;
}

interface FriendRequestsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FriendRequestsDialog({
  open,
  onOpenChange,
}: FriendRequestsDialogProps) {
  const [receivedRequests, setReceivedRequests] = useState<FriendRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<FriendRequest[]>([]);
  const [friends, setFriends] = useState<FriendRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"received" | "sent" | "friends">("received");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchFriends = useCallback(async () => {
    try {
      const response = await fetch("/api/friends");
      if (!response.ok) throw new Error("Lỗi khi lấy danh sách bạn bè");
      const data = await response.json();
      setReceivedRequests(data.received || []);
      setSentRequests(data.sent || []);
      setFriends(data.friends || []);
    } catch (err) {
      console.error(err);
      setError("Không thể tải danh sách bạn bè");
    }
  }, []);

  useEffect(() => {
    if (open) {
      setIsLoading(true);
      fetchFriends()
        .catch(console.error)
        .finally(() => setIsLoading(false));
    }
  }, [open, fetchFriends]);

  const handleAccept = async (friendshipId: string) => {
    setProcessingId(friendshipId);
    setError(null);

    try {
      const response = await fetch(`/api/friends/${friendshipId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept" }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Lỗi khi chấp nhận yêu cầu");
      }

      await fetchFriends();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi khi chấp nhận yêu cầu");
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (friendshipId: string) => {
    setProcessingId(friendshipId);
    setError(null);

    try {
      const response = await fetch(`/api/friends/${friendshipId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reject" }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Lỗi khi từ chối yêu cầu");
      }

      await fetchFriends();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi khi từ chối yêu cầu");
    } finally {
      setProcessingId(null);
    }
  };

  const handleCancel = async (friendshipId: string) => {
    setProcessingId(friendshipId);
    setError(null);

    try {
      const response = await fetch(`/api/friends/${friendshipId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Lỗi khi hủy yêu cầu");
      }

      await fetchFriends();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi khi hủy yêu cầu");
    } finally {
      setProcessingId(null);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => onOpenChange(false)}
      />

      {/* Dialog */}
      <div className="relative w-full max-w-md mx-4 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
          <h2 className="font-semibold text-slate-900 dark:text-white">
            Bạn bè
          </h2>
          <button
            onClick={() => onOpenChange(false)}
            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5 text-slate-500" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-700">
          <button
            onClick={() => setActiveTab("received")}
            className={cn(
              "flex-1 px-4 py-2.5 text-sm font-medium transition-colors relative",
              activeTab === "received"
                ? "text-blue-500"
                : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            )}
          >
            Đã nhận
            {receivedRequests.length > 0 && (
              <span className="ml-1.5 bg-blue-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                {receivedRequests.length}
              </span>
            )}
            {activeTab === "received" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("sent")}
            className={cn(
              "flex-1 px-4 py-2.5 text-sm font-medium transition-colors relative",
              activeTab === "sent"
                ? "text-blue-500"
                : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            )}
          >
            Đã gửi
            {sentRequests.length > 0 && (
              <span className="ml-1.5 bg-slate-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                {sentRequests.length}
              </span>
            )}
            {activeTab === "sent" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("friends")}
            className={cn(
              "flex-1 px-4 py-2.5 text-sm font-medium transition-colors relative",
              activeTab === "friends"
                ? "text-blue-500"
                : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            )}
          >
            Bạn bè
            <span className="ml-1.5 bg-green-500 text-white text-xs px-1.5 py-0.5 rounded-full">
              {friends.length}
            </span>
            {activeTab === "friends" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500" />
            )}
          </button>
        </div>

        {/* Content */}
        <div className="max-h-[400px] overflow-y-auto p-4">
          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl text-sm">
              {error}
            </div>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500" />
            </div>
          ) : (
            <>
              {activeTab === "received" && (
                <div className="space-y-2">
                  {receivedRequests.length === 0 ? (
                    <p className="text-center text-sm text-slate-500 dark:text-slate-400 py-8">
                      Không có yêu cầu kết bạn nào
                    </p>
                  ) : (
                    receivedRequests.map((request) => (
                      <div
                        key={request.id}
                        className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl"
                      >
                        <div className="h-10 w-10 rounded-full bg-slate-200 dark:bg-slate-600 flex items-center justify-center overflow-hidden">
                          {request.user.image ? (
                            <img
                              src={request.user.image}
                              alt=""
                              className="h-full w-full object-cover rounded-full"
                            />
                          ) : (
                            <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                              {(request.user.name || "?").charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            {request.user.name || "Người dùng"}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Muốn kết bạn với bạn
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleAccept(request.id)}
                            disabled={processingId === request.id}
                            className="p-2 rounded-full bg-green-500 hover:bg-green-600 text-white transition-colors disabled:opacity-50"
                            title="Chấp nhận"
                          >
                            <UserCheck className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleReject(request.id)}
                            disabled={processingId === request.id}
                            className="p-2 rounded-full bg-slate-200 dark:bg-slate-700 hover:bg-red-100 dark:hover:bg-red-900/20 text-slate-500 hover:text-red-500 transition-colors disabled:opacity-50"
                            title="Từ chối"
                          >
                            <UserX className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === "sent" && (
                <div className="space-y-2">
                  {sentRequests.length === 0 ? (
                    <p className="text-center text-sm text-slate-500 dark:text-slate-400 py-8">
                      Không có yêu cầu đã gửi
                    </p>
                  ) : (
                    sentRequests.map((request) => (
                      <div
                        key={request.id}
                        className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl"
                      >
                        <div className="h-10 w-10 rounded-full bg-slate-200 dark:bg-slate-600 flex items-center justify-center overflow-hidden">
                          {request.user.image ? (
                            <img
                              src={request.user.image}
                              alt=""
                              className="h-full w-full object-cover rounded-full"
                            />
                          ) : (
                            <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                              {(request.user.name || "?").charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            {request.user.name || "Người dùng"}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Đang chờ chấp nhận
                          </p>
                        </div>
                        <button
                          onClick={() => handleCancel(request.id)}
                          disabled={processingId === request.id}
                          className="p-2 rounded-full bg-slate-200 dark:bg-slate-700 hover:bg-red-100 dark:hover:bg-red-900/20 text-slate-500 hover:text-red-500 transition-colors disabled:opacity-50"
                          title="Hủy yêu cầu"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === "friends" && (
                <div className="space-y-2">
                  {friends.length === 0 ? (
                    <p className="text-center text-sm text-slate-500 dark:text-slate-400 py-8">
                      Chưa có bạn bè nào
                    </p>
                  ) : (
                    friends.map((friend) => (
                      <div
                        key={friend.id}
                        className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl"
                      >
                        <div className="relative">
                          <div className="h-10 w-10 rounded-full bg-slate-200 dark:bg-slate-600 flex items-center justify-center overflow-hidden">
                            {friend.user.image ? (
                              <img
                                src={friend.user.image}
                                alt=""
                                className="h-full w-full object-cover rounded-full"
                              />
                            ) : (
                              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                                {(friend.user.name || "?").charAt(0).toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-green-500 border-2 border-white dark:border-slate-800" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            {friend.user.name || "Người dùng"}
                          </p>
                          <p className="text-xs text-green-600 dark:text-green-400">
                            Đang hoạt động
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
