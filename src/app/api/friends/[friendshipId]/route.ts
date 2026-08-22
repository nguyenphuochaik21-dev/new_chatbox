import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ friendshipId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const { friendshipId } = await params;
    const body = await request.json();
    const { action } = body; // 'accept' | 'reject'
    const userId = session.user.id;

    const friendship = await prisma.friendship.findUnique({
      where: { id: friendshipId },
    });

    if (!friendship) {
      return NextResponse.json({ error: "Không tìm thấy yêu cầu kết bạn" }, { status: 404 });
    }

    // Only receiver can accept/reject
    if (friendship.receiverId !== userId) {
      return NextResponse.json({ error: "Không có quyền" }, { status: 403 });
    }

    if (friendship.status !== "PENDING") {
      return NextResponse.json({ error: "Yêu cầu đã được xử lý" }, { status: 400 });
    }

    if (action === "accept") {
      await prisma.friendship.update({
        where: { id: friendshipId },
        data: { status: "ACCEPTED" },
      });
      return NextResponse.json({ success: true, status: "ACCEPTED" });
    } else if (action === "reject") {
      await prisma.friendship.delete({
        where: { id: friendshipId },
      });
      return NextResponse.json({ success: true, deleted: true });
    }

    return NextResponse.json({ error: "Hành động không hợp lệ" }, { status: 400 });
  } catch (error) {
    console.error("Error updating friendship:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ friendshipId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const { friendshipId } = await params;
    const userId = session.user.id;

    const friendship = await prisma.friendship.findUnique({
      where: { id: friendshipId },
    });

    if (!friendship) {
      return NextResponse.json({ error: "Không tìm thấy yêu cầu kết bạn" }, { status: 404 });
    }

    // Only sender or receiver can delete
    if (friendship.senderId !== userId && friendship.receiverId !== userId) {
      return NextResponse.json({ error: "Không có quyền" }, { status: 403 });
    }

    await prisma.friendship.delete({
      where: { id: friendshipId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting friendship:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}
