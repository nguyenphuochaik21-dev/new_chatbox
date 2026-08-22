"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { getSupabase, RealtimeChannel, RealtimePostgresInsertPayload, RealtimePostgresUpdatePayload, RealtimePostgresDeletePayload, PresenceState, TypingPayload } from "@/lib/supabase-client";
import type { Message, UserPreview } from "@/types";

export type RealtimeTargetType = "channel" | "dm" | null;

interface UseRealtimeOptions {
  channelId: string | null;
  conversationId: string | null;
  currentUserId: string;
  currentUserName: string;
  onNewMessage?: (message: Message) => void;
  onUpdateMessage?: (message: Message) => void;
  onDeleteMessage?: (messageId: string) => void;
}

interface UseRealtimeReturn {
  isConnected: boolean;
  typingUsers: UserPreview[];
  onlineUsers: Record<string, PresenceState>;
}

export function useRealtime({
  channelId,
  conversationId,
  currentUserId,
  currentUserName,
  onNewMessage,
  onUpdateMessage,
  onDeleteMessage,
}: UseRealtimeOptions): UseRealtimeReturn {
  const [isConnected, setIsConnected] = useState(false);
  const [typingUsers, setTypingUsers] = useState<UserPreview[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<Record<string, PresenceState>>({});

  const messagesChannelRef = useRef<RealtimeChannel | null>(null);
  const typingChannelRef = useRef<RealtimeChannel | null>(null);
  const presenceChannelRef = useRef<RealtimeChannel | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const MAX_RECONNECT_ATTEMPTS = 5;

  const typingTimeoutsRef = useRef<Record<string, NodeJS.Timeout>>({});

  // Determine which target ID to use
  const targetId = channelId || conversationId;
  const targetType: RealtimeTargetType = channelId ? "channel" : conversationId ? "dm" : null;

  // Clean up typing timeout for a user
  const clearTypingTimeout = useCallback((userId: string) => {
    if (typingTimeoutsRef.current[userId]) {
      clearTimeout(typingTimeoutsRef.current[userId]);
      delete typingTimeoutsRef.current[userId];
    }
  }, []);

  // Remove typing user after timeout
  const scheduleTypingRemove = useCallback((userId: string) => {
    clearTypingTimeout(userId);
    typingTimeoutsRef.current[userId] = setTimeout(() => {
      setTypingUsers((prev) => prev.filter((u) => u.id !== userId));
      delete typingTimeoutsRef.current[userId];
    }, 3000); // Show "đang nhập..." for 3 seconds after last event
  }, [clearTypingTimeout]);

  // Fetch user data for a message
  const fetchUserData = async (userId: string) => {
    const supabase = getSupabase();
    if (!supabase) return null;

    const { data: userData } = await supabase
      .from("User")
      .select("id, name, image")
      .eq("id", userId)
      .single();

    return userData;
  };

  // Schedule reconnection with exponential backoff
  const scheduleReconnect = useCallback(() => {
    if (reconnectAttemptsRef.current >= MAX_RECONNECT_ATTEMPTS) {
      console.error("[Realtime] Max reconnection attempts reached");
      return;
    }

    const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);
    reconnectAttemptsRef.current++;

    console.log(`[Realtime] Scheduling reconnect attempt ${reconnectAttemptsRef.current} in ${delay}ms`);

    reconnectTimeoutRef.current = setTimeout(() => {
      // Force re-render to trigger subscription
      setIsConnected(false);
    }, delay);
  }, []);

  // Subscribe to messages for the current channel or DM
  useEffect(() => {
    const supabase = getSupabase();
    if (!targetId || !supabase) {
      console.log("[Realtime] No target ID or Supabase client unavailable");
      return;
    }

    // Clean up previous subscription
    if (messagesChannelRef.current) {
      console.log("[Realtime] Cleaning up previous subscription");
      messagesChannelRef.current.unsubscribe();
    }

    // Determine filter based on target type
    const filter = targetType === "channel"
      ? `channelId=eq.${channelId}`
      : `conversationId=eq.${conversationId}`;

    console.log(`[Realtime] Subscribing to messages:${targetId} with filter: ${filter}`);

    const channel = supabase
      .channel(`messages:${targetId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "Message",
          filter,
        },
        async (payload: RealtimePostgresInsertPayload<Record<string, unknown>>) => {
          console.log("[Realtime] INSERT event received:", payload.new);

          const newMessage = payload.new as {
            id: string;
            content: string;
            createdAt: string;
            userId: string;
            channelId?: string;
            conversationId?: string;
            deleted?: boolean;
          };

          // Skip if this is our own message (already added optimistically)
          if (newMessage.userId === currentUserId) {
            console.log("[Realtime] Skipping own message");
            return;
          }

          // Skip deleted messages
          if (newMessage.deleted) {
            console.log("[Realtime] Skipping deleted message");
            return;
          }

          // Fetch full user data for the message
          const userData = await fetchUserData(newMessage.userId);

          if (userData) {
            const message: Message = {
              id: newMessage.id,
              content: newMessage.content,
              createdAt: newMessage.createdAt,
              userId: newMessage.userId,
              channelId: newMessage.channelId,
              conversationId: newMessage.conversationId,
              user: {
                id: userData.id,
                name: userData.name,
                image: userData.image,
              },
            };
            console.log("[Realtime] Calling onNewMessage callback");
            onNewMessage?.(message);
          } else {
            console.warn("[Realtime] Could not fetch user data for message");
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "Message",
          filter,
        },
        async (payload: RealtimePostgresUpdatePayload<Record<string, unknown>>) => {
          console.log("[Realtime] UPDATE event received:", payload.new);

          const updatedMessage = payload.new as {
            id: string;
            content: string;
            createdAt: string;
            updatedAt: string;
            userId: string;
            channelId?: string;
            conversationId?: string;
            deleted?: boolean;
          };

          // Handle delete (soft delete)
          if (updatedMessage.deleted) {
            console.log("[Realtime] Handling soft delete");
            onDeleteMessage?.(updatedMessage.id);
            return;
          }

          // Skip if this is our own message update
          if (updatedMessage.userId === currentUserId) return;

          // Fetch full user data for the message
          const userData = await fetchUserData(updatedMessage.userId);

          if (userData) {
            const message: Message = {
              id: updatedMessage.id,
              content: updatedMessage.content,
              createdAt: updatedMessage.createdAt,
              updatedAt: updatedMessage.updatedAt,
              userId: updatedMessage.userId,
              channelId: updatedMessage.channelId,
              conversationId: updatedMessage.conversationId,
              user: {
                id: userData.id,
                name: userData.name,
                image: userData.image,
              },
            };
            onUpdateMessage?.(message);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "Message",
          filter,
        },
        (payload: RealtimePostgresDeletePayload<Record<string, unknown>>) => {
          console.log("[Realtime] DELETE event received:", payload.old);
          const deletedId = payload.old.id as string;
          onDeleteMessage?.(deletedId);
        }
      )
      .subscribe((status: string) => {
        console.log(`[Realtime] Subscription status: ${status}`);

        if (status === "SUBSCRIBED") {
          console.log("[Realtime] Successfully subscribed!");
          setIsConnected(true);
          reconnectAttemptsRef.current = 0; // Reset on successful connection
        } else if (status === "CHANNEL_ERROR") {
          console.error("[Realtime] Channel error - attempting reconnect");
          setIsConnected(false);
          scheduleReconnect();
        } else if (status === "CLOSED") {
          console.log("[Realtime] Channel closed");
          setIsConnected(false);
        }
      });

    messagesChannelRef.current = channel;

    // Store unsubscribe function for cleanup
    const unsubscribe = () => {
      console.log("[Realtime] Unsubscribing from messages channel");
      channel.unsubscribe();
      messagesChannelRef.current = null;
    };

    return () => {
      unsubscribe();
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [targetId, targetType, channelId, conversationId, currentUserId, onNewMessage, onUpdateMessage, onDeleteMessage, scheduleReconnect]);

  // Subscribe to typing indicators using Broadcast
  useEffect(() => {
    const supabase = getSupabase();
    if (!targetId || !supabase) return;

    // Clean up previous subscription
    if (typingChannelRef.current) {
      console.log("[Realtime] Cleaning up typing channel");
      typingChannelRef.current.unsubscribe();
    }

    console.log(`[Realtime] Subscribing to typing:${targetId}`);

    const channel = supabase.channel(`typing:${targetId}`, {
      config: {
        broadcast: { self: false },
      },
    });

    channel
      .on("broadcast", { event: "typing" }, (payload: { payload: TypingPayload }) => {
        const { userId, userName, isTyping } = payload.payload;
        console.log(`[Realtime] Typing event: ${userName} - ${isTyping ? "started" : "stopped"}`);

        // Don't process our own typing events
        if (userId === currentUserId) return;

        if (isTyping) {
          // Add or update typing user
          setTypingUsers((prev) => {
            const exists = prev.find((u) => u.id === userId);
            if (exists) {
              return prev.map((u) =>
                u.id === userId ? { ...u, name: userName } : u
              );
            }
            // Create a new typing user with proper types
            const newUser: UserPreview = {
              id: userId,
              name: userName,
              image: undefined,
              status: "ONLINE",
            };
            return [...prev, newUser];
          });
          // Reset the timeout
          scheduleTypingRemove(userId);
        } else {
          // Remove typing user
          setTypingUsers((prev) => prev.filter((u) => u.id !== userId));
          clearTypingTimeout(userId);
        }
      })
      .subscribe((status: string) => {
        console.log(`[Realtime] Typing channel status: ${status}`);
      });

    typingChannelRef.current = channel;

    return () => {
      console.log("[Realtime] Unsubscribing from typing channel");
      channel.unsubscribe();
      typingChannelRef.current = null;
    };
  }, [targetId, currentUserId, scheduleTypingRemove, clearTypingTimeout]);

  // Subscribe to presence for online status
  useEffect(() => {
    const supabase = getSupabase();
    if (!currentUserId || !supabase) return;

    // Clean up previous subscription
    if (presenceChannelRef.current) {
      console.log("[Realtime] Cleaning up presence channel");
      presenceChannelRef.current.unsubscribe();
    }

    console.log(`[Realtime] Subscribing to presence for user: ${currentUserId}`);

    const channel = supabase.channel(`presence:${currentUserId}`, {
      config: {
        presence: {
          key: currentUserId,
        },
      },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        console.log("[Realtime] Presence sync");
        const state = channel.presenceState<PresenceState>();
        const users: Record<string, PresenceState> = {};

        Object.entries(state).forEach(([key, presences]) => {
          const pres = presences as PresenceState[];
          if (pres.length > 0) {
            users[key] = pres[0];
          }
        });

        console.log("[Realtime] Online users:", Object.keys(users));
        setOnlineUsers(users);
      })
      .on("presence", { event: "join" }, ({ key, newPresences }: { key: string; newPresences: unknown[] }) => {
        console.log(`[Realtime] User joined: ${key}`);
        const pres = newPresences as PresenceState[];
        if (pres.length > 0) {
          setOnlineUsers((prev) => ({
            ...prev,
            [key]: pres[0],
          }));
        }
      })
      .on("presence", { event: "leave" }, ({ key }: { key: string }) => {
        console.log(`[Realtime] User left: ${key}`);
        setOnlineUsers((prev) => {
          const updated = { ...prev };
          delete updated[key];
          return updated;
        });
      })
      .subscribe(async (status: string) => {
        console.log(`[Realtime] Presence channel status: ${status}`);
        if (status === "SUBSCRIBED") {
          console.log("[Realtime] Tracking presence for current user");
          await channel.track({
            userId: currentUserId,
            userName: currentUserName,
            status: "ONLINE",
            onlineAt: new Date().toISOString(),
          } as PresenceState);
        }
      });

    presenceChannelRef.current = channel;

    return () => {
      console.log("[Realtime] Unsubscribing from presence channel");
      channel.unsubscribe();
      presenceChannelRef.current = null;
    };
  }, [currentUserId, currentUserName]);

  // Clean up all timeouts on unmount
  useEffect(() => {
    return () => {
      Object.values(typingTimeoutsRef.current).forEach(clearTimeout);
    };
  }, [clearTypingTimeout]);

  return {
    isConnected,
    typingUsers,
    onlineUsers,
  };
}

// Hook for broadcasting typing events
export function useTypingBroadcast(channelId: string | null) {
  const typingChannelRef = useRef<RealtimeChannel | null>(null);
  const lastBroadcastRef = useRef<number>(0);
  const THROTTLE_MS = 2000; // Throttle: send max once every 2 seconds

  // Set up broadcast channel
  useEffect(() => {
    const supabase = getSupabase();
    if (!channelId || !supabase) return;

    console.log(`[TypingBroadcast] Setting up broadcast channel for: ${channelId}`);

    const channel = supabase.channel(`typing:${channelId}`, {
      config: {
        broadcast: { self: false },
      },
    });

    channel.subscribe();
    typingChannelRef.current = channel;

    return () => {
      console.log("[TypingBroadcast] Cleaning up broadcast channel");
      channel.unsubscribe();
      typingChannelRef.current = null;
    };
  }, [channelId]);

  const broadcastTyping = useCallback(
    (userId: string, userName: string, isTyping: boolean) => {
      if (!typingChannelRef.current || !channelId) {
        console.warn("[TypingBroadcast] Cannot broadcast: channel not ready");
        return;
      }

      const now = Date.now();
      // Throttle: only broadcast if enough time has passed since last broadcast
      if (isTyping && now - lastBroadcastRef.current < THROTTLE_MS) {
        return;
      }

      lastBroadcastRef.current = now;

      console.log(`[TypingBroadcast] Broadcasting: ${userName} is ${isTyping ? "typing..." : "stopped"}`);

      typingChannelRef.current.send({
        type: "broadcast",
        event: "typing",
        payload: {
          userId,
          userName,
          channelId,
          isTyping,
        } as TypingPayload,
      });
    },
    [channelId]
  );

  return { broadcastTyping };
}
