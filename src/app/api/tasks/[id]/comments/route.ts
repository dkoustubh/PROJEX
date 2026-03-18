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

    // Mention Detection Logic
    const mentions = content.match(/@\[?([^\]]+)\]?/g);
    if (mentions) {
        const mentionedNames = mentions.map((m: string) => m.startsWith('@[') ? m.substring(2, m.length - 1) : m.substring(1));
        const mentionedUsers = await prisma.user.findMany({
            where: {
                name: { in: mentionedNames },
                approvalStatus: "APPROVED"
            }
        });

        if (mentionedUsers.length > 0) {
            await prisma.notification.createMany({
                data: mentionedUsers.map(u => ({
                    userId: u.id,
                    type: "ANNOUNCEMENT",
                    message: `${session.user.name} mentioned you in a comment on "${comment.task.title}"`,
                    link: `/dashboard?filter=my-tasks`
                }))
            });
        }
    }

    return NextResponse.json(comment);
  } catch (error) {
    console.error("[TASK_COMMENT_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
