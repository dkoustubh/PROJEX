import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import * as XLSX from "xlsx";
import prisma from "@/lib/prisma";

const MODELS = [
  "user", "account", "session", "verificationToken", "repository", "issue", 
  "pullRequest", "comment", "project", "task", "taskLog", "taskComment", 
  "dailyTracker", "microTeam", "notification", "channel", "chatMessage", 
  "chatMessageAttachment", "trackerProject", "userDevice", "passwordResetOtp"
];

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") return new NextResponse("Unauthorized", { status: 401 });

  try {
    const wb = XLSX.utils.book_new();

    for (const model of MODELS) {
        try {
            const data = await (prisma as any)[model].findMany({ take: 10 });
            if (data.length > 0) {
                const ws = XLSX.utils.json_to_sheet(data);
                XLSX.utils.book_append_sheet(wb, ws, model.substring(0, 31)); // sheet names limited to 31 chars
            } else {
                // If empty, create header from schema if possible (simplified here)
                const ws = XLSX.utils.json_to_sheet([{ status: "Empty Table" }]);
                XLSX.utils.book_append_sheet(wb, ws, model.substring(0, 31));
            }
        } catch (e) {
            console.error(`Export failed for ${model}`, e);
        }
    }

    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    return new NextResponse(buf, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="Prisma_Schema_Export.xlsx"'
      }
    });
  } catch (error) {
    console.error("[EXPORT_ERROR]", error);
    return new NextResponse("Export Failed", { status: 500 });
  }
}
