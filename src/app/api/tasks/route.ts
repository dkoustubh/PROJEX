import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { getCachedData, setCachedData, invalidateCache, invalidateCachePattern } from "@/lib/redis";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");

    if (!projectId) {
      return new NextResponse("Project ID required", { status: 400 });
    }

    // Try to get from cache first
    const cacheKey = `tasks:${projectId}`;
    const cachedTasks = await getCachedData(cacheKey);
    
    if (cachedTasks) {
      return NextResponse.json(cachedTasks);
    }

    const tasks = await prisma.task.findMany({
      where: { projectId },
      include: {
        author: { select: { id: true, name: true, image: true, email: true } },
        lead: { select: { id: true, name: true, image: true, email: true } },
        assignees: { select: { id: true, name: true, image: true, email: true } },
        comments: {
          include: { author: { select: { id: true, name: true, image: true, email: true } } },
          orderBy: { createdAt: "asc" }
        },
        milestones: {
          orderBy: { createdAt: "asc" }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    // Save to cache for 5 minutes (300 seconds)
    await setCachedData(cacheKey, tasks, 300);

    return NextResponse.json(tasks);
  } catch (error) {
    console.error("[TASKS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { title, description, status, tags, projectId, assigneeIds, deadline, leadId } = body;

    if (!title || !projectId) {
      return new NextResponse("Missing title or project ID", { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!user) {
      return new NextResponse("User not found", { status: 404 });
    }

    const task = await prisma.task.create({
      data: {
        title,
        description,
        status: status || "Projects",
        tags,
        deadline: deadline ? new Date(deadline) : null,
        projectId,
        authorId: user.id,
        leadId: leadId || null,
        assignees: assigneeIds && assigneeIds.length > 0 ? {
          connect: assigneeIds.map((id: string) => ({ id }))
        } : undefined,
        logs: {
          create: {
            userId: user.id,
            action: "CREATED",
            details: `Task created in ${status || "Projects"}`
          }
        }
      },
      include: {
        author: { select: { id: true, name: true, image: true, email: true } },
        lead: { select: { id: true, name: true, image: true, email: true } },
        assignees: { select: { id: true, name: true, image: true, email: true } },
        comments: {
          include: { author: { select: { id: true, name: true, image: true, email: true } } },
          orderBy: { createdAt: "asc" }
        },
        milestones: {
          orderBy: { createdAt: "asc" }
        }
      }
    });

    // Invalidate tasks cache and dashboard caches
    await invalidateCache(`tasks:${projectId}`);
    await invalidateCachePattern('dashboard:*');

    // Notify assigned users AND lead
    const usersToNotify = new Set<string>();
    if (assigneeIds && assigneeIds.length > 0) {
      assigneeIds.forEach((id: string) => { if (id !== user.id) usersToNotify.add(id); });
    }
    if (leadId && leadId !== user.id) {
      usersToNotify.add(leadId);
    }

    if (usersToNotify.size > 0) {
      const notificationMsg = `${user.role === 'HOD' ? `HOD ${user.department}` : user.role === 'ADMIN' ? 'Admin' : ''} ${user.name} has assigned you a task: "${title}". ${deadline ? `Deadline: ${new Date(deadline).toLocaleDateString()}.` : ''}`;
      
      await prisma.notification.createMany({
        data: Array.from(usersToNotify).map((id: string) => ({
          userId: id,
          type: "TASK_ASSIGNED",
          message: notificationMsg,
          link: `/dashboard?taskId=${task.id}`
        }))
      });

      const { sendRealtimeNotification } = await import("@/lib/notifications");
      await sendRealtimeNotification(Array.from(usersToNotify), {
        type: "TASK_ASSIGNED",
        message: notificationMsg,
        link: `/dashboard?taskId=${task.id}`
      });
    }

    // Mention Detection Logic in Description
    if (description) {
      const mentions = description.match(/@\[?([^\]]+)\]?/g);
      if (mentions) {
        const mentionedNames = mentions.map((m: string) => m.startsWith('@[') ? m.substring(2, m.length - 1) : m.substring(1));
        const mentionedUsers = await prisma.user.findMany({
          where: { name: { in: mentionedNames }, approvalStatus: "APPROVED" }
        });

        if (mentionedUsers.length > 0) {
          await prisma.notification.createMany({
            data: mentionedUsers.map(u => ({
              userId: u.id,
              type: "ANNOUNCEMENT",
              message: `${session.user.name} mentioned you in task: ${title}`,
              link: `/dashboard?taskId=${task.id}`
            }))
          });
        }
      }
    }

    return NextResponse.json(task);
  } catch (error) {
    console.error("[TASKS_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
