import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });
    const userRole = session.user.role;

    const { searchParams } = new URL(req.url);
    const dateStr = searchParams.get("date");
    const targetDept = searchParams.get("dept");
    if (!dateStr) return new NextResponse("Date is required", { status: 400 });

    const targetDate = new Date(dateStr);
    const startDate = new Date(targetDate);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(targetDate);
    endDate.setHours(23, 59, 59, 999);

    const teamUsers = await prisma.user.findMany({
      where: { approvalStatus: "APPROVED" },
      select: { id: true, name: true, employeeId: true, department: true }
    });

    let effectiveDept = targetDept || session.user.department;

    const allUsers = (teamUsers as any[]).filter(u => {
      if (userRole === "ADMIN") return targetDept ? u.department === targetDept : true;
      if (userRole === "HOD") return u.department === effectiveDept;
      return u.id === session.user.id;
    });

    const [filledTrackers, holiday] = await Promise.all([
      prisma.dailyTracker.findMany({
        where: {
          userId: { in: allUsers.map(u => u.id) },
          date: { gte: startDate, lte: endDate },
          workStatus: { not: "ABSENT" }
        },
        select: { userId: true, createdAt: true }
      }),
      (prisma as any).holiday.findFirst({
        where: {
          date: { gte: startDate, lte: endDate }
        }
      })
    ]);

    const filledMap = new Map(filledTrackers.map(t => [t.userId, t.createdAt]));
    
    const filled = allUsers.filter(u => filledMap.has(u.id)).map(u => ({
      ...u,
      filledAt: filledMap.get(u.id)
    }));
    
    const missed = allUsers.filter(u => !filledMap.has(u.id));

    return NextResponse.json({ filled, missed, holiday });
  } catch (error) {
    console.error("[DAY_DETAILS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
