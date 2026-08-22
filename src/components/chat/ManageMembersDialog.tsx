"use client";

import { useState, useEffect, useCallback } from "react";
import { X, UserPlus, UserMinus, Crown, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserPreview } from "@/types";

interface ChannelMember {
  id: string;
  role: string;
  joinedAt: string;
  user: UserPreview;
}

interface ManageMembersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  channelId: string;
  channelName: string;
  currentUserId: string;
}

export function ManageMembersDialog({
  open,
  onOpenChange,
  channelId,
  channelName,
  currentUserId,
}: ManageMembersDialogProps) {
  const [members, setMembers] = useState<ChannelMember[]>([]);
  const [allUsers, setAllUsers] = useState<UserPreview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = members.some(
    (m) => m.user.id === currentUserId && (m.role === "ADMIN" || m.role === "CREATOR")
  );

  const fetchMembers = useCallback(async () => {
    try {
      const response = await fetch(`/api/channels/${channelId}/members`);
      if (!response.ok) throw new Error("Lỗi khi lấy danh sách thành viên");
      const data = await response.json();
      setMembers(data.members || []);
    } catch (err) {
      console.error(err);
      setError("Không thể tải danh sách thành viên");
    }
  }, [channelId]);

  const fetchUsers = useCallback(async () => {
    try {
      const response = await fetch("/api/users");
      if (!response.ok) throw new Error("Lỗi khi lấy danh sách người dùng");
      const data = await response.json();
      setAllUsers(data.users || []);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    if (open) {
      setIsLoading(true);
      Promise.all([fetchMembers(), fetchUsers()])
        .catch(console.error)
        .finally(() => setIsLoading(false));
    }
  }, [open, fetchMembers, fetchUsers]);

  const handleAddMember = async () => {
    if (!selectedUserId) return;

    setIsAddingMember(true);
    setError(null);

    try {
      const response = await fetch(`/api/channels/${channelId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: selectedUserId }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Lỗi khi thêm thành viên");
      }

      await fetchMembers();
      setSelectedUserId(null);
      setShowUserDropdown(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi khi thêm thành viên");
    } finally {
      setIsAddingMember(false);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    try {
      const response = await fetch(`/api/channels/${channelId}/members`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Lỗi khi xóa thành viên");
      }

      await fetchMembers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi khi xóa thành viên");
    }
  };

  // Filter users who are not already members
  const nonMembers = allUsers.filter(
    (user) => !members.some((m) => m.user.id === user.id)
  );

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
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Quản lý thành viên
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              #{channelName}
            </p>
          </div>
          <button
            onClick={() => onOpenChange(false)}
            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5 text-slate-500" />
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
              {/* Add Member Section */}
              {isAdmin && nonMembers.length > 0 && (
                <div className="mb-4 relative">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <button
                        onClick={() => setShowUserDropdown(!showUserDropdown)}
                        className="w-full flex items-center justify-between px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-sm text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                      >
                        <span>
                          {selectedUserId
                            ? nonMembers.find((u) => u.id === selectedUserId)?.name ||
                              "Chọn người dùng"
                            : "Thêm thành viên..."}
                        </span>
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      </button>

                      {showUserDropdown && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 overflow-hidden z-10">
                          {nonMembers.map((user) => (
                            <button
                              key={user.id}
                              onClick={() => {
                                setSelectedUserId(user.id);
                                setShowUserDropdown(false);
                              }}
                              className="w-full flex items-center gap-3 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                            >
                              <div className="h-8 w-8 rounded-full bg-slate-200 dark:bg-slate-600 flex items-center justify-center overflow-hidden">
                                {user.image ? (
                                  <img
                                    src={user.image}
                                    alt=""
                                    className="h-full w-full object-cover rounded-full"
                                  />
                                ) : (
                                  <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                                    {(user.name || "?").charAt(0).toUpperCase()}
                                  </span>
                                )}
                              </div>
                              <span className="text-sm text-slate-900 dark:text-white">
                                {user.name || "Người dùng"}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={handleAddMember}
                      disabled={!selectedUserId || isAddingMember}
                      className={cn(
                        "p-2 rounded-xl transition-colors",
                        selectedUserId
                          ? "bg-blue-500 hover:bg-blue-600 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                      )}
                    >
                      <UserPlus className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Members List */}
              <div className="space-y-2">
                {members.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl"
                  >
                    <div className="h-10 w-10 rounded-full bg-slate-200 dark:bg-slate-600 flex items-center justify-center overflow-hidden">
                      {member.user.image ? (
                        <img
                          src={member.user.image}
                          alt=""
                          className="h-full w-full object-cover rounded-full"
                        />
                      ) : (
                        <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                          {(member.user.name || "?").charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                          {member.user.name || "Người dùng"}
                        </p>
                        {member.role === "CREATOR" && (
                          <Crown className="h-4 w-4 text-yellow-500" />
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {member.role === "CREATOR"
                          ? "Người tạo"
                          : member.role === "ADMIN"
                          ? "Quản trị viên"
                          : "Thành viên"}
                      </p>
                    </div>
                    {isAdmin &&
                      member.role !== "CREATOR" &&
                      member.user.id !== currentUserId && (
                        <button
                          onClick={() => handleRemoveMember(member.user.id)}
                          className="p-2 rounded-full hover:bg-red-100 dark:hover:bg-red-900/20 text-slate-400 hover:text-red-500 transition-colors"
                          title="Xóa thành viên"
                        >
                          <UserMinus className="h-4 w-4" />
                        </button>
                      )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
