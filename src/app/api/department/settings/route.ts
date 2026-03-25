import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "HOD" && session.user.role !== "ADMIN")) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const dept = session.user.department;
  if (!dept) return NextResponse.json({ reminderEnabled: false });

  const setting = await prisma.departmentSetting.findUnique({
    where: { department: dept }
  });

  return NextResponse.json(setting || { reminderEnabled: false, reminderTime: "17:00" });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "HOD" && session.user.role !== "ADMIN")) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { reminderEnabled, reminderTime, forceTrigger } = await req.json();
  const dept = session.user.department;

  if (!dept) return new NextResponse("Department not found", { status: 400 });

  if (forceTrigger) {
    const usersInDept = await prisma.user.findMany({ where: { department: dept } });
    if (usersInDept.length > 0) {
      await prisma.notification.createMany({
        data: usersInDept.map(u => ({
          userId: u.id,
          type: "REMINDER_ALERT",
          message: "CRITICAL: Urgent Department Activity Reminder! Please log your Tasks instantly.",
          link: `/tracker?date=${new Date().toISOString().split('T')[0]}`,
          read: false
        }))
      });
    }
    return NextResponse.json({ success: true, dispatched: usersInDept.length });
  }

  const setting = await prisma.departmentSetting.upsert({
    where: { department: dept },
    update: { reminderEnabled, reminderTime: reminderTime || "17:00" },
    create: { department: dept, reminderEnabled, reminderTime: reminderTime || "17:00" }
  });

  return NextResponse.json(setting);
}
