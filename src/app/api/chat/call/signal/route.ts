import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

// GET: Fetch pending signals for the current user
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return new NextResponse("Unauthorized", { status: 401 });
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return new NextResponse("User not found", { status: 404 });

    const signals = await (prisma as any).callSignal.findMany({
      where: { toId: user.id },
      orderBy: { createdAt: "asc" }
    });

    // Delete signals after consumption to keep it clean (one-time deliver)
    if (signals.length > 0) {
      await (prisma as any).callSignal.deleteMany({
        where: { id: { in: signals.map((s: any) => s.id) } }
      });
    }

    return NextResponse.json(signals);
  } catch (error) {
    console.error("[CALL_SIGNAL_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// POST: Send a signal
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return new NextResponse("Unauthorized", { status: 401 });
    const sender = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!sender) return new NextResponse("User not found", { status: 404 });

    const { toId, type, data } = await req.json();

    const signal = await (prisma as any).callSignal.create({
      data: {
        fromId: sender.id,
        toId,
        type,
        data: typeof data === 'string' ? data : JSON.stringify(data)
      }
    });

    return NextResponse.json(signal);
  } catch (error) {
    console.error("[CALL_SIGNAL_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
