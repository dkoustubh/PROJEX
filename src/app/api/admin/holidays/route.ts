import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET() {
  try {
    const holidays = await (prisma as any).holiday.findMany({
      orderBy: { date: 'asc' }
    });
    return NextResponse.json(holidays);
  } catch (error) {
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== "ADMIN" && session?.user?.role !== "HOD") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { date, title, type } = await req.json();
    if (!date || !title) return new NextResponse("Missing fields", { status: 400 });

    const d = new Date(date);
    d.setHours(0,0,0,0);

    const holiday = await (prisma as any).holiday.upsert({
      where: { date: d },
      update: { title, type: type || 'CUSTOM' },
      create: { date: d, title, type: type || 'CUSTOM' }
    });

    return NextResponse.json(holiday);
  } catch (error) {
    console.error("[HOLIDAY_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== "ADMIN" && session?.user?.role !== "HOD") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return new NextResponse("Missing ID", { status: 400 });

    await (prisma as any).holiday.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return new NextResponse("Internal Error", { status: 500 });
  }
}
