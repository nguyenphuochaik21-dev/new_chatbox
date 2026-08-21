import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// GET /api/channels - Get all channels the user has access to
export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Không có quyền truy cập" },
        { status: 401 }
      );
    }

    const channels = await prisma.channel.findMany({
      where: {
        members: {
          some: {
            userId: session.user.id,
          },
        },
      },
      include: {
        members: {
          select: {
            id: true,
            role: true,
            lastReadAt: true,
            user: {
              select: {
                id: true,
                name: true,
                image: true,
              },
            },
          },
        },
        messages: {
          where: {
            deleted: false,
          },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            id: true,
            content: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                name: true,
                image: true,
              },
            },
          },
        },
        _count: {
          select: {
            messages: true,
          },
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    // Get user's membership for each channel to calculate unread count
    const memberships = await prisma.channelMember.findMany({
      where: {
        userId: session.user.id,
        channelId: {
          in: channels.map((c) => c.id),
        },
      },
      select: {
        channelId: true,
        lastReadAt: true,
      },
    });

    const membershipMap = new Map(memberships.map((m) => [m.channelId, m.lastReadAt]));

    // Transform to include member count and unread count
    const transformedChannels = channels.map((channel) => {
      const lastReadAt = membershipMap.get(channel.id) || new Date(0);

      // Count messages created after lastReadAt (excluding own messages)
      const unreadCount = channel.messages.filter(
        (msg) => msg.user.id !== session.user?.id &&
                new Date(msg.createdAt) > lastReadAt
      ).length;

      return {
        id: channel.id,
        name: channel.name,
        description: channel.description,
        isPrivate: channel.isPrivate,
        memberCount: channel.members.length,
        messageCount: channel._count.messages,
        lastMessage: channel.messages[0] || null,
        unreadCount: unreadCount > 0 ? unreadCount : undefined,
        createdAt: channel.createdAt,
        updatedAt: channel.updatedAt,
      };
    });

    return NextResponse.json({ channels: transformedChannels });
  } catch (error) {
    console.error("Error fetching channels:", error);
    return NextResponse.json(
      { error: "Lỗi khi lấy danh sách kênh" },
      { status: 500 }
    );
  }
}

// POST /api/channels - Create a new channel
export async function POST(request: Request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Không có quyền truy cập" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { name, description, isPrivate = false } = body;

    // Validate input
    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json(
        { error: "Tên kênh không được để trống" },
        { status: 400 }
      );
    }

    if (name.length > 100) {
      return NextResponse.json(
        { error: "Tên kênh không được vượt quá 100 ký tự" },
        { status: 400 }
      );
    }

    // Check if channel with same name already exists
    const existingChannel = await prisma.channel.findFirst({
      where: {
        name: {
          equals: name.trim(),
          mode: "insensitive",
        },
      },
    });

    if (existingChannel) {
      return NextResponse.json(
        { error: "Tên kênh đã tồn tại" },
        { status: 409 }
      );
    }

    // Create channel and add creator as admin member
    const channel = await prisma.channel.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        isPrivate,
        members: {
          create: {
            userId: session.user.id,
            role: "admin",
          },
        },
      },
      include: {
        members: {
          select: {
            id: true,
            role: true,
            user: {
              select: {
                id: true,
                name: true,
                image: true,
              },
            },
          },
        },
      },
    });

    return NextResponse.json(
      {
        channel: {
          id: channel.id,
          name: channel.name,
          description: channel.description,
          isPrivate: channel.isPrivate,
          memberCount: channel.members.length,
          messageCount: 0,
          createdAt: channel.createdAt,
          updatedAt: channel.updatedAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating channel:", error);
    return NextResponse.json(
      { error: "Lỗi khi tạo kênh" },
      { status: 500 }
    );
  }
}
