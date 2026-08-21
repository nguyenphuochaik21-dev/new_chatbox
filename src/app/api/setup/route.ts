import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// POST /api/setup - Initial setup for new users
// Creates default channel and adds user to it
export async function POST() {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Không có quyền truy cập" },
        { status: 401 }
      );
    }

    const userId = session.user.id;

    // Check if user is already a member of any channel
    const existingMembership = await prisma.channelMember.findFirst({
      where: { userId },
    });

    if (existingMembership) {
      // User already has channels, skip setup
      return NextResponse.json({ success: true, message: "Người dùng đã có kênh" });
    }

    // Find or create the default "general" channel
    let generalChannel = await prisma.channel.findFirst({
      where: { name: "general" },
    });

    if (!generalChannel) {
      generalChannel = await prisma.channel.create({
        data: {
          name: "general",
          description: "Kênh thảo luận chung",
          isPrivate: false,
        },
      });
    }

    // Add user to the general channel
    await prisma.channelMember.create({
      data: {
        userId,
        channelId: generalChannel.id,
        role: "member",
      },
    });

    return NextResponse.json({
      success: true,
      channelId: generalChannel.id,
    });
  } catch (error) {
    console.error("Error in setup:", error);
    return NextResponse.json(
      { error: "Lỗi khi khởi tạo" },
      { status: 500 }
    );
  }
}
