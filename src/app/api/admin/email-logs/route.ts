import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const currentUser = await prisma.user.findUnique({ where: { email: session.user.email! } });
    if (!currentUser || (currentUser.role !== "ADMIN" && currentUser.role !== "HOD")) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const department = searchParams.get("department");
    const search = searchParams.get("search");

    const where: any = {};
    
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    if (department) where.department = department;
    
    if (search) {
      where.OR = [
        { toEmail: { contains: search } },
        { toUserName: { contains: search } },
        { subject: { contains: search } }
      ];
    }

    // HOD only sees logs from their department
    if (currentUser.role === "HOD") {
      where.department = currentUser.department;
    }

    const logs = await (prisma as any).emailLog.findMany({
      where,
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json(logs);
  } catch (error) {
    console.error("[EMAIL_LOGS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
