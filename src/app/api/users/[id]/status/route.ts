import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session) return new NextResponse("Unauthorized", { status: 401 });
 
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        status: true,
        lastSeen: true
      }
    });

    if (!user) return new NextResponse("User not found", { status: 404 });

    // Mark as offline if last seen > 2 minutes ago
    const isStale = new Date().getTime() - new Date(user.lastSeen).getTime() > 120000;
    const finalStatus = isStale ? "OFFLINE" : user.status;

    return NextResponse.json({ status: finalStatus });
  } catch (error) {
    console.error("[USER_STATUS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
