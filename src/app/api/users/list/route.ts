import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return new NextResponse("Unauthorized", { status: 401 });

  try {
    const currentUser = await prisma.user.findFirst({ 
      where: { 
        OR: [
          { id: session.user.id },
          { email: session.user.email ?? undefined }
        ]
      }
    });

    if (!currentUser) return new NextResponse("User not found", { status: 404 });

    const allUsers = await prisma.user.findMany({
      where: { approvalStatus: "APPROVED" },
      select: {
        id: true,
        name: true,
        employeeId: true,
        department: true,
        status: true,
        lastSeen: true,
        role: true,
        ipAddress: true,
        macAddress: true,
      },
      orderBy: { name: 'asc' }
    });

    const users = (allUsers as any[]).filter(u => {
      // Admin sees everyone
      if (currentUser.role === "ADMIN") return true;
      // Others see their own department
      return u.department === currentUser.department;
    });

    return NextResponse.json(users);
  } catch (error) {
    console.error("[USERS_LIST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
