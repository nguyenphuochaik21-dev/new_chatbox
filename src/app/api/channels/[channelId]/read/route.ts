import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// POST /api/channels/[channelId]/read - Mark channel messages as read
export async function POST(
  request: Request,
  { params }: { params: Promise<{ channelId: string }> }
) {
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

    // Update lastReadAt to current time
    await prisma.channelMember.update({
      where: {
        userId_channelId: {
          userId: session.user.id,
          channelId,
        },
      },
      data: {
        lastReadAt: new Date(),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error marking channel as read:", error);
    return NextResponse.json(
      { error: "Lỗi khi đánh dấu đã đọc" },
      { status: 500 }
    );
  }
}
