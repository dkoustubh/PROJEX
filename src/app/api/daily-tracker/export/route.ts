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
    const format = searchParams.get("format");

    if (format === "html") {
      const title = targetUserId ? `Individual Tracker Report - ${entries[0]?.user.name}` : `Team Tracker Report - ${filename.split('_')[1]}`;
      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>${title}</title>
          <style>
            body { font-family: 'Inter', system-ui, -apple-system, sans-serif; padding: 40px; color: #1e293b; background: #f8fafc; }
            .header { margin-bottom: 30px; display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; }
            .header h1 { margin: 0; font-size: 24px; font-weight: 800; color: #0f172a; }
            .header p { margin: 5px 0 0; font-size: 14px; color: #64748b; }
            .section-title { font-size: 16px; font-weight: 700; margin: 30px 0 15px; color: #334155; text-transform: uppercase; letter-spacing: 0.05em; }
            table { width: 100%; border-collapse: collapse; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); margin-bottom: 30px; }
            th { background: #f1f5f9; padding: 12px 15px; text-align: left; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase; }
            td { padding: 12px 15px; border-bottom: 1px solid #f1f5f9; font-size: 13px; color: #334155; }
            tr:last-child td { border-bottom: none; }
            .status { display: inline-block; padding: 4px 10px; borderRadius: 20px; fontSize: 11px; fontWeight: 800; text-transform: uppercase; }
            .footer { margin-top: 50px; font-size: 12px; color: #94a3b8; text-align: center; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1>PROJEX Activity Report</h1>
              <p>${title}</p>
            </div>
            <div style="text-align: right">
              <p style="font-weight: 700; color: #1e293b">Generated on</p>
              <p>${new Date().toLocaleString('en-IN')}</p>
            </div>
          </div>

          <div class="section-title">Personnel Summary</div>
          <table>
            <thead>
              <tr>
                <th>Member</th>
                <th>Employee ID</th>
                <th>Total Hours</th>
                <th>Days Worked</th>
              </tr>
            </thead>
            <tbody>
              ${summaryRows.map(g => `
                <tr>
                  <td style="font-weight: 700">${g["Employee Name"]}</td>
                  <td>${g["Employee ID"]}</td>
                  <td style="color: #4f46e5; font-weight: 800">${g["Total Hours"]} hrs</td>
                  <td>${g["Days Worked"]} days</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="section-title">Detailed Activity Log</div>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Employee</th>
                <th>Project</th>
                <th>Hours</th>
                <th>Summary of Work</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${entries.map(e => `
                <tr>
                  <td>${new Date(e.date).toLocaleDateString("en-IN")}</td>
                  <td style="font-weight: 600">${e.user.name}</td>
                  <td>${e.projectCode}</td>
                  <td style="font-weight: 700">${e.hours}</td>
                  <td>${e.summary}</td>
                  <td>${e.workStatus}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="footer">
            &copy; ${new Date().getFullYear()} PROJEX Management Systems. Confidentially Printed.
          </div>
        </body>
        </html>
      `;
      return new NextResponse(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Disposition": `inline; filename="${filename.replace('.xlsx', '.html')}"`,
        }
      });
    }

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
