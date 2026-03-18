import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import fs from "fs";
import path from "path";

const BASE_NAS_PATH = process.env.NAS_PATH || "/Volumes/Tracker Master Report";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { searchParams } = new URL(req.url);
    const subPath = searchParams.get("path") || "";
    
    // Security: Prevent path traversal
    const safePath = path.normalize(subPath).replace(/^(\.\.(\/|\\|$))+/, '');
    const fullPath = path.join(BASE_NAS_PATH, safePath);

    if (!fs.existsSync(fullPath)) {
        return new NextResponse("File not found", { status: 404 });
    }

    const stats = fs.statSync(fullPath);
    if (stats.isDirectory()) {
        return new NextResponse("Cannot view a directory", { status: 400 });
    }

    const fileContent = fs.readFileSync(fullPath);
    const contentType = getContentType(fullPath);

    return new NextResponse(fileContent, {
        headers: {
            "Content-Type": contentType,
            "Content-Disposition": contentType.includes("octet-stream") ? `attachment; filename="${path.basename(fullPath)}"` : "inline"
        }
    });

  } catch (error) {
    console.error("[ARCHIVE_VIEW_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

function getContentType(filePath: string) {
    const ext = path.extname(filePath).toLowerCase();
    switch (ext) {
        case ".html": return "text/html";
        case ".json": return "application/json";
        case ".xlsx": return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
        default: return "application/octet-stream";
    }
}
