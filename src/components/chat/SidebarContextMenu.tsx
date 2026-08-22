"use client";

import { useEffect, useRef, useState } from "react";
import { LogOut, Trash2, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

interface ContextMenuItem {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
}

interface SidebarContextMenuProps {
  trigger: React.ReactNode;
  items: ContextMenuItem[];
  className?: string;
}

export function SidebarContextMenu({
  trigger,
  items,
  className,
}: SidebarContextMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  const handleTriggerClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      setPosition({
        x: rect.right - 140,
        y: rect.bottom + 4,
      });
    }
    setIsOpen(!isOpen);
  };

  const handleItemClick = (onClick: () => void) => {
    onClick();
    setIsOpen(false);
  };

  return (
    <>
      <button
        ref={triggerRef}
        onClick={handleTriggerClick}
        className={cn(
          "p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors opacity-0 group-hover:opacity-100",
          className
        )}
      >
        <MoreHorizontal className="h-4 w-4 text-slate-500" />
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          className="fixed z-50 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 py-1 overflow-hidden"
          style={{
            left: `${Math.min(position.x, window.innerWidth - 160)}px`,
            top: `${position.y}px`,
          }}
        >
          {items.map((item, index) => (
            <button
              key={index}
              onClick={() => handleItemClick(item.onClick)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2 text-sm transition-colors",
                item.danger
                  ? "text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                  : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
              )}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

// Context menu items for channels
export function getChannelContextMenuItems(
  onLeave: () => void,
  onManageMembers?: () => void
): ContextMenuItem[] {
  const items: ContextMenuItem[] = [];

  if (onManageMembers) {
    items.push({
      label: "Quản lý thành viên",
      icon: <MoreHorizontal className="h-4 w-4" />,
      onClick: onManageMembers,
    });
  }

  items.push({
    label: "Rời khỏi nhóm",
    icon: <LogOut className="h-4 w-4" />,
    onClick: onLeave,
    danger: true,
  });

  return items;
}

// Context menu items for DMs
export function getDmContextMenuItems(onDelete: () => void): ContextMenuItem[] {
  return [
    {
      label: "Xóa cuộc trò chuyện",
      icon: <Trash2 className="h-4 w-4" />,
      onClick: onDelete,
      danger: true,
    },
  ];
}
