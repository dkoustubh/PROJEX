import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import fs from "fs";
import path from "path";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

const BASE_NAS_PATH = process.env.NAS_PATH || "/Volumes/Tracker Master Report";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return new NextResponse("ID required", { status: 400 });

    const entry = await prisma.dailyTracker.findUnique({
      where: { id },
      include: { user: { select: { employeeId: true, name: true, department: true } } }
    }) as any;

    if (!entry) return new NextResponse("Entry not found", { status: 404 });

    // Authorization: Admin/HOD or the user themselves
    const isMe = entry.userId === session.user.id;
    const isAdmin = session.user.role === "ADMIN";
    const isDeptHOD = session.user.role === "HOD" && (session.user as any).department === entry.user.department;

    if (!isMe && !isAdmin && !isDeptHOD) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    let filePath = "";

    // PRIORITY 1: New Versioned Structure from DB
    if (entry.filePath && entry.version) {
        filePath = path.join(entry.filePath, `v${entry.version}.html`);
    } 
    
    // PRIORITY 2: Legacy Fallback
    if (!filePath || !fs.existsSync(filePath)) {
        const d = new Date(entry.date);
        const year = d.getFullYear().toString();
        const month = d.toLocaleString('default', { month: 'long' });
        const day = d.getDate().toString().padStart(2, '0');
        const safeName = (entry.user.name || 'Unknown').replace(/\s+/g, '_');
        const dept = entry.user.department || 'General';
        const employeeFolder = `${entry.user.employeeId}_${safeName}`;
        const filename = `${entry.user.employeeId}_${d.toISOString().split('T')[0]}.html`;
        filePath = path.join(process.cwd(), 'Tracker Master Data', dept, employeeFolder, year, month, day, filename);
    }

    if (!fs.existsSync(filePath)) {
      return new NextResponse("Archive HTML not found on NAS. Check if file exists at: " + filePath, { status: 404 });
    }

    const html = fs.readFileSync(filePath, 'utf-8');
    
    return new NextResponse(html, {
      headers: { 'Content-Type': 'text/html' }
    });

  } catch (error) {
    console.error("[VIEW_ARCHIVE_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
