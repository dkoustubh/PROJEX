import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import getServerSession from "next-auth/next";
import { authOptions } from "../../../auth/[...nextauth]/route";

export async function GET(req: Request) {
  try {
    const session = await (getServerSession as any)(authOptions);
    if (!session?.user?.email) return new NextResponse("Unauthorized", { status: 401 });

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user || (user.role !== "ADMIN" && user.role !== "HOD")) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const department = searchParams.get("department") || user.department;
    const days = parseInt(searchParams.get("days") || "30");

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // 1. Get all users in the department
    const deptUsers = await prisma.user.findMany({
      where: {
        department: department || undefined,
        approvalStatus: "APPROVED",
      },
      select: { id: true, name: true, employeeId: true }
    });

    const userIds = deptUsers.map(u => u.id);

    // 2. Get all trackers for these users in the date range
    const trackers = await prisma.dailyTracker.findMany({
      where: {
        userId: { in: userIds },
        date: { gte: startDate }
      },
      select: { userId: true, date: true, workStatus: true }
    });

    // 3. Aggregate data for heatmap
    // Row = User, Col = Date, Value = Status (0: missed, 1: partial, 2: completed)
    const heatmapData: any[] = [];
    const dates: string[] = [];
    for (let i = 0; i <= days; i++) {
        const d = new Date(startDate);
        d.setDate(d.getDate() + i);
        dates.push(d.toISOString().split('T')[0]);
    }

    deptUsers.forEach(u => {
      const userRow: any = { id: u.id, name: u.name, employeeId: u.employeeId, days: {} };
      dates.forEach(dateStr => {
        const hasTracker = trackers.find(t => 
           t.userId === u.id && t.date.toISOString().split('T')[0] === dateStr
        );
        userRow.days[dateStr] = hasTracker ? (hasTracker.workStatus === 'COMPLETED' ? 2 : 1) : 0;
      });
      heatmapData.push(userRow);
    });

    return NextResponse.json({ heatmapData, dates });
  } catch (error) {
    console.error("[ANALYTICS_HEATMAP_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
