"use client";

import { useState, useRef, useEffect, KeyboardEvent, useCallback } from "react";
import { Send, Paperclip, Image as ImageIcon, X, Loader2, Smile } from "lucide-react";
import { cn } from "@/lib/utils";
import { validateFile, uploadFile, formatFileSize } from "@/lib/file-upload";
import type { UploadResult } from "@/lib/file-upload";

interface MessageInputProps {
  placeholder?: string;
  onSend: (content: string, attachment?: UploadResult) => void;
  onTypingStart?: () => void;
  onTypingStop?: () => void;
  disabled?: boolean;
  channelId?: string | null;
  conversationId?: string | null;
}

export function MessageInput({
  placeholder = "Nhập tin nhắn...",
  onSend,
  onTypingStart,
  onTypingStop,
  disabled = false,
  channelId,
  conversationId,
}: MessageInputProps) {
  const [message, setMessage] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreview, setPendingPreview] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`;
    }
  }, [message]);

  // Handle file selection
  const handleFileSelect = useCallback((file: File, isImage: boolean) => {
    setUploadError(null);

    // Validate file
    const validation = validateFile(file, isImage);
    if (!validation.valid) {
      setUploadError(validation.error || "File không hợp lệ");
      return;
    }

    // Set pending file
    setPendingFile(file);

    // Generate preview for images
    if (isImage && file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPendingPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setPendingPreview(null);
    }
  }, []);

  // Handle file input change
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file, false);
    }
    // Reset input
    e.target.value = "";
  };

  // Handle image input change
  const handleImageInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file, true);
    }
    // Reset input
    e.target.value = "";
  };

  // Remove pending file
  const handleRemoveFile = () => {
    setPendingFile(null);
    setPendingPreview(null);
    setUploadError(null);
    setUploadProgress(0);
  };

  // Upload and send message
  const handleSend = async () => {
    const trimmedMessage = message.trim();

    if (isUploading) return;

    // If there's a pending file, upload it first
    if (pendingFile) {
      setIsUploading(true);
      setUploadProgress(0);
      setUploadError(null);

      try {
        // Simulate progress for now (Supabase doesn't provide real progress)
        const progressInterval = setInterval(() => {
          setUploadProgress((prev) => Math.min(prev + 10, 90));
        }, 200);

        const uploadResult = await uploadFile(pendingFile, channelId || undefined, conversationId || undefined);
        clearInterval(progressInterval);
        setUploadProgress(100);

        // Send message with attachment
        onSend(trimmedMessage, uploadResult);

        // Clear state
        setMessage("");
        setPendingFile(null);
        setPendingPreview(null);
        onTypingStop?.();
      } catch (error) {
        console.error("Upload error:", error);
        setUploadError(error instanceof Error ? error.message : "Lỗi khi tải file lên");
      } finally {
        setIsUploading(false);
        setUploadProgress(0);
      }
    } else if (trimmedMessage) {
      // Send text-only message
      onSend(trimmedMessage);
      setMessage("");
      onTypingStop?.();
    }

    // Clear timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Focus back on textarea
    textareaRef.current?.focus();
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(e.target.value);

    // Typing indicator logic
    if (onTypingStart && e.target.value.length > 0) {
      onTypingStart();

      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      // Set new timeout to stop typing
      typingTimeoutRef.current = setTimeout(() => {
        onTypingStop?.();
      }, 2000);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Send on Enter (without Shift)
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const isImage = pendingFile?.type.startsWith("image/") ?? false;
  const canSend = (message.trim() || pendingFile) && !isUploading && !disabled;

  return (
    <div className="p-3 md:p-4 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
      {/* Pending File Preview */}
      {pendingFile && (
        <div className="mb-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl">
          {isUploading ? (
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-white dark:bg-slate-700 flex items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{pendingFile.name}</p>
                <p className="text-xs text-slate-500">
                  {formatFileSize(pendingFile.size)} • Đang tải lên... {uploadProgress}%
                </p>
                <div className="mt-1.5 h-1 bg-slate-200 dark:bg-slate-600 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
              <button
                onClick={handleRemoveFile}
                disabled={isUploading}
                className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"
              >
                <X className="h-4 w-4 text-slate-500" />
              </button>
            </div>
          ) : pendingPreview ? (
            <div className="flex items-center gap-3">
              <div className="relative h-16 w-16 rounded-xl overflow-hidden bg-white dark:bg-slate-700">
                <img
                  src={pendingPreview}
                  alt="Preview"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{pendingFile.name}</p>
                <p className="text-xs text-slate-500">
                  {formatFileSize(pendingFile.size)}
                </p>
              </div>
              <button
                onClick={handleRemoveFile}
                className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"
              >
                <X className="h-4 w-4 text-slate-500" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-white dark:bg-slate-700 flex items-center justify-center">
                <Paperclip className="h-5 w-5 text-slate-500" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{pendingFile.name}</p>
                <p className="text-xs text-slate-500">
                  {formatFileSize(pendingFile.size)}
                </p>
              </div>
              <button
                onClick={handleRemoveFile}
                className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"
              >
                <X className="h-4 w-4 text-slate-500" />
              </button>
            </div>
          )}

          {/* Upload Error */}
          {uploadError && (
            <p className="mt-2 text-sm text-red-500">{uploadError}</p>
          )}
        </div>
      )}

      {/* Messenger-style Input Bar */}
      <div className="flex items-end gap-2">
        {/* File/Image Buttons */}
        <div className="flex items-center gap-1">
          <input
            ref={imageInputRef}
            type="file"
            accept={["image/jpeg", "image/png", "image/gif", "image/webp"].join(",")}
            onChange={handleImageInputChange}
            className="hidden"
          />
          <button
            onClick={() => imageInputRef.current?.click()}
            disabled={disabled || isUploading || !!pendingFile}
            className="p-2.5 rounded-full text-slate-400 hover:text-blue-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
            title="Gửi hình ảnh"
          >
            <ImageIcon className="h-5 w-5" />
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.zip"
            onChange={handleFileInputChange}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled || isUploading || !!pendingFile}
            className="p-2.5 rounded-full text-slate-400 hover:text-blue-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
            title="Đính kèm file"
          >
            <Paperclip className="h-5 w-5" />
          </button>
        </div>

        {/* Text Input - Rounded Messenger Style */}
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled || isUploading}
            className="w-full px-4 py-2.5 bg-slate-100 dark:bg-slate-800 rounded-2xl text-sm text-slate-900 dark:text-white placeholder:text-slate-400 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all min-h-[44px] max-h-[150px]"
            rows={1}
          />
        </div>

        {/* Send Button - Circular Blue */}
        <button
          onClick={handleSend}
          disabled={!canSend}
          className={cn(
            "h-11 w-11 rounded-full flex items-center justify-center transition-all",
            canSend
              ? "bg-blue-500 hover:bg-blue-600 text-white shadow-md hover:shadow-lg"
              : "bg-slate-100 dark:bg-slate-800 text-slate-400"
          )}
        >
          <Send className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
