import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import prisma from "@/lib/prisma";
import { gitService } from "@/lib/git";

import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { name, description, isPrivate } = await req.json();

    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!user) return new NextResponse("User not found", { status: 404 });

    // Clean up repo name (simple slugify)
    const repoName = name.toLowerCase().replace(/[^a-z0-9-]/g, '-');

    // 1. Create DB entry
    const repo = await prisma.repository.create({
      data: {
        name: repoName,
        description,
        isPrivate: isPrivate || false,
        ownerId: user.id
      }
    });

    // 2. Initialize OS bare repository
    await gitService.createRepository(user.id, repoName);

    return NextResponse.json(repo);
  } catch (error: unknown) {
    console.error("[REPOS_POST]", error);
    if (error instanceof Error) return new NextResponse(error.message, { status: 500 });
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });
    
    if (!user) return new NextResponse("User not found", { status: 404 });

    const repos = await prisma.repository.findMany({
      where: { ownerId: user.id },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json(repos);
  } catch (error) {
    console.error("[REPOS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
