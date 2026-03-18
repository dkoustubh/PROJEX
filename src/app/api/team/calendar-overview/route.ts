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
    const month = parseInt(searchParams.get("month") || String(new Date().getMonth()));
    const year = parseInt(searchParams.get("year") || String(new Date().getFullYear()));
    const targetDept = searchParams.get("dept");

    const startDate = new Date(year, month, 1);
    const endDate = new Date(year, month + 1, 0, 23, 59, 59);

    const allUsers = await prisma.user.findMany({
      where: { approvalStatus: "APPROVED" },
      select: { id: true, department: true }
    });
    
    let effectiveDept = targetDept || session.user.department;

    const teamUsers = (allUsers as any[]).filter(u => {
      if (userRole === "ADMIN") {
        return targetDept ? u.department === targetDept : true;
      }
      if (userRole === "HOD") return u.department === effectiveDept;
      return u.id === session.user.id;
    });
    const totalMembers = teamUsers.length;

    const [entries, holidays] = await Promise.all([
      prisma.dailyTracker.findMany({
        where: {
          userId: { in: teamUsers.map(u => u.id) },
          date: { gte: startDate, lte: endDate }
        },
        select: { date: true, userId: true, workStatus: true }
      }),
      (prisma as any).holiday.findMany({
        where: { date: { gte: startDate, lte: endDate } }
      }).catch(() => [])
    ]);

    const holidayMap = new Map<string, any>();
    holidays.forEach((h: any) => {
      const dateStr = `${new Date(h.date).getFullYear()}-${String(new Date(h.date).getMonth() + 1).padStart(2, '0')}-${String(new Date(h.date).getDate()).padStart(2, '0')}`;
      holidayMap.set(dateStr, h);
    });

    const daysInMonth = endDate.getDate();
    const calendar = [];
    const today = new Date();
    today.setHours(0,0,0,0);

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const day = new Date(year, month, d);
      const dayOfWeek = day.getDay();
      
      const filledUsers = new Set(entries.filter(e => {
        const d_obj = new Date(e.date);
        const eDateStr = `${d_obj.getFullYear()}-${String(d_obj.getMonth() + 1).padStart(2, '0')}-${String(d_obj.getDate()).padStart(2, '0')}`;
        return eDateStr === dateStr && e.workStatus !== 'ABSENT';
      }).map(e => e.userId));
      
      let status = "active";
      let holidayTitle = undefined;
      
      const holiday = holidayMap.get(dateStr);
      if (holiday) {
        status = "holiday";
        holidayTitle = holiday.title;
      } else {
        const isSun = dayOfWeek === 0;
        const saturdayNumber = dayOfWeek === 6 ? Math.ceil(d / 7) : 0;
        const isOffSat = saturdayNumber === 1 || saturdayNumber === 3;

        if (isSun || isOffSat) status = "weekend";
        else if (day > today) status = "future";
      }

      calendar.push({
        date: dateStr,
        dayOfWeek,
        filled: filledUsers.size,
        missed: totalMembers - filledUsers.size,
        total: totalMembers,
        status,
        holidayTitle
      });
    }

    return NextResponse.json({ calendar });
  } catch (error) {
    console.error("[CALENDAR_OVERVIEW_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
