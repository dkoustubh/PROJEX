import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { searchParams } = new URL(req.url);
    const channelId = searchParams.get("channelId");
    const receiverId = searchParams.get("receiverId");
    const groupId = searchParams.get("groupId");

    if (!channelId && !receiverId && !groupId) return new NextResponse("Target required", { status: 400 });

    const where: any = {};
    if (channelId) {
      where.channelId = channelId;
    } else if (groupId) {
      where.groupId = groupId;
    } else {
      where.OR = [
        { senderId: session.user.id, receiverId: receiverId },
        { senderId: receiverId, receiverId: session.user.id }
      ];
    }

    const messages = await (prisma as any).chatMessage.findMany({
      where,
      include: {
        sender: { select: { id: true, name: true, employeeId: true } },
        attachments: true,
      },
      orderBy: { createdAt: "asc" },
      take: 200,
    });

    // MARK AS DELIVERED
    if (receiverId) {
      await (prisma as any).chatMessage.updateMany({
        where: {
          receiverId: session.user.id,
          senderId: receiverId,
          deliveredAt: null
        },
        data: { deliveredAt: new Date() }
      });
    }

    return NextResponse.json(messages);
  } catch (error) {
    console.error("[CHAT_MESSAGES_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();
    const { content, channelId, receiverId, groupId, attachmentIds } = body;

    const message = await (prisma as any).chatMessage.create({
      data: {
        content,
        channelId: channelId || undefined,
        receiverId: receiverId || undefined,
        groupId: groupId || undefined,
        senderId: session.user.id,
        attachments: attachmentIds ? {
          create: attachmentIds.map((att: any) => ({
            name: att.name,
            url: att.url,
            type: att.type,
            size: att.size
          }))
        } : undefined
      },
      include: {
        sender: { select: { id: true, name: true, employeeId: true } },
        attachments: true
      }
    });

    if (receiverId) {
      await prisma.notification.create({
        data: {
          userId: receiverId,
          type: "MESSAGE",
          message: `DM from ${session.user.name}: ${content.substring(0, 40)}...`,
          link: `/chat?userId=${session.user.id}`
        }
      });
      const { sendRealtimeNotification } = await import("@/lib/notifications");
      await sendRealtimeNotification(receiverId, {
        type: "MESSAGE",
        message: `DM from ${session.user.name}: ${content.substring(0, 40)}...`,
        link: `/chat?userId=${session.user.id}`
      });
    }

    return NextResponse.json(message);
  } catch (error) {
    console.error("[CHAT_MESSAGES_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id, action, content } = await req.json();

    if (action === "EDIT") {
      const msg = await (prisma as any).chatMessage.update({
        where: { id, senderId: session.user.id },
        data: { content, isEdited: true }
      });
      return NextResponse.json(msg);
    }

    if (action === "DELETE") {
      const msg = await (prisma as any).chatMessage.update({
        where: { id, senderId: session.user.id },
        data: { isDeleted: true, content: "This message was deleted" }
      });
      return NextResponse.json(msg);
    }

    if (action === "READ") {
      await (prisma as any).chatMessage.updateMany({
        where: { 
          id, 
          receiverId: session.user.id,
          readAt: null
        },
        data: { readAt: new Date(), deliveredAt: new Date() }
      });
      return NextResponse.json({ success: true });
    }

    return new NextResponse("Invalid action", { status: 400 });
  } catch (error) {
    console.error("[CHAT_MESSAGES_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
