import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";
import nodemailer from "nodemailer";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "HOD")) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { provider, toUserId, subject, htmlBody, targetEmail: overrideEmail, directEmail, updateUserEmail, category = "CUSTOM" } = await req.json();

    if (provider !== "email") {
      return NextResponse.json({ success: false, message: "Only custom email currently supported." });
    }

    let finalEmail = "";
    let targetUser: any = null;

    if (directEmail) {
      // Direct email to an arbitrary address (for invitations)
      finalEmail = directEmail;
    } else if (toUserId) {
      targetUser = await prisma.user.findUnique({
        where: { id: toUserId },
      });

      if (!targetUser) return NextResponse.json({ success: false, message: "User not found." });

      // Use override email if provided, otherwise fallback
      finalEmail = overrideEmail || targetUser.companyEmail || targetUser.email || targetUser.personalEmail;
    }

    if (!finalEmail) return NextResponse.json({ success: false, message: "No email target available." });

    // Handle user email update if requested
    if (toUserId && updateUserEmail && overrideEmail) {
      await (prisma as any).user.update({
        where: { id: toUserId },
        data: { others: overrideEmail } // or some other field if defined. 
        // For now let's use personalEmail if it's missing or just update the main email
      });
    }

    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      return NextResponse.json({ success: false, message: "SMTP Credentials missing in server configuration." });
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      tls: { rejectUnauthorized: false }
    });

    const info = await transporter.sendMail({
      from: `"${session.user.name || 'ADMIN'} | Projex PMS" <${process.env.SMTP_USER}>`,
      to: finalEmail,
      subject: subject || "No Subject",
      html: htmlBody,
    });

    console.log(`[SMTP_SUCCESS] Message ID: ${info.messageId} | Accepted: ${JSON.stringify(info.accepted)}`);

    // LOG THE EMAIL
    try {
        await (prisma as any).emailLog.create({
            data: {
                fromUserId: session.user.id,
                toEmail: finalEmail,
                toUserId: toUserId || null,
                toUserName: targetUser?.name || "Unregistered User",
                subject: subject || "No Subject",
                body: htmlBody,
                category: category,
                status: "SENT",
                department: (session.user as any).department || "ADMIN",
            }
        });
    } catch (logError) {
        console.error("[EMAIL_LOG_CREATE_ERROR]", logError);
    }

    return NextResponse.json({ success: true, message: "Email transmitted successfully.", messageId: info.messageId });
  } catch (error: any) {
    console.error("[CUSTOM_EMAIL_SEND]", error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
