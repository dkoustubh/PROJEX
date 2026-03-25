import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { invalidateCache, invalidateCachePattern } from "@/lib/redis";

export async function PATCH(
  req: NextRequest,
  { params }: any
) {
  try {
    const { id: taskId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { status, title, description, tags, assigneeIds, deadline, leadId } = body;

    const oldTask = await prisma.task.findUnique({
      where: { id: taskId },
      include: { assignees: true }
    });

    const task = await prisma.task.update({
      where: {
        id: taskId,
      },
      data: {
        title,
        description,
        status,
        tags,
        leadId,
        deadline: deadline !== undefined ? (deadline ? new Date(deadline) : null) : undefined,
        assignees: assigneeIds ? {
          set: assigneeIds.map((id: string) => ({ id })) // Reset and connect new
        } : undefined
      },
      include: {
        author: { select: { name: true, image: true, email: true } },
        lead: { select: { id: true, name: true, image: true, email: true } },
        assignees: { select: { id: true, name: true, image: true, email: true } },
        comments: {
          include: { author: { select: { name: true, image: true, email: true } } },
          orderBy: { createdAt: "asc" }
        },
        milestones: {
          orderBy: { createdAt: "asc" }
        }
      }
    });

    // Invalidate tasks cache and dashboard caches
    await invalidateCache(`tasks:${task.projectId}`);
    await invalidateCachePattern('dashboard:*');

    if (assigneeIds || leadId || (status && status !== oldTask?.status)) {
      const notifies = [];
      const allUserIds = new Set<string>();
      
      if (leadId) allUserIds.add(leadId);
      if (assigneeIds) assigneeIds.forEach((id: string) => allUserIds.add(id));
      else if (oldTask) oldTask.assignees.forEach(a => allUserIds.add(a.id));
      if (oldTask?.leadId) allUserIds.add(oldTask.leadId);

      if (status && status !== oldTask?.status) {
        const statusMap: any = {
           'TODO': 'To Do',
           'IN_PROGRESS': 'In Progress',
           'UNDER_REVIEW': 'Under Review',
           'PENDING': 'Pending',
           'COMPLETED': 'Completed'
        };
        const statusName = statusMap[status] || status;
        const oldStatusName = statusMap[oldTask?.status as string] || oldTask?.status;

        // Record Log
        await prisma.taskLog.create({
          data: {
            taskId,
            userId: session.user.id,
            action: "STATUS_CHANGE",
            details: `Moved from ${oldStatusName} to ${statusName}`
          }
        });

        allUserIds.forEach(uid => {
          notifies.push({ 
            userId: uid, 
            type: "MILESTONE", 
            message: `Task Milestone: "${task.title}" moved to ${statusName}!`, 
            link: `/dashboard?filter=list`,
            read: false 
          });
        });
      } else {
        // Just assignment notifications
        if (leadId && leadId !== oldTask?.leadId) {
          notifies.push({ 
            userId: leadId, 
            type: "REMINDER", 
            message: `You were assigned as Lead on task: ${task.title}`, 
            link: `/dashboard?filter=my-tasks`,
            read: false 
          });
        }
        if (assigneeIds) {
          const oldIds = oldTask?.assignees.map(a => a.id) || [];
          assigneeIds.forEach((uid: string) => {
            if (!oldIds.includes(uid)) {
              notifies.push({ 
                userId: uid, 
                type: "CODE_PUSHED", 
                message: `You were assigned to task: ${task.title}`, 
                link: `/dashboard?filter=my-tasks`,
                read: false 
              });
            }
          });
        }
      }

      if (notifies.length > 0) {
        await prisma.notification.createMany({ data: notifies });
      }
    }

    return NextResponse.json(task);
  } catch (error) {
    console.error("[TASK_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: any
) {
  try {
    const { id: taskId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Get task to know projectId before deleting
    const taskToDelete = await prisma.task.findUnique({
      where: { id: taskId },
      select: { projectId: true }
    });

    const task = await prisma.task.delete({
      where: {
        id: taskId,
      }
    });

    // Invalidate tasks cache and dashboard caches
    if (taskToDelete) {
      await invalidateCache(`tasks:${taskToDelete.projectId}`);
      await invalidateCachePattern('dashboard:*');
    }

    return NextResponse.json(task);
  } catch (error) {
    console.error("[TASK_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
