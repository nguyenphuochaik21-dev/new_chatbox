"use client";

import { useState, useRef, useEffect, KeyboardEvent, useCallback } from "react";
import { Send, Paperclip, Image as ImageIcon, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { validateFile, uploadFile, formatFileSize, MAX_FILE_SIZE, MAX_IMAGE_SIZE } from "@/lib/file-upload";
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

  return (
    <div className="p-4 border-t border-border bg-background">
      {/* Pending File Preview */}
      {pendingFile && (
        <div className="mb-3 p-3 bg-muted rounded-lg">
          {isUploading ? (
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded bg-background flex items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium truncate">{pendingFile.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(pendingFile.size)} • Đang tải lên... {uploadProgress}%
                </p>
                <div className="mt-1 h-1 bg-background rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleRemoveFile}
                disabled={isUploading}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : pendingPreview ? (
            <div className="flex items-center gap-3">
              <div className="relative h-16 w-16 rounded overflow-hidden bg-background">
                <img
                  src={pendingPreview}
                  alt="Preview"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{pendingFile.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(pendingFile.size)}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleRemoveFile}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded bg-background flex items-center justify-center">
                <Paperclip className="h-6 w-6 text-muted-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{pendingFile.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(pendingFile.size)}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleRemoveFile}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}

          {/* Upload Error */}
          {uploadError && (
            <p className="mt-2 text-sm text-destructive">{uploadError}</p>
          )}
        </div>
      )}

      <div className="flex items-end gap-2">
        <div className="flex-1 relative">
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled || isUploading}
            className="min-h-[44px] max-h-[150px] resize-none pr-12"
            rows={1}
          />

          {/* File Attachment Buttons */}
          <div className="absolute right-2 bottom-2 flex items-center gap-1">
            <input
              ref={imageInputRef}
              type="file"
              accept={["image/jpeg", "image/png", "image/gif", "image/webp"].join(",")}
              onChange={handleImageInputChange}
              className="hidden"
            />
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
              onClick={() => imageInputRef.current?.click()}
              disabled={disabled || isUploading || !!pendingFile}
              title="Gửi hình ảnh"
            >
              <ImageIcon className="h-4 w-4" />
            </Button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.zip"
              onChange={handleFileInputChange}
              className="hidden"
            />
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled || isUploading || !!pendingFile}
              title="Đính kèm file"
            >
              <Paperclip className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <Button
          size="icon"
          onClick={handleSend}
          disabled={
            (!message.trim() && !pendingFile) ||
            disabled ||
            isUploading
          }
          className="h-11 w-11"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>

      <p className="text-xs text-muted-foreground mt-2 px-1">
        Nhấn <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px] font-mono">Enter</kbd> để gửi,{" "}
        <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px] font-mono">Shift + Enter</kbd> để xuống dòng
      </p>
    </div>
  );
}
