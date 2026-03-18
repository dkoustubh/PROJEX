import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ milestoneId: string }> }
) {
  try {
    const { milestoneId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { completed, label } = await req.json();

    const milestone = await prisma.taskMilestone.update({
      where: { id: milestoneId },
      data: {
        completed: completed !== undefined ? completed : undefined,
        label: label || undefined
      }
    });

    return NextResponse.json(milestone);
  } catch (error) {
    console.error("[TASK_MILESTONE_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ milestoneId: string }> }
) {
  try {
    const { milestoneId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    await prisma.taskMilestone.delete({
      where: { id: milestoneId }
    });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("[TASK_MILESTONE_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
