import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return new NextResponse("Unauthorized", { status: 401 });

  const isAdmin = session.user.role === "ADMIN";
  const isHOD = session.user.role === "HOD";
  const userDept = session.user.department;

  if (!isAdmin && !isHOD) return new NextResponse("Forbidden", { status: 403 });

  try {
    const employees = await (prisma as any).employeeRecord.findMany({
        where: isHOD ? { department: userDept! } : {}
    });

    const activeUsers = await prisma.user.findMany({
        where: isHOD ? { department: userDept! } : {},
        include: { devices: { orderBy: { createdAt: 'desc' }, take: 1 } }
    });

    const emailLogs = await prisma.emailLog.findMany({
        where: { category: "INVITATION" }
    });

    const offlineThreshold = new Date(Date.now() - 5 * 60 * 1000);

    const deptSettingsGlobal = await prisma.departmentSetting.findMany();

    const processedEmployees = employees.map((emp: any) => {
        const user = activeUsers.find((u: any) => u.employeeId === emp.employeeId);
        const invite = emailLogs.find((l: any) => l.toUserName === emp.name || l.toEmail === emp.email);
        const deptSetting = deptSettingsGlobal.find(d => d.department === emp.department);

        let status = "NOT_ONBOARDED";
        let activeStatus = "OFFLINE";
        let uptime = "0m";
        let ip = "N/A";
        let mac = "N/A";
        let role = user?.role || "USER";
        const isActuallyHOD = (deptSetting as any)?.hodName && (deptSetting as any).hodName.trim().toLowerCase() === emp.name.trim().toLowerCase();

        if (user) {
            status = user.phone ? "ONBOARDED" : "SIGNUP_PENDING";
            activeStatus = user.status;
            if (user.lastSeen < offlineThreshold) activeStatus = "OFFLINE";
            
            const uptimeMinutes = Math.floor((Date.now() - user.lastSeen.getTime()) / 60000);
            uptime = activeStatus === "OFFLINE" ? "0m" : `${uptimeMinutes}m`;
            ip = user.ipAddress || user.devices[0]?.ip || "192.168.1.1";
            mac = user.macAddress || "00:00:00:00:00:00";
        } else if (invite) {
            status = "INVITE_SENT";
        }

        return {
            id: user?.id || emp.id,
            employeeId: emp.employeeId,
            name: emp.name,
            department: emp.department,
            status,
            activeStatus,
            uptime,
            ip,
            mac,
            role,
            isHOD: isActuallyHOD || role === "HOD",
            inviteSentAt: invite?.createdAt || null,
            lastSeen: user?.lastSeen || null
        };
    }).sort((a: any, b: any) => {
        const order: any = { ONBOARDED: 0, SIGNUP_PENDING: 1, INVITE_SENT: 2, NOT_ONBOARDED: 3 };
        return order[a.status] - order[b.status];
    });

    if (isAdmin) {
      const deptSettings = await prisma.departmentSetting.findMany();
      const departments: Record<string, any> = {};
      processedEmployees.forEach((u: any) => {
        const d = u.department || "Other";
        if (!departments[d]) {
          const setting = deptSettings.find(s => s.department === d);
          departments[d] = { name: d, active: 0, idle: 0, offline: 0, totalEmployees: 0, onboarded: 0, hodName: (setting as any)?.hodName || null, users: [] };
        }

        departments[d].totalEmployees++;
        if (u.status === "ONBOARDED") departments[d].onboarded++;
        if (u.activeStatus === "ONLINE") departments[d].active++;
        else if (u.activeStatus === "IDLE") departments[d].idle++;
        else departments[d].offline++;
        
        departments[d].users.push(u);
      });

      return NextResponse.json({
        type: "ADMIN",
        departments: Object.values(departments),
        allUsers: processedEmployees,
        total: {
            active: processedEmployees.filter((u: any) => u.activeStatus === "ONLINE").length,
            idle: processedEmployees.filter((u: any) => u.activeStatus === "IDLE").length,
            onboarded: processedEmployees.filter((u: any) => u.status === "ONBOARDED").length,
            total: processedEmployees.length
        }
      });
    }

    // HOD Case: Wrap in departments array for consistency
    const deptStats = {
        name: userDept || "My Department",
        active: processedEmployees.filter((u: any) => u.activeStatus === "ONLINE").length,
        idle: processedEmployees.filter((u: any) => u.activeStatus === "IDLE").length,
        offline: processedEmployees.filter((u: any) => u.activeStatus === "OFFLINE").length,
        totalEmployees: processedEmployees.length,
        onboarded: processedEmployees.filter((u: any) => u.status === "ONBOARDED").length,
        users: processedEmployees
    };

    return NextResponse.json({
      type: "HOD",
      department: userDept,
      departments: [deptStats],
      allUsers: processedEmployees,
      total: {
        active: deptStats.active,
        idle: deptStats.idle,
        onboarded: deptStats.onboarded,
        total: deptStats.totalEmployees
      }
    });

  } catch (error) {
    console.error("[USER_STATS_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
