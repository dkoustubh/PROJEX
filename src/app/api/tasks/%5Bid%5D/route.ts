import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: taskId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return new NextResponse("Unauthorized", { status: 401 });

    const me = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!me) return new NextResponse("User not found", { status: 404 });

    const body = await req.json();
    const { status, title, description, tags, assigneeIds, deadline, leadId } = body;

    const oldTask = await prisma.task.findUnique({
      where: { id: taskId },
      include: { assignees: true }
    });

    if (!oldTask) return new NextResponse("Task not found", { status: 404 });

    const updateData: any = {};
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (status !== undefined) updateData.status = status;
    if (tags !== undefined) updateData.tags = tags;
    if (leadId !== undefined) updateData.leadId = leadId;
    if (deadline !== undefined) updateData.deadline = deadline ? new Date(deadline) : null;

    if (assigneeIds) {
      updateData.assignees = {
        set: assigneeIds.map((id: string) => ({ id }))
      };
    }

    const task = await prisma.task.update({
      where: { id: taskId },
      data: updateData,
      include: {
        author: { select: { id: true, name: true, image: true, email: true } },
        lead: { select: { id: true, name: true, image: true, email: true } },
        assignees: { select: { id: true, name: true, image: true, email: true } },
        comments: {
          include: { author: { select: { id: true, name: true, image: true, email: true } } },
          orderBy: { createdAt: "asc" }
        }
      }
    });

    // Logging
    const logEntries = [];
    if (status && status !== oldTask.status) {
      logEntries.push({
        userId: me.id,
        action: "STATUS_CHANGED",
        details: `Moved from ${oldTask.status} to ${status}`
      });

      if (status === "UNDER_REVIEW") {
        const recipients = new Set<string>();
        const hods = await prisma.user.findMany({ where: { role: "HOD", department: me.department || "" } });
        const admins = await prisma.user.findMany({ where: { role: "ADMIN" } });
        hods.forEach(h => recipients.add(h.id));
        admins.forEach(a => recipients.add(a.id));
        if (task.leadId) recipients.add(task.leadId);
        recipients.delete(me.id);

        if (recipients.size > 0) {
          await prisma.notification.createMany({
            data: Array.from(recipients).map(rid => ({
              userId: rid,
              type: "REVIEW_REQUESTED",
              message: `${me.name} submitted task for review: ${task.title}`,
              link: `/dashboard`
            }))
          });
        }
      }
    }

    if (assigneeIds) {
      const oldIds = oldTask.assignees.map(a => a.id);
      const added = assigneeIds.filter((id: string) => !oldIds.includes(id));
      if (added.length > 0) {
        logEntries.push({ userId: me.id, action: "ASSIGNEES_ADDED", details: `Added ${added.length} user(s)` });
        const toNotify = added.filter((id: string) => id !== me.id);
        if (toNotify.length > 0) {
          await prisma.notification.createMany({
            data: toNotify.map((id: string) => ({
              userId: id,
              type: "TASK_ASSIGNED",
              message: `You have been assigned to task: ${task.title}`,
              link: `/dashboard?filter=my-tasks`
            }))
          });
        }
      }
    }

    if (logEntries.length > 0) {
      await prisma.taskLog.createMany({
        data: logEntries.map(l => ({ ...l, taskId }))
      });
    }

    return NextResponse.json(task);
  } catch (error) {
    console.error("[TASK_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: taskId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return new NextResponse("Unauthorized", { status: 401 });

    const logs = await prisma.taskLog.findMany({
      where: { taskId },
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: "desc" }
    });
    return NextResponse.json(logs);
  } catch (error) {
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: taskId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return new NextResponse("Unauthorized", { status: 401 });
    await prisma.task.delete({ where: { id: taskId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return new NextResponse("Internal Error", { status: 500 });
  }
}
