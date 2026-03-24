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

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(workbook, worksheet, "Daily Trackers");
    
    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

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
