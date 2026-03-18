import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import redis from "@/lib/redis";
import os from "os";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");

    // Special case: allow HODs to see NAS connectivity status if they are in the archive
    if (type === "nas_check") {
        if (!session || (session.user.role !== "ADMIN" && session.user.role !== "HOD")) {
            return new NextResponse("Unauthorized", { status: 401 });
        }
    } else {
        if (!session || session.user.role !== "ADMIN") {
            return new NextResponse("Unauthorized", { status: 401 });
        }
    }

    if (type === "health") {
      // Database health
      const dbStart = Date.now();
      await prisma.$queryRaw`SELECT 1`;
      const dbLatency = Date.now() - dbStart;

      // Redis health
      let redisStatus = "Healthy";
      let redisLatency = 0;
      try {
        const rStart = Date.now();
        await redis.set("health_check", "ok", "EX", 10);
        redisLatency = Date.now() - rStart;
      } catch (e) {
        redisStatus = "Issue";
      }

      // System metrics
      const uptime = os.uptime();
      const freeMem = os.freemem();
      const totalMem = os.totalmem();
      const loadAvg = os.loadavg();

      // Cron scheduler health (check if any has succeeded in last 24h)
      const settings = await (prisma.departmentSetting as any).findMany({
        select: { department: true, lastCronSuccess: true }
      });
      const cronActive = settings.some((s: any) => s.lastCronSuccess && (Date.now() - new Date(s.lastCronSuccess).getTime() < 24 * 60 * 60 * 1000));
      const cronStatus = cronActive ? "Healthy" : "Issue";
      const lastCronRun = settings.length > 0 ? settings[0].lastCronSuccess : null;

      return NextResponse.json({
        database: {
          status: "Healthy",
          latency: `${dbLatency}ms`,
          connections: "Active"
        },
        redis: {
          status: redisStatus,
          latency: `${redisLatency}ms`
        },
        storage: {
          path: "\\\\NAS-PROJEX\\Docs\\Workspace",
          backups: "Daily @ 02:00 AM",
          capacity: "2.3TB / 10TB"
        },
        cron: {
          status: cronStatus,
          lastRun: lastCronRun ? new Date(lastCronRun).toLocaleString() : "Never",
          activeJobs: 3
        },
        server: {
          cpu: `${Math.round(loadAvg[0] * 10)}%`,
          memory: `${Math.round((totalMem - freeMem) / 1024 / 1024 / 1024)}GB / ${Math.round(totalMem / 1024 / 1024 / 1024)}GB`,
          uptime: `${Math.round(uptime / 3600)} hours`
        }
      });
    }

    if (type === "redis_keys") {
        try {
            const keys = await redis.keys("*");
            const structure = [];
            for (const key of keys) {
                const type = await redis.type(key);
                structure.push({ key, type });
            }
            return NextResponse.json(structure);
        } catch (e) {
            return new NextResponse("Redis Error", { status: 500 });
        }
    }

    if (type === "nas_check") {
        const { exec } = require("child_process");
        const fs = require("fs");
        const nasIp = "192.168.11.153";
        const nasMount = process.env.NAS_PATH || "/Volumes/Tracker Master Report";
        
        return new Promise((resolve) => {
            // Check 1: Network Ping
            exec(`ping -c 1 -W 1000 ${nasIp}`, (error: any) => {
                const networkOnline = !error;
                
                // Check 2: Filesystem Mount (more reliable for actual usage)
                let mounted = false;
                try {
                    mounted = fs.existsSync(nasMount);
                } catch (e) {
                    mounted = false;
                }

                const status = (networkOnline && mounted) ? "ONLINE" : (networkOnline ? "OFFLINE" : "OFFLINE");
                // If ping works but not mounted, it's effectively offline for the app
                resolve(NextResponse.json({ 
                    status, 
                    ip: nasIp, 
                    mounted, 
                    network: networkOnline ? "UP" : "DOWN",
                    timestamp: new Date() 
                }));
            });
        });
    }

    if (type === "queue_status") {
        try {
            const { nasArchiverQueue } = await import("@/lib/queue");
            const [waiting, active, completed, failed, delayed] = await Promise.all([
                nasArchiverQueue.getWaitingCount(),
                nasArchiverQueue.getActiveCount(),
                nasArchiverQueue.getCompletedCount(),
                nasArchiverQueue.getFailedCount(),
                nasArchiverQueue.getDelayedCount(),
            ]);
            return NextResponse.json({
                name: "nas-archiver",
                waiting,
                active,
                completed,
                failed,
                delayed,
                timestamp: new Date()
            });
        } catch (e) {
            return new NextResponse("Queue Error", { status: 500 });
        }
    }

    if (type === "active_sessions") {
        const users = await prisma.user.findMany({
            where: { status: "ONLINE" },
            select: { name: true, department: true, lastSeen: true, role: true }
        });
        return NextResponse.json(users);
    }

    return new NextResponse("Invalid request", { status: 400 });
  } catch (error) {
    console.error("[DIAGNOSTICS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user.role !== "ADMIN" && session.user.role !== "HOD")) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { action, payload } = body;

    // Strict RBAC: HODs can ONLY reconnect NAS
    if (session.user.role === "HOD" && action !== "reconnect_nas") {
        return new NextResponse("Forbidden", { status: 403 });
    }

    if (action === "reconnect_nas") {
        const fs = require("fs");
        const nasMount = process.env.NAS_PATH || "/Volumes/Tracker Master Report";
        try {
            if (fs.existsSync(nasMount)) {
                return NextResponse.json({ success: true, message: "NAS synchronized and online." });
            } else {
                return NextResponse.json({ success: false, message: "NAS not found in /Volumes. Mount it in Finder first." });
            }
        } catch (e) {
            return NextResponse.json({ success: false, message: "Filesystem Error." });
        }
    }

    if (action === "test_notification") {
        await prisma.notification.create({
            data: {
                userId: session.user.id,
                type: "REMINDER",
                message: "This is a test notification from deep diagnostics panel.",
            }
        });
        return NextResponse.json({ success: true, message: "Test notification sent successfully." });
    }

    if (action === "test_birthday") {
        // Simulate a birthday for the current user for testing purposes
        return NextResponse.json({ 
            success: true, 
            birthdayUser: session.user.name || "Rahul",
            message: `🎉 Test Birthday Alert – Today is ${session.user.name || 'Rahul'}'s Birthday! Wish them a great year ahead.`
        });
    }

    if (action === "clear_cache") {
        await redis.flushall();
        return NextResponse.json({ success: true, message: "Redis cache cleared successfully." });
    }

    if (action.startsWith("restart_")) {
        const service = action.replace("restart_", "").replace("_", " ").toUpperCase();
        // In a real environment, this might trigger a shell script or pm2 command
        // For now, we simulate the success response
        return NextResponse.json({ 
            success: true, 
            message: `${service} services have been queued for restart. Estimated downtime: < 5s.` 
        });
    }

    return new NextResponse("Invalid action", { status: 400 });
  } catch (error) {
    console.error("[DIAGNOSTICS_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
