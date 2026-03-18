import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { rateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// POST /api/auth/forgot-password
// Body: { employeeId }
export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const { limited, resetIn } = rateLimit(`forgot-pass_${ip}`, 3, 60000); // 3 attempts per minute
    if (limited) return rateLimitResponse(resetIn);

    const { employeeId } = await req.json();
    if (!employeeId) return new NextResponse("Employee ID required", { status: 400 });

    const id = employeeId.toUpperCase().trim();

    // Find the user
    const user = await prisma.user.findFirst({
      where: { OR: [{ employeeId: id }, { email: employeeId }] },
    });

    if (!user) {
      // Return success anyway to avoid user enumeration
      return NextResponse.json({ success: true, message: "If that Employee ID exists, an OTP has been dispatched." });
    }

    // Invalidate any existing OTPs for this employee
    await prisma.passwordResetOtp.updateMany({
      where: { employeeId: id, used: false },
      data: { used: true },
    });

    // Generate new OTP (valid 5 minutes)
    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await prisma.passwordResetOtp.create({
      data: { employeeId: id, otp, expiresAt },
    });

    // Find Admin(s) & HOD of user's department to notify
    const notifyWhere = user.department
      ? {
          OR: [
            { role: "ADMIN" as const },
            { role: "HOD" as const, department: user.department },
          ],
        }
      : { role: "ADMIN" as const };

    const recipients = await prisma.user.findMany({ where: notifyWhere, select: { id: true } });

    const notifMessage = `🔐 Password reset OTP for ${user.name || id} (${id}): ${otp} — Valid for 5 minutes.`;

    if (recipients.length > 0) {
      await prisma.notification.createMany({
        data: recipients.map((r) => ({
          userId: r.id,
          type: "PASSWORD_RESET",
          message: notifMessage,
          link: "/users",
          read: false,
        })),
      });
    }

    console.log(`[OTP] Generated for ${id}: ${otp}`);

    return NextResponse.json({
      success: true,
      message: "OTP generated and sent to your Admin/HOD. Ask them to share it with you.",
    });
  } catch (e) {
    console.error("[FORGOT_PASSWORD]", e);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
