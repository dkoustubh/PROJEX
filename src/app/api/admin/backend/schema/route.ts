import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import fs from "fs/promises";
import path from "path";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") return new NextResponse("Unauthorized", { status: 401 });

  try {
    const schemaPath = path.join(process.cwd(), "prisma", "schema.prisma");
    const content = await fs.readFile(schemaPath, "utf-8");

    return new NextResponse(content, {
      headers: {
        "Content-Type": "text/plain",
        "Content-Disposition": 'attachment; filename="schema.prisma"'
      }
    });
  } catch (error) {
    console.error("[SCHEMA_EXPORT_ERROR]", error);
    return new NextResponse("Failed to export schema file", { status: 500 });
  }
}
