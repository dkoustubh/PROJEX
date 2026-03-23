import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/prisma";

/* Default permission blueprint — all off by default */
/* Default permission blueprint (Baseline for USER role) */
const DEFAULT_PERMISSIONS = {
  navbar: {
    cron: false,
    reminderSummary: false,
    diagnostics: false,
    globalSearch: true,
  },
  sidebar: {
    dailyTracker: true,
    teamDashboard: false,
    masterArchive: false,
    manageProjects: false,
    deptAnalytics: false,
    approvals: false,
    userStats: false,
    accessMatrix: false,
    createNewProject: false,
    myTasks: true,
    teamChat: true,
    masterArchiveSidebar: false,
  },
  tracker: {
    sendReminders: false,
    exportReports: false,
    adminEdit: false,
  },
  tasks: {
    assignTasks: false,
    editTasks: false,
    deleteTasks: false,
  },
};

// GET — fetch all access matrices for the department (HOD) or all (ADMIN)
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || (session.user.role !== "ADMIN" && session.user.role !== "HOD")) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const deptParam = searchParams.get("dept"); // null if not present, "" if empty

    // Get all users in the department
    const where: any = { approvalStatus: "APPROVED" };
    if (session.user.role === "HOD") {
      // HODs always see their own department
      where.department = (session.user as any).department;
    } else if (deptParam) {
      // Admin with a specific department filter
      where.department = deptParam;
    }
    // Admin with no dept filter (All Departments) → no department where clause

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        employeeId: true,
        role: true,
        department: true,
      },
      orderBy: { name: "asc" },
    });

    // Fetch access matrices for these users
    const userIds = users.map((u) => u.id);
    const matrices = await (prisma as any).accessMatrix.findMany({
      where: { userId: { in: userIds } },
    });

    const matrixMap: Record<string, any> = {};
    matrices.forEach((m: any) => {
      try {
        matrixMap[m.userId] = JSON.parse(m.permissions);
      } catch {
        matrixMap[m.userId] = DEFAULT_PERMISSIONS;
      }
    });

    // Merge users with their access matrix
    const result = users.map((u) => {
      const storedPerms = matrixMap[u.id] || {};
      
      // Deep merge with DEFAULT_PERMISSIONS to ensure new keys are present
      const mergedPerms: any = JSON.parse(JSON.stringify(DEFAULT_PERMISSIONS));
      
      Object.keys(storedPerms).forEach(cat => {
        if (mergedPerms[cat]) {
          Object.keys(storedPerms[cat]).forEach(key => {
            mergedPerms[cat][key] = storedPerms[cat][key];
          });
        }
      });

      return {
        ...u,
        permissions: mergedPerms,
      };
    });

    return NextResponse.json({ users: result, defaults: DEFAULT_PERMISSIONS });
  } catch (error) {
    console.error("[ACCESS_MATRIX_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// POST — save/update access matrix for a specific user
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || (session.user.role !== "ADMIN" && session.user.role !== "HOD")) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { userId, permissions } = await req.json();

    if (!userId || !permissions) {
      return new NextResponse("userId and permissions are required", { status: 400 });
    }

    // HODs can only modify users in their department
    if (session.user.role === "HOD") {
      const target = await prisma.user.findUnique({
        where: { id: userId },
        select: { department: true },
      });
      if (target?.department !== session.user.department) {
        return new NextResponse("Cannot modify users outside your department", { status: 403 });
      }
    }

    const matrix = await (prisma as any).accessMatrix.upsert({
      where: { userId },
      update: {
        permissions: JSON.stringify(permissions),
        grantedBy: session.user.id,
      },
      create: {
        userId,
        permissions: JSON.stringify(permissions),
        grantedBy: session.user.id,
      },
    });

    return NextResponse.json({ success: true, matrix });
  } catch (error) {
    console.error("[ACCESS_MATRIX_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
