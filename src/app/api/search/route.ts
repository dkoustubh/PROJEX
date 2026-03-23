import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/route";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return new NextResponse("Unauthorized", { status: 401 });

  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q");

  if (!query || query.length < 2) return NextResponse.json([]);

  try {
    const results: any[] = [];

    // Search Projects
    const projects = await prisma.project.findMany({
      where: {
        OR: [
          { name: { contains: query } },
          { description: { contains: query } }
        ]
      },
      take: 5
    });
    projects.forEach(p => results.push({
      id: p.id,
      type: 'project',
      title: p.name,
      subtitle: 'Project Workspace',
      url: `/dashboard?projectId=${p.id}`
    }));

    // Search Users — include status, lastSeen, lastActivity
    const users = await prisma.user.findMany({
      where: {
        OR: [
          { name: { contains: query } },
          { employeeId: { contains: query } },
          { department: { contains: query } }
        ],
        approvalStatus: 'APPROVED'
      },
      select: {
        id: true,
        name: true,
        employeeId: true,
        department: true,
        status: true,
        lastSeen: true,
        lastActivity: true,
      },
      take: 8
    });
    users.forEach(u => {
      // Calculate activity status
      const now = Date.now();
      const lastActiveMs = new Date(u.lastActivity || u.lastSeen).getTime();
      const diffMins = Math.round((now - lastActiveMs) / 60000);
      let activityLabel = '';
      if (diffMins < 2) activityLabel = 'Just now';
      else if (diffMins < 60) activityLabel = `${diffMins} min ago`;
      else if (diffMins < 1440) activityLabel = `${Math.round(diffMins / 60)}h ago`;
      else activityLabel = `${Math.round(diffMins / 1440)}d ago`;

      // Determine status
      let statusColor = '#ef4444'; // offline - red
      if (u.status === 'ONLINE') statusColor = '#22c55e'; // green
      else if (u.status === 'IDLE' || diffMins < 15) statusColor = '#eab308'; // yellow

      results.push({
        id: u.id,
        type: 'user',
        title: u.name || 'Unknown User',
        subtitle: `${u.employeeId} • ${u.department}`,
        url: `/team?userId=${u.id}`,
        status: u.status,
        statusColor,
        activityLabel,
        dmUrl: `/chat?userId=${u.id}`,
      });
    });

    // Search Tasks
    const tasks = await prisma.task.findMany({
      where: {
        OR: [
          { title: { contains: query } },
          { tags: { contains: query } }
        ]
      },
      include: {
        project: true
      },
      take: 5
    });
    tasks.forEach(t => results.push({
      id: t.id,
      type: 'task',
      title: t.title,
      subtitle: `Task in ${t.project?.name || 'Unknown Project'}`,
      url: `/dashboard?projectId=${t.projectId}&taskId=${t.id}`
    }));

    return NextResponse.json(results);
  } catch (error) {
    console.error("[SEARCH_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
