import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const isAdmin = session?.user?.role === "ADMIN";
    const isHOD = session?.user?.role === "HOD";

    if (!session?.user || (!isAdmin && !isHOD)) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const where: any = { approvalStatus: "APPROVED" };
    if (isHOD) where.department = session.user.department;

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        department: true,
        role: true,
        email: true
      },
      orderBy: { name: 'asc' }
    });

    // Group by department
    const departments: Record<string, any[]> = {};
    users.forEach(u => {
      const d = u.department || "Other";
      if (!departments[d]) departments[d] = [];
      departments[d].push(u);
    });

    // Sort departments: IT, Electrical, Mechanical, Purchase, then others
    const priority = ["IT", "Mechanical Design", "R&D", "Electrical Design", "Purchase"];
    const sortedDeptKeys = Object.keys(departments).sort((a, b) => {
      const ia = priority.indexOf(a);
      const ib = priority.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });

    const sortedOutput: Record<string, any[]> = {};
    sortedDeptKeys.forEach(k => {
      // Sort users: HOD first, then alphabetical
      const users = departments[k].sort((a, b) => {
        if (a.role === "HOD" && b.role !== "HOD") return -1;
        if (a.role !== "HOD" && b.role === "HOD") return 1;
        return a.name.localeCompare(b.name);
      });
      sortedOutput[k] = users;
    });

    return NextResponse.json(sortedOutput);
  } catch (error) {
    console.error("[ADMIN_NOTICE_USERS_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
