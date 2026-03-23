import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";
import fs from "fs";
import path from "path";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  
  if (!session || session.user.role !== "ADMIN") {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const formData = await req.formData() as any;
    const type = formData.get("type") as string;
    const file = formData.get("file") as File;

    if (!file || !type) {
      return new NextResponse("Missing file or type", { status: 400 });
    }

    // Determine target filename based on type
    let targetFileName = "";
    if (type === "mobile") targetFileName = "projexxx-vertical.jpeg";
    else if (type === "desktop") targetFileName = "projexxx-horizontal.jpeg";
    else if (type === "favicon") targetFileName = "favicon.ico";
    else return new NextResponse("Invalid type", { status: 400 });

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    // Save to the public folder. In a Next.js custom server (intranet), this works and updates live.
    const publicPath = path.join(process.cwd(), "public", targetFileName);
    fs.writeFileSync(publicPath, buffer);

    return NextResponse.json({ success: true, path: `/${targetFileName}` });
  } catch (error) {
    console.error("[UPLOAD_ERROR]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
