import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import * as XLSX from "xlsx";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || (session.user.role !== "ADMIN" && session.user.role !== "HOD")) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    const month = parseInt(searchParams.get("month") || String(new Date().getMonth()));
    const year = parseInt(searchParams.get("year") || String(new Date().getFullYear()));
    let department = searchParams.get("dept");
    if (session.user.role === "HOD") department = session.user.department;

    const startDate = new Date(year, month, 1);
    const endDate = new Date(year, month + 1, 0, 23, 59, 59, 999);

    const trackers = await prisma.dailyTracker.findMany({
      where: {
        userId: userId || undefined,
        user: userId ? undefined : (department ? { department } : undefined),
        date: { gte: startDate, lte: endDate }
      },
      include: {
        user: { select: { name: true, employeeId: true, department: true } }
      },
      orderBy: { date: "asc" }
    }) as any[];

    const data = trackers.map(t => ({
      "Date": new Date(t.date).toLocaleDateString('en-GB'),
      "Employee": t.user.name,
      "Employee ID": t.user.employeeId,
      "Department": t.user.department,
      "Project": t.projectCode,
      "Hours": t.hours,
      "Summary": t.summary,
      "Blockages": t.blockage || "None",
      "Status": t.workStatus,
      "Submitted At": new Date(t.createdAt).toLocaleString()
    }));

    const now = new Date();
    const stamp = `${String(now.getDate()).padStart(2, '0')}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getFullYear()).slice(-2)}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;
    const period = `${String(month + 1).padStart(2, '0')}-${String(year).slice(-2)}`;
    
    let fileName = '';
    if (userId && trackers.length > 0) {
        const u = trackers[0].user;
        const safeName = u.name.split(' ').join('_');
        fileName = `${period}_${u.employeeId}_${safeName}_Download${stamp}.xlsx`;
    } else {
        fileName = `${period}_TEAM_${department || 'IT'}_Download${stamp}.xlsx`;
    }

    const format = searchParams.get("format");
    if (format === "html") {
        const title = userId ? `${period} Tracker Report - ${trackers[0]?.user.name || 'User'}` : `${period} Team Tracker Report - ${department || 'All'}`;
        const headers = ["Date", "Employee", "Emp ID", "Project", "Hrs", "Summary", "Blockages", "Status"];
        const rows = data.map(t => [t.Date, t.Employee, t["Employee ID"], t.Project, t.Hours, t.Summary, t.Blockages, t.Status]);

        const html = `
<!DOCTYPE html>
<html>
<head>
    <title>${title}</title>
    <style>
        body { font-family: sans-serif; padding: 40px; background: #f8fafc; color: #1e293b; }
        .container { max-width: 1200px; margin: 0 auto; background: #fff; padding: 32px; border-radius: 16px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #f1f5f9; padding-bottom: 16px; margin-bottom: 24px; }
        table { width: 100%; border-collapse: collapse; }
        th { background: #1e293b; color: #fff; text-align: left; padding: 12px; font-size: 12px; }
        td { padding: 12px; border-bottom: 1px solid #f1f5f9; font-size: 13px; vertical-align: top; }
        tr:nth-child(even) { background: #f9fafb; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div>
                <h1 style="margin:0; font-size: 24px;">${title}</h1>
                <p style="margin:4px 0 0; color:#64748b; font-size: 12px;">Generated on ${new Date().toLocaleString()}</p>
            </div>
            <div style="font-weight: 900; color: #0f172a;">PROJEX</div>
        </div>
        <table>
            <thead>
                <tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>
            </thead>
            <tbody>
                ${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}
            </tbody>
        </table>
    </div>
</body>
</html>`;
        
        return new NextResponse(html, {
            headers: {
                "Content-Disposition": `attachment; filename="${fileName.replace(".xlsx", ".html")}"`,
                "Content-Type": "text/html"
            }
        });
    }

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(workbook, worksheet, "Daily Trackers");
    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    return new NextResponse(buffer, {
      headers: {
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      }
    });

  } catch (error) {
    console.error("[REPORT_DOWNLOAD_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
