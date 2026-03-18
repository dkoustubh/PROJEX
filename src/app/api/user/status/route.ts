import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Find all online users
  const onlineUsers = await prisma.user.findMany({
    where: { 
      status: "ONLINE",
      // Exclude users who haven't been seen in 15 minutes
      lastSeen: {
        gte: new Date(Date.now() - 15 * 60 * 1000)
      }
    },
    select: {
      id: true,
      name: true,
      email: true,
      status: true,
      lastSeen: true,
    }
  });

  return NextResponse.json(onlineUsers);
}

// Update the user's status 
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { status } = await req.json();

  if (!["ONLINE", "OFFLINE", "BUSY"].includes(status)) {
    return NextResponse.json({ error: "Invalid status string" }, { status: 400 });
  }

  const updatedUser = await prisma.user.update({
    where: { id: session.user.id },
    data: {
      status,
      lastSeen: new Date()
    }
  });

  return NextResponse.json(updatedUser);
}
