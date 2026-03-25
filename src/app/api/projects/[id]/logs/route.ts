import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return new NextResponse("Unauthorized", { status: 401 });

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { role: true }
    });

    if (!user || (user.role !== "ADMIN" && user.role !== "HOD")) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const logs = await prisma.taskLog.findMany({
      where: {
        task: {
          projectId
        }
      },
      include: {
        user: { select: { name: true, image: true } },
        task: { select: { title: true } }
      },
      orderBy: { createdAt: "desc" },
      take: 50
    });

    return NextResponse.json(logs);
  } catch (error) {
    console.error("[PROJECT_LOGS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
