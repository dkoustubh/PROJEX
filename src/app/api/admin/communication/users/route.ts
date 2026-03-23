import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../auth/[...nextauth]/route";
import prisma from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "HOD")) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const users = await (prisma as any).user.findMany({
    orderBy: { role: "asc" }
  });

  return NextResponse.json(users.map((u: any) => ({
    id: u.id, name: u.name, employeeId: u.employeeId,
    department: u.department, email: u.email,
    companyEmail: u.companyEmail, phone: u.phone, role: u.role
  })));
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") return new NextResponse("Unauthorized", { status: 401 });

  try {
    const { id, email, companyEmail, phone } = await req.json();

    const updated = await (prisma as any).user.update({
      where: { id },
      data: { 
        email: email || null,
        companyEmail: companyEmail || null,
        phone: phone || null 
      }
    });

    return NextResponse.json({ success: true, user: updated });
  } catch (error) {
    return new NextResponse("Failed to update user comms", { status: 500 });
  }
}
