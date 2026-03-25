import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { searchParams } = new URL(req.url);
    const requestedUserId = searchParams.get("userId");
    const month = parseInt(searchParams.get("month") || String(new Date().getMonth()));
    const year = parseInt(searchParams.get("year") || String(new Date().getFullYear()));

    // Rule: User can see their own data. Admin/HOD can see anyone.
    const isAdminOrHOD = session.user.role === "ADMIN" || session.user.role === "HOD";
    const targetUserId = requestedUserId || session.user.id;

    if (!isAdminOrHOD && targetUserId !== session.user.id) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const startDate = new Date(year, month, 1);
    const endDate = new Date(year, month + 1, 0, 23, 59, 59);

    const [entries, holidays] = await Promise.all([
      (prisma as any).dailyTracker.findMany({
        where: {
          userId: targetUserId,
          date: { gte: startDate, lte: endDate }
        },
        select: { date: true, userId: true, workStatus: true, leaveType: true }
      }),
      (prisma as any).holiday.findMany({
        where: {
          date: { gte: startDate, lte: endDate }
        }
      }).catch(() => [])
    ]);

    // Build a Set of dates where tracker was filled per user
    const filledDates = new Map<string, { filled: boolean, workStatus: string, leaveType?: string }>();
    entries.forEach((e: any) => {
      const dateStr = `${new Date(e.date).getFullYear()}-${String(new Date(e.date).getMonth() + 1).padStart(2, '0')}-${String(new Date(e.date).getDate()).padStart(2, '0')}`;
      filledDates.set(dateStr, { filled: true, workStatus: e.workStatus, leaveType: e.leaveType });
    });

    const holidayMap = new Map<string, any>();
    holidays.forEach((h: any) => {
      const dateStr = `${new Date(h.date).getFullYear()}-${String(new Date(h.date).getMonth() + 1).padStart(2, '0')}-${String(new Date(h.date).getDate()).padStart(2, '0')}`;
      holidayMap.set(dateStr, h);
    });

    // Generate calendar days
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const daysInMonth = endDate.getDate();
    const calendar: { date: string; dayOfWeek: number; status: string; holidayTitle?: string; leaveType?: string }[] = [];

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const day = new Date(year, month, d);
      const dayOfWeek = day.getDay();

      // Check for holiday entries first
      const holiday = holidayMap.get(dateStr);
      if (holiday) {
        calendar.push({ date: dateStr, dayOfWeek, status: "holiday", holidayTitle: holiday.title });
        continue;
      }

      // Weekly Off Rule: Sunday + 1st & 3rd Saturday
      const isSun = dayOfWeek === 0;
      const saturdayNumber = dayOfWeek === 6 ? Math.ceil(d / 7) : 0;
      const isOffSat = saturdayNumber === 1 || saturdayNumber === 3;
      
      if (isSun || isOffSat) {
        calendar.push({ date: dateStr, dayOfWeek, status: "weekend" });
        continue;
      }

      // Future dates
      if (day > today) {
        calendar.push({ date: dateStr, dayOfWeek, status: "future" });
        continue;
      }

      const info = filledDates.get(dateStr);
      if (info?.workStatus === 'ABSENT' || (info?.filled && info?.workStatus === 'LEAVE')) {
         calendar.push({ date: dateStr, dayOfWeek, status: info.workStatus === 'ABSENT' ? 'absent_marked' : 'leave_marked', leaveType: info.leaveType });
      } else if (info?.filled) {
         calendar.push({ date: dateStr, dayOfWeek, status: "present", leaveType: info.leaveType });
      } else {
         calendar.push({ date: dateStr, dayOfWeek, status: "absent" });
      }
    }

    return NextResponse.json({ month, year, calendar });
  } catch (error) {
    console.error("[ATTENDANCE_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
