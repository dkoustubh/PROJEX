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

    const { label } = await req.json();
    if (!label) return new NextResponse("Label required", { status: 400 });

    const milestone = await prisma.taskMilestone.create({
      data: {
        label,
        taskId,
        completed: false
      }
    });

    return NextResponse.json(milestone);
  } catch (error) {
    console.error("[TASK_MILESTONE_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
    // This is for updating a specific milestone, but we'll use a slightly different structure or another route if needed.
    // For now, let's keep it simple.
    return new NextResponse("Not Implemented", { status: 501 });
}
