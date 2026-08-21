import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// POST /api/dm/[conversationId]/read - Mark DM conversation messages as read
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
        { error: "Bạn không có quyền truy cập cuộc trò chuyện này" },
        { status: 403 }
      );
    }

    // Update lastReadAt to current time
    await prisma.dmParticipant.update({
      where: {
        userId_conversationId: {
          userId: session.user.id,
          conversationId,
        },
      },
      data: {
        lastReadAt: new Date(),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error marking DM as read:", error);
    return NextResponse.json(
      { error: "Lỗi khi đánh dấu đã đọc" },
      { status: 500 }
    );
  }
}
