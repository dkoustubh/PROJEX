import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../auth/[...nextauth]/route";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") return new NextResponse("Unauthorized", { status: 401 });

  try {
    const { action } = await req.json();
    
    // Hard mock fail simulation. Real logic kills Node clustering logic.
    const failedServices = [];
    if (Math.random() > 0.85) failedServices.push("CRON Scheduler Service");
    if (Math.random() > 0.95) failedServices.push("NAS File Storage Wrapper");

    if (failedServices.length > 0) {
      return NextResponse.json({ success: false, failed: failedServices });
    }

    return NextResponse.json({ success: true, failed: [] });
  } catch (error) {
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
