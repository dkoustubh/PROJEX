"use client";

export const dynamic = 'force-dynamic';

import { useSession, signOut } from 'next-auth/react';
import { useState, useEffect, Suspense, useMemo } from 'react';
import { usePathname, useSearchParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { UserProfileHeader } from '@/components/UserProfile';
import { ThemeToggle } from '@/components/ThemeToggle';
import NotificationBell from '@/components/NotificationBell';
import GlobalSearch from '@/components/GlobalSearch';
import QuickAction from '@/components/QuickAction';
import TeamMembersModal from '@/components/TeamMembersModal';
import ProductTour from '@/components/ProductTour';
import DiagnosticsPanel from '@/components/DiagnosticsPanel';
import GrievanceModal from "@/components/GrievanceModal";
import DepartmentReminderToggle from "@/components/DepartmentReminderToggle";
import ViewToggle from "@/components/ViewToggle";
import MicroservicesControl from "@/components/MicroservicesControl";
import AudioCall from "@/components/AudioCall";
import GroupMeeting from "@/components/GroupMeeting";
import MobileBottomNav from "@/components/MobileBottomNav";
import MobilePermissions from "@/components/MobilePermissions";
import {
  X, Megaphone, BellRing, Home, CheckSquare, MessageSquare,
  Activity, Layout, Code,
  List, Columns, Settings, SlidersHorizontal, EyeOff, Folder,
  ClipboardList, Shield, Users, HelpCircle, ChevronLeft, ChevronRight, UserCog,
  BarChart3, Stethoscope, Info, Smartphone, CheckCircle,
  Keyboard, Command, ArrowBigUp as Shift, Zap, History, ClipboardPaste, MessageSquareText, Menu, UserCheck,
  Pin, PinOff, Plus, Target, Briefcase, Calendar as CalendarIcon, Clock, ArrowRight, UserSearch
} from 'lucide-react';
import { Toaster } from "react-hot-toast";
import { getSocket } from "@/lib/socket";
import Link from 'next/link';
import Image from 'next/image';
import { PermissionProvider, usePerms } from "@/context/PermissionContext";

/* ─── Tooltip wrapper ─── */
function Tip({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <span className="tooltip-wrap">
      {children}
      <span className="tooltip-text">{text}</span>
    </span>
  );
}

function AppLayoutContent({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const [showMembers, setShowMembers] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [projects, setProjects] = useState<any[]>([]);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [showGrievance, setShowGrievance] = useState(false);
  const [showTour, setShowTour] = useState(false);

  const role = session?.user?.role || "USER";
  const dept = session?.user?.department || "";
  const isAdmin = role === "ADMIN";
  const isHOD = role === "HOD";
  const { can } = usePerms();

  // Team Dashboard visible to Admin + HOD
  const showTeam = isAdmin || isHOD;
  const showAdminOnly = isAdmin;

  // Auto-close sidebar on mobile when route changes
  useEffect(() => {
    setIsSidebarCollapsed(false);
  }, [pathname]);

  const TRACKER_PROJECTS = [
    { id: "vecv", name: "VECV", color: "#FF6B6B", dept: "Mechanical Design" },
    { id: "lumax", name: "LUMAX", color: "#4ECDC4", dept: "Mechanical Design" },
    { id: "mm", name: "M&M", color: "#45B7D1", dept: "Mechanical Design" },
    { id: "mazak", name: "MAZAK", color: "#FDCB6E", dept: "Mechanical Design" },
    { id: "fiat", name: "FIAT", color: "#6C5CE7", dept: "Mechanical Design" },
    { id: "bbil", name: "BBIL", color: "#A8E6CF", dept: "Electrical Design" },
    { id: "it", name: "IT Logs", color: "#FF8ED4", dept: "IT" },
    { id: "rnd", name: "R&D", color: "#F06292", dept: "R&D" },
    { id: "tml", name: "TML", color: "#FAD390", dept: "Electrical Design" },
    { id: "mb", name: "MB", color: "#82CCDD", dept: "Mechanical Design" },
  ].filter(p => isAdmin || p.dept === dept);

  // Call & Meeting states
  const [activeCall, setActiveCall] = useState<any>(null);
  const [incomingCaller, setIncomingCaller] = useState<any>(null);
  const [activeCallStatus, setActiveCallStatus] = useState<string>('IDLE');
  const [activeMeeting, setActiveMeeting] = useState<any>(null);
  const [activeBroadcast, setActiveBroadcast] = useState<{message: string, type: string, sender: string} | null>(null);

  const fetchProjects = async () => {
    try {
        const res = await fetch('/api/projects');
        if (res.ok) {
            const data = await res.json();
            setProjects(data);
        }
    } catch (err) {
        console.error(err);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const ongoingProjects = useMemo(() => {
    return projects.filter(p => {
       const pinned = typeof p.pinnedDepts === "string" ? JSON.parse(p.pinnedDepts || "[]") : (p.pinnedDepts || []);
       return p.department === dept || pinned.includes(dept);
    });
  }, [projects, dept]);

  const onboardedProjects = useMemo(() => {
    return projects.filter(p => {
       const onboardDepts = typeof p.onboardedDepts === "string" ? JSON.parse(p.onboardedDepts || "[]") : (p.onboardedDepts || []);
       const pinnedDepts = typeof p.pinnedDepts === "string" ? JSON.parse(p.pinnedDepts || "[]") : (p.pinnedDepts || []);
       return (isHOD || isAdmin) && onboardDepts.includes(dept) && !pinnedDepts.includes(dept) && p.department !== dept;
    });
  }, [projects, dept, isHOD, isAdmin]);

  // ═══════════════════════════════════════════════════
  // GLOBAL: Listen for task assignments to this user
  // This runs at the layout level so it works regardless of what page the user is on
  // ═══════════════════════════════════════════════════
  useEffect(() => {
    if (!session?.user?.id) return;
    const socket = getSocket(session.user.id, session.user.name || "", (session.user as any).department || "");

    // Continuous Pulse for reliability 
    const heartbeatTimer = setInterval(() => {
        if (socket.connected) socket.emit("presence:heartbeat");
    }, 15000);

    const handleTaskAssigned = (task: any) => {
      console.log("[LAYOUT] Task assigned to me:", task.title);
      // Refresh the current route's server component data so My Tasks picks up the new task
      router.refresh();
    };

    socket.on("task:assigned", handleTaskAssigned);

    // Refresh projects event listener
    const handleRefreshProjects = () => {
      console.log("[LAYOUT] Refreshing projects list");
      fetchProjects();
    };
    window.addEventListener('projex-refresh-projects', handleRefreshProjects);

    return () => {
      clearInterval(heartbeatTimer);
      socket.off("task:assigned", handleTaskAssigned);
      window.removeEventListener('projex-refresh-projects', handleRefreshProjects);
    };
}, [session?.user?.id, router]);

  // Global Call Listener
  useEffect(() => {
    if (!session?.user?.id) return;

    const socket = getSocket(session.user.id);

    const onSignal = async ({ fromId, signal }: any) => {
      if (signal.type === "offer") {
          if (!activeCall) {
              (window as any).pendingOffer = signal;
              const senderRes = await fetch(`/api/users/${fromId}`);
              let senderName = "Incoming User";
              if (senderRes.ok) {
                  const senderData = await senderRes.json();
                  senderName = senderData.name;
              }
              setIncomingCaller({ id: fromId, name: senderName });
              setActiveCall({ targetUser: { id: fromId, name: senderName } as any });
          }
      } else if (signal.type === 'hangup') {
          setActiveCall(null);
          setIncomingCaller(null);
          setActiveCallStatus('IDLE');
      }
    };

    socket.on("signal", onSignal);

    // Broadcast Listener
    const onBroadcast = (data: any) => {
      console.log("[LAYOUT] Received Broadcast:", data);
      setActiveBroadcast(data);
      // Auto-hide broadcast after 30 seconds if it's just a notice
      if (data.type === 'NOTICE') {
        setTimeout(() => setActiveBroadcast(null), 30000);
      }
    };
    socket.on("broadcast:message", onBroadcast);

    // Listen for internal call triggers (from Chat/other pages)
    const handleStartCall = (e: any) => {
        const { targetUser } = e.detail;
        setIncomingCaller(null);
        setActiveCall({ targetUser });
    };

    const handleStartMeeting = (e: any) => {
        const { roomId, roomName } = e.detail;
        setActiveMeeting({ roomId, roomName });
    };

    window.addEventListener('projex-start-call', handleStartCall);
    window.addEventListener('projex-start-meeting', handleStartMeeting);

    return () => {
      socket.off("signal", onSignal);
      window.removeEventListener('projex-start-call', handleStartCall);
      window.removeEventListener('projex-start-meeting', handleStartMeeting);
    };
  }, [session?.user?.id, activeCall]);

  // Fix: Prevent rendering false or unhydrated UI content that causes flicker
  if (status === "loading") {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0F172A', flexDirection: 'column', gap: 20 }}>
        <img src="/projexxx-vertical.jpeg" alt="PROJEX" style={{ width: 64, height: 64, borderRadius: 12, opacity: 0.8, animation: 'pulse 2s infinite' }} />
        <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', fontWeight: 600, letterSpacing: '1px' }}>INITIALIZING ENVIRONMENT...</div>
        <style jsx>{`
          @keyframes pulse {
            0% { transform: scale(0.95); opacity: 0.5; }
            50% { transform: scale(1); opacity: 1; }
            100% { transform: scale(0.95); opacity: 0.5; }
          }
        `}</style>
      </div>
    );
  }

  return (
    <PermissionProvider>
      <div className="app-container" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--background)', color: 'var(--foreground)' }}>

        <style dangerouslySetInnerHTML={{ __html: `
          :root {
            --primary: #3b82f6;
            --primary-light: #eff6ff;
            --primary-dark: #2563eb;
            --background: #f1f5f9;
            --surface: #ffffff;
            --border: #e2e8f0;
            --foreground: #1e293b;
            --muted: #64748b;
            --muted-bg: #f8fafc;
            --success: #22c55e;
            --warning: #f59e0b;
            --danger: #ef4444;
          }

          body {
            margin: 0;
            padding: 0;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            background-color: var(--background);
            color: var(--foreground);
            overflow-x: hidden;
          }
          /* Add other global styles here if needed */
        `}} />
        <ProductTour forceStart={showTour} onClose={() => setShowTour(false)} />

        {/* Persistent Broadcast Banner */}
        <AnimatePresence>
          {activeBroadcast && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              style={{ background: activeBroadcast.type === 'URGENT' ? '#ef4444' : '#4f46e5', color: 'white', overflow: 'hidden', position: 'relative', zIndex: 2000 }}
            >
              <div style={{ maxWidth: 1200, margin: '0 auto', padding: '10px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ background: 'rgba(255,255,255,0.2)', padding: 6, borderRadius: 8, display: 'flex' }}>
                    {activeBroadcast.type === 'URGENT' ? <BellRing size={16} /> : <Megaphone size={16} />}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>
                    <span style={{ opacity: 0.8, textTransform: 'uppercase', fontSize: 10, marginRight: 8, background: 'rgba(0,0,0,0.1)', padding: '2px 6px', borderRadius: 4 }}>
                      {activeBroadcast.sender}
                    </span>
                    {activeBroadcast.message}
                  </div>
                </div>
                <button
                  onClick={() => setActiveBroadcast(null)}
                  style={{ background: 'rgba(0,0,0,0.1)', border: 'none', borderRadius: '50%', width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', cursor: 'pointer' }}
                >
                  <X size={14} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Topbar - Pill Design */}
        <header className="topbar" style={{
          margin: '0',
          padding: '12px 24px',
          backgroundColor: '#0F172A',
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, #0F172A 0%, #1E3A8A 100%)',
          backgroundSize: '32px 32px, 32px 32px, 100% 100%',
          backgroundPosition: '0 0, 0 0, 0 0',
          borderRadius: '0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
          borderBottom: '1px solid rgba(255,255,255,0.04)',
          zIndex: 1000,
          flexShrink: 0,

          /* CSS Variable overrides for inner components to behave like dark mode inside the pill */
          '--surface': '#10172A',
          '--foreground': '#FFFFFF',
          '--muted': 'rgba(255,255,255,0.5)',
          '--border': 'rgba(255,255,255,0.1)',
          '--muted-bg': 'rgba(255,255,255,0.05)',
          '--primary': '#4f74fd',
        } as React.CSSProperties}>

          <div className="header-left" style={{ gap: 24, paddingLeft: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <button
                onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                style={{ background: 'transparent', border: 'none', color: 'white', display: 'flex', alignItems: 'center', cursor: 'pointer' }}
                className="mobile-menu-btn"
              >
                <Menu size={24} />
              </button>
              <Link href="/dashboard" id="tour-dashboard" style={{
                height: 46, padding: '0 16px', borderRadius: '50px', background: '#FFFFFF',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(255,255,255,0.15)', textDecoration: 'none'
              }}>
                <img src="/projexxx-vertical.jpeg" alt="Projex" style={{ height: '24px', width: 'auto', borderRadius: 4 }} />
              </Link>
              <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: '#FFFFFF', letterSpacing: '0.3px' }}>
                  {dept ? `${dept} Team` : 'Design & Planning'}
                </span>
                <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.5)', fontWeight: 500 }}>
                  Workspace
                </span>
                <button
                  onClick={() => setShowMembers(true)}
                  style={{
                    background: 'transparent', border: 'none', color: '#FFFFFF',
                    fontSize: 14, fontWeight: 500, cursor: 'pointer', opacity: 0.9,
                    padding: 0, transition: 'opacity 0.2s'
                  }}
                  onMouseEnter={e => e.currentTarget.style.opacity = '1'}
                  onMouseLeave={e => e.currentTarget.style.opacity = '0.9'}
                >
                  Team
                </button>
              </div>
            </div>
          </div>

          <div className="header-right" style={{ gap: 16 }}>
            {can('navbar', 'globalSearch') && (
              <div style={{ width: 450, transition: 'width 0.3s' }} className="search-wrapper" id="tour-search">
                 <GlobalSearch />
              </div>
            )}

            <div style={{ display: "flex", alignItems: "center", gap: 12, paddingRight: 8, color: 'white' }}>
              <ViewToggle />
              {can('navbar', 'cron') && <MicroservicesControl isAdmin={isAdmin} />}
              {(isAdmin || isHOD) && can('navbar', 'reminderSummary') && <DepartmentReminderToggle />}
              <ThemeToggle />
              <span id="tour-notifications"><NotificationBell /></span>
              {can('navbar', 'diagnostics') && <DiagnosticsPanel />}

              <button
                id="tour-grievance"
                onClick={() => setShowGrievance(true)}
                title="Support & Grievance"
                style={{
                  background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '50%',
                  width: 36, height: 36, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', cursor: 'pointer', transition: '0.2s', color: 'white'
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
              >
                <MessageSquareText size={20} />
              </button>

              <Tip text="Start Project Tour">
              <button
                id="tour-help-btn"
                onClick={() => { localStorage.removeItem('projex_tour_v2_completed'); setShowTour(true); }}
                title="Project Tour & Help"
                style={{
                  background: 'linear-gradient(135deg, rgba(59,130,246,0.2), rgba(139,92,246,0.2))', border: 'none', borderRadius: '50%',
                  width: 36, height: 36, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', cursor: 'pointer', transition: '0.2s', color: '#60a5fa',
                  fontWeight: 800, fontSize: 18
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
                onMouseLeave={e => e.currentTarget.style.background = 'linear-gradient(135deg, rgba(59,130,246,0.2), rgba(139,92,246,0.2))'}
              >
                <HelpCircle size={20} />
              </button>
              </Tip>

              { (isAdmin || (isHOD && dept === "IT")) && (
                <Tip text="Project Documentation & Guide">
                  <button
                    onClick={() => window.open("/Project_Info.html", "_blank")}
                    style={{
                      background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '50%',
                      width: 36, height: 36, display: 'flex', alignItems: 'center',
                      justifyContent: 'center', cursor: 'pointer', transition: '0.2s', color: '#60a5fa'
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                  >
                    <Info size={20} />
                  </button>
                </Tip>
              )}

              <UserProfileHeader />
            </div>
          </div>
        </header>

      <GrievanceModal
        isOpen={showGrievance}
        onClose={() => setShowGrievance(false)}
        isAdmin={isAdmin}
        currentUserId={session?.user?.id || ""}
      />

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', paddingTop: 20 }}>
      {/* Mobile Drawer Overlay */}
      <AnimatePresence>
        {isSidebarCollapsed && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setIsSidebarCollapsed(false)}
            style={{ position: 'fixed', inset: 0, zIndex: 9998, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
            className="mobile-overlay-only"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={`sidebar ${isSidebarCollapsed ? 'mobile-open' : ''}`}>
        <div className="sidebar-scroll">
          <ul className="nav-menu" style={{ paddingTop: 10 }}>


            {can('sidebar', 'dailyTracker') && (
              <Tip text="Log your daily work hours, project details, and get your activity recorded">
                <Link href="/tracker" className={`nav-item ${pathname.startsWith('/tracker') ? 'active' : ''}`} id="tour-tracker">
                  <ClipboardList /> <span className="nav-label">Daily Tracker</span>
                </Link>
              </Tip>
            )}


             { (showTeam && can('sidebar', 'teamDashboard')) && (
                <Tip text="See your team's daily tracker status, attendance calendar, and download reports">
                  <Link href="/team" className={`nav-item ${pathname.startsWith('/team') ? 'active' : ''}`} id="tour-team">
                    <Users /> <span className="nav-label">Team Dashboard</span>
                  </Link>
                </Tip>
              )}

              {((isHOD || isAdmin) && can('sidebar', 'masterArchive')) && (
                <Tip text="Access the production NAS-based archival storage and versioned master reports">
                  <Link href="/archive" className={`nav-item ${pathname.startsWith('/archive') ? 'active' : ''}`} id="tour-archive">
                    <Folder /> <span className="nav-label">Master Archive</span>
                  </Link>
                </Tip>
              )}

              {isHOD && (
                 <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                     {can('sidebar', 'manageProjects') && (
                       <Tip text="Manage enterprise-grade projects, track department contributions and consolidate work hours">
                        <Link href="/admin/projects" className={`nav-item ${pathname === '/admin/projects' ? 'active' : ''}`}>
                          <Layout /> <span className="nav-label">Projects</span>
                        </Link>
                      </Tip>
                     )}
                    {can('sidebar', 'deptAnalytics') && (
                      <Tip text="View department productivity analytics and performance">
                        <Link href="/admin/analytics" className={`nav-item ${pathname === '/admin/analytics' ? 'active' : ''}`}>
                          <BarChart3 /> <span className="nav-label">Dept. Analytics</span>
                        </Link>
                      </Tip>
                    )}
                    {can('sidebar', 'approvals') && (
                      <Tip text="Review pending registration requests dynamically within your unit">
                        <Link href="/admin/approvals" className={`nav-item ${pathname === '/admin/approvals' ? 'active' : ''}`}>
                          <UserCheck /> <span className="nav-label">Approvals</span>
                        </Link>
                      </Tip>
                    )}
                    {can('sidebar', 'accessMatrix') && (
                      <Tip text="Configure granular sidebar and feature-level permissions for your team">
                        <Link href="/admin/access-matrix" className={`nav-item ${pathname === '/admin/access-matrix' ? 'active' : ''}`}>
                          <Shield /> <span className="nav-label">Access Matrix</span>
                        </Link>
                      </Tip>
                    )}
                    {can('sidebar', 'userStats') && (
                      <Tip text="Monitor live user activity and system utilization">
                        <Link href="/admin/user-stats" className={`nav-item ${pathname === '/admin/user-stats' ? 'active' : ''}`}>
                          <Users /> <span className="nav-label">User Stats</span>
                        </Link>
                      </Tip>
                    )}
                     {can('sidebar', 'createNewProject') && (
                       <Link href="/admin/projects?create=true" style={{ margin: '10px 14px', padding: '10px', borderRadius: 12, background: 'var(--primary-light)', color: 'var(--primary)', fontWeight: 800, fontSize: 13, textAlign: 'center', textDecoration: 'none', border: '1px dashed var(--primary)' }}>
                          + Create New Project
                       </Link>
                     )}
                  </div>
              )}

            {isAdmin && (
                <>
                  <Tip text="Manage enterprise-grade projects, track department contributions and consolidate work hours">
                    <Link href="/admin/projects" className={`nav-item ${pathname === '/admin/projects' ? 'active' : ''}`}>
                      <Layout /> <span className="nav-label">Projects</span>
                    </Link>
                  </Tip>
                  <Tip text="View and manage employee lists, department status and details">
                    <Link href="/admin/employees" className={`nav-item ${pathname.startsWith('/admin/employees') ? 'active' : ''}`}>
                      <Users /> <span className="nav-label">Employees</span>
                    </Link>
                  </Tip>
                  <Tip text="Upload desktop navigation logos and mobile shortcut files universally">
                    <Link href="/admin/customize" className={`nav-item ${pathname === '/admin/customize' ? 'active' : ''}`}>
                      <Settings /> <span className="nav-label">Customize Branding</span>
                    </Link>
                  </Tip>
                  <Tip text="Diagnose architecture faults via an interactive System Map">
                    <Link href="/admin/troubleshoot" className={`nav-item ${pathname === '/admin/troubleshoot' ? 'active' : ''}`}>
                      <Activity /> <span className="nav-label">Troubleshoot</span>
                    </Link>
                  </Tip>
                  <Tip text="Manage OpenClaw WhatsApp & Teams Graph integration vectors">
                    <Link href="/admin/communication" className={`nav-item ${pathname === '/admin/communication' ? 'active' : ''}`}>
                      <MessageSquareText /> <span className="nav-label">Communication</span>
                    </Link>
                  </Tip>
                  <Tip text="Monitor global user activity and diagnostics">
                    <Link href="/admin/user-stats" className={`nav-item ${pathname === '/admin/user-stats' ? 'active' : ''}`}>
                        <Users /> <span className="nav-label">Global User Stats</span>
                    </Link>
                  </Tip>
                  <Tip text="Review enterprise-wide pending registration requests gracefully">
                    <Link href="/admin/approvals" className={`nav-item ${pathname === '/admin/approvals' ? 'active' : ''}`}>
                       <UserCheck /> <span className="nav-label">Auth Approvals</span>
                    </Link>
                  </Tip>
                  <Tip text="Configure granular sidebar and feature-level permissions for all users">
                    <Link href="/admin/access-matrix" className={`nav-item ${pathname === '/admin/access-matrix' ? 'active' : ''}`}>
                      <Shield /> <span className="nav-label">Access Matrix</span>
                    </Link>
                  </Tip>
                </>
            )}

            {onboardedProjects.length > 0 && (
              <>
                 <div className="nav-section-title"><span className="nav-label">Onboarded Projects</span></div>
                 {onboardedProjects.map((project: any) => (
                    <div key={project.id} className="nav-item-wrap" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: 10 }}>
                        <Link href={`/dashboard?projectId=${project.id}`} className={`nav-item ${pathname === '/dashboard' && searchParams?.get('projectId') === project.id ? 'active' : ''}`} style={{ flex: 1 }}>
                            <div className="project-icon" style={{ background: 'transparent' }}>
                            <div style={{ width: 8, height: 8, borderRadius: '50%', border: '2px solid #94a3b8' }} />
                            </div>
                            <span className="nav-label">{project.name}</span>
                        </Link>
                        {isHOD && (
                            <button 
                                onClick={async (e) => {
                                    e.preventDefault();
                                    const res = await fetch("/api/admin/projects", {
                                        method: "POST",
                                        body: JSON.stringify({ projectId: project.id, department: dept, action: "PIN" })
                                    });
                                    if (res.ok) fetchProjects();
                                }}
                                style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', padding: 4, display: 'flex' }}
                                title="Pin to Ongoing Projects for All"
                            >
                                <Pin size={14} />
                            </button>
                        )}
                    </div>
                 ))}
              </>
            )}

            {can('sidebar', 'myTasks') && (
              <Tip text="View all tasks currently assigned to you across projects in Kanban layout">
                <Link href="/dashboard?filter=list" className={`nav-item ${pathname === '/dashboard' ? 'active' : ''}`} id="tour-my-tasks">
                  <CheckSquare /> <span className="nav-label">My Task</span>
                </Link>
              </Tip>
            )}


            {can('sidebar', 'teamChat') && (
              <Tip text="Chat with your team, mention colleagues, and share files in real-time channels">
                <Link href="/chat" className={`nav-item ${pathname.startsWith('/chat') ? 'active' : ''}`} id="tour-chat">
                  <MessageSquare /> <span className="nav-label">Team Chat</span>
                </Link>
              </Tip>
            )}


            {showAdminOnly && (
              <Tip text="System diagnostics: Process monitoring, Redis caching visualized, and health logs">
                <Link href="/admin" className={`nav-item ${pathname === '/admin' ? 'active' : ''}`}>
                  <Stethoscope /> <span className="nav-label">Diagnostics</span>
                </Link>
              </Tip>
            )}
            {showAdminOnly && (
              <Tip text="View onboarded users, manage access, approve requests and update passwords">
                <Link href="/users" className={`nav-item ${pathname.startsWith('/users') ? 'active' : ''}`}>
                  <UserCog /> <span className="nav-label">Users</span>
                </Link>
              </Tip>
            )}
            {showAdminOnly && (
              <Tip text="Database management: View tables, perform CRUD operations, and monitor real-time changes">
                <Link href="/admin/backend" className={`nav-item ${pathname.startsWith('/admin/backend') ? 'active' : ''}`}>
                  <SlidersHorizontal /> <span className="nav-label">Backend</span>
                </Link>
              </Tip>
            )}
            {showAdminOnly && (
              <Tip text="Broadcast notices and announcements to all users or specific teams">
                <Link href="/admin/notice" className={`nav-item ${pathname === '/admin/notice' ? 'active' : ''}`}>
                  <Megaphone /> <span className="nav-label">Notice Center</span>
                </Link>
              </Tip>
            )}
            {showAdminOnly && (
              <Tip text="Mobile Workspace: Start/Stop Expo server, view real-time terminal and scan QR code">
                <Link href="/admin/mobile" className={`nav-item ${pathname === '/admin/mobile' ? 'active' : ''}`}>
                  <Smartphone /> <span className="nav-label">Mobile Workspace</span>
                </Link>
              </Tip>
            )}
            {showAdminOnly && (
              <Tip text="View secure audit logs and system-wide activity records">
                <Link href="/admin/audit" className={`nav-item ${pathname === '/admin/audit' ? 'active' : ''}`}>
                  <Shield /> <span className="nav-label">Audit Logs</span>
                </Link>
              </Tip>
            )}
          </ul>

          <div className="nav-section-title"><span className="nav-label">Ongoing projects</span></div>
          <ul className="nav-menu">
            {ongoingProjects.length > 0 ? ongoingProjects.map((project: any) => (
              <Tip key={project.id} text={`${project.name} Workspace`}>
                <div className="nav-item-wrap" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: 10 }}>
                  <Link href={`/dashboard?projectId=${project.id}`} className={`nav-item ${pathname === '/dashboard' && searchParams?.get('projectId') === project.id ? 'active' : ''}`} style={{ flex: 1 }}>
                    <div className="project-icon" style={{ background: 'transparent' }}>
                      <div style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#4f46e5', boxShadow: `0 0 8px rgba(79, 70, 229, 0.4)` }} />
                    </div>
                    <span className="nav-label">{project.name}</span>
                  </Link>
                  {isHOD && JSON.parse(project.pinnedDepts || "[]").includes(dept) && (
                     <button 
                        onClick={async (e) => {
                          e.preventDefault();
                          const res = await fetch("/api/admin/projects", {
                            method: "POST",
                            body: JSON.stringify({ projectId: project.id, department: dept, action: "PIN" })
                          });
                          if (res.ok) fetchProjects();
                        }}
                        style={{ background: 'none', border: 'none', color: '#4f46e5', cursor: 'pointer', padding: 4, display: 'flex' }}
                        title="Unpin Project"
                      >
                        <PinOff size={14} />
                      </button>
                  )}
                </div>
              </Tip>
            )) : TRACKER_PROJECTS.map((project: any) => (
              <Tip key={project.id} text={`${project.name} Workspace`}>
                <Link href={`/dashboard`} className="nav-item">
                  <div className="project-icon" style={{ background: 'transparent' }}>
                    <div style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: project.color, boxShadow: `0 0 8px ${project.color}66` }} />
                  </div>
                  <span className="nav-label">{project.name}</span>
                </Link>
              </Tip>
            ))}
          </ul>

          {/* Help hint for non-tech users */}
          <div style={{ padding: '8px 20px', display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--muted)', whiteSpace: 'nowrap' }}>
            <HelpCircle size={12} style={{ flexShrink: 0 }} /> <span className="nav-label">Hover items for help</span>
          </div>

          {/* Sidebar Footer */}
          <div className="sidebar-footer">
            <div style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.5 }}>
              <span className="nav-label">Built for experimental purpose</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main App Area */}
      <main className="main-content">
        <TeamMembersModal isOpen={showMembers} onClose={() => setShowMembers(false)} />

        <AnimatePresence mode="wait">
          <motion.div 
            key={pathname}
            initial={{ opacity: 0, scale: 0.95, transformOrigin: "left center" }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="page-container custom-scrollbar" 
            style={{ padding: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', flex: 1, marginTop: 0 }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>
      </div>

      <MobileBottomNav role={role} />
      <MobilePermissions />

      {/* Global Call Overlay */}
      {activeCall && session?.user && (
        <AudioCall 
          currentUser={{ id: session.user.id, name: session.user.name || "User" }} 
          targetUser={activeCall.targetUser} 
          isIncoming={!!incomingCaller}
          onClose={() => {
            setActiveCall(null);
            setIncomingCaller(null);
            setActiveCallStatus('IDLE');
          }} 
          onStatusChange={setActiveCallStatus}
        />
      )}

      {activeMeeting && session?.user && (
          <GroupMeeting 
            currentUser={{ id: session.user.id, name: session.user.name || "User" }}
            roomId={activeMeeting.roomId}
            roomName={activeMeeting.roomName}
            onClose={() => setActiveMeeting(null)}
          />
      )}

      <Toaster position="top-right" />

      {/* Tooltip Styles */}
      <style jsx global>{`
        .tooltip-wrap {
          position: relative;
          display: block;
        }
        .tooltip-text {
          visibility: hidden;
          opacity: 0;
          position: absolute;
          left: calc(100% + 10px);
          top: 50%;
          transform: translateY(-50%);
          background: var(--foreground);
          color: var(--background);
          padding: 8px 12px;
          border-radius: var(--radius-md);
          font-size: 12px;
          font-weight: 500;
          white-space: nowrap;
          z-index: 9999;
          pointer-events: none;
          transition: opacity 0.2s ease, visibility 0.2s ease;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
          max-width: 280px;
          white-space: normal;
          line-height: 1.4;
        }
        .tooltip-text::before {
          content: '';
          position: absolute;
          right: 100%;
          top: 50%;
          transform: translateY(-50%);
          border: 5px solid transparent;
          border-right-color: var(--foreground);
        }
        .tooltip-wrap:hover .tooltip-text {
          visibility: visible;
          opacity: 1;
        }
        /* For view tabs and filter buttons, show tooltip below */
        .view-tabs .tooltip-wrap .tooltip-text,
        .filters-actions .tooltip-wrap .tooltip-text {
          left: 50%;
          top: calc(100% + 8px);
          transform: translateX(-50%);
        }
        .view-tabs .tooltip-wrap .tooltip-text::before,
        .filters-actions .tooltip-wrap .tooltip-text::before {
          right: auto;
          top: auto;
          bottom: 100%;
          left: 50%;
          transform: translateX(-50%);
          border: 5px solid transparent;
          border-bottom-color: var(--foreground);
        }
        
        .nav-item-wrap:hover {
            background: rgba(255,255,255,0.05);
            border-radius: 8px;
        }
      `}</style>
      </div>
    </PermissionProvider>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0F172A', color: 'rgba(255,255,255,0.5)', fontWeight: 600 }}>BOOTING...</div>}>
      <AppLayoutContent>{children}</AppLayoutContent>
    </Suspense>
  );
}
