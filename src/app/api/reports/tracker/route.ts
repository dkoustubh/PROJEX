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
    const department = searchParams.get("dept") || session.user.department;

    if (!department && !userId) return new NextResponse("Department or User ID required", { status: 400 });

    const startDate = new Date(year, month, 1);
    const endDate = new Date(year, month + 1, 0, 23, 59, 59, 999);

    const trackers = await prisma.dailyTracker.findMany({
      where: {
        userId: userId || undefined,
        user: userId ? undefined : { department },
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

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(workbook, worksheet, "Daily Trackers");
    
    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    const fileName = userId 
      ? `TrackerReport_${trackers[0]?.user.name || 'User'}_${month + 1}_${year}.xlsx`
      : `TeamReport_${department || 'IT'}_${month + 1}_${year}.xlsx`;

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
