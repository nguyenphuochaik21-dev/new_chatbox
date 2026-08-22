import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ channelId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const { channelId } = await params;
    const userId = session.user.id;

    // Get user's membership
    const membership = await prisma.channelMember.findUnique({
      where: {
        userId_channelId: {
          userId,
          channelId,
        },
      },
    });

    if (!membership) {
      return NextResponse.json({ error: "Bạn không phải là thành viên của kênh này" }, { status: 400 });
    }

    // Creator cannot leave, must delete the channel
    if (membership.role === "CREATOR") {
      return NextResponse.json({ error: "Người tạo không thể rời kênh. Hãy xóa kênh thay thế." }, { status: 400 });
    }

    // Remove membership
    await prisma.channelMember.delete({
      where: {
        userId_channelId: {
          userId,
          channelId,
        },
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error leaving channel:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}
