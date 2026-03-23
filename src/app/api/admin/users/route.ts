import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

// GET: List pending users (for Admin/HOD)
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const currentUser = await prisma.user.findUnique({ where: { email: session.user.email! } });
    if (!currentUser) return new NextResponse("User not found", { status: 404 });

    if (currentUser.role !== "ADMIN" && currentUser.role !== "HOD") {
      return new NextResponse("Forbidden", { status: 403 });
    }

    let users;
    if (currentUser.role === "ADMIN") {
      users = await prisma.user.findMany({
        where: { approvalStatus: "PENDING" },
        select: { id: true, name: true, employeeId: true, department: true, approvalStatus: true, createdAt: true },
        orderBy: { createdAt: "desc" }
      });
    } else {
      // HOD only sees their department
      users = await prisma.user.findMany({
        where: { approvalStatus: "PENDING", department: currentUser.department! },
        select: { id: true, name: true, employeeId: true, department: true, approvalStatus: true, createdAt: true },
        orderBy: { createdAt: "desc" }
      });
    }

    return NextResponse.json(users);
  } catch (error) {
    console.error("[ADMIN_USERS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// PATCH: Approve or decline a user
export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const currentUser = await prisma.user.findUnique({ where: { email: session.user.email! } });
    if (!currentUser) return new NextResponse("User not found", { status: 404 });

    if (currentUser.role !== "ADMIN" && currentUser.role !== "HOD") {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const { userId, action } = await req.json();

    if (!userId || !["APPROVED", "DECLINED"].includes(action)) {
      return new NextResponse("Valid userId and action (APPROVED/DECLINED) required", { status: 400 });
    }

    const targetUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!targetUser) return new NextResponse("Target user not found", { status: 404 });

    // HOD can only approve users from their department
    if (currentUser.role === "HOD") {
      if (targetUser.department !== currentUser.department) {
        return new NextResponse("You can only manage users from your department", { status: 403 });
      }
    }

    // ON APPROVAL: Create NAS Root Folder
    if (action === "APPROVED") {
        try {
            const fs = require('fs');
            const path = require('path');
            const BASE_NAS_PATH = process.env.NAS_PATH || "/Volumes/Tracker Master Report";
            const deptFolder = (targetUser.department || 'General').replace(/\//g, '-');
            const safeName = (targetUser.name || 'Unknown').replace(/\s+/g, '_');
            const employeeFolder = `${targetUser.employeeId}_${safeName}`;
            const userPath = path.join(BASE_NAS_PATH, deptFolder, employeeFolder);
            
            if (!fs.existsSync(userPath)) {
                fs.mkdirSync(userPath, { recursive: true });
                console.log(`[NAS] Approved: Initialized folder for ${targetUser.name}: ${userPath}`);
            }
        } catch (e) {
            console.error("[NAS_CREATION_ON_APPROVAL_ERROR]", e);
        }
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { approvalStatus: action },
      select: { id: true, name: true, employeeId: true, department: true, approvalStatus: true }
    });

    // Notify the user about the decision
    try {
        await prisma.notification.create({
            data: {
                userId: userId,
                type: "APPROVAL_UPDATE",
                message: action === "APPROVED" 
                    ? "🎉 Welcome to Projex! Your account has been approved. You can now log your activities."
                    : "⚠️ Account status: Your registration request has been denied. Please contact your HOD for more info.",
                link: "/"
            }
        });
    } catch (e) {
        console.error("[NOTIFY_USER_APPROVAL_ERROR]", e);
    }

    return NextResponse.json(updatedUser);
  } catch (error) {
    console.error("[ADMIN_USERS_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// PUT: Update user credentials/details
export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const currentUser = await prisma.user.findUnique({ where: { email: session.user.email! } });
    if (!currentUser || (currentUser.role !== "ADMIN" && currentUser.role !== "HOD")) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const { userId, name, employeeId, role, department } = await req.json();

    if (!userId) return new NextResponse("userId is required", { status: 400 });

    const targetUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!targetUser) return new NextResponse("Target user not found", { status: 404 });

    // HOD validation
    if (currentUser.role === "HOD" && targetUser.department !== currentUser.department) {
      return new NextResponse("Forbidden: Target user not in your department", { status: 403 });
    }

    const updated = await (prisma as any).user.update({
      where: { id: userId },
      data: { name, employeeId, role, department }
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("[ADMIN_USERS_PUT]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// DELETE: Remove a user
export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const currentUser = await prisma.user.findUnique({ where: { email: session.user.email! } });
    if (!currentUser || (currentUser.role !== "ADMIN" && currentUser.role !== "HOD")) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) return new NextResponse("userId is required", { status: 400 });

    const targetUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!targetUser) return new NextResponse("Target user not found", { status: 404 });

    // HOD validation
    if (currentUser.role === "HOD" && targetUser.department !== currentUser.department) {
      return new NextResponse("Forbidden: Target user not in your department", { status: 403 });
    }

    // Delete linked records first to prevent foreign key errors (if any)
    // For now we just delete the user, as we don't have constraints defined that block direct user deletion
    // but in a production app, you'd cascade or handle this.
    await prisma.user.delete({ where: { id: userId } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[ADMIN_USERS_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
