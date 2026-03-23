import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import fs from "fs/promises";
import path from "path";

export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  try {
    const { path: filePathParts } = await params;
    const baseDir = process.env.STORAGE_PATH || "/Volumes/Tracker Master Report";
    const fullPath = path.join(baseDir, ...filePathParts);

    // Security check: ensure the path is within the base storage folder
    if (!fullPath.startsWith(baseDir)) {
        return new NextResponse("Forbidden", { status: 403 });
    }

    const fileBuffer = await fs.readFile(fullPath);
    
    const ext = path.extname(fullPath).toLowerCase();
    const contentTypes: Record<string, string> = {
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".gif": "image/gif",
        ".pdf": "application/pdf",
        ".txt": "text/plain",
        ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        ".zip": "application/zip",
    };
    const contentType = contentTypes[ext] || "application/octet-stream";

    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${path.basename(fullPath)}"`,
      },
    });
  } catch (error) {
    console.error("[FILE_SERVE_ERROR]", error);
    return new NextResponse("File Not Found", { status: 404 });
  }
}
