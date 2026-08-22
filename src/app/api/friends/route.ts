import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const userId = session.user.id;

    // Get friendships where user is sender or receiver
    const friendships = await prisma.friendship.findMany({
      where: {
        OR: [
          { senderId: userId },
          { receiverId: userId },
        ],
      },
      include: {
        sender: {
          select: { id: true, name: true, image: true, onlineStatus: true },
        },
        receiver: {
          select: { id: true, name: true, image: true, onlineStatus: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Separate into sent, received, and accepted
    const sent = friendships
      .filter((f) => f.senderId === userId && f.status === "PENDING")
      .map((f) => ({
        id: f.id,
        user: f.receiver,
        status: f.status,
        createdAt: f.createdAt,
      }));

    const received = friendships
      .filter((f) => f.receiverId === userId && f.status === "PENDING")
      .map((f) => ({
        id: f.id,
        user: f.sender,
        status: f.status,
        createdAt: f.createdAt,
      }));

    const friends = friendships
      .filter((f) => f.status === "ACCEPTED")
      .map((f) => ({
        id: f.id,
        user: f.senderId === userId ? f.receiver : f.sender,
        createdAt: f.createdAt,
      }));

    return NextResponse.json({ sent, received, friends });
  } catch (error) {
    console.error("Error fetching friendships:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const body = await request.json();
    const { receiverId } = body;

    if (!receiverId) {
      return NextResponse.json({ error: "Thiếu receiverId" }, { status: 400 });
    }

    const senderId = session.user.id;

    // Can't send friend request to yourself
    if (senderId === receiverId) {
      return NextResponse.json({ error: "Không thể kết bạn với chính mình" }, { status: 400 });
    }

    // Check if friendship already exists
    const existing = await prisma.friendship.findFirst({
      where: {
        OR: [
          { senderId, receiverId },
          { senderId: receiverId, receiverId: senderId },
        ],
      },
    });

    if (existing) {
      return NextResponse.json({ error: "Yêu cầu kết bạn đã tồn tại" }, { status: 400 });
    }

    // Create friendship request
    const friendship = await prisma.friendship.create({
      data: {
        senderId,
        receiverId,
        status: "PENDING",
      },
      include: {
        receiver: {
          select: { id: true, name: true, image: true, onlineStatus: true },
        },
      },
    });

    return NextResponse.json({
      friendship: {
        id: friendship.id,
        user: friendship.receiver,
        status: friendship.status,
        createdAt: friendship.createdAt,
      },
    });
  } catch (error) {
    console.error("Error creating friendship:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}
