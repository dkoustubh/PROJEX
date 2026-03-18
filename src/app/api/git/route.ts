import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { gitService } from "@/lib/git";

import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const ownerId = searchParams.get("ownerId");
    const repoName = searchParams.get("repoName");
    const action = searchParams.get("action");
    const branch = searchParams.get("branch") || 'main'; // Provide default
    const path = searchParams.get("path") || '';

    if (!ownerId || !repoName || !action) {
      return new NextResponse("Missing parameters", { status: 400 });
    }

    let data;

    switch (action) {
      case 'branches':
        data = await gitService.getBranches(ownerId, repoName);
        break;
      case 'commits':
        data = await gitService.getCommits(ownerId, repoName, branch);
        break;
      case 'tree':
        data = await gitService.getTree(ownerId, repoName, branch, path);
        break;
      case 'file':
        data = await gitService.getFileContent(ownerId, repoName, branch, path);
        // If they just want file content as JSON string
        return NextResponse.json({ content: data });
      default:
        return new NextResponse("Invalid action", { status: 400 });
    }

    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error("[GIT_API_GET]", error);
    if (error instanceof Error) return new NextResponse(error.message, { status: 500 });
    return new NextResponse("Internal Error", { status: 500 });
  }
}
