import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// POST /api/dm - Find or create a DM conversation with another user
export async function POST(request: Request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Không có quyền truy cập" },
        { status: 401 }
      );
    }

    const { targetUserId } = await request.json();

    if (!targetUserId) {
      return NextResponse.json(
        { error: "targetUserId là bắt buộc" },
        { status: 400 }
      );
    }

    // Can't DM yourself
    if (targetUserId === session.user.id) {
      return NextResponse.json(
        { error: "Không thể nhắn tin cho chính mình" },
        { status: 400 }
      );
    }

    // Check if target user exists
    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, name: true, image: true },
    });

    if (!targetUser) {
      return NextResponse.json(
        { error: "Người dùng không tồn tại" },
        { status: 404 }
      );
    }

    // Find existing conversation between these two users
    // We look for conversations where both users are participants
    const existingConversation = await prisma.dmConversation.findFirst({
      where: {
        AND: [
          {
            participants: {
              some: { userId: session.user.id },
            },
          },
          {
            participants: {
              some: { userId: targetUserId },
            },
          },
        ],
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                image: true,
                onlineStatus: true,
              },
            },
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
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
    });

    if (existingConversation) {
      // Return existing conversation
      const otherParticipant = existingConversation.participants.find(
        (p) => p.userId === session.user.id
      );
      const conversationParticipant = existingConversation.participants.find(
        (p) => p.userId !== session.user.id
      );

      return NextResponse.json({
        conversation: {
          id: existingConversation.id,
          createdAt: existingConversation.createdAt,
          updatedAt: existingConversation.updatedAt,
          otherUser: conversationParticipant?.user || {
            id: targetUser.id,
            name: targetUser.name,
            image: targetUser.image,
          },
          lastMessage: existingConversation.messages[0] || null,
        },
      });
    }

    // Create new conversation
    const newConversation = await prisma.dmConversation.create({
      data: {
        participants: {
          create: [{ userId: session.user.id }, { userId: targetUserId }],
        },
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                image: true,
                onlineStatus: true,
              },
            },
          },
        },
      },
    });

    const conversationParticipant = newConversation.participants.find(
      (p) => p.userId !== session.user.id
    );

    return NextResponse.json({
      conversation: {
        id: newConversation.id,
        createdAt: newConversation.createdAt,
        updatedAt: newConversation.updatedAt,
        otherUser: conversationParticipant?.user || {
          id: targetUser.id,
          name: targetUser.name,
          image: targetUser.image,
        },
        lastMessage: null,
      },
    });
  } catch (error) {
    console.error("Error creating/finding DM conversation:", error);
    return NextResponse.json(
      { error: "Lỗi khi tạo cuộc trò chuyện" },
      { status: 500 }
    );
  }
}

// GET /api/dm - Get all DM conversations for current user
export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Không có quyền truy cập" },
        { status: 401 }
      );
    }

    const conversations = await prisma.dmConversation.findMany({
      where: {
        participants: {
          some: { userId: session.user.id },
        },
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                image: true,
                onlineStatus: true,
              },
            },
          },
        },
        messages: {
          where: {
            deleted: false,
          },
          orderBy: { createdAt: "desc" },
          take: 10, // Get recent messages for unread count calculation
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
      orderBy: {
        updatedAt: "desc",
      },
    });

    // Get user's participation records for unread count calculation
    const participations = await prisma.dmParticipant.findMany({
      where: {
        userId: session.user.id,
        conversationId: {
          in: conversations.map((c) => c.id),
        },
      },
      select: {
        conversationId: true,
        lastReadAt: true,
      },
    });

    const participationMap = new Map(participations.map((p) => [p.conversationId, p.lastReadAt]));

    const conversationsWithOtherUser = conversations.map((conv) => {
      const otherParticipant = conv.participants.find(
        (p) => p.userId !== session.user.id
      );
      const lastReadAt = participationMap.get(conv.id) || new Date(0);

      // Count unread messages (not from current user, created after lastReadAt)
      const unreadCount = conv.messages.filter(
        (msg) => msg.user.id !== session.user?.id &&
                new Date(msg.createdAt) > lastReadAt
      ).length;

      return {
        id: conv.id,
        createdAt: conv.createdAt,
        updatedAt: conv.updatedAt,
        otherUser: otherParticipant?.user,
        lastMessage: conv.messages[0] || null,
        unreadCount: unreadCount > 0 ? unreadCount : undefined,
      };
    });

    return NextResponse.json({ conversations: conversationsWithOtherUser });
  } catch (error) {
    console.error("Error fetching DM conversations:", error);
    return NextResponse.json(
      { error: "Lỗi khi lấy danh sách cuộc trò chuyện" },
      { status: 500 }
    );
  }
}
