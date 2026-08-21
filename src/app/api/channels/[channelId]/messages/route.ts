import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ channelId: string }>;
}

// GET /api/channels/[channelId]/messages - Get messages for a channel
export async function GET(request: Request, { params }: RouteParams) {
  try {
    const session = await auth();
    const { channelId } = await params;

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Không có quyền truy cập" },
        { status: 401 }
      );
    }

    // Check if user is a member of the channel
    const membership = await prisma.channelMember.findUnique({
      where: {
        userId_channelId: {
          userId: session.user.id,
          channelId,
        },
      },
    });

    if (!membership) {
      return NextResponse.json(
        { error: "Bạn không có quyền truy cập kênh này" },
        { status: 403 }
      );
    }

    // Parse query params for pagination
    const url = new URL(request.url);
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "50"), 100);
    const cursor = url.searchParams.get("cursor");

    const messages = await prisma.message.findMany({
      where: {
        channelId,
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
      take: limit + 1,
      ...(cursor && {
        cursor: { id: cursor },
        skip: 1,
      }),
      orderBy: { createdAt: "desc" },
    });

    const hasMore = messages.length > limit;
    const results = hasMore ? messages.slice(0, -1) : messages;
    const reversedMessages = results.reverse();

    return NextResponse.json({
      messages: reversedMessages.map((msg) => ({
        id: msg.id,
        content: msg.content,
        createdAt: msg.createdAt,
        userId: msg.userId,
        user: {
          id: msg.user.id,
          name: msg.user.name,
          image: msg.user.image,
        },
        channelId: msg.channelId,
        attachmentUrl: msg.attachmentUrl,
        attachmentType: msg.attachmentType,
        attachmentName: msg.attachmentName,
      })),
      hasMore,
    });
  } catch (error) {
    console.error("Error fetching messages:", error);
    return NextResponse.json(
      { error: "Lỗi khi lấy tin nhắn" },
      { status: 500 }
    );
  }
}

// POST /api/channels/[channelId]/messages - Send a message to a channel
export async function POST(request: Request, { params }: RouteParams) {
  try {
    const session = await auth();
    const { channelId } = await params;

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Không có quyền truy cập" },
        { status: 401 }
      );
    }

    // Check if user is a member of the channel
    const membership = await prisma.channelMember.findUnique({
      where: {
        userId_channelId: {
          userId: session.user.id,
          channelId,
        },
      },
    });

    if (!membership) {
      return NextResponse.json(
        { error: "Bạn không có quyền gửi tin nhắn trong kênh này" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { content, attachmentUrl, attachmentType, attachmentName } = body;

    // Validate content (can be empty if there's an attachment)
    if (!content && !attachmentUrl) {
      return NextResponse.json(
        { error: "Nội dung tin nhắn không được để trống" },
        { status: 400 }
      );
    }

    const trimmedContent = content?.trim() || "";

    if (trimmedContent.length > 4000) {
      return NextResponse.json(
        { error: "Tin nhắn không được vượt quá 4000 ký tự" },
        { status: 400 }
      );
    }

    // Create the message
    const message = await prisma.message.create({
      data: {
        content: trimmedContent || (attachmentName ? `Đã gửi file: ${attachmentName}` : ""),
        userId: session.user.id,
        channelId,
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

    return NextResponse.json(
      {
        message: {
          id: message.id,
          content: message.content,
          createdAt: message.createdAt,
          userId: message.userId,
          user: {
            id: message.user.id,
            name: message.user.name,
            image: message.user.image,
          },
          channelId: message.channelId,
          attachmentUrl: message.attachmentUrl,
          attachmentType: message.attachmentType,
          attachmentName: message.attachmentName,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating message:", error);
    return NextResponse.json(
      { error: "Lỗi khi gửi tin nhắn" },
      { status: 500 }
    );
  }
}
