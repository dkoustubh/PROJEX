import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || (session.user.role !== "ADMIN" && session.user.role !== "HOD")) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const sDateRaw = searchParams.get("startDate");
    const eDateRaw = searchParams.get("endDate");
    const month = parseInt(searchParams.get("month") || String(new Date().getMonth()));
    const year = parseInt(searchParams.get("year") || String(new Date().getFullYear()));
    let department = searchParams.get("dept");
    
    // For ADMIN, department is optional to allow "All Departments" view.
    // For HOD, they can only view THEIR department.
    if (session.user.role === "HOD") {
      department = session.user.department;
    }

    const users = await prisma.user.findMany({
      where: { 
        department: department || undefined, // undefined in prisma where clause means "don't filter by this"
        approvalStatus: "APPROVED"
      },
      select: {
        id: true,
        name: true,
        employeeId: true,
      }
    });

    let startDate, endDate;
    if (sDateRaw && eDateRaw) {
       startDate = new Date(sDateRaw);
       endDate = new Date(eDateRaw);
       endDate.setHours(23, 59, 59, 999);
    } else {
       startDate = new Date(year, month, 1);
       endDate = new Date(year, month + 1, 0, 23, 59, 59, 999);
    }

    let workingDays = 0;
    const tempDate = new Date(startDate);
    while (tempDate <= endDate) {
      if (tempDate.getDay() !== 0) workingDays++;
      tempDate.setDate(tempDate.getDate() + 1);
    }

    // 4. Get tracker counts for each user
    const stats = await Promise.all(users.map(async (u) => {
      const trackers = await prisma.dailyTracker.findMany({
        where: {
          userId: u.id,
          date: { gte: startDate, lte: endDate },
          workStatus: { not: "ABSENT" }
        },
        select: { date: true }
      });
      const filledDatesSet = new Set(trackers.map(t => new Date(t.date).toISOString().split('T')[0]));
      const filledDates = Array.from(filledDatesSet);
      
      const filledCount = filledDates.length;
      return {
        ...u,
        filled: filledCount,
        total: workingDays,
        filledDates,
        percentage: Math.round((filledCount / workingDays) * 100) || 0
      };
    }));

    return NextResponse.json(stats);
  } catch (error) {
    console.error("[COMPLIANCE_STATS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
