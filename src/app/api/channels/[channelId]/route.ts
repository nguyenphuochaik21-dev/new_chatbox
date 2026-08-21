import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ channelId: string }>;
}

// GET /api/channels/[channelId] - Get channel details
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

    const channel = await prisma.channel.findUnique({
      where: { id: channelId },
      include: {
        members: {
          select: {
            id: true,
            role: true,
            joinedAt: true,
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

    if (!channel) {
      return NextResponse.json(
        { error: "Kênh không tồn tại" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      channel: {
        id: channel.id,
        name: channel.name,
        description: channel.description,
        isPrivate: channel.isPrivate,
        members: channel.members.map((m) => ({
          id: m.id,
          role: m.role,
          joinedAt: m.joinedAt,
          user: {
            id: m.user.id,
            name: m.user.name,
            image: m.user.image,
            onlineStatus: m.user.onlineStatus,
          },
        })),
        createdAt: channel.createdAt,
        updatedAt: channel.updatedAt,
      },
    });
  } catch (error) {
    console.error("Error fetching channel:", error);
    return NextResponse.json(
      { error: "Lỗi khi lấy thông tin kênh" },
      { status: 500 }
    );
  }
}

// POST /api/channels/[channelId]/join - Join a channel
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

    // Check if channel exists
    const channel = await prisma.channel.findUnique({
      where: { id: channelId },
    });

    if (!channel) {
      return NextResponse.json(
        { error: "Kênh không tồn tại" },
        { status: 404 }
      );
    }

    // Check if already a member
    const existingMembership = await prisma.channelMember.findUnique({
      where: {
        userId_channelId: {
          userId: session.user.id,
          channelId,
        },
      },
    });

    if (existingMembership) {
      return NextResponse.json(
        { error: "Bạn đã là thành viên của kênh này" },
        { status: 409 }
      );
    }

    // Add user to channel
    await prisma.channelMember.create({
      data: {
        userId: session.user.id,
        channelId,
        role: "member",
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error joining channel:", error);
    return NextResponse.json(
      { error: "Lỗi khi tham gia kênh" },
      { status: 500 }
    );
  }
}

// DELETE /api/channels/[channelId]/leave - Leave a channel
export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const session = await auth();
    const { channelId } = await params;

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Không có quyền truy cập" },
        { status: 401 }
      );
    }

    // Check if user is a member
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
        { error: "Bạn không phải là thành viên của kênh này" },
        { status: 404 }
      );
    }

    // Remove user from channel
    await prisma.channelMember.delete({
      where: {
        userId_channelId: {
          userId: session.user.id,
          channelId,
        },
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error leaving channel:", error);
    return NextResponse.json(
      { error: "Lỗi khi rời kênh" },
      { status: 500 }
    );
  }
}
