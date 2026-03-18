import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import fs from "fs/promises";
import path from "path";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") return new NextResponse("Unauthorized", { status: 401 });

  try {
    const dbPath = path.join(process.cwd(), "prisma", "dev.db");
    const dbBuffer = await fs.readFile(dbPath);

    return new NextResponse(dbBuffer, {
      headers: {
        "Content-Type": "application/x-sqlite3",
        "Content-Disposition": `attachment; filename="database_backup_${Date.now()}.db"`
      }
    });
  } catch (error) {
    console.error("[BACKUP_ERROR]", error);
    return new NextResponse("Backup Failed", { status: 500 });
  }
}
