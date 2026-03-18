import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { getCachedData, setCachedData, invalidateCachePattern } from "@/lib/redis";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { searchParams } = new URL(req.url);
    const lastWip = searchParams.get("last_wip") === "true";
    const history = searchParams.get("history") === "true";
    const targetDept = searchParams.get("dept");

    const me = await prisma.user.findUnique({ 
      where: { id: session.user.id },
      select: { id: true, role: true, department: true }
    });
    if (!me) return new NextResponse("User not found", { status: 404 });

    if (lastWip) {
      const entry = await prisma.dailyTracker.findFirst({
        where: { userId: me.id, workStatus: "WILL_CONTINUE" },
        orderBy: { date: "desc" },
        select: { summary: true, date: true }
      });
      return NextResponse.json(entry || { summary: "" });
    }

    if (history) {
      const entries = await prisma.dailyTracker.findMany({
        where: { userId: me.id, workStatus: "WILL_CONTINUE" },
        orderBy: { date: "desc" },
        select: { id: true, summary: true, date: true, projectCode: true }
      });
      return NextResponse.json(entries);
    }

    const cacheKey = `tracker:entries:${me.id}:${me.role}:${targetDept || 'all'}`;
    const cachedEntries = await getCachedData(cacheKey);
    if (cachedEntries) return NextResponse.json(cachedEntries);

    let entries;
    if (me.role === "ADMIN") {
      entries = await prisma.dailyTracker.findMany({
        where: targetDept ? { user: { department: targetDept } } : {},
        include: { user: { select: { name: true, employeeId: true, department: true } } },
        orderBy: { date: "desc" }
      });
    } else {
      const include = { user: { select: { name: true, employeeId: true, department: true } } };
      if (me.role === "HOD" && me.department) {
        entries = await prisma.dailyTracker.findMany({
          where: { user: { department: me.department } },
          include,
          orderBy: { date: "desc" }
        });
      } else {
        entries = await prisma.dailyTracker.findMany({
          where: { userId: me.id },
          include,
          orderBy: { date: "desc" }
        });
      }
    }

    await setCachedData(cacheKey, entries, 300);

    return NextResponse.json(entries);
  } catch (error) {
    console.error("[DAILY_TRACKER_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const me = await prisma.user.findUnique({ 
      where: { id: session.user.id },
      select: { id: true, name: true, department: true }
    });
    if (!me) return new NextResponse("User not found", { status: 404 });

    const body = await req.json();
    const { projectCode, hours, summary, blockage, date, workStatus } = body;

    if (!projectCode || !hours || !summary) {
      return new NextResponse("Project code, hours, and summary are required", { status: 400 });
    }

    const entry = await prisma.dailyTracker.create({
      data: {
        projectCode,
        hours: parseFloat(String(hours)),
        summary,
        blockage: blockage || null,
        workStatus: workStatus || "COMPLETED",
        date: date ? new Date(date) : new Date(),
        userId: me.id,
      } as any,
      include: { user: { select: { name: true, employeeId: true, department: true } } }
    });

    // Invalidate tracker and attendance caches
    await invalidateCachePattern('tracker:*');
    await invalidateCachePattern('attendance:*');

    let hodIds: string[] = [];
    // Notify same department users
    if (me.department) {
      const deptUsers = await prisma.user.findMany({
        where: {
          department: me.department,
          id: { not: me.id },
          approvalStatus: "APPROVED",
        },
        select: { id: true, role: true }
      });

      hodIds = deptUsers.filter(u => u.role === "HOD" || u.role === "ADMIN").map(u => u.id);

      if (deptUsers.length > 0) {
        await prisma.notification.createMany({
          data: deptUsers.map((u) => ({
            type: "TRACKER_FILLED",
            message: `${me.name || 'A team member'} submitted daily tracker for ${projectCode}`,
            userId: u.id,
            link: "/tracker"
          }))
        }).catch(err => console.error("Notification failed", err));
      }
    }

    // Queue ARCHIVE job to NAS
    try {
      const { nasArchiverQueue } = await import("@/lib/queue");
      await nasArchiverQueue.add('archive-entry', { entryId: entry.id });
    } catch (err) {
      console.error("Failed to queue archive job", err);
    }

    return NextResponse.json({ ...entry, notifiedIds: hodIds });
  } catch (error) {
    console.error("[DAILY_TRACKER_POST]", error);
    return new NextResponse(error instanceof Error ? error.message : "Internal Error", { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();
    const { id, projectCode, hours, summary, blockage, workStatus } = body;

    if (!id) return new NextResponse("ID required", { status: 400 });

    const existing = await prisma.dailyTracker.findUnique({ where: { id } });
    if (!existing || existing.userId !== session.user.id) {
      return new NextResponse("Not authorized to edit this entry", { status: 403 });
    }

    const entry = await prisma.dailyTracker.update({
      where: { id },
      data: {
        projectCode,
        hours: hours ? parseFloat(String(hours)) : undefined,
        summary,
        blockage,
        workStatus
      } as any,
      include: { user: { select: { name: true, employeeId: true, department: true } } }
    });

    await invalidateCachePattern('tracker:*');
    await invalidateCachePattern('attendance:*');

    // Queue ARCHIVE to NAS
    try {
      const { nasArchiverQueue } = await import("@/lib/queue");
      await nasArchiverQueue.add('archive-entry', { entryId: entry.id });
    } catch (err) {
      console.error("Failed to queue archive job", err);
    }

    return NextResponse.json(entry);
  } catch (error) {
    console.error("[DAILY_TRACKER_PUT]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
