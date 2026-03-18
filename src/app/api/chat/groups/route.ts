import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  try {
    const groups = await (prisma as any).chatGroup.findMany({
      where: {
        members: {
          some: { id: session.user.id }
        }
      },
      include: {
        members: {
          select: { id: true, name: true, employeeId: true, image: true, department: true }
        }
      }
    });
    return NextResponse.json(groups);
  } catch (error) {
    console.error("[GROUPS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  try {
    const { name, memberIds, image } = await req.json();

    if (!name || !memberIds || memberIds.length === 0) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    // Always include the creator in members
    const allMemberIds = Array.from(new Set([...memberIds, session.user.id]));

    const group = await (prisma as any).chatGroup.create({
      data: {
        name,
        image,
        department: (session.user as any).department,
        ownerId: session.user.id,
        members: {
          connect: allMemberIds.map(id => ({ id }))
        }
      },
      include: {
        members: true
      }
    });

    return NextResponse.json(group);
  } catch (error) {
    console.error("[GROUPS_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
