import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";

// Minimal global mock state. A real Redis structure or PM2 bus would map these properly.
let services = {
  cron: "RUNNING",
  notification: "RUNNING",
  chat: "RUNNING",
  calling: "RUNNING",
  attendance: "RUNNING",
  files: "RUNNING",
  analytics: "RUNNING"
};

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") return new NextResponse("Unauthorized", { status: 401 });

  return NextResponse.json({ statuses: services });
}
