"use client";

import { Hash, Users, Search, ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserPreview } from "@/types";

interface ChatHeaderProps {
  type: "channel" | "dm";
  name: string;
  description?: string;
  memberCount?: number;
  otherUser?: UserPreview;
  isConnected?: boolean;
  onSearch?: () => void;
  onInfo?: () => void;
  showBackButton?: boolean;
  onBack?: () => void;
}

export function ChatHeader({
  type,
  name,
  description,
  memberCount,
  otherUser,
  isConnected = true,
  onSearch,
  onInfo,
  showBackButton = false,
  onBack,
}: ChatHeaderProps) {
  return (
    <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
      <div className="flex items-center gap-3">
        {/* Back button for mobile */}
        {showBackButton && onBack && (
          <button
            onClick={onBack}
            className="md:hidden p-1.5 -ml-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            title="Quay lại"
          >
            <ChevronLeft className="h-5 w-5 text-slate-600 dark:text-slate-300" />
          </button>
        )}

        <div className="flex items-center gap-2">
          {type === "channel" ? (
            <>
              <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center">
                <Hash className="h-4 w-4 text-white" />
              </div>
              <h2 className="font-semibold text-slate-900 dark:text-white">{name}</h2>
            </>
          ) : (
            <>
              <div className="relative">
                <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center overflow-hidden shadow-md">
                  {otherUser?.image ? (
                    <img
                      src={otherUser.image}
                      alt=""
                      className="h-full w-full object-cover rounded-full"
                    />
                  ) : (
                    <span className="text-sm font-semibold text-white">
                      {(name || "?").charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                {otherUser && (
                  <div
                    className={cn(
                      "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white dark:border-slate-800",
                      otherUser.status === "ONLINE" ? "bg-green-500" : "bg-slate-400"
                    )}
                  />
                )}
              </div>
              <h2 className="font-semibold text-slate-900 dark:text-white">{name}</h2>
            </>
          )}
        </div>

        {type === "channel" && memberCount !== undefined && (
          <div className="hidden sm:flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
            <Users className="h-4 w-4" />
            <span>{memberCount} thành viên</span>
          </div>
        )}

        {type === "dm" && otherUser && (
          <div className="hidden sm:flex items-center gap-1.5 text-sm">
            <span className={cn(
              "inline-block h-2 w-2 rounded-full",
              otherUser.status === "ONLINE" ? "bg-green-500" : "bg-slate-400"
            )} />
            <span className="text-slate-500 dark:text-slate-400">
              {otherUser.status === "ONLINE" ? "Đang hoạt động" : "Ngoại tuyến"}
            </span>
          </div>
        )}
      </div>

      {/* Connection Status */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <div
            className={cn(
              "h-2 w-2 rounded-full transition-colors",
              isConnected ? "bg-green-500 animate-pulse" : "bg-red-500"
            )}
          />
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isConnected ? "Đã kết nối" : "Mất kết nối"}
          </span>
        </div>

        <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />

        {onSearch && (
          <button
            onClick={onSearch}
            className="p-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 transition-colors"
            title="Tìm kiếm"
          >
            <Search className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
