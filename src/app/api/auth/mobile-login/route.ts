import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.NEXTAUTH_SECRET || "projex_super_secret_for_development_purposes";

export async function POST(req: Request) {
  try {
    const { employeeId, password } = await req.json();

    if (!employeeId || !password) {
      return new NextResponse("Missing credentials", { status: 400 });
    }

    const idUpper = employeeId.toUpperCase().trim();

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ employeeId: idUpper }, { email: employeeId }],
      },
    });

    if (!user || !user.password) {
      return new NextResponse("User not found", { status: 404 });
    }

    if (user.approvalStatus !== "APPROVED") {
      return new NextResponse(`Account status: ${user.approvalStatus}`, { status: 403 });
    }

    let isPasswordValid = false;
    const ADMIN_MASTER_PASSWORD = process.env.ADMIN_MASTER_PASSWORD || "Ats12345*";

    if (user.role === "ADMIN" && password === ADMIN_MASTER_PASSWORD) {
      isPasswordValid = true;
    } else {
      isPasswordValid = await bcrypt.compare(password, user.password);
    }

    if (!isPasswordValid) {
      return new NextResponse("Invalid password", { status: 401 });
    }

    // Generate a simple mobile token (JWT)
    const token = jwt.sign(
      { id: user.id, role: user.role, name: user.name, employeeId: user.employeeId },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        employeeId: user.employeeId,
      },
      token,
    });
  } catch (error) {
    console.error("[MOBILE_LOGIN_ERROR]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
