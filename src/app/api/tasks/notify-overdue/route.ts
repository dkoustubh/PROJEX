import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { taskId } = await req.json();

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        assignees: true,
        project: { include: { owner: true } }
      }
    });

    if (!task) return new NextResponse("Not found", { status: 404 });
    if (task.overdueNotified) return NextResponse.json({ success: true }); // already notified

    // Mark as notified so we don't spam
    await prisma.task.update({
      where: { id: taskId },
      data: { overdueNotified: true }
    });

    // Notify assignee(s) + HODs
    // 1. Assignees
    const toNotify = new Set<string>();
    for (const u of task.assignees) toNotify.add(u.id);
    
    // 2. HODs (Let's fetch HODs of the assignees' departments or general admins)
    const hods = await prisma.user.findMany({
      where: { role: 'HOD' }
    });
    for (const h of hods) toNotify.add(h.id);

    // Create notifications
    const payload = Array.from(toNotify).map(userId => ({
      userId,
      type: "TASK_OVERDUE",
      message: `Task Missed Deadline: ${task.title} is overdue!`,
      link: `/tasks?projectId=${task.projectId}` // placeholder link
    }));

    if (payload.length > 0) {
      await prisma.notification.createMany({ data: payload });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("OVERDUE_NOTIFY", err);
    return new NextResponse("Error", { status: 500 });
  }
}
