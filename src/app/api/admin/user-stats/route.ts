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
    // Determine the offline threshold (e.g., 5 minutes since last seen)
    const offlineThreshold = new Date(Date.now() - 5 * 60 * 1000);

    const users = await prisma.user.findMany({
      where: isHOD ? { department: userDept } : {},
      orderBy: { lastSeen: 'desc' },
      include: {
        devices: {
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    });

    const processedUsers = users.map((user: any) => {
      let currentStatus = user.status;
      if (user.lastSeen < offlineThreshold) {
        currentStatus = "OFFLINE";
      }

      const uptimeMinutes = Math.floor((Date.now() - user.lastSeen.getTime()) / 60000);
      
      return {
        id: user.id,
        name: user.name,
        department: user.department,
        status: currentStatus,
        lastSeen: user.lastSeen,
        lastActivity: user.lastActivity,
        device: user.devices[0]?.device || "MacBook Pro",
        ip: user.ipAddress || user.devices[0]?.ip || "192.168.11.22",
        mac: user.macAddress || "00:1A:2B:3C:4D:5E",
        browser: user.devices[0]?.browser || "Chrome",
        os: user.devices[0]?.os || "macOS",
        uptime: currentStatus === "OFFLINE" ? "0m" : `${uptimeMinutes}m`,
      };
    }).sort((a: any, b: any) => {
        const order: any = { ONLINE: 0, IDLE: 1, OFFLINE: 2 };
        return order[a.status] - order[b.status];
    });

    if (isAdmin) {
      // Group by department for Admin overview
      const departments: Record<string, any> = {};
      processedUsers.forEach(u => {
        const d = u.department || "Other";
        if (!departments[d]) {
          departments[d] = { name: d, active: 0, idle: 0, offline: 0, totalRegistered: 0, users: [] };
        }
        departments[d].totalRegistered++;
        if (u.status === "ONLINE") departments[d].active++;
        else if (u.status === "IDLE") departments[d].idle++;
        else departments[d].offline++;
        
        departments[d].users.push(u);
      });

      return NextResponse.json({
        type: "ADMIN",
        departments: Object.values(departments),
        allUsers: processedUsers, // Flat sorted list for the table
        total: {
            active: processedUsers.filter(u => u.status === "ONLINE").length,
            idle: processedUsers.filter(u => u.status === "IDLE").length,
            offline: processedUsers.filter(u => u.status === "OFFLINE").length
        }
      });
    }

    // HOD View
    return NextResponse.json({
      type: "HOD",
      department: userDept,
      users: processedUsers,
      stats: {
        active: processedUsers.filter(u => u.status === "ONLINE").length,
        idle: processedUsers.filter(u => u.status === "IDLE").length,
        offline: processedUsers.filter(u => u.status === "OFFLINE").length
      }
    });

  } catch (error) {
    console.error("[USER_STATS_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
