import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return new NextResponse("Unauthorized", { status: 401 });

    const { searchParams } = new URL(req.url);
    const query = searchParams.get("search") || "";

    const users = await prisma.user.findMany({
      where: {
        approvalStatus: "APPROVED",
        OR: query ? [
          { name: { contains: query } },
          { employeeId: { contains: query } },
          { email: { contains: query } }
        ] : undefined
      },
      select: {
        id: true,
        name: true,
        employeeId: true,
        image: true,
        department: true,
      },
      orderBy: { name: 'asc' },
      take: query ? 5 : undefined
    });

    return NextResponse.json(users);
  } catch (error) {
    console.error("[USERS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
