import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import fs from "fs/promises";
import path from "path";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") return new NextResponse("Unauthorized", { status: 401 });

  try {
    const formData = await req.formData() as any;
    const file = formData.get("file") as File;
    const password = formData.get("password") as string;

    if (password !== "Ats12345*") return new NextResponse("Invalid Security Password", { status: 403 });
    if (!file) return new NextResponse("No file uploaded", { status: 400 });

    const buffer = Buffer.from(await file.arrayBuffer());
    const dbPath = path.join(process.cwd(), "prisma", "dev.db");
    
    // Create a safety backup of current state before overwriting
    await fs.copyFile(dbPath, `${dbPath}.old`);
    
    await fs.writeFile(dbPath, buffer);

    return new NextResponse("Restore successful", { status: 200 });
  } catch (error) {
    console.error("[RESTORE_ERROR]", error);
    return new NextResponse("Restore Failed", { status: 500 });
  }
}
