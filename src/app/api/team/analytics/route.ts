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
    let targetDept = searchParams.get("dept") || user.department;

    if (!targetDept) return NextResponse.json({
        workPerUser: [],
        projectStats: [],
        taskStats: { completed: 0, pending: 0, total: 0 },
        submissionTrends: [],
        productivity: { completionRate: 0, totalHours: 0, activeMembers: 0, totalMembers: 0 }
    });
    
    // Normalize dash: Replace hyphen with en-dash to match DB requirement
    targetDept = targetDept.replace(" - ", " – ");

    // 1. Work completed per user (Total hours in last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const allUsers = await prisma.user.findMany({
      where: { approvalStatus: "APPROVED", role: "USER" }
    });
    const usersInDept = (allUsers as any[]).filter(u => u.department === targetDept);

    if (usersInDept.length === 0) {
        return NextResponse.json({
            workPerUser: [],
            projectStats: [],
            taskStats: { completed: 0, pending: 0, total: 0 },
            submissionTrends: [],
            productivity: { completionRate: 0, totalHours: 0, activeMembers: 0, totalMembers: 0 }
        });
    }

    const userHours = await prisma.dailyTracker.groupBy({
      by: ['userId'],
      where: {
        userId: { in: usersInDept.map(u => u.id) },
        date: { gte: thirtyDaysAgo }
      },
      _sum: { hours: true }
    });

    const workPerUser = usersInDept.map(u => ({
      name: u.name,
      hours: userHours.find(h => h.userId === u.id)?._sum?.hours || 0
    })).sort((a, b) => b.hours - a.hours);

    // 2. Projects users are working on
    const projectStats = await prisma.dailyTracker.groupBy({
      by: ['projectCode'],
      where: {
        userId: { in: usersInDept.map(u => u.id) },
        date: { gte: thirtyDaysAgo }
      },
      _count: { userId: true }
    });

    // 3. Task completion statistics
    const allTasksRaw = await prisma.task.findMany();
    const tasks = (allTasksRaw as any[]).filter(t => t.department === targetDept);

    const completedTasks = tasks.filter(t => t.status === "Completed").length;
    const totalTasks = tasks.length;

    // 4. Tracker submission trends (Last 7 days)
    const last7Days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      return d;
    }).reverse();

    const submissionTrends = await Promise.all(last7Days.map(async (date) => {
      const tomorrow = new Date(date);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      const count = await prisma.dailyTracker.count({
        where: {
          userId: { in: usersInDept.map(u => u.id) },
          date: { gte: date, lt: tomorrow }
        }
      });
      
      return {
        date: date.toLocaleDateString('en-US', { weekday: 'short' }),
        count
      };
    }));

    // 5. Overall productivity stats
    const productivity = {
      completionRate: totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0,
      totalHours: workPerUser.reduce((sum, u) => sum + u.hours, 0),
      activeMembers: workPerUser.filter(u => u.hours > 0).length,
      totalMembers: usersInDept.length
    };

    return NextResponse.json({
      workPerUser,
      projectStats: projectStats.map(ps => ({
          name: ps.projectCode,
          value: ps._count.userId
      })),
      taskStats: {
        completed: completedTasks,
        pending: totalTasks - completedTasks,
        total: totalTasks
      },
      submissionTrends,
      productivity
    });

  } catch (error) {
    console.error("[TEAM_ANALYTICS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
