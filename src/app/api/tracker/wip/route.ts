import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const entries = await (prisma as any).trackerProjectEntry.findMany({
      where: {
        dailyTracker: { userId: session.user.id },
        workStatus: 'WILL_CONTINUE'
      },
      orderBy: {
        dailyTracker: { date: 'desc' }
      },
      select: { 
        projectCode: true, 
        summary: true 
      }
    });

    // Provide the latest summary for each project code
    const wipMap: Record<string, string> = {};
    entries.forEach((e: any) => {
       if (!wipMap[e.projectCode]) wipMap[e.projectCode] = e.summary;
    });

    return NextResponse.json(wipMap);
  } catch (error) {
    console.error("[WIP_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
