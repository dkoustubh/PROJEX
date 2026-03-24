import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: taskId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { content } = await req.json();
    if (!content) return new NextResponse("Content required", { status: 400 });

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return new NextResponse("User not found", { status: 404 });

    const comment = await prisma.taskComment.create({
      data: {
        content,
        taskId,
        authorId: user.id
      },
      include: {
        author: { select: { name: true, image: true, email: true } },
        task: { select: { title: true } }
      }
    });

    // Mention Detection & Notification Logic
    const { sendRealtimeNotification } = await import("@/lib/notifications");
    
    // 1. Notify HOD of the department (Keep in loop)
    const task = await prisma.task.findUnique({
        where: { id: taskId },
        select: { department: true }
    });
    const hod = await prisma.user.findFirst({
        where: { department: task?.department || user.department!, role: "HOD", approvalStatus: "APPROVED" },
        select: { id: true }
    });
    if (hod && hod.id !== user.id) {
        await prisma.notification.create({
            data: {
                userId: hod.id,
                type: "TASK_ASSIGNED",
                message: `${user.name} commented on "${comment.task.title}" (HOD Loop)`,
                link: `/dashboard?filter=my-tasks`
            }
        });
        await sendRealtimeNotification(hod.id, {
            type: "TASK_ASSIGNED",
            message: `${user.name} commented on "${comment.task.title}" (HOD Loop)`,
            link: `/dashboard?filter=my-tasks`
        });
    }

    // 2. Notify Mentions
    const mentions = content.match(/@\[?([^\]]+)\]?/g);
    if (mentions) {
        const mentionedNames = mentions.map((m: string) => m.startsWith('@[') ? m.substring(2, m.length - 1) : m.substring(1));
        const mentionedUsers = await prisma.user.findMany({
            where: {
                name: { in: mentionedNames },
                approvalStatus: "APPROVED"
            },
            select: { id: true, name: true }
        });

        if (mentionedUsers.length > 0) {
            const mentionedIds = mentionedUsers.filter(u => u.id !== user.id).map(u => u.id);
            if (mentionedIds.length > 0) {
                await prisma.notification.createMany({
                    data: mentionedIds.map(uid => ({
                        userId: uid,
                        type: "ANNOUNCEMENT",
                        message: `${user.name} mentioned you in a comment on "${comment.task.title}"`,
                        link: `/dashboard?filter=my-tasks`
                    }))
                });
                await sendRealtimeNotification(mentionedIds, {
                    type: "ANNOUNCEMENT",
                    message: `${user.name} mentioned you in a comment on "${comment.task.title}"`,
                    link: `/dashboard?filter=my-tasks`
                });
            }
        }
    }

    return NextResponse.json(comment);
  } catch (error) {
    console.error("[TASK_COMMENT_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
