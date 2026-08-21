import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ messageId: string }>;
}

// PATCH /api/messages/[messageId] - Edit a message
export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const session = await auth();
    const { messageId } = await params;

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Không có quyền truy cập" },
        { status: 401 }
      );
    }

    // Get the message
    const message = await prisma.message.findUnique({
      where: { id: messageId },
    });

    if (!message) {
      return NextResponse.json(
        { error: "Tin nhắn không tồn tại" },
        { status: 404 }
      );
    }

    // Check if the user owns this message
    if (message.userId !== session.user.id) {
      return NextResponse.json(
        { error: "Bạn chỉ có thể chỉnh sửa tin nhắn của mình" },
        { status: 403 }
      );
    }

    // Check if message is deleted
    if (message.deleted) {
      return NextResponse.json(
        { error: "Không thể chỉnh sửa tin nhắn đã xóa" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { content } = body;

    // Validate content
    if (!content || content.trim().length === 0) {
      return NextResponse.json(
        { error: "Nội dung tin nhắn không được để trống" },
        { status: 400 }
      );
    }

    if (content.length > 4000) {
      return NextResponse.json(
        { error: "Tin nhắn không được vượt quá 4000 ký tự" },
        { status: 400 }
      );
    }

    // Update the message
    const updatedMessage = await prisma.message.update({
      where: { id: messageId },
      data: {
        content: content.trim(),
        updatedAt: new Date(), // Explicitly update to trigger realtime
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

    return NextResponse.json({
      message: {
        id: updatedMessage.id,
        content: updatedMessage.content,
        createdAt: updatedMessage.createdAt,
        updatedAt: updatedMessage.updatedAt,
        userId: updatedMessage.userId,
        user: {
          id: updatedMessage.user.id,
          name: updatedMessage.user.name,
          image: updatedMessage.user.image,
        },
        channelId: updatedMessage.channelId,
        conversationId: updatedMessage.conversationId,
        attachmentUrl: updatedMessage.attachmentUrl,
        attachmentType: updatedMessage.attachmentType,
        attachmentName: updatedMessage.attachmentName,
      },
    });
  } catch (error) {
    console.error("Error editing message:", error);
    return NextResponse.json(
      { error: "Lỗi khi chỉnh sửa tin nhắn" },
      { status: 500 }
    );
  }
}

// DELETE /api/messages/[messageId] - Delete a message (soft delete)
export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const session = await auth();
    const { messageId } = await params;

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Không có quyền truy cập" },
        { status: 401 }
      );
    }

    // Get the message
    const message = await prisma.message.findUnique({
      where: { id: messageId },
    });

    if (!message) {
      return NextResponse.json(
        { error: "Tin nhắn không tồn tại" },
        { status: 404 }
      );
    }

    // Check if the user owns this message
    if (message.userId !== session.user.id) {
      return NextResponse.json(
        { error: "Bạn chỉ có thể xóa tin nhắn của mình" },
        { status: 403 }
      );
    }

    // Check if message is already deleted
    if (message.deleted) {
      return NextResponse.json(
        { error: "Tin nhắn đã được xóa trước đó" },
        { status: 400 }
      );
    }

    // Soft delete the message
    await prisma.message.update({
      where: { id: messageId },
      data: {
        deleted: true,
        content: "", // Clear content
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting message:", error);
    return NextResponse.json(
      { error: "Lỗi khi xóa tin nhắn" },
      { status: 500 }
    );
  }
}
