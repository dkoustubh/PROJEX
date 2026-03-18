import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    const role = (session.user as any).role;

    let where: any = {};
    if (role === "ADMIN") {
      // Admin sees all, or can filter by userId
      if (userId) where.userId = userId;
    } else {
      // Users only see their own
      where.userId = session.user.id;
    }

    const grievances = await (prisma as any).grievance.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            employeeId: true,
            department: true,
            image: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json(grievances);
  } catch (error) {
    console.error("[GRIEVANCES_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { query, imageUrl } = await req.json();

    if (!query) {
      return new NextResponse("Query is required", { status: 400 });
    }

    const grievance = await (prisma as any).grievance.create({
      data: {
        userId: session.user.id,
        query,
        imageUrl,
        status: "OPEN"
      }
    });

    return NextResponse.json(grievance);
  } catch (error) {
    console.error("[GRIEVANCES_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const role = (session.user as any).role;
    if (role !== "ADMIN") {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const { id, adminReply, markRead } = await req.json();

    const data: any = {};
    if (adminReply !== undefined) {
      data.adminReply = adminReply;
      data.status = "CLOSED"; // Automatically close if replied? Or keep open? User said "like raise a ticket"
    }
    if (markRead) {
      data.readAt = new Date();
    }

    const grievance = await (prisma as any).grievance.update({
      where: { id },
      data
    });

    return NextResponse.json(grievance);
  } catch (error) {
    console.error("[GRIEVANCES_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
