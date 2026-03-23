import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../auth/[...nextauth]/route";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") return new NextResponse("Unauthorized", { status: 401 });

  try {
    const { serviceId, action } = await req.json();
    
    // Evaluate new status
    let newStatus = "RUNNING";
    if (action === "pause") newStatus = "PAUSED";
    if (action === "stop") newStatus = "STOPPED";
    if (action === "restart") {
      // simulate 1 sec delay, then it goes back to running
      newStatus = "RUNNING";
    }

    // In a PM2 model, this is where exec(`pm2 restart ${serviceId}`) would occur.
    return NextResponse.json({ success: true, newStatus });
  } catch (error) {
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
