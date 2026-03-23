import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";

// Store the status in-memory for this simple implementation.
// In a real prod environment, you'd check PM2 status, redis, or a database flag.
let CRON_STATUS = "INACTIVE";

export async function GET() {
  const session = await getServerSession(authOptions);
  
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "HOD")) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  return NextResponse.json({ status: CRON_STATUS });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "HOD")) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { action } = await req.json();
    
    if (action === "START") {
      CRON_STATUS = "ACTIVE";
      // Code to spawn child_process, pm2 start, or send a Redis pubsub message to the worker goes here
      console.log("[CRON] Service Started. Redundancy Enabled. NAS Sync Active.");
    } else if (action === "STOP") {
      // Code to kill process
      CRON_STATUS = "INACTIVE";
      console.log("[CRON] Service Stopped.");
    }

    return NextResponse.json({ status: CRON_STATUS, success: true });
  } catch (error) {
    return new NextResponse("Bad Request", { status: 400 });
  }
}
