import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// GET /api/search?q=query - Global search across users, channels, and messages
export async function GET(request: Request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Không có quyền truy cập" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim();

    if (!query || query.length < 2) {
      return NextResponse.json({
        users: [],
        channels: [],
        messages: [],
      });
    }

    // Limit results
    const limit = 10;

    // Search users (excluding current user)
    const users = await prisma.user.findMany({
      where: {
        id: { not: session.user.id },
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { email: { contains: query, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        onlineStatus: true,
      },
      take: limit,
    });

    // Search channels that the user is a member of
    const channels = await prisma.channel.findMany({
      where: {
        members: {
          some: { userId: session.user.id },
        },
        name: { contains: query, mode: "insensitive" },
      },
      select: {
        id: true,
        name: true,
        description: true,
        _count: {
          select: { members: true },
        },
      },
      take: limit,
    });

    // Search messages (in channels and DMs the user has access to)
    const messages = await prisma.message.findMany({
      where: {
        deleted: false,
        content: { contains: query, mode: "insensitive" },
        OR: [
          // Messages in channels user is a member of
          {
            channel: {
              members: {
                some: { userId: session.user.id },
              },
            },
          },
          // Messages in DM conversations user is a participant of
          {
            conversation: {
              participants: {
                some: { userId: session.user.id },
              },
            },
          },
        ],
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
        channel: {
          select: {
            id: true,
            name: true,
          },
        },
        conversation: {
          select: {
            id: true,
            participants: {
              where: { userId: { not: session.user.id } },
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    image: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    // Transform messages to include context (channel name or DM participant)
    const transformedMessages = messages.map((msg) => {
      let context: { type: "channel" | "dm"; name: string; id: string } | null = null;

      if (msg.channel) {
        context = {
          type: "channel",
          name: msg.channel.name,
          id: msg.channel.id,
        };
      } else if (msg.conversation) {
        const otherParticipant = msg.conversation.participants[0];
        context = {
          type: "dm",
          name: otherParticipant?.user.name || "Người dùng",
          id: msg.conversation.id,
        };
      }

      // Create a snippet with the matching text highlighted
      const snippet = createSnippet(msg.content, query);

      return {
        id: msg.id,
        content: msg.content,
        snippet,
        createdAt: msg.createdAt,
        user: msg.user,
        context,
      };
    });

    return NextResponse.json({
      users,
      channels: channels.map((ch) => ({
        id: ch.id,
        name: ch.name,
        description: ch.description,
        memberCount: ch._count.members,
      })),
      messages: transformedMessages,
    });
  } catch (error) {
    console.error("Error searching:", error);
    return NextResponse.json(
      { error: "Lỗi khi tìm kiếm" },
      { status: 500 }
    );
  }
}

// Helper function to create a snippet with the matching query highlighted
function createSnippet(content: string, query: string, contextLength = 50): string {
  const lowerContent = content.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const matchIndex = lowerContent.indexOf(lowerQuery);

  if (matchIndex === -1) {
    // Return first contextLength chars if no match found
    return content.substring(0, contextLength * 2) + (content.length > contextLength * 2 ? "..." : "");
  }

  // Calculate start position to show context around the match
  const start = Math.max(0, matchIndex - contextLength);
  const end = Math.min(content.length, matchIndex + query.length + contextLength);

  let snippet = "";
  if (start > 0) snippet += "...";
  snippet += content.substring(start, end);
  if (end < content.length) snippet += "...";

  return snippet;
}
