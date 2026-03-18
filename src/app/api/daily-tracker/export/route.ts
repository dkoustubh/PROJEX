import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import * as XLSX from "xlsx";

interface TrackerEntry {
  date: Date | string;
  projectCode: string;
  hours: number;
  summary: string;
  workStatus: string;
  user: { name: string | null; employeeId: string | null; department: string | null };
}

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return new NextResponse("Unauthorized", { status: 401 });
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return new NextResponse("User not found", { status: 404 });

    if (user.role !== "ADMIN" && user.role !== "HOD") {
      return new NextResponse("Only Admin or HOD can export reports", { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const targetUserId = searchParams.get("userId");
    const targetDept = searchParams.get("dept");

    let entries: TrackerEntry[];
    let filename: string;

    if (targetUserId) {
      // Individual report
      entries = await prisma.dailyTracker.findMany({
        where: { userId: targetUserId },
        include: { user: { select: { name: true, employeeId: true, department: true } } },
        orderBy: { date: "desc" }
      });
      const targetUser = await prisma.user.findUnique({ where: { id: targetUserId }, select: { name: true, employeeId: true } });
      filename = `Tracker_${targetUser?.employeeId || targetUserId}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    } else {
      // Team report
      const whereClause: any = {};
      
      if (user.role === "ADMIN") {
        if (targetDept) {
          whereClause.user = { department: targetDept };
        }
      } else {
        whereClause.user = { department: user.department! };
      }

      entries = await prisma.dailyTracker.findMany({
        where: whereClause,
        include: { user: { select: { name: true, employeeId: true, department: true } } },
        orderBy: { date: "desc" }
      });

      const deptName = (user.role === "ADMIN" && targetDept) ? targetDept : (user.department || "All");
      filename = `TeamTracker_${deptName.replace(/\s/g, "_")}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    }

    if (entries.length === 0) {
      return new NextResponse("No tracker entries found", { status: 404 });
    }

    const rows = entries.map((e) => ({
      "Date": new Date(e.date).toLocaleDateString("en-IN"),
      "Employee Name": e.user.name || "",
      "Employee ID": e.user.employeeId || "",
      "Department": e.user.department || "",
      "Project Code": e.projectCode,
      "Hours": e.hours,
      "Summary": e.summary,
      "Work Status": e.workStatus === "COMPLETED" ? "Completed" : e.workStatus === "INCOMPLETE" ? "Incomplete" : "Will Continue Tomorrow",
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);

    // Auto-size columns
    if (rows.length > 0) {
      const colWidths = Object.keys(rows[0]).map((key) => ({
        wch: Math.max(key.length, ...rows.map((r) => String(r[key as keyof typeof r]).length)) + 2
      }));
      ws["!cols"] = colWidths;
    }

    XLSX.utils.book_append_sheet(wb, ws, "Daily Tracker");

    // Add attendance summary sheet
    const userGroups = new Map<string, { name: string; employeeId: string; department: string; totalHours: number; daysWorked: Set<string> }>();
    entries.forEach((e) => {
      const key = e.user.employeeId || e.user.name || "unknown";
      if (!userGroups.has(key)) {
        userGroups.set(key, {
          name: e.user.name || "", employeeId: e.user.employeeId || "",
          department: e.user.department || "", totalHours: 0, daysWorked: new Set()
        });
      }
      const group = userGroups.get(key)!;
      group.totalHours += e.hours;
      group.daysWorked.add(new Date(e.date).toISOString().slice(0, 10));
    });

    const summaryRows = Array.from(userGroups.values()).map((g) => ({
      "Employee Name": g.name,
      "Employee ID": g.employeeId,
      "Department": g.department,
      "Total Hours": g.totalHours,
      "Days Worked": g.daysWorked.size,
    }));

    if (summaryRows.length > 0) {
      const ws2 = XLSX.utils.json_to_sheet(summaryRows);
      XLSX.utils.book_append_sheet(wb, ws2, "Summary");
    }

    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    return new NextResponse(buf, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      }
    });
  } catch (error) {
    console.error("[EXPORT]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
