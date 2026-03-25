import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { setCachedData, getCachedData } from "@/lib/redis";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const userRole = session.user.role;
    const userDept = session.user.department || "";

    const allProjects = await prisma.project.findMany({
      include: {
        owner: { select: { id: true, name: true, employeeId: true } },
        _count: { select: { tasks: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    const projects = allProjects.filter((p: any) => {
      if (userRole === "ADMIN") return true;
      
      const onboarded = typeof p.onboardedDepts === "string" ? JSON.parse(p.onboardedDepts || "[]") : (p.onboardedDepts || []);
      const pinned = typeof p.pinnedDepts === "string" ? JSON.parse(p.pinnedDepts || "[]") : (p.pinnedDepts || []);

      return p.department === userDept || onboarded.includes(userDept) || pinned.includes(userDept);
    });

    return NextResponse.json(projects);
  } catch (error) {
    console.error("[PROJECTS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();
    const { name, description } = body;
    let { department } = body;
    
    if (!name) return new NextResponse("Name is required", { status: 400 });

    const role = session.user.role;
    const userDept = session.user.department?.replace(" - ", " – ") || "";

    // HODs and users can only create projects for their own department
    if (role !== "ADMIN") {
      department = userDept;
    }

    const project = await prisma.project.create({
      data: {
        name,
        description,
        department: department || userDept,
        ownerId: session.user.id
      }
    });

    // Invalidate project cache
    // Note: In a real app, you'd want a more sophisticated cache invalidation
    
    return NextResponse.json(project);
  } catch (error) {
    console.error("[PROJECTS_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id, name, description, department } = await req.json();
    if (!id) return new NextResponse("ID is required", { status: 400 });

    const project = await prisma.project.update({
      where: { id },
      data: { name, description, department }
    });

    return NextResponse.json(project);
  } catch (error) {
    console.error("[PROJECTS_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return new NextResponse("ID is required", { status: 400 });

    await prisma.project.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[PROJECTS_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
