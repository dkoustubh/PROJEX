import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import redis from "@/lib/redis";

// Known models in schema.prisma
const MODELS = [
  "user", "account", "session", "verificationToken", "repository", "issue", 
  "pullRequest", "comment", "project", "task", "taskLog", "taskComment", 
  "dailyTracker", "microTeam", "notification", "channel", "chatMessage", 
  "chatMessageAttachment", "trackerProject", "userDevice", "passwordResetOtp"
];

async function logChange(model: string, action: string, id: string) {
  const change = {
    model,
    action,
    id,
    timestamp: new Date().toISOString()
  };
  // Store the last 50 changes in Redis
  try {
    await redis.lpush('db_changes', JSON.stringify(change));
    await redis.ltrim('db_changes', 0, 49);
  } catch (e) {
    console.error("Failed to log change to Redis", e);
  }
}

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user.role !== "ADMIN" && session.user.role !== "HOD")) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const model = searchParams.get("model");
    const getChanges = searchParams.get("changes") === "true";

    if (getChanges) {
      const changes = await redis.lrange('db_changes', 0, -1);
      return NextResponse.json(changes.map(c => JSON.parse(c)));
    }

    if (!model) {
      // List all models with counts
      const counts = await Promise.all(MODELS.map(async (m) => {
        try {
          const count = await (prisma as any)[m].count();
          return { name: m, count };
        } catch {
          return { name: m, count: 0 };
        }
      }));
      return NextResponse.json(counts);
    }

    if (!MODELS.includes(model)) {
      return new NextResponse("Invalid model", { status: 400 });
    }

    // Fetch data for the model
    const data = await (prisma as any)[model].findMany({
      take: 100, // Limit for performance
      orderBy: { createdAt: 'desc' },
    }).catch(async () => {
      // Handle models without createdAt
      return (prisma as any)[model].findMany({ take: 100 });
    });

    return NextResponse.json(data);
  } catch (error) {
    console.error("[BACKEND_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();
    const { model, data, password } = body;

    if (password !== "Ats12345*") return new NextResponse("Invalid security password", { status: 403 });
    if (!MODELS.includes(model)) return new NextResponse("Invalid model", { status: 400 });

    const result = await (prisma as any)[model].create({ data });
    await logChange(model, "CREATE", result.id || "N/A");
    
    return NextResponse.json(result);
  } catch (error: any) {
    return new NextResponse(error.message, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();
    const { model, id, data, password } = body;

    if (password !== "Ats12345*") return new NextResponse("Invalid security password", { status: 403 });
    if (!MODELS.includes(model)) return new NextResponse("Invalid model", { status: 400 });

    const result = await (prisma as any)[model].update({
      where: { id },
      data
    });
    await logChange(model, "UPDATE", id);

    return NextResponse.json(result);
  } catch (error: any) {
    return new NextResponse(error.message, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") return new NextResponse("Unauthorized", { status: 401 });

    const { searchParams } = new URL(req.url);
    const model = searchParams.get("model");
    const id = searchParams.get("id");
    const password = searchParams.get("password");

    if (password !== "Ats12345*") return new NextResponse("Invalid security password", { status: 403 });
    if (!model || !MODELS.includes(model) || !id) return new NextResponse("Missing parameters", { status: 400 });

    const result = await (prisma as any)[model].delete({
      where: { id }
    });
    await logChange(model, "DELETE", id);

    return NextResponse.json(result);
  } catch (error: any) {
    return new NextResponse(error.message, { status: 500 });
  }
}
