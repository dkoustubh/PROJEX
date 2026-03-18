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

    // Search Users
    const users = await prisma.user.findMany({
      where: {
        OR: [
          { name: { contains: query } },
          { employeeId: { contains: query } },
          { department: { contains: query } }
        ],
        approvalStatus: 'APPROVED'
      },
      take: 5
    });
    users.forEach(u => results.push({
      id: u.id,
      type: 'user',
      title: u.name || 'Unknown User',
      subtitle: `${u.employeeId} • ${u.department}`,
      url: `/team?userId=${u.id}`
    }));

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
