import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q");

    if (!query || query.length < 2) {
      return NextResponse.json([]);
    }

    const employees = await prisma.employeeRecord.findMany({
      where: {
        OR: [
          { name: { contains: query } },
          { employeeId: { contains: query } },
          { name: { contains: query.charAt(0).toUpperCase() + query.slice(1) } }
        ]
      },
      take: 10
    });


    return NextResponse.json(employees);
  } catch (error) {
    console.error("[SEARCH_EMPLOYEES_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
