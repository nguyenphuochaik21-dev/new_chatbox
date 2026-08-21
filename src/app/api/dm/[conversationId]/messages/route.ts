import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// GET /api/dm/[conversationId]/messages - Get messages for a DM conversation
export async function GET(
  request: Request,
  { params }: { params: Promise<{ conversationId: string }> }
) {
  try {
    const session = await auth();
    const { conversationId } = await params;

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Không có quyền truy cập" },
        { status: 401 }
      );
    }

    // Check if user is a participant in this conversation
    const participant = await prisma.dmParticipant.findUnique({
      where: {
        userId_conversationId: {
          userId: session.user.id,
          conversationId,
        },
      },
    });

    if (!participant) {
      return NextResponse.json(
        { error: "Bạn không có quyền truy cập cuộc trò chuyện này" },
        { status: 403 }
      );
    }

    // Get query params for pagination
    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 100);
    const cursor = searchParams.get("cursor");

    // Get messages
    const messages = await prisma.message.findMany({
      where: {
        conversationId,
        deleted: false,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit + 1, // Get one extra to check if there are more
      ...(cursor && {
        cursor: { id: cursor },
        skip: 1,
      }),
    });

    // Check if there are more messages
    const hasMore = messages.length > limit;
    if (hasMore) {
      messages.pop();
    }

    // Reverse to show oldest first
    const orderedMessages = messages.reverse();

    return NextResponse.json({
      messages: orderedMessages,
      hasMore,
      nextCursor: hasMore ? messages[messages.length - 1]?.id : null,
    });
  } catch (error) {
    console.error("Error fetching DM messages:", error);
    return NextResponse.json(
      { error: "Lỗi khi lấy tin nhắn" },
      { status: 500 }
    );
  }
}

// POST /api/dm/[conversationId]/messages - Send a message to a DM conversation
export async function POST(
  request: Request,
  { params }: { params: Promise<{ conversationId: string }> }
) {
  try {
    const session = await auth();
    const { conversationId } = await params;

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Không có quyền truy cập" },
        { status: 401 }
      );
    }

    // Check if user is a participant in this conversation
    const participant = await prisma.dmParticipant.findUnique({
      where: {
        userId_conversationId: {
          userId: session.user.id,
          conversationId,
        },
      },
    });

    if (!participant) {
      return NextResponse.json(
        { error: "Bạn không có quyền gửi tin nhắn đến cuộc trò chuyện này" },
        { status: 403 }
      );
    }

    const { content, attachmentUrl, attachmentType, attachmentName } = await request.json();

    // Validate content
    if (!content || content.trim().length === 0) {
      return NextResponse.json(
        { error: "Nội dung tin nhắn không được để trống" },
        { status: 400 }
      );
    }

    // Validate content length
    if (content.length > 4000) {
      return NextResponse.json(
        { error: "Tin nhắn quá dài (tối đa 4000 ký tự)" },
        { status: 400 }
      );
    }

    // Create message
    const message = await prisma.message.create({
      data: {
        content: content.trim(),
        userId: session.user.id,
        conversationId,
        ...(attachmentUrl && {
          attachmentUrl,
          attachmentType: attachmentType || "file",
          attachmentName,
        }),
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
      },
    });

    // Update conversation's updatedAt timestamp
    await prisma.dmConversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    console.error("Error sending DM message:", error);
    return NextResponse.json(
      { error: "Lỗi khi gửi tin nhắn" },
      { status: 500 }
    );
  }
}
