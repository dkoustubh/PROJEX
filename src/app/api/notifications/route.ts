import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

// GET: Fetch notifications for current user
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return new NextResponse("Unauthorized", { status: 401 });
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return new NextResponse("User not found", { status: 404 });

    const notifications = await prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    return NextResponse.json(notifications);
  } catch (error) {
    console.error("[NOTIFICATIONS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// POST: Create a notification (internal use — broadcast to department)
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return new NextResponse("Unauthorized", { status: 401 });
    const sender = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!sender) return new NextResponse("User not found", { status: 404 });

    const { type, message, link, userId, userIds } = await req.json();

    if (userId) {
      const notification = await (prisma as any).notification.create({
        data: { type, message, link, userId }
      });
      
      const { sendRealtimeNotification } = await import("@/lib/notifications");
      await sendRealtimeNotification(userId, { type, message, link, id: notification.id });
      
      return NextResponse.json(notification);
    }

    if (Array.isArray(userIds) && userIds.length > 0) {
      const notifications = await prisma.notification.createMany({
        data: userIds.map(uid => ({ type, message, link, userId: uid }))
      });
      
      const { sendRealtimeNotification } = await import("@/lib/notifications");
      await sendRealtimeNotification(userIds, { type, message, link });

      return NextResponse.json({ count: notifications.count });
    }

    // Broadcast to all users in the same department (except sender)
    const deptUsers = await prisma.user.findMany({
      where: {
        department: sender.department!,
        id: { not: sender.id },
        approvalStatus: "APPROVED",
      },
      select: { id: true }
    });

    if (deptUsers.length > 0) {
      await prisma.notification.createMany({
        data: deptUsers.map(u => ({
          type,
          message,
          link,
          userId: u.id
        }))
      });

      const { sendRealtimeNotification } = await import("@/lib/notifications");
      await sendRealtimeNotification(deptUsers.map(u => u.id), { type, message, link });
    }

    return NextResponse.json({ count: deptUsers.length });
  } catch (error) {
    console.error("[NOTIFICATIONS_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// PATCH: Mark notifications as read
export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return new NextResponse("Unauthorized", { status: 401 });
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return new NextResponse("User not found", { status: 404 });

    const { notificationIds } = await req.json();

    if (notificationIds === "all") {
      await prisma.notification.updateMany({
        where: { userId: user.id, read: false },
        data: { read: true }
      });
    } else if (Array.isArray(notificationIds)) {
      await prisma.notification.updateMany({
        where: { id: { in: notificationIds }, userId: user.id },
        data: { read: true }
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[NOTIFICATIONS_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
