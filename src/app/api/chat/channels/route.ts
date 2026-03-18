import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return new NextResponse("Unauthorized", { status: 401 });

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return new NextResponse("User not found", { status: 404 });

    // Users see the "General" channel AND any channel matching their department
    const channels = await prisma.channel.findMany({
      where: {
        OR: [
          { department: null },
          { department: user.department }
        ]
      },
      orderBy: { name: "asc" }
    });

    return NextResponse.json(channels);
  } catch (error) {
    console.error("[CHAT_CHANNELS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
