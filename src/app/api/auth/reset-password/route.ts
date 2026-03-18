import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcrypt";
import { rateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

// POST /api/auth/reset-password
// Body: { employeeId, otp, newPassword }
export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const { limited, resetIn } = rateLimit(`reset-pass_post_${ip}`, 5, 60000); // 5 attempts per minute
    if (limited) return rateLimitResponse(resetIn);

    const { employeeId, otp, newPassword } = await req.json();

    if (!employeeId || !otp || !newPassword) {
      return new NextResponse("All fields are required", { status: 400 });
    }

    if (newPassword.length < 6) {
      return new NextResponse("Password must be at least 6 characters", { status: 400 });
    }

    const id = employeeId.toUpperCase().trim();

    // Find valid, unused OTP
    const record = await prisma.passwordResetOtp.findFirst({
      where: {
        employeeId: id,
        otp,
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!record) {
      return new NextResponse("Invalid or expired OTP", { status: 400 });
    }

    // Mark OTP as used
    await prisma.passwordResetOtp.update({
      where: { id: record.id },
      data: { used: true },
    });

    // Update password
    const hashed = await bcrypt.hash(newPassword, 10);
    await prisma.user.updateMany({
      where: { OR: [{ employeeId: id }, { email: employeeId }] },
      data: { password: hashed },
    });

    return NextResponse.json({ success: true, message: "Password updated successfully." });
  } catch (e) {
    console.error("[RESET_PASSWORD]", e);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// GET /api/auth/reset-password?employeeId=...&otp=...
// Verify OTP is still valid (for frontent to unlock password form)
export async function GET(req: Request) {
  try {
    const ip = getClientIp(req);
    const { limited, resetIn } = rateLimit(`reset-pass_get_${ip}`, 10, 60000); // 10 attempts per minute
    if (limited) return rateLimitResponse(resetIn);

    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId")?.toUpperCase().trim();
    const otp = searchParams.get("otp");

    if (!employeeId || !otp) return NextResponse.json({ valid: false });

    const record = await prisma.passwordResetOtp.findFirst({
      where: { employeeId, otp, used: false, expiresAt: { gt: new Date() } },
    });

    return NextResponse.json({ valid: !!record });
  } catch {
    return NextResponse.json({ valid: false });
  }
}
