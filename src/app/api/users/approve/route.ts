import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "HOD")) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { userIds, action } = await req.json(); // userIds can be a single ID or an array
    if (!userIds || !action) return new NextResponse("Missing data", { status: 400 });

    const ids = Array.isArray(userIds) ? userIds : [userIds];
    const status = action === "APPROVE" ? "APPROVED" : "DECLINED";

    // Update users
    await prisma.user.updateMany({
      where: { id: { in: ids } },
      data: { approvalStatus: status }
    });

    // Create notifications for users
    const users = await prisma.user.findMany({ where: { id: { in: ids } } });
    await prisma.notification.createMany({
      data: users.map(u => ({
        userId: u.id,
        type: "USER_APPROVED",
        message: status === "APPROVED" 
          ? "Your account has been approved. You can now log in." 
          : "Your account request was declined. Contact Admin for details."
      }))
    });

    return NextResponse.json({ success: true, count: ids.length });
  } catch (error: any) {
    return new NextResponse(error.message, { status: 500 });
  }
}
