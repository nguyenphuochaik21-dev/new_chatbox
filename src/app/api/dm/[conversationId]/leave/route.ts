import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ conversationId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const { conversationId } = await params;
    const userId = session.user.id;

    // Check if user is a participant
    const participant = await prisma.dmParticipant.findUnique({
      where: {
        userId_conversationId: {
          userId,
          conversationId,
        },
      },
    });

    if (!participant) {
      return NextResponse.json({ error: "Bạn không phải là người tham gia cuộc trò chuyện này" }, { status: 400 });
    }

    // Remove user's participation
    await prisma.dmParticipant.delete({
      where: {
        userId_conversationId: {
          userId,
          conversationId,
        },
      },
    });

    // Check if other participants remain
    const remainingParticipants = await prisma.dmParticipant.count({
      where: { conversationId },
    });

    // If no participants remain, delete the conversation and messages
    if (remainingParticipants === 0) {
      await prisma.message.deleteMany({
        where: { conversationId },
      });
      await prisma.dmConversation.delete({
        where: { id: conversationId },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error leaving conversation:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}
