import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { date, leaveType, punchIn, punchOut } = await req.json();

    const entryDate = new Date(date);
    const dateOnly = entryDate.toISOString().split('T')[0];

    // Check if entry already exists for this day
    const existing = await prisma.dailyTracker.findFirst({
      where: {
        userId: session.user.id,
        date: {
          gte: new Date(dateOnly + "T00:00:00.000Z"),
          lte: new Date(dateOnly + "T23:59:59.999Z")
        }
      }
    });

    if (existing) {
      await prisma.dailyTracker.update({
        where: { id: existing.id },
        data: {
          workStatus: leaveType === 'FULL' ? 'ABSENT' : 'LEAVE',
          leaveType,
          punchIn: punchIn || null,
          punchOut: punchOut || null,
          hours: leaveType === 'FULL' ? 0 : 4,
          summary: `Leave: ${leaveType}`
        } as any
      });
    } else {
      await prisma.dailyTracker.create({
        data: {
          userId: session.user.id,
          date: entryDate,
          workStatus: leaveType === 'FULL' ? 'ABSENT' : 'LEAVE',
          leaveType,
          punchIn: punchIn || null,
          punchOut: punchOut || null,
          hours: leaveType === 'FULL' ? 0 : 4,
          summary: `Leave: ${leaveType}`
        } as any
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[LEAVE_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
