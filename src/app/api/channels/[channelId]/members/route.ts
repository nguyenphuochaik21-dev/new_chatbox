import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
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

    // Check if user is a member of the channel
    const membership = await prisma.channelMember.findUnique({
      where: {
        userId_channelId: {
          userId,
          channelId,
        },
      },
    });

    if (!membership) {
      return NextResponse.json({ error: "Bạn không phải là thành viên của kênh này" }, { status: 403 });
    }

    // Get all members
    const members = await prisma.channelMember.findMany({
      where: { channelId },
      include: {
        user: {
          select: { id: true, name: true, image: true, onlineStatus: true },
        },
      },
      orderBy: { joinedAt: "asc" },
    });

    return NextResponse.json({
      members: members.map((m) => ({
        id: m.id,
        role: m.role,
        joinedAt: m.joinedAt,
        user: m.user,
      })),
    });
  } catch (error) {
    console.error("Error fetching channel members:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}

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
    const body = await request.json();
    const { userId } = body;
    const currentUserId = session.user.id;

    if (!userId) {
      return NextResponse.json({ error: "Thiếu userId" }, { status: 400 });
    }

    // Check if current user is admin/creator of the channel
    const currentMembership = await prisma.channelMember.findUnique({
      where: {
        userId_channelId: {
          userId: currentUserId,
          channelId,
        },
      },
    });

    if (!currentMembership || (currentMembership.role !== "ADMIN" && currentMembership.role !== "CREATOR")) {
      return NextResponse.json({ error: "Chỉ admin mới có thể thêm thành viên" }, { status: 403 });
    }

    // Check if target user already is a member
    const existingMembership = await prisma.channelMember.findUnique({
      where: {
        userId_channelId: {
          userId,
          channelId,
        },
      },
    });

    if (existingMembership) {
      return NextResponse.json({ error: "Người dùng đã là thành viên" }, { status: 400 });
    }

    // Add member
    const member = await prisma.channelMember.create({
      data: {
        userId,
        channelId,
        role: "MEMBER",
      },
      include: {
        user: {
          select: { id: true, name: true, image: true, onlineStatus: true },
        },
      },
    });

    return NextResponse.json({
      member: {
        id: member.id,
        role: member.role,
        joinedAt: member.joinedAt,
        user: member.user,
      },
    });
  } catch (error) {
    console.error("Error adding channel member:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ channelId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const { channelId } = await params;
    const body = await request.json();
    const { userId } = body;
    const currentUserId = session.user.id;

    if (!userId) {
      return NextResponse.json({ error: "Thiếu userId" }, { status: 400 });
    }

    // Check if current user is admin/creator OR removing themselves
    const currentMembership = await prisma.channelMember.findUnique({
      where: {
        userId_channelId: {
          userId: currentUserId,
          channelId,
        },
      },
    });

    const isAdmin = currentMembership && (currentMembership.role === "ADMIN" || currentMembership.role === "CREATOR");
    const isSelf = userId === currentUserId;

    if (!isAdmin && !isSelf) {
      return NextResponse.json({ error: "Không có quyền xóa thành viên này" }, { status: 403 });
    }

    // Can't remove the creator
    const targetMembership = await prisma.channelMember.findUnique({
      where: {
        userId_channelId: {
          userId,
          channelId,
        },
      },
    });

    if (targetMembership?.role === "CREATOR") {
      return NextResponse.json({ error: "Không thể xóa người tạo kênh" }, { status: 400 });
    }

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
    console.error("Error removing channel member:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}
