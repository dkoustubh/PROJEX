import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import bcrypt from "bcrypt";

// GET - List all users (Admin: all, HOD: dept only)
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return new NextResponse("Unauthorized", { status: 401 });

    // Use ID if available, otherwise email
    const me = await prisma.user.findFirst({ 
      where: { 
        OR: [
          { id: session.user.id },
          { email: session.user.email ?? undefined }
        ]
      }
    });

    if (!me || (me.role !== "ADMIN" && me.role !== "HOD")) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const where = me.role === "ADMIN" ? {} : { department: me.department ?? undefined };

    const users = await (prisma.user as any).findMany({
      where,
      select: {
        id: true, name: true, email: true, employeeId: true, role: true,
        department: true, approvalStatus: true, status: true, lastSeen: true,
        createdAt: true, ipAddress: true, macAddress: true,
      },
    });

    // Custom sort: ONLINE > IDLE > OFFLINE > PENDING APPROVAL
    const sortedUsers = users.sort((a: any, b: any) => {
      if (a.approvalStatus === "PENDING" && b.approvalStatus !== "PENDING") return 1;
      if (a.approvalStatus !== "PENDING" && b.approvalStatus === "PENDING") return -1;
      
      const statusOrder: Record<string, number> = { "ONLINE": 0, "IDLE": 1, "OFFLINE": 2 };
      const aOrder = statusOrder[a.status] ?? 3;
      const bOrder = statusOrder[b.status] ?? 3;
      
      if (aOrder !== bOrder) return aOrder - bOrder;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return NextResponse.json(sortedUsers);
  } catch (e) {
    console.error("[USERS_GET]", e);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// PATCH - Update user (approve/decline/change role/update password)
export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return new NextResponse("Unauthorized", { status: 401 });

    const me = await prisma.user.findFirst({ 
      where: { 
        OR: [
          { id: session.user.id },
          { email: session.user.email ?? undefined }
        ]
      }
    });

    if (!me || (me.role !== "ADMIN" && me.role !== "HOD")) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const body = await req.json();
    const { userId, approvalStatus, role, newPassword } = body;

    // HOD can only manage their own dept
    if (me.role === "HOD") {
      const target = await prisma.user.findUnique({ where: { id: userId } });
      if (target?.department !== me.department) return new NextResponse("Forbidden", { status: 403 });
    }

    const updateData: Record<string, unknown> = {};
    if (approvalStatus) updateData.approvalStatus = approvalStatus;
    if (role && me.role === "ADMIN") updateData.role = role;
    if (newPassword) {
      updateData.password = await bcrypt.hash(newPassword, 10);
    }

    const updated = await (prisma.user as any).update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true, name: true, email: true, employeeId: true, role: true,
        department: true, approvalStatus: true, status: true, lastSeen: true,
        createdAt: true, ipAddress: true, macAddress: true,
      },
    });

    return NextResponse.json(updated);
  } catch (e) {
    console.error("[USERS_PATCH]", e);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// DELETE - Remove user
export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return new NextResponse("Unauthorized", { status: 401 });

    const me = await prisma.user.findFirst({ 
      where: { 
        OR: [
          { id: session.user.id },
          { email: session.user.email ?? undefined }
        ]
      }
    });

    if (!me || (me.role !== "ADMIN" && me.role !== "HOD")) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    if (!userId) return new NextResponse("userId required", { status: 400 });

    // Prevent deleting self
    if (userId === me.id) return new NextResponse("Cannot delete yourself", { status: 400 });

    await prisma.user.delete({ where: { id: userId } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[USERS_DELETE]", e);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// POST - Create user (Manual or Bulk)
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return new NextResponse("Unauthorized", { status: 401 });

    const me = await prisma.user.findFirst({ 
      where: { 
        OR: [
          { id: session.user.id },
          { email: session.user.email ?? undefined }
        ]
      }
    });

    if (!me || me.role !== "ADMIN") {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const body = await req.json();
    
    // Check if it's bulk (array) or single (object)
    if (Array.isArray(body)) {
      const results = [];
      const defaultPassword = await bcrypt.hash("Projex123!", 10);
      
      for (const userData of body) {
        const { employeeId, name, department, email } = userData;
        if (!employeeId || !name) continue;

        try {
          const user = await prisma.user.create({
            data: {
              employeeId: employeeId.toString().toUpperCase().trim(),
              name,
              department,
              email: email || `${employeeId}@projex.local`,
              password: defaultPassword,
              approvalStatus: "APPROVED",
              role: "USER"
            }
          });
          results.push(user);
        } catch (err) {
          console.error(`Failed to create user ${employeeId}`, err);
        }
      }
      return NextResponse.json({ success: true, count: results.length });
    } else {
      const { employeeId, name, department, role, email, password } = body;
      if (!employeeId || !name) return new NextResponse("Missing fields", { status: 400 });

      const hashedPassword = await bcrypt.hash(password || "Projex123!", 10);
      
      const user = await prisma.user.create({
        data: {
          employeeId: employeeId.toString().toUpperCase().trim(),
          name,
          department,
          role: role || "USER",
          email: email || `${employeeId}@projex.local`,
          password: hashedPassword,
          approvalStatus: "APPROVED"
        }
      });
      return NextResponse.json(user);
    }
  } catch (e) {
    console.error("[USERS_POST]", e);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
