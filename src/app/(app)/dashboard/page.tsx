import prisma from "@/lib/prisma";
import KanbanBoard from "@/components/KanbanBoard";
import MyTasksBoard from "@/components/MyTasksBoard";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { getCachedData, setCachedData } from "@/lib/redis";

// Ensure this page always fetches fresh data on every request
export const dynamic = 'force-dynamic';

export default async function DashboardPage(props: { searchParams?: Promise<{ filter?: string, projectId?: string }> }) {
  try {
    const searchParams = await props.searchParams;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return <div style={{ padding: 20 }}>Please login to view your tasks.</div>;

    const role = (session.user as any).role;
    const userId = session.user.id;

    // Default filter for non-admins is my-tasks if no projectId is provided
    const isMyTasks = searchParams?.filter === 'my-tasks' || (!searchParams?.filter && !searchParams?.projectId && role !== 'ADMIN');
    const targetProjectId = searchParams?.projectId;

    if (role === 'ADMIN' && !isMyTasks && !targetProjectId) {
      const departments = ["IT", "Mechanical Design", "R&D", "Electrical Design", "HR Admin", "Purchase", "Sales", "Controls", "Mechanical Workshop", "Electrical Workshop", "Walter", "Installation & Commissioning", "Finance"];

      const deptStats = await Promise.all(departments.map(async (dept) => {
        const userCount = await prisma.user.count({ where: { department: dept } });
        const ticketCount = await (prisma as any).grievance.count({
          where: { user: { department: dept }, status: "OPEN" }
        });
        const lastActivity = await (prisma.user as any).findFirst({
          where: { department: dept },
          orderBy: { lastActivity: 'desc' },
          select: { lastActivity: true }
        });

        return {
          name: dept,
          userCount,
          ticketCount,
          lastActivity: lastActivity?.lastActivity
        };
      }));

      return (
        <div style={{ padding: '0 24px 24px', flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h1 style={{ fontSize: 28, fontWeight: 900, letterSpacing: '-0.5px' }}>Global Overview</h1>
              <p style={{ color: 'var(--muted)', fontSize: 14 }}>Real-time department health and support metrics</p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 24 }}>
            {deptStats.map(dept => (
              <div key={dept.name} style={{ background: 'var(--surface)', padding: 24, borderRadius: 24, border: '1px solid var(--border)', boxShadow: '0 10px 25px rgba(0,0,0,0.05)', transition: 'transform 0.2s', cursor: 'default' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                  <div style={{ padding: 12, background: 'var(--primary-light)', borderRadius: 12, color: 'var(--primary)' }}>
                    <h3 style={{ fontSize: 18, fontWeight: 900, margin: 0 }}>{dept.name.split(' ')[0]}</h3>
                  </div>
                  {dept.ticketCount > 0 && (
                    <div style={{ background: '#fee2e2', color: '#dc2626', padding: '4px 10px', borderRadius: 10, fontSize: 11, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ width: 6, height: 6, background: '#ef4444', borderRadius: '50%', display: 'inline-block' }}></span>
                      {dept.ticketCount} Open Tickets
                    </div>
                  )}
                </div>

                <h2 style={{ fontSize: 20, fontWeight: 900, marginBottom: 8 }}>{dept.name}</h2>
                <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 24, fontWeight: 900 }}>{dept.userCount}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700, textTransform: 'uppercase' }}>Total Users</div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 24, fontWeight: 900, color: dept.ticketCount > 5 ? '#dc2626' : 'inherit' }}>{dept.ticketCount}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700, textTransform: 'uppercase' }}>Pending Help</div>
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                    Last sync: {dept.lastActivity ? new Date(dept.lastActivity).toLocaleTimeString() : 'No activity'}
                  </span>
                  <button style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 800, fontSize: 12, cursor: 'pointer' }}>
                    View Details →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    const cacheKey = `dashboard:${userId}:${isMyTasks ? 'my-tasks' : targetProjectId || 'all-tasks'}`;

    // Try to get from cache first
    const cachedData = await getCachedData<any>(cacheKey);
    if (cachedData) {
      if (isMyTasks) {
        return (
          <div style={{ padding: '0 24px 24px', flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div style={{ marginBottom: 16 }}>
              <h2 style={{ fontSize: 20, fontWeight: 600 }}>My Tasks</h2>
              <p style={{ color: 'var(--muted)', fontSize: 14 }}>All assignments requiring your attention in {cachedData.userDept || 'your department'}</p>
            </div>
            <MyTasksBoard
              initialTasks={cachedData.tasks}
              projectId={cachedData.projectId}
            />
          </div>
        );
      } else {
        return (
          <div style={{ padding: '0 24px 24px', flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h1 style={{ fontSize: 24, fontWeight: 800, color: '#1e293b' }}>{cachedData.projectName}</h1>
                <p style={{ color: '#64748b', fontSize: 14 }}>{cachedData.projectDescription || 'Project Workspace'}</p>
              </div>
            </div>
            <KanbanBoard initialTasks={cachedData.tasks} projectId={cachedData.projectId} />
          </div>
        );
      }
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return <div style={{ padding: 20 }}>User profile not found.</div>;
    const deptNormal = user.department?.replace(" - ", " – ") || "";

    if (isMyTasks) {
      // Fetch tasks - safer query
      const rawTasksRaw = await prisma.task.findMany({
        where: {
          OR: [
            { assignees: { some: { id: user.id } } },
            { authorId: user.id },
            { leadId: user.id }
          ]
        },
        include: {
          author: { select: { id: true, name: true, image: true, email: true } },
          assignees: { select: { id: true, name: true, image: true, email: true, department: true } },
          lead: { select: { id: true, name: true, image: true, email: true, department: true } },
          project: true,
          comments: {
            include: { author: { select: { id: true, name: true, image: true, email: true } } },
            orderBy: { createdAt: "asc" }
          },
          milestones: {
            orderBy: { createdAt: "asc" }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      const allProjectsRaw = await prisma.project.findMany();
      const defaultProject = (allProjectsRaw as any[]).find(p => p.department === deptNormal) || allProjectsRaw[0];

      const dashboardData = {
        tasks: rawTasksRaw.map(t => ({
          id: t.id,
          title: t.title,
          description: t.description,
          status: t.status,
          tags: t.tags,
          assignees: (t.assignees || []).map((a: any) => ({ id: a.id, name: a.name, image: a.image, email: a.email, department: a.department })),
          lead: t.lead ? { id: t.lead.id, name: t.lead.name, image: t.lead.image, email: t.lead.email, department: t.lead.department } : null,
          leadId: t.leadId,
          milestones: ((t as any).milestones || []).map((m: any) => ({
            id: m.id,
            label: m.label,
            completed: m.completed
          })),
          comments: ((t as any).comments || []).map((c: any) => ({
            id: c.id,
            content: c.content,
            createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : new Date(c.createdAt).toISOString(),
            author: c.author
          })),
          createdAt: t.createdAt instanceof Date ? t.createdAt.toISOString() : new Date(t.createdAt).toISOString(),
          deadline: t.deadline ? (t.deadline instanceof Date ? t.deadline.toISOString() : new Date(t.deadline).toISOString()) : null,
          projectId: t.projectId
        })),
        projectId: defaultProject?.id || '',
        userDept: user.department
      };

      // Set cache for 5 mins
      await setCachedData(cacheKey, dashboardData, 300);

      return (
        <div style={{ padding: '0 24px 24px', flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ marginBottom: 16 }}>
            <h2 style={{ fontSize: 20, fontWeight: 600 }}>My Tasks</h2>
            <p style={{ color: 'var(--muted)', fontSize: 14 }}>All assignments requiring your attention in {dashboardData.userDept || 'your department'}</p>
          </div>
          <MyTasksBoard
            initialTasks={dashboardData.tasks}
            projectId={dashboardData.projectId}
          />
        </div>
      );
    } else {
      let project;
      if (targetProjectId) {
        project = await prisma.project.findUnique({
          where: { id: targetProjectId },
          include: {
            tasks: {
              include: {
                author: { select: { id: true, name: true, image: true, email: true } },
                assignees: { select: { id: true, name: true, image: true, email: true } },
                lead: { select: { id: true, name: true, image: true, email: true } },
                comments: {
                  include: { author: { select: { id: true, name: true, image: true, email: true } } },
                  orderBy: { createdAt: 'asc' }
                }
              },
              orderBy: { createdAt: 'desc' }
            }
          }
        });
      }

      if (!project) {
        const allProjectsRaw = await prisma.project.findMany({
          include: {
            tasks: {
              include: {
                author: { select: { id: true, name: true, image: true, email: true } },
                assignees: { select: { id: true, name: true, image: true, email: true } },
                lead: { select: { id: true, name: true, image: true, email: true } },
                comments: {
                  include: { author: { select: { id: true, name: true, image: true, email: true } } },
                  orderBy: { createdAt: 'asc' }
                }
              },
              orderBy: { createdAt: 'desc' }
            }
          }
        });
        project = (allProjectsRaw as any[]).find(p => p.department === deptNormal) || allProjectsRaw[0];
      }

      if (!project) {
        return (
          <div className="flex flex-col justify-center items-center h-full w-full gap-4" style={{ height: '70vh' }}>
            <h2 className="text-xl text-muted" style={{ color: 'var(--muted)', fontSize: 18 }}>No projects found for {user?.department || 'your department'}.</h2>
            <p style={{ color: 'var(--muted)', fontSize: 14 }}>Contact your HOD or Admin to assign you to a project.</p>
          </div>
        );
      }

      const displayTasks = (project.tasks || []).map((t: any) => ({
        ...t,
        createdAt: t.createdAt instanceof Date ? t.createdAt.toISOString() : new Date(t.createdAt).toISOString(),
        deadline: t.deadline ? (t.deadline instanceof Date ? t.deadline.toISOString() : new Date(t.deadline).toISOString()) : null,
        comments: (t.comments || []).map((c: any) => ({
          ...c,
          createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : new Date(c.createdAt).toISOString()
        }))
      }));

      const dashboardData = {
        projectName: project.name,
        projectDescription: project.description,
        projectId: project.id,
        tasks: displayTasks
      };

      // Set cache
      await setCachedData(cacheKey, dashboardData, 300);

      return (
        <div style={{ padding: '0 24px 24px', flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ marginBottom: 16 }}>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: '#1e293b' }}>{dashboardData.projectName}</h1>
            <p style={{ color: '#64748b', fontSize: 14 }}>{dashboardData.projectDescription || 'Project Workspace'}</p>
          </div>
          <KanbanBoard initialTasks={dashboardData.tasks} projectId={dashboardData.projectId} />
        </div>
      );
    }
  } catch (err: any) {
    console.error("[DASHBOARD_ERROR]", err);
    return (
      <div style={{ padding: 40, background: '#fee2e2', color: '#b91c1c', borderRadius: 12, margin: 24 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 10 }}>Dashboard Error</h2>
        <p style={{ fontSize: 14, fontFamily: 'monospace' }}>{err.message || 'Unknown error occurred'}</p>
        <p style={{ fontSize: 12, marginTop: 10, color: '#991b1b' }}>Please try refreshing the page. If the issue persists, contact the developer.</p>
      </div>
    );
  }
}
