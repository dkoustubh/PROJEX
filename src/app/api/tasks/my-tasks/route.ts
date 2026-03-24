import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  try {
    const tasks = await prisma.task.findMany({
      where: {
        OR: [
          { assignees: { some: { id: session.user.id } } },
          { leadId: session.user.id }
        ]
      },
      include: {
        author: { select: { name: true, image: true, email: true } },
        lead: { select: { id: true, name: true, image: true, email: true } },
        assignees: { select: { id: true, name: true, image: true, email: true } },
        comments: {
          include: { author: { select: { id: true, name: true, image: true, email: true } } },
          orderBy: { createdAt: "asc" }
        }
      },
      orderBy: { updatedAt: 'desc' }
    });

    return NextResponse.json(tasks);
  } catch (error) {
    console.error("[MY_TASKS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
