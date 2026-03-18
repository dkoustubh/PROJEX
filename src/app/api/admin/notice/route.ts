import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const isAdmin = session?.user?.role === "ADMIN";
    const isHOD = session?.user?.role === "HOD";

    if (!session?.user || (!isAdmin && !isHOD)) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { targetType, department, userIds, message, title } = await req.json();

    if (!message) return new NextResponse("Message is required", { status: 400 });

    let finalUserIds: string[] = [];

    if (targetType === "ALL") {
      if (isHOD) return new NextResponse("Forbidden: HOD cannot broadcast to ALL", { status: 403 });
      const allUsers = await prisma.user.findMany({
        where: { approvalStatus: "APPROVED" },
        select: { id: true }
      });
      finalUserIds = allUsers.map(u => u.id);
    } else if (targetType === "DEPT" && department) {
      if (isHOD && department !== session.user.department) {
        return new NextResponse("Forbidden: HOD can only broadcast to their own department", { status: 403 });
      }
      const deptUsers = await prisma.user.findMany({
        where: { department, approvalStatus: "APPROVED" },
        select: { id: true }
      });
      finalUserIds = deptUsers.map(u => u.id);
    } else if (targetType === "USERS" && userIds && userIds.length > 0) {
      // For HOD, verify userIds belong to their department
      const where: any = { id: { in: userIds }, approvalStatus: "APPROVED" };
      if (isHOD) where.department = session.user.department;
      
      const targetUsers = await prisma.user.findMany({
        where,
        select: { id: true }
      });
      finalUserIds = targetUsers.map(u => u.id);
    }

    if (finalUserIds.length > 0) {
      // Create notifications in bulk - extremely fast
      await prisma.notification.createMany({
        data: finalUserIds.map(uid => ({
          type: "MILESTONE", // Using MILESTONE for notice importance
          message: `${title ? `[${title}] ` : ""}${message}`,
          userId: uid,
          read: false
        }))
      });
    }

    return NextResponse.json({ success: true, count: finalUserIds.length });
  } catch (error) {
    console.error("[ADMIN_NOTICE_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
