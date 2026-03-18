import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { exec } from "child_process";
import fs from "fs";
import path from "path";
import os from "os";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "ADMIN") return new NextResponse("Unauthorized", { status: 401 });

  try {
    const rootPath = process.cwd();
    const mobilePath = path.join(rootPath, "projex-mobile");

    if (!fs.existsSync(mobilePath)) {
      return new NextResponse("Mobile project folder 'projex-mobile' not found. Please run 'Continue' with Antigravity to create it.", { status: 404 });
    }

    // 1. Automatically detect Local IP Address (Mac-specific 'en0', 'en1' etc)
    const interfaces = os.networkInterfaces();
    let localIp = "localhost";
    
    for (const name of Object.keys(interfaces)) {
      for (const iface of interfaces[name]!) {
        if (!iface.internal && iface.family === "IPv4") {
          localIp = iface.address;
          break;
        }
      }
      if (localIp !== "localhost") break;
    }

    // 2. Update the API service file in the mobile project with the detected IP
    const apiFile = path.join(mobilePath, "src/services/api.ts");
    if (fs.existsSync(apiFile)) {
      let content = fs.readFileSync(apiFile, "utf-8");
      // Use regex to replace localhost with actual IP
      content = content.replace(/const BASE_URL = "http:\/\/localhost:3000\/api";/, `const BASE_URL = "http://${localIp}:3000/api";`);
      fs.writeFileSync(apiFile, content);
    }

    // 3. Command to open a new Terminal window on MacOS and run the launch sequence
    // This allows the user to see the QR code and interact with the CLI
    const shellCommand = `
      osascript -e 'tell app "Terminal"
        do script "cd \\"${mobilePath}\\" && npm install && npx expo start"
        activate
      end tell'
    `;

    exec(shellCommand, (error) => {
      if (error) {
        console.error("[MOBILE_LAUNCH_ERROR]", error);
      }
    });

    return NextResponse.json({
      success: true,
      ip: localIp,
      message: `Launched mobile app at ${localIp}. Check your new Terminal window for the Expo QR code!`,
      instructions: [
        `Detected Local IP: ${localIp}`,
        "1. Updated src/services/api.ts with this IP.",
        "2. Opened a new terminal window.",
        "3. Switched to 'projex-mobile' folder.",
        "4. Running 'npm install'...",
        "5. Starting Expo development server...",
        "6. Scan the QR code shown in Terminal with your phone."
      ]
    });

  } catch (error) {
    console.error("[RUN_MOBILE_APP]", error);
    return new NextResponse("Failed to initiate mobile launch sequence.", { status: 500 });
  }
}
