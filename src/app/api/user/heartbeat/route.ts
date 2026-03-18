import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  const { status, isActivity } = await req.json();
  const userId = session.user.id;

  try {
    const data: any = {
      status: status || "ONLINE",
      lastSeen: new Date(),
      ipAddress: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "127.0.0.1"
    };

    if (isActivity) {
      data.lastActivity = new Date();
    }

    await prisma.user.update({
      where: { id: userId },
      data
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[HEARTBEAT_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
