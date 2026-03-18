import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcrypt";
import fs from "fs";
import path from "path";
import { rateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { sanitizeData } from "@/lib/sanitize";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const { limited, resetIn } = rateLimit(`signup_${ip}`, 5, 60000); // 5 signup attempts per minute
    if (limited) return rateLimitResponse(resetIn);

    const rawData = await req.json();
    const { name, employeeId, password, department, dateOfBirth } = sanitizeData(rawData);

    if (!name || !employeeId || !password || !department) {
      return new NextResponse("All fields are required", { status: 400 });
    }

    // Check if employee ID already exists
    const existing = await prisma.user.findUnique({
      where: { employeeId }
    });

    if (existing) {
      return new NextResponse("Employee ID already registered", { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        employeeId,
        email: `${employeeId.toLowerCase()}@projex.local`,
        password: hashedPassword,
        department,
        dateOfBirth: (dateOfBirth && !isNaN(Date.parse(dateOfBirth))) ? new Date(dateOfBirth) : null,
        role: "USER",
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
            link: "/admin"
          }))
        });
      }
    } catch (e) {
      console.error("[SIGNUP_NOTIFICATION_ERROR]", e);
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
