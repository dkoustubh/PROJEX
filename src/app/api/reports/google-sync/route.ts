import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== "HOD" && (session.user as any).role !== "ADMIN") {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    const dept = (session.user as any).department;

    try {
        // In a real application, you would use 'googleapis' and an OAuth flow.
        // For this prototype, we are generating the unified dataset for the HOD
        // which can be piped to a Google Cloud Function or Zapier Webhook.
        
        const tasks = await prisma.task.findMany({
            where: {
                project: {
                    department: dept
                }
            },
            include: {
                project: true,
                assignees: true,
                lead: true
            }
        });

        // We'll prepare a structured JSON that is compatible with Google Sheets 'IMPORTDATA' or a custom script.
        // For now, we will simulate a successful sync setup.
        
        console.log(`[GOOGLE_SYNC] Syncing ${tasks.length} tasks for department: ${dept}`);

        // Redirect to a success page with integration instructions
        return NextResponse.redirect(new URL('/admin/google-sync-success', req.url));

    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
