import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "HOD")) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const where: any = { approvalStatus: "PENDING" };
    
    // If HOD, only see pending users from their department
    if (session.user.role === "HOD") {
      where.department = session.user.department;
    }

    const pendingUsers = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        employeeId: true,
        department: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(pendingUsers);
  } catch (error: any) {
    return new NextResponse(error.message, { status: 500 });
  }
}
