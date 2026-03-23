import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { rateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import nodemailer from "nodemailer";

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

    // NEW: Attempt to dispatch natively to the user's mapped email
    console.log(`[OTP] Generated for ${id}: ${otp}`);
    
    let sentViaEmail = false;

    // Use our hardcoded override if Koustubh's Employee ID or Name is specifically matched
    const targetEmail = user.email || (user.employeeId === 'E562' || user.name?.includes('Koustubh') ? 'koustubh.deodhar@ats-group.com' : null);

    if (targetEmail) {
       try {
         const transporter = nodemailer.createTransport({
           host: process.env.SMTP_HOST || "smtp.gmail.com",
           port: 587,
           secure: false, 
           auth: {
             user: process.env.SMTP_USER,
             pass: process.env.SMTP_PASS,
           },
         });

         await transporter.sendMail({
           from: '"PROJEX Administrator" <' + process.env.SMTP_USER + '>',
           to: targetEmail,
           subject: "PROJEX: Authentication OTP",
           html: `
             <div style="font-family: Arial, sans-serif; padding: 20px; text-align: center; max-width: 500px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; background: #f8fafc;">
                <h2 style="color: #0f172a; margin-top: 0; font-weight: 900;">Authentication Lock Override</h2>
                <p style="color: #475569; font-size: 14px;">Hello ${user.name || id},</p>
                <p style="color: #475569; font-size: 14px;">You requested a password reset for your PROJEX dashboard. Here is your securely generated OTP:</p>
                <div style="background-color: #ffffff; padding: 18px; border-radius: 8px; border: 1px dashed #cbd5e1; margin: 24px 0;">
                  <p style="font-size: 32px; font-weight: 900; font-family: monospace; letter-spacing: 8px; color: #3b82f6; margin: 0;">${otp}</p>
                </div>
                <p style="font-size: 12px; color: #ef4444; font-weight: 800;">This pin securely expires in exactly 5 minutes.</p>
                <p style="font-size: 11px; color: #94a3b8; font-style: italic; margin-top: 30px;">Do not share this PIN with anyone, including Admin staff.</p>
             </div>
           `
         });
         sentViaEmail = true;
         console.log(`[SMTP] Successfully dispatched Auth OTP to ${targetEmail}`);
       } catch (err) {
         console.error("[SMTP ERROR] Failed to dispatch Auth OTP", err);
       }
    }

    return NextResponse.json({
      success: true,
      message: sentViaEmail 
               ? "OTP generated and securely dispatched to your registered Email Address."
               : "No email mapped. OTP sent to your Admin/HOD. Ask them to share it with you.",
    });
  } catch (e) {
    console.error("[FORGOT_PASSWORD]", e);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
