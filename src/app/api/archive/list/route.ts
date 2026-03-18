import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import fs from "fs";
import path from "path";
import prisma from "@/lib/prisma";

const BASE_NAS_PATH = process.env.NAS_PATH || "/Volumes/Tracker Master Report";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const me = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { role: true, department: true }
    });

    if (!me) return new NextResponse("User not found", { status: 404 });

    const { searchParams } = new URL(req.url);
    let subPath = searchParams.get("path") || "";
    
    // 🔐 RBAC LOGIC
    if (me.role === "HOD" && me.department) {
        const myDept = me.department.replace(/\//g, '-');
        
        // If they request root or blank, put them in their department
        if (!subPath || subPath === "." || subPath === "/") {
            subPath = myDept;
        } else {
            // Check if requested path starts with their department
            const normalizedSub = path.normalize(subPath).replace(/^(\.\.(\/|\\|$))+/, '');
            if (!normalizedSub.startsWith(myDept)) {
                return new NextResponse("Forbidden: Access restricted to your department", { status: 403 });
            }
            subPath = normalizedSub;
        }
    } else if (me.role !== "ADMIN") {
        // Regular users can't browse the archive (only view their own files via specific links)
        return new NextResponse("Forbidden", { status: 403 });
    }

    // Security: Prevent path traversal
    const safePath = path.normalize(subPath).replace(/^(\.\.(\/|\\|$))+/, '');
    const fullPath = path.join(BASE_NAS_PATH, safePath);

    if (!fs.existsSync(fullPath)) {
        return new NextResponse("Path not found", { status: 404 });
    }

    const stats = fs.statSync(fullPath);
    if (!stats.isDirectory()) {
        return new NextResponse("Not a directory", { status: 400 });
    }

    const entries = fs.readdirSync(fullPath, { withFileTypes: true });
    
    const results = entries.filter(d => !d.name.startsWith('.')).map(dirent => {
        const entryPath = path.join(fullPath, dirent.name);
        try {
            const entryStats = fs.statSync(entryPath);
            return {
                name: dirent.name,
                isDirectory: dirent.isDirectory(),
                size: entryStats.size,
                updatedAt: entryStats.mtime,
                path: path.join(safePath, dirent.name)
            };
        } catch (e) {
            return null;
        }
    }).filter(Boolean).sort((a: any, b: any) => {
        if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
        return b.updatedAt.getTime() - a.updatedAt.getTime();
    });

    return NextResponse.json({
        currentPath: safePath,
        breadcrumbs: safePath.split(path.sep).filter(Boolean),
        entries: results
    });

  } catch (error) {
    console.error("[ARCHIVE_LIST_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
