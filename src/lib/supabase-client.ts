import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type { RealtimePostgresInsertPayload, RealtimePostgresUpdatePayload, RealtimePostgresDeletePayload, RealtimeChannel } from "@supabase/realtime-js";

export type { RealtimePostgresInsertPayload, RealtimePostgresUpdatePayload, RealtimePostgresDeletePayload, RealtimeChannel };

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Support both ANON_KEY and PUBLISHABLE_KEY env var names
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Only create the client if environment variables are present
// During build time, these may not be set, so we handle this gracefully
let supabaseInstance: SupabaseClient | null = null;

if (supabaseUrl && supabaseAnonKey) {
  console.log("[Supabase] Initializing Supabase client with URL:", supabaseUrl);
  // Browser-side Supabase client (uses public anon key)
  supabaseInstance = createClient(supabaseUrl, supabaseAnonKey, {
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  });
  console.log("[Supabase] Supabase client initialized successfully");
} else {
  console.error("[Supabase] Missing environment variables:", {
    url: !!supabaseUrl,
    key: !!supabaseAnonKey,
  });
}

// Export a getter function to lazily initialize the client
export const getSupabase = (): SupabaseClient | null => {
  if (!supabaseInstance) {
    console.warn("[Supabase] getSupabase() called but client is null. URL:", supabaseUrl, "Key:", supabaseAnonKey ? "present" : "missing");
  }
  return supabaseInstance;
};

// For backwards compatibility, also export supabase directly
// This will be null during build time if env vars are missing
export const supabase = supabaseInstance;

// Types for Supabase Realtime payloads
export interface RealtimeMessagePayload {
  id: string;
  content: string;
  createdAt: string;
  updatedAt?: string;
  userId: string;
  channelId?: string;
  conversationId?: string;
  user: {
    id: string;
    name: string | null;
    image: string | null;
  };
}

export interface TypingPayload {
  userId: string;
  userName: string;
  channelId: string;
  isTyping: boolean;
}

export interface PresenceState {
  userId: string;
  userName: string;
  status: "ONLINE" | "OFFLINE" | "AWAY" | "BUSY";
  onlineAt: string;
}
