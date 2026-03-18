import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { date, action } = await req.json(); // action: 'ABSENT' or 'CANCEL'
    if (!date) return new NextResponse("Missing date", { status: 400 });

    const d = new Date(date);
    d.setHours(12, 0, 0, 0); // Noon to avoid TZ issues

    if (action === 'ABSENT') {
      // Create a marker in DailyTracker with status ABSENT
      await (prisma as any).dailyTracker.create({
        data: {
          date: d,
          userId: session.user.id,
          projectCode: 'ABSENT',
          hours: 0,
          summary: 'Marked Absent',
          workStatus: 'ABSENT'
        }
      });
    } else if (action === 'CANCEL') {
      await (prisma as any).dailyTracker.deleteMany({
        where: {
          userId: session.user.id,
          date: { gte: new Date(d.setHours(0,0,0,0)), lte: new Date(d.setHours(23,59,59,999)) },
          workStatus: 'ABSENT'
        }
      });
    }

    return new NextResponse("Success", { status: 200 });
  } catch (error) {
    console.error("[ABSENT_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
