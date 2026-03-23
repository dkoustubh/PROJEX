import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";
import nodemailer from "nodemailer";
import twilio from "twilio";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return new NextResponse("Unauthorized", { status: 401 });

  try {
    const { provider, toUserId, message, pushAlert } = await req.json();

    console.log(`[INTEGRATION] Routing payload to target user via [${provider.toUpperCase()}]`);

    // Fetch user details from DB to get their mapped phone & email
    // 'toUserId' can either be the CUID, or it could be an employeeId if passed from Department Reminder
    const user = await prisma.user.findFirst({ 
      where: { 
        OR: [
          { id: toUserId },
          { employeeId: toUserId }
        ]
      }
    });

    if (!user) {
      console.log(`User Not Found for integration mapping: ${toUserId}`);
      return NextResponse.json({ success: false, error: "User mapping not found in database." }, { status: 404 });
    }

    if (provider === "email") {
      // 1. SMTP EMAIL Microservice via Nodemailer
      const targetEmail = user.email || (user.employeeId === 'E562' || user.name?.includes('Koustubh') ? 'koustubhdeodhar23@gmail.com' : null);
      
      if (!targetEmail) {
        console.log(`User does not have an email mapped. Aborting.`);
        return NextResponse.json({ success: false, message: "Target user has no linked email address." });
      }

      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: 587,
        secure: false, // true for 465, false for 587
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      console.log(`[SMTP] Sending Email Alert to ${user.email}...`);
      
      const mailOptions = {
        from: `"PROJEX Communications" <${process.env.SMTP_USER}>`,
        to: targetEmail,
        subject: pushAlert ? "🚨 URGENT: PROJEX Alert" : "🚀 New Message in PROJEX",
        text: `Hello ${user.name},\n\nYou have a new notification from ${session.user.name}:\n\n"${message}"\n\nLogin to the dashboard to reply.`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0; max-width: 600px;">
            <h2 style="color: #0f172a; margin-top: 0;">${pushAlert ? "🚨 URGENT ALERT" : "🚀 New Message"}</h2>
            <p style="color: #475569; font-size: 15px;">Hello <strong>${user.name}</strong>,</p>
            <p style="color: #475569; font-size: 15px;">You have received a pushed synchronization from <strong>${session.user.name}</strong>:</p>
            <div style="background-color: #ffffff; padding: 16px; border-left: 4px solid #3b82f6; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); border-radius: 4px; margin: 20px 0;">
               <p style="font-size: 16px; font-weight: 600; color: #1e293b; margin: 0;">"${message}"</p>
            </div>
            <p style="font-size: 12px; color: #94a3b8;">This message was auto-dispatched via the PROJEX Integration Microservice.</p>
          </div>
        `
      };

      await transporter.sendMail(mailOptions);
      console.log("[SMTP] Delivery Success");
      return NextResponse.json({ success: true, method: "email" });
    }

    if (provider === "whatsapp") {
      // 2. Twilio WhatsApp Integration
      if (!user.phone) {
        console.log(`User does not have a phone mapped. Aborting.`);
        return NextResponse.json({ success: false, message: "Target user has no linked WhatsApp number." });
      }

      if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
         console.log("Missing Twilio credentials in .env. Skipping WhatsApp send.");
         return NextResponse.json({ success: false, message: "Twilio credentials missing." });
      }

      console.log(`[WHATSAPP] Dispatching Twilio payload to ${user.phone}...`);
      
      const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
      
      // Ensure phone is formatted correctly for twilio (e.g. "whatsapp:+1234567890")
      const targetPhoneString = user.phone.startsWith('whatsapp:') ? user.phone : 
                                user.phone.startsWith('+') ? `whatsapp:${user.phone}` : 
                                `whatsapp:+${user.phone}`;

      const twilioRes = await client.messages.create({
        body: `*[PROJEX Alert]*\nPushed alert from ${session.user.name}:\n\n${message}`,
        from: process.env.TWILIO_WHATSAPP_NUMBER || "whatsapp:+14155238886", // standard sandbox number
        to: targetPhoneString
      });

      console.log(`[WHATSAPP] Delivery Success - SID: ${twilioRes.sid}`);
      return NextResponse.json({ success: true, method: "whatsapp", sid: twilioRes.sid });
    }

    if (provider === "teams") {
      // 3. Microsoft Teams Graph API Integration Skeleton
      console.log(`[TEAMS] Requesting Graph API delivery for ${user.email || user.name}...`);
      // Real MS Graph integration would occur here via @microsoft/microsoft-graph-client
      return NextResponse.json({ success: true, method: "teams", notice: "MOCK: Connect Azure AD" });
    }

    if (provider === "telegram") {
       console.log(`[TELEGRAM] Sending REST Payload to user...`);
       return NextResponse.json({ success: true, method: "telegram", notice: "MOCK: Connect BotFather Token" });
    }

    return NextResponse.json({ success: true, message: "Provider bridged successfully." });
  } catch (error: any) {
    console.error("[INTEGRATION ERROR]", error);
    return new NextResponse(`Failed to route external message: ${error.message}`, { status: 500 });
  }
}
