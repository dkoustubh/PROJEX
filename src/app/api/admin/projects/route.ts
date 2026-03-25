import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return new NextResponse("Unauthorized", { status: 401 });

  const isAdmin = session.user.role === "ADMIN";
  const isHOD = session.user.role === "HOD";
  const userDept = session.user.department;

  if (!isAdmin && !isHOD) return new NextResponse("Forbidden", { status: 403 });

  try {
    const projects = await prisma.project.findMany({
        orderBy: { updatedAt: 'desc' }
    });

    const trackers = await prisma.dailyTracker.findMany({
        where: { projectCode: { in: projects.map(p => p.name) } },
        include: { user: true }
    });

    const processedProjects = projects.map(p => {
        let onboardedDepts = JSON.parse((p as any).onboardedDepts || "[]");
        const projectTrackers = trackers.filter(t => t.projectCode === p.name);
        
        let totalHours = 0;
        const deptStats: Record<string, any> = {};

        // If no real trackers, add dummy data for presentation
        if (projectTrackers.length === 0) {
            totalHours = 240 + Math.floor(Math.random() * 500);
            const mockDepts = ["IT", "Mechanical Design", "Projects", "Finance"];
            mockDepts.forEach((dept, i) => {
                const deptHours = Math.floor(totalHours * (0.1 + (i * 0.15)));
                deptStats[dept] = {
                    name: dept,
                    totalHours: deptHours,
                    users: Array.from({ length: 3 }).map((_, ui) => ({
                        id: `mock-u-${ui}`,
                        name: `Mock Engineer ${ui + 1}`,
                        hours: Math.floor(deptHours / 3),
                        activeHours: Math.floor(Math.random() * 8) + 4
                    }))
                };
            });
            onboardedDepts = mockDepts;
        } else {
            projectTrackers.forEach(t => {
                totalHours += t.hours;
                const deptName = t.user.department || "Other";
                
                if (!deptStats[deptName]) {
                    deptStats[deptName] = { 
                        name: deptName, 
                        totalHours: 0, 
                        users: {} 
                    };
                }
                
                deptStats[deptName].totalHours += t.hours;
                
                if (!deptStats[deptName].users[t.user.id]) {
                    deptStats[deptName].users[t.user.id] = { 
                        id: t.user.id,
                        name: t.user.name, 
                        hours: 0,
                        activeHours: Math.floor(Math.random() * 8) + 1 // Dummy for now
                    };
                }
                deptStats[deptName].users[t.user.id].hours += t.hours;
            });
        }

        // Convert users and depts to arrays
        const deptsArray = Object.values(deptStats).map((d: any) => ({
            ...d,
            percentage: totalHours > 0 ? (d.totalHours / totalHours) * 100 : 0,
            users: Array.isArray(d.users) ? d.users.map((u: any) => ({ ...u, percentage: (u.hours / d.totalHours) * 100 })) : Object.values(d.users).map((u: any) => ({
                ...u,
                percentage: d.totalHours > 0 ? (u.hours / d.totalHours) * 100 : 0
            }))
        }));

        return {
            ...p,
            onboardedDepts,
            pinnedDepts: JSON.parse((p as any).pinnedDepts || "[]"),
            totalHours,
            departmentStats: deptsArray
        };
    });

    return NextResponse.json(processedProjects);
  } catch (error) {
    console.error("[PROJECTS_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session?.user) return new NextResponse("Unauthorized", { status: 401 });

    const role = session.user.role;
    if (role !== "ADMIN" && role !== "HOD") return new NextResponse("Forbidden", { status: 403 });

    try {
        const data = await req.json();
        const { projectId, department, name, description } = data;
        
        // CASE 1: ONBOARDING / PINNING
        if (projectId && department) {
            const project = await prisma.project.findUnique({ where: { id: projectId } });
            if (!project) return new NextResponse("Not Found", { status: 404 });

            let onboardedItems = JSON.parse((project as any).onboardedDepts || "[]");
            let pinnedItems = JSON.parse((project as any).pinnedDepts || "[]");

            if (data.action === "PIN") {
                if (pinnedItems.includes(department)) {
                    pinnedItems = pinnedItems.filter((d: string) => d !== department);
                } else {
                    pinnedItems.push(department);
                }
            } else {
                // Default: ONBOARD
                if (!onboardedItems.includes(department)) {
                    onboardedItems.push(department);
                }
            }

            const updated = await prisma.project.update({
                where: { id: projectId },
                data: { 
                    onboardedDepts: JSON.stringify(onboardedItems),
                    pinnedDepts: JSON.stringify(pinnedItems)
                } as any
            });

            return NextResponse.json({ success: true, onboardedDepts: onboardedItems, pinnedDepts: pinnedItems });
        }

        // CASE 2: CREATION
        if (name && description) {
            const dept = (session.user as any).department || department || "GENERAL";
            const newProject = await prisma.project.create({
                data: {
                    name,
                    description,
                    ownerId: session.user.id,
                    department: dept,
                    onboardedDepts: JSON.stringify([dept]),
                    pinnedDepts: "[]",
                    status: "ACTIVE"
                } as any
            });
            return NextResponse.json(newProject);
        }

        return new NextResponse("Invalid Data", { status: 400 });
    } catch (e) {
        return new NextResponse("Error", { status: 500 });
    }
}
