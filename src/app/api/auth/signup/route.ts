import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcrypt";
import { rateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { sanitizeData } from "@/lib/sanitize";
import nodemailer from "nodemailer";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const { limited, resetIn } = rateLimit(`signup_${ip}`, 5, 60000); // 5 signup attempts per minute
    if (limited) return rateLimitResponse(resetIn);

    const rawData = await req.json();
    const { name, employeeId, email, companyEmail, phone, password, department, dateOfBirth } = sanitizeData(rawData);

    if (!name || !employeeId || !companyEmail || !phone || !password || !department) {
      return new NextResponse("Name, ID, Company Email, Phone, Password, and Department are required", { status: 400 });
    }

    // Check if employee ID already exists
    const existing = await prisma.user.findUnique({
      where: { employeeId }
    });

    if (existing) {
      return new NextResponse("User with this Employee ID already exists. Please contact Admin.", { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    // HOD Role Auto-Assignment
    let role = "USER";
    const deptSettings = await prisma.departmentSetting.findUnique({
      where: { department }
    });
    if ((deptSettings as any)?.hodName && (deptSettings as any).hodName.trim().toLowerCase() === name.trim().toLowerCase()) {
      role = "HOD";
    }


    const user = await (prisma as any).user.create({
      data: {
        name,
        employeeId,
        email: email ? email.toLowerCase() : null,
        companyEmail: companyEmail.toLowerCase(),
        phone,
        password: hashedPassword,
        department,
        dateOfBirth: (dateOfBirth && !isNaN(Date.parse(dateOfBirth))) ? new Date(dateOfBirth) : null,
        role,
        approvalStatus: "PENDING",
      }
    });


    // Capture IP and Device - Wrap in try/catch to ensure user creation still succeeds
    try {
      const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
      const userAgent = req.headers.get("user-agent") || "Unknown";
      await (prisma as any).userDevice.create({
        data: {
          userId: user.id,
          ip: ip.split(",")[0],
          device: userAgent,
          browser: userAgent.includes("Chrome") ? "Chrome" : userAgent.includes("Firefox") ? "Firefox" : "Other",
          os: userAgent.includes("Windows") ? "Windows" : userAgent.includes("Mac") ? "MacOS" : "Linux"
        }
      });
    } catch (e) {
      console.error("[SIGNUP_DEVICE_ERROR]", e);
    }

    // Create notifications for Admins and the specific HOD
    try {
      const admins = await prisma.user.findMany({ where: { role: "ADMIN" } });
      const hods = await prisma.user.findMany({ where: { role: "HOD", department: user.department! } });
      
      const targetUsers = [...admins, ...hods];
      // Filter out duplicate user IDs
      const uniqueTargetIds = Array.from(new Set(targetUsers.map(u => u.id)));

      if (uniqueTargetIds.length > 0) {
        await prisma.notification.createMany({
          data: uniqueTargetIds.map(id => ({
            userId: id,
            type: "SIGNUP_REQUEST",
            message: `New signup request from ${user.name} (${user.employeeId}) for ${user.department}`,
            link: "/admin/approvals"
          }))
        });
      }
    } catch (e) {
      console.error("[SIGNUP_NOTIFICATION_ERROR]", e);
    }

    // DISPATCH NEW USER WELCOME EMAIL VIA SMTP
    try {
      if (process.env.SMTP_USER && process.env.SMTP_PASS) {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST || "smtp.gmail.com",
          port: 587,
          secure: false,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        });

        // Current domain for CTA button
        const appUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";

        await transporter.sendMail({
          from: '"Team Projex" <' + process.env.SMTP_USER + '>',
          to: companyEmail.toLowerCase(),
          subject: "Welcome to Projex! 🎉",
          html: `
            <div style="font-family: Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 40px 0;">
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.05);">
                <tr>
                  <td style="padding: 40px 40px 20px;">
                    <p style="font-size: 16px; color: #334155; margin-top: 0;">Dear <strong>${name}</strong>,</p>
                    <p style="font-size: 16px; color: #334155; line-height: 1.6;">Welcome to Projex! 🎉 Your account has been successfully created.</p>
                  </td>
                </tr>
                
                <tr>
                  <td style="padding: 0 40px 20px;">
                    <div style="text-align: center; margin: 20px 0;">
                      <h1 style="font-size: 28px; font-weight: 800; color: #0f172a; margin: 0 0 4px;">Hello ${employeeId.toUpperCase()}</h1>
                      <p style="font-size: 14px; color: #64748b; margin: 0;">from <strong>${department}</strong> Department</p>
                    </div>
                  </td>
                </tr>

                <tr>
                  <td style="padding: 0 40px 30px;">
                    <div style="background-color: #f1f5f9; padding: 24px; border-radius: 12px; border: 1px solid #e2e8f0;">
                      <h3 style="margin-top: 0; font-size: 14px; color: #64748b; text-transform: uppercase; letter-spacing: 1px;">Security Details</h3>
                      <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-top: 12px;">
                        <tr>
                          <td style="padding: 4px 0; color: #475569; font-size: 14px;" width="100"><strong>Username:</strong></td>
                          <td style="padding: 4px 0; color: #0f172a; font-size: 14px; font-weight: 600; font-family: monospace;">${employeeId.toUpperCase()}</td>
                        </tr>
                        <tr>
                          <td style="padding: 4px 0; color: #475569; font-size: 14px;"><strong>Email:</strong></td>
                          <td style="padding: 4px 0; color: #0f172a; font-size: 14px; font-weight: 600;">${companyEmail}</td>
                        </tr>
                        <tr>
                          <td style="padding: 4px 0; color: #475569; font-size: 14px;"><strong>Password:</strong></td>
                          <td style="padding: 4px 0; color: #0f172a; font-size: 14px; font-weight: 600; font-family: monospace;">${password}</td>
                        </tr>
                      </table>
                    </div>
                  </td>
                </tr>

                <tr>
                  <td style="padding: 0 40px 30px;">
                    <h3 style="font-size: 18px; color: #0f172a; margin-top: 0; margin-bottom: 16px;">What you can do in Projex:</h3>
                    <ul style="color: #475569; font-size: 15px; line-height: 1.8; margin: 0; padding-left: 20px;">
                      <li>✓ Access your department dashboard</li>
                      <li>✓ Manage allocated projects</li>
                      <li>✓ Upload Excel/PDF reports efficiently</li>
                      <li>✓ Maintain structured folders (Year → Month → Date)</li>
                      <li>✓ Collaborate securely with your team</li>
                      <li>✓ Utilize Role-Based Access Control</li>
                      <li>✓ Native NAS storage integration capability</li>
                    </ul>
                  </td>
                </tr>

                <tr>
                  <td style="padding: 10px 40px 40px; text-align: center;">
                    <a href="${appUrl}/login" style="background-color: #10b981; color: #ffffff; text-decoration: none; padding: 14px 32px; font-weight: 700; font-size: 16px; border-radius: 8px; display: inline-block;">Login to Projex</a>
                  </td>
                </tr>

                <tr>
                  <td style="padding: 0 40px 30px;">
                    <p style="font-size: 15px; color: #334155; margin: 0 0 8px;">Need assistance?</p>
                    <p style="font-size: 15px; color: #475569; margin: 0 0 24px;">Contact the IT Department HOD directly via the platform.</p>
                    <p style="font-size: 15px; color: #334155; margin: 0;">Warm regards,<br/><strong>Team Projex</strong></p>
                  </td>
                </tr>

                <tr>
                  <td style="padding: 20px 40px; border-top: 1px solid #e2e8f0; text-align: center;">
                    <p style="font-size: 12px; color: #94a3b8; margin: 0;">This is an automated email. Please do not reply.</p>
                  </td>
                </tr>
              </table>
            </div>
          `
        });
        console.log(`[SMTP] Dispatched Welcome Onboarding Email directly to ${companyEmail.toLowerCase()}`);
      }
    } catch (err) {
      console.error("[SMTP ERROR] Failed to send Welcome Email", err);
    }

    return NextResponse.json({
      id: user.id,
      name: user.name,
      employeeId: user.employeeId,
      department: user.department,
      approvalStatus: user.approvalStatus,
    });
  } catch (error) {
    console.error("[SIGNUP]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

