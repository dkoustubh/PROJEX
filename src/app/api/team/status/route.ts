import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return new NextResponse("Unauthorized", { status: 401 });
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return new NextResponse("User not found", { status: 404 });
    
    const { searchParams } = new URL(req.url);
    const targetDept = searchParams.get("dept");

    // Get team members - Include HODs so department heads can see everyone in their unit
    const allUsers = await prisma.user.findMany({
      where: { 
        approvalStatus: "APPROVED",
        // Admin sees everyone, HOD sees everyone in their dept
        role: { in: ["USER", "HOD"] }
      },
      select: { id: true, name: true, employeeId: true, department: true, role: true }
    });

    let effectiveDept = targetDept || user.department;

    const teamMembers = (allUsers as any[]).filter(u => {
      if (user.role === "ADMIN") {
        return targetDept ? u.department === targetDept : true;
      }
      return u.department === effectiveDept;
    });

    // Today's date boundaries
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get today's tracker entries
    const todayEntries = await prisma.dailyTracker.findMany({
      where: {
        date: { gte: today, lt: tomorrow }
      },
      select: { userId: true, projectCode: true, hours: true }
    });

    const trackerMap = new Map<string, { projectCode: string; hours: number }[]>();
    todayEntries.forEach((entry) => {
      if (!trackerMap.has(entry.userId)) trackerMap.set(entry.userId, []);
      trackerMap.get(entry.userId)!.push({ projectCode: entry.projectCode, hours: entry.hours });
    });

    // Current hour for EOD check (18:00)
    const currentHour = new Date().getHours();

    const teamStatus = teamMembers.map((member) => {
      const entries = trackerMap.get(member.id) || [];
      const hasFilled = entries.length > 0;

      let status: "green" | "yellow" | "red";
      if (hasFilled) {
        status = "green";
      } else if (currentHour >= 18) {
        status = "red"; // Past EOD and not filled
      } else {
        status = "yellow"; // Pending
      }

      return {
        ...member,
        trackerStatus: status,
        todayEntries: entries,
        totalHoursToday: entries.reduce((sum, e) => sum + e.hours, 0),
      };
    });

    return NextResponse.json(teamStatus);
  } catch (error) {
    console.error("[TEAM_STATUS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
