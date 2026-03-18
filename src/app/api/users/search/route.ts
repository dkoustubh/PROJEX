import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return new NextResponse("Unauthorized", { status: 401 });

    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") || "";

    if (q.length < 1) return NextResponse.json([]);

    const users = await prisma.user.findMany({
      where: {
        approvalStatus: "APPROVED",
        OR: [
          { name: { contains: q } },
          { employeeId: { contains: q } },
          { employeeId: { contains: q.startsWith("E") ? q : `E${q}` } }
        ]
      },
      select: {
        id: true,
        name: true,
        employeeId: true,
        department: true,
        image: true
      },
      take: 10
    });

    return NextResponse.json(users);
  } catch (error) {
    console.error("[USER_SEARCH_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
