import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/prisma";
import fs from "fs/promises";
import path from "path";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  try {
    const formData = await req.formData() as any;
    const files = (formData.getAll("files") || []) as File[];

    if (files.length === 0) {
      return new NextResponse("No files uploaded", { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { department: true }
    });
    const dept = user?.department || "General";
    const deptFolder = dept.replace(/[^a-z0-9]/gi, '_');

    const baseDir = process.env.STORAGE_PATH || "/Volumes/Tracker Master Report";
    const uploadDir = path.join(baseDir, deptFolder);
    
    try {
      await fs.mkdir(uploadDir, { recursive: true });
    } catch (e) {
      console.error("Error creating directory", e);
    }

    const attachments = [];

    for (const file of files) {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const uniqueName = `${Date.now()}-${file.name.replace(/\s+/g, "_")}`;
      const filePath = path.join(uploadDir, uniqueName);
      await fs.writeFile(filePath, buffer);

      const url = `/api/chat/files/${deptFolder}/${uniqueName}`;

      attachments.push({
        name: file.name,
        url,
        type: file.type,
        size: file.size,
        localPath: filePath
      });
    }

    return NextResponse.json(attachments);
  } catch (error) {
    console.error("[UPLOAD_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
