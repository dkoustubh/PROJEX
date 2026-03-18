import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import getServerSession from "next-auth/next";
import { authOptions } from "../../auth/[...nextauth]/route";
import { getSocket } from "@/lib/socket";

export async function POST(req: Request) {
  try {
    const session = await (getServerSession as any)(authOptions);
    if (!session?.user?.email) return new NextResponse("Unauthorized", { status: 401 });

    const sender = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!sender || (sender.role !== "ADMIN" && sender.role !== "HOD")) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const resBody = await req.json();
    const { message, type, department } = resBody;

    if (!message) return new NextResponse("Message is required", { status: 400 });

    const broadcastData = {
      message,
      type: type || "NOTICE", // NOTICE or URGENT
      sender: sender.name || "System",
      department: (sender.role === "ADMIN" && department) ? department : sender.department,
    };

    // Emit via socket to all relevant users
    // If Admin, it's global (unless dept specified). If HOD, it's department only.
    console.log("[BROADCAST] Distributing broadcast from:", sender.name);
    
    // In a real multi-user env, the socket server would handle rooms.
    // For now, we emit to the current socket and assume the broadcaster broadcasts globally or to dept.
    const socket = getSocket(sender.id);
    socket.emit("broadcast:send", broadcastData);

    // Also save as a high-priority notification in DB for persistence
    const targetUsers = await prisma.user.findMany({
        where: {
            approvalStatus: "APPROVED",
            department: (sender.role === "ADMIN" && !department) ? undefined : broadcastData.department,
        },
        select: { id: true }
    });

    if (targetUsers.length > 0) {
        await prisma.notification.createMany({
            data: targetUsers.map(u => ({
                type: "BROADCAST",
                message: `[BROADCAST] ${message}`,
                userId: u.id,
            }))
        });
    }

    return NextResponse.json({ success: true, count: targetUsers.length });
  } catch (error) {
    console.error("[BROADCAST_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
