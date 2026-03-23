import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";
import nodemailer from "nodemailer";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "HOD")) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { userIds, action } = await req.json(); // userIds can be a single ID or an array
    if (!userIds || !action) return new NextResponse("Missing data", { status: 400 });

    const ids = Array.isArray(userIds) ? userIds : [userIds];
    const status = action === "APPROVE" ? "APPROVED" : "DECLINED";

    // Update users
    await prisma.user.updateMany({
      where: { id: { in: ids } },
      data: { approvalStatus: status }
    });

    // Create notifications for users
    const users = await prisma.user.findMany({ where: { id: { in: ids } } });
    await prisma.notification.createMany({
      data: users.map(u => ({
        userId: u.id,
        type: "USER_APPROVED",
        message: status === "APPROVED" 
          ? "Your account has been approved. You can now log in." 
          : "Your account request was declined. Contact Admin for details."
      }))
    });

    // Send Welcome Guide Emails to newly approved users
    try {
      if (status === "APPROVED" && process.env.SMTP_USER && process.env.SMTP_PASS) {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST || "smtp.gmail.com",
          port: 587, secure: false,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        });

        const appUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";

        for (const u of users) {
          if (!u.email) continue;
          await transporter.sendMail({
            from: '"Team Projex" <' + process.env.SMTP_USER + '>',
            to: (u as any).email,
            subject: "Welcome Aboard! 🚀 Your Projex Account is Approved",
            html: `
              <div style="font-family: Arial, sans-serif; background-color: #f1f5f9; padding: 40px 20px;">
                <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.1);">
                  <tr>
                    <td style="background-color: #1e293b; padding: 40px; text-align: center; color: #ffffff;">
                      <h1 style="font-size: 28px; font-weight: 900; margin: 0; letter-spacing: -0.03em;">Welcome aboard, ${u.name}!</h1>
                      <div style="height: 4px; width: 60px; background-color: #3b82f6; margin: 16px auto 0; border-radius: 2px;"></div>
                    </td>
                  </tr>

                  <tr>
                    <td style="padding: 40px 40px 20px;">
                      <p style="font-size: 16px; color: #475569; line-height: 1.6; margin-bottom: 24px;">
                        Fantastic news! Your account for <strong>PROJEX</strong> has been verified and approved. You are now part of the <strong>${(u as any).department}</strong> team.
                      </p>
                    </td>
                  </tr>

                  <tr>
                    <td style="padding: 0 40px 30px;">
                      <div style="background-color: #f8fafc; padding: 24px; border-radius: 16px; border: 1.5px solid #e2e8f0;">
                        <h3 style="margin-top: 0; font-size: 14px; color: #64748b; text-transform: uppercase; letter-spacing: 1.5px; font-weight: 800; margin-bottom: 12px;">Quick Access</h3>
                        <p style="margin: 0; font-size: 14px; color: #0f172a; font-weight: 700;">Employee ID: <span style="font-family: monospace; background: #fff; padding: 2px 6px; border-radius: 4px; border: 1px solid #e2e8f0;">${(u as any).employeeId.toUpperCase()}</span></p>
                      </div>
                    </td>
                  </tr>

                  <tr>
                    <td style="padding: 10px 40px 40px; text-align: center;">
                      <a href="${appUrl}/login?tour=true" style="background-color: #3b82f6; color: #ffffff; text-decoration: none; padding: 16px 32px; font-weight: 800; font-size: 16px; border-radius: 12px; display: block; margin-bottom: 12px;">Login to Projex</a>
                      <a href="${appUrl}/tracker" style="background-color: #ffffff; color: #3b82f6; text-decoration: none; padding: 14px 32px; font-weight: 800; font-size: 15px; border-radius: 12px; display: block; border: 2px solid #3b82f6;">Go to Daily Tracker</a>
                    </td>
                  </tr>

                  <tr>
                    <td style="padding: 0 40px 40px; border-top: 1px solid #f1f5f9; text-align: center;">
                      <p style="font-size: 14px; color: #64748b; line-height: 1.6; margin-top: 24px;">
                        Need assistance? Feel free to reach out to your HOD via the in-app chat.<br/><br/>
                        <strong>— Team Projex</strong>
                      </p>
                    </td>
                  </tr>
                </table>
              </div>
            `
          });
        }
      }
    } catch (err) {
      console.error("[SMTP ERROR] Failed to send Approval Email", err);
    }

    return NextResponse.json({ success: true, count: ids.length });
  } catch (error: any) {
    return new NextResponse(error.message, { status: 500 });
  }
}
