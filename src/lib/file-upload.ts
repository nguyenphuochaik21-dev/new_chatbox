import { getSupabase } from "./supabase-client";

// Max file sizes (in bytes)
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

// Allowed MIME types
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
];

export const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
  "application/zip",
  ...ALLOWED_IMAGE_TYPES,
];

export type AttachmentType = "image" | "file";

export interface UploadResult {
  url: string;
  type: AttachmentType;
  name: string;
}

/**
 * Determines the attachment type based on MIME type
 */
export function getAttachmentType(mimeType: string): AttachmentType {
  if (ALLOWED_IMAGE_TYPES.includes(mimeType)) {
    return "image";
  }
  return "file";
}

/**
 * Validates a file for upload
 */
export function validateFile(
  file: File,
  isImage: boolean = false
): { valid: boolean; error?: string } {
  const maxSize = isImage ? MAX_IMAGE_SIZE : MAX_FILE_SIZE;
  const allowedTypes = isImage ? ALLOWED_IMAGE_TYPES : ALLOWED_FILE_TYPES;

  if (!allowedTypes.includes(file.type)) {
    if (isImage) {
      return {
        valid: false,
        error: "Chỉ chấp nhận file ảnh (JPEG, PNG, GIF, WebP)",
      };
    }
    return {
      valid: false,
      error: "Loại file không được hỗ trợ",
    };
  }

  if (file.size > maxSize) {
    const maxMB = isImage ? MAX_IMAGE_SIZE / 1024 / 1024 : MAX_FILE_SIZE / 1024 / 1024;
    return {
      valid: false,
      error: `File quá lớn (tối đa ${maxMB}MB)`,
    };
  }

  return { valid: true };
}

/**
 * Uploads a file to Supabase Storage
 */
export async function uploadFile(
  file: File,
  channelId?: string,
  conversationId?: string,
  onProgress?: (progress: number) => void
): Promise<UploadResult> {
  const supabase = getSupabase();

  if (!supabase) {
    throw new Error("Supabase client not initialized");
  }

  // Determine folder path
  const folder = conversationId
    ? `dm/${conversationId}`
    : channelId
    ? `channels/${channelId}`
    : `general/${Date.now()}`;

  // Generate unique filename
  const timestamp = Date.now();
  const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
  const filename = `${timestamp}_${sanitizedName}`;
  const filepath = `${folder}/${filename}`;

  // Upload file
  const { data, error } = await supabase.storage
    .from("chat-attachments")
    .upload(filepath, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    console.error("Upload error:", error);
    throw new Error(error.message || "Lỗi khi tải file lên");
  }

  // Get public URL
  const { data: urlData } = supabase.storage
    .from("chat-attachments")
    .getPublicUrl(filepath);

  return {
    url: urlData.publicUrl,
    type: getAttachmentType(file.type),
    name: file.name,
  };
}

/**
 * Deletes a file from Supabase Storage
 */
export async function deleteFile(url: string): Promise<void> {
  const supabase = getSupabase();

  if (!supabase) {
    throw new Error("Supabase client not initialized");
  }

  // Extract filepath from URL
  const urlObj = new URL(url);
  const filepath = urlObj.pathname.split("/chat-attachments/")[1];

  if (!filepath) {
    return;
  }

  const { error } = await supabase.storage
    .from("chat-attachments")
    .remove([filepath]);

  if (error) {
    console.error("Delete error:", error);
    // Don't throw - file deletion failure shouldn't break the app
  }
}

/**
 * Formats file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";

  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));

  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
}
