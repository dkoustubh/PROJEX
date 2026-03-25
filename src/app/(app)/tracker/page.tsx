"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { usePerms } from "@/context/PermissionContext";

import { Plus, Download, Clock, FileText, Calendar, Users, 
  ChevronDown, CheckCircle, AlertCircle, Send,
  X, ArrowRight, MessageSquare, List, Info, ChevronLeft, ChevronRight, Search,
  CheckCircle2, Activity, ArrowRightCircle, LayoutGrid, FileSpreadsheet, FileText as Pdf, TrendingUp, UserCheck, Edit2, BarChart3, Download as DownloadIcon
} from "lucide-react";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { downloadAsHtml } from "@/lib/utils";

const SEED_HOLIDAYS = [
  { date: '2026-01-26', title: 'Republic Day' },
  { date: '2026-03-03', title: 'Holi' },
  { date: '2026-03-19', title: 'Gudi Padwa' },
  { date: '2026-05-01', title: 'Maharashtra Day / Labour Day' },
  { date: '2026-08-28', title: 'Raksha Bandhan' },
  { date: '2026-09-14', title: 'Ganesh Chaturthi' },
  { date: '2026-10-20', title: 'Dussehra' },
  { date: '2026-11-09', title: 'Laxmipujan' },
  { date: '2026-11-10', title: 'Diwali Padwa' },
  { date: '2026-11-11', title: 'Bhaubeej' },
  { date: '2026-12-25', title: 'Christmas' },
];

const PROJECT_CODES = [
  "VECV: 0023A008",
  "LUMAX: 0022A252",
  "M&M: 0022A292",
  "MAZAK: 0023A054",
  "FIAT: 0024A048",
  "BBIL: 0020A009",
  "R&D",
  "TML: A024008",
  "MB: 0024A206",
];

const DEPARTMENTS = ["IT", "Mechanical Design", "Electrical Design", "Finance", "HR", "QUALITY", "PRODUCTION", "LOGISTICS", "ACCOUNTS", "R&D", "PROJECTS"];

const PROJECT_TOOLTIPS: Record<string, string> = {
  "VECV: 0023A008": "Volvo Eicher Commercial Vehicles - Engine Project",
  "LUMAX: 0022A252": "Lumax Industries - Automotive Lighting",
  "M&M Battery: 0022A292": "Mahindra & Mahindra - Battery EV Project",
  "MAZAK: 0023A054": "Mazak Corporation - CNC Machine Assembly",
  "FIAT: 0024A048": "Fiat Chrysler - Chassis Design & Planning",
  "BBIL: 0020A009": "Bharat Biotech - Lab Infrastructure",
  "IGATPURI: A022210": "M&M Igatpuri Plant - Engine Testing Rig",
  "TML: A024008": "Tata Motors Limited - CV Unit R&D",
  "MB: 0024A206": "Mercedes Benz - Luxury Interior Project",
};

const WORK_STATUSES = [
  { value: "COMPLETED", label: "Completed", icon: <CheckCircle2 size={18} />, color: "#22c55e", bg: "#22c55e18" },
  { value: "IN_PROGRESS", label: "In Progress", icon: <Activity size={18} />, color: "#eab308", bg: "#eab30818" },
  { value: "WILL_CONTINUE", label: "Will continue tomorrow", icon: <ArrowRightCircle size={18} />, color: "#3b82f6", bg: "#3b82f618" },
];

interface TrackerEntry {
  id: string;
  date: string;
  projectCode: string;
  hours: number;
  summary: string;
  blockage?: string;
  workStatus: string;
  userId: string;
  user: { name: string; employeeId: string; department: string };
}

interface TeamMember {
  id: string;
  name: string;
  employeeId: string;
  trackerStatus: "green" | "yellow" | "red";
  totalHoursToday: number;
}

const STATUS_DOTS = {
  green: { color: "#22c55e", label: "Filled", glow: "rgba(34,197,94,0.3)" },
  yellow: { color: "#eab308", label: "Pending", glow: "rgba(234,179,8,0.3)" },
  red: { color: "#ef4444", label: "Not Filled", glow: "rgba(239,68,68,0.3)" },
};

export default function DailyTrackerPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const { can } = usePerms();
  const [entries, setEntries] = useState<TrackerEntry[]>([]);

  const [teamStatus, setTeamStatus] = useState<TeamMember[]>([]);
  const [personalCalendar, setPersonalCalendar] = useState<{ date: string; status: string; holidayTitle?: string }[]>([]);
  const [teamCalendar, setTeamCalendar] = useState<any[]>([]);
  const [viewMode, setViewMode] = useState<'personal' | 'team'>('team');
  
  const [calMonth, setCalMonth] = useState(new Date().getMonth());
  const [calYear, setCalYear] = useState(new Date().getFullYear());
  const [selectedDept, setSelectedDept] = useState("");
  const [holidays, setHolidays] = useState<any[]>([]);
  const [showHolidayModal, setShowHolidayModal] = useState(false);
  const [holidayForm, setHolidayForm] = useState({ date: "", title: "", type: "PAID" });
  
  // Form State
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [projectCode, setProjectCode] = useState("");
  const [hours, setHours] = useState("8.0");
  const [summary, setSummary] = useState("");
  const [blockage, setBlockage] = useState("");
  const [workStatus, setWorkStatus] = useState("COMPLETED");
  const [error, setError] = useState("");
  const [suggestion, setSuggestion] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [wipHistory, setWipHistory] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Summary Panel
  const [selectedDay, setSelectedDay] = useState<any>(null);
  const [dayDetails, setDayDetails] = useState<any>(null);
  const [reminderLoading, setReminderLoading] = useState<string | null>(null);
  const [isRemindingAll, setIsRemindingAll] = useState(false);
  const [showTeamGridModal, setShowTeamGridModal] = useState(false);
  const [teamStats, setTeamStats] = useState<any[]>([]);
  const [reminderSuccess, setReminderSuccess] = useState<{ show: boolean, type: 'single' | 'all', date: string, target?: string, list?: string[] }>({ 
    show: false, type: 'single', date: '' 
  });
  const [sortBy, setSortBy] = useState<'date' | 'name' | 'hours' | 'status'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [filterText, setFilterText] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [cronHealthy, setCronHealthy] = useState(false);

  // Advanced Compliance Analytics
  const [complianceMonth, setComplianceMonth] = useState(new Date().getMonth());
  const [complianceYear, setComplianceYear] = useState(new Date().getFullYear());
  const [advFilterStart, setAdvFilterStart] = useState("");
  const [advFilterEnd, setAdvFilterEnd] = useState("");
  const [selectedComplianceUser, setSelectedComplianceUser] = useState<any>(null);
  const [selectedDrilldownDate, setSelectedDrilldownDate] = useState<any>(null);
  const [drillTrackerData, setDrillTrackerData] = useState<any>(null);

  const isAdminOrHOD = session?.user?.role === "ADMIN" || session?.user?.role === "HOD";
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const searchParams = useSearchParams();
  const urlDate = searchParams.get("date");

  useEffect(() => {
    fetchSuggestion();
  }, [session]);

  useEffect(() => {
    fetchEntries();
    if (isAdminOrHOD) fetchTeamStatus();
  }, [isAdminOrHOD, selectedDept]);

  useEffect(() => {
    const initSocket = async () => {
      if (!session?.user?.id) return;
      const { getSocket } = await import("@/lib/socket");
      const socket = getSocket(session.user.id);
      
      const handleRefresh = () => {
        if (viewMode === 'team') fetchTeamCalendar();
        if (isAdminOrHOD) fetchTeamStatus();
      };
      socket.on("tracker:refresh", handleRefresh);

      const checkCronHealth = () => {
        fetch("/api/admin/diagnostics?type=health")
          .then(res => res.json())
          .then(data => setCronHealthy(data.cron?.status === "Healthy"))
          .catch(() => setCronHealthy(false));
      };

      checkCronHealth();
      const cronInterval = setInterval(checkCronHealth, 300000); // 5 min
      
      return () => {
        socket.off("tracker:refresh", handleRefresh);
        clearInterval(cronInterval);
      };
    };
    initSocket();
  }, [session, viewMode, isAdminOrHOD]);
  useEffect(() => {
    if (session?.user?.role === "HOD") {
      setSelectedDept(session.user.department);
    }
  }, [session]);

  const fetchHolidays = async () => {
    const res = await fetch("/api/admin/holidays");
    if (res.ok) setHolidays(await res.json());
  };

  useEffect(() => {
    const generateSkeleton = () => {
      const days = [];
      const daysInM = new Date(calYear, calMonth + 1, 0).getDate();
      for (let d = 1; d <= daysInM; d++) {
        days.push({ 
          date: `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, 
          status: 'loading',
          filled: 0,
          total: 0
        });
      }
      return days;
    };

    const skeleton = generateSkeleton();
    if (viewMode === 'personal') {
      setPersonalCalendar(skeleton);
      fetchPersonalAttendance();
    } else {
      setTeamCalendar(skeleton);
      fetchTeamCalendar();
    }
    fetchHolidays();
  }, [calMonth, calYear, viewMode, selectedDept, session]);

  useEffect(() => {
    if (urlDate) {
      const d = new Date(urlDate);
      if (!isNaN(d.getTime())) {
        const dateStr = d.toISOString().split('T')[0];
        setCalMonth(d.getMonth());
        setCalYear(d.getFullYear());
        setDate(dateStr); 
        setShowForm(true); // Automatically open the form
      }
    }
  }, [urlDate]);

  const fetchSuggestion = async () => {
    try {
      const res = await fetch("/api/daily-tracker?last_wip=true");
      if (res.ok) {
        const data = await res.json();
        if (data?.summary) {
            setSuggestion(data.summary);
            return data.summary;
        }
      }
    } catch (e) { console.error("Suggestion fetch failed", e); }
    return "";
  };

  const fetchHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch("/api/daily-tracker?history=true");
      if (res.ok) setWipHistory(await res.json());
    } catch (e) { console.error(e); }
    setHistoryLoading(false);
  };

  const isWeeklyOff = (dateStr: string) => {
    const d = new Date(dateStr);
    if (d.getDay() === 0) return true; // Sunday
    if (d.getDay() === 6) {
      const date = d.getDate();
      if ((date >= 1 && date <= 7) || (date >= 15 && date <= 21)) return true; // 1st & 3rd Sat
    }
    return false;
  };

  const getHolidayTitle = (dateStr: string) => {
    // Check seed holidays
    const seed = SEED_HOLIDAYS.find(h => h.date === dateStr);
    if (seed) return seed.title;
    // Check dynamic holidays
    const dyn = holidays.find(h => h.date?.split('T')[0] === dateStr);
    return dyn?.title || null;
  };

  const fetchPersonalAttendance = async () => {
    const res = await fetch(`/api/team/attendance?month=${calMonth}&year=${calYear}`);
    if (res.ok) {
      const data = await res.json();
      setPersonalCalendar(data.calendar);
    }
  };

  const fetchTeamCalendar = async () => {
    const url = `/api/team/calendar-overview?month=${calMonth}&year=${calYear}${selectedDept ? `&dept=${selectedDept}` : ''}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      setTeamCalendar(data.calendar);
    }
  };

  const fetchDayDetails = async (dateStr: string) => {
    try {
      const deptParam = selectedDept ? `&dept=${selectedDept}` : '';
      const res = await fetch(`/api/team/day-details?date=${dateStr}${deptParam}`);
      if (res.ok) {
        const data = await res.json();
        setDayDetails(data);
      }
    } catch (e) { console.error("Day details fetch failed", e); }
  };

  const fetchEntries = async () => {
    try {
      const url = `/api/daily-tracker${selectedDept ? `?dept=${selectedDept}` : ''}`;
      const res = await fetch(url);
      if (res.ok) setEntries(await res.json());
    } catch { /* silent */ }
  };

  const fetchTeamStatus = async () => {
    try {
      const url = `/api/team/status${selectedDept ? `?dept=${selectedDept}` : ''}`;
      const res = await fetch(url);
      if (res.ok) setTeamStatus(await res.json());
    } catch { /* silent */ }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectCode || !hours || !summary) { setError("All fields are required"); return; }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/daily-tracker", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editingId, projectCode, hours, summary, blockage, date, workStatus })
      });
      if (res.ok) {
        setShowForm(false);
        setEditingId(null);
        setProjectCode(""); setHours("8.0"); setSummary(""); setBlockage(""); setWorkStatus("COMPLETED");
        fetchEntries();
        fetchPersonalAttendance();
        if (isAdminOrHOD) { fetchTeamStatus(); fetchTeamCalendar(); }

        // REAL-TIME: Notify HODs and trigger team refresh
        const data = await res.json();
        const { getSocket } = await import("@/lib/socket");
        const socket = getSocket(session?.user?.id || "");
        
        // 1. Trigger global refresh for team views
        socket.emit("tracker:filled"); 
        socket.emit("notification:broadcast", {
            targetUserIds: data.notifiedIds || [],
            notification: {
                id: `tracker-filled-${Date.now()}`,
                type: "TRACKER_FILLED",
                message: `✅ ${session?.user?.name || 'Vedang'} filled tracker for ${new Date(date).toLocaleDateString('en-GB')}`,
                link: `/tracker?dept=${session?.user?.department || ''}`,
                read: false,
                createdAt: new Date().toISOString()
            }
        });

        alert(`Tracker for ${date} is ${editingId ? 'updated' : 'submitted'} successfully.`);
      } else {
        const errorText = await res.text();
        setError(errorText || "Failed to submit tracker");
      }
    } catch { setError("An error occurred. Please try again."); }
    finally { setLoading(false); }
  };

  const handleEdit = (entry: any) => {
    setEditingId(entry.id);
    setProjectCode(entry.projectCode);
    setHours(String(entry.hours));
    setSummary(entry.summary);
    setBlockage(entry.blockage || "");
    setWorkStatus(entry.workStatus);
    setDate(new Date(entry.date).toISOString().split('T')[0]);
    setShowForm(true);
  };

  const handleMarkAbsent = async () => {
    if (!selectedDay) return;
    setLoading(true);
    const res = await fetch("/api/tracker/absent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: selectedDay.date, action: 'ABSENT' })
    });
    setLoading(false);
    if (res.ok) {
      if (viewMode === 'personal') fetchPersonalAttendance();
      else fetchTeamCalendar();
      fetchEntries();
    }
  };

  const handleAddHoliday = async () => {
    const res = await fetch("/api/admin/holidays", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(holidayForm)
    });
    if (res.ok) {
      setShowHolidayModal(false);
      fetchTeamCalendar();
      fetchPersonalAttendance();
      fetchHolidays();
    }
  };

  const sendReminder = async (userId: string, userName: string, targetDate: string) => {
    setReminderLoading(userId);
    const dateFormatted = new Date(targetDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
    const message = `Your daily tracker for ${dateFormatted} is not filled. Please update it.`;
    const link = `/tracker?date=${targetDate}`;
    
    try {
        await fetch("/api/notifications", {
            method: "POST",
            body: JSON.stringify({ userId, type: "REMINDER", message, link })
        });

        // Send real-time socket notification
        const { getSocket } = await import("@/lib/socket");
        const socket = getSocket(session?.user?.id || "");
        socket.emit("notification:send", {
          targetUserId: userId,
          notification: {
            id: `remind-${Date.now()}`,
            type: "REMINDER",
            message: `⚠️ Tracker Reminder: ${message}`,
            link,
            read: false,
            createdAt: new Date().toISOString()
          }
        });

        setReminderSuccess({ show: true, type: 'single', date: targetDate, target: userName });
        setTimeout(() => setReminderSuccess(prev => ({ ...prev, show: false })), 5000);
    } catch {
        setError("Failed to send reminder");
    } finally {
        setReminderLoading(null);
    }
  };

  const sendRemindersToAll = async () => {
    if (!dayDetails?.missed?.length || !selectedDay) return;
    setIsRemindingAll(true);
    const missedIds = dayDetails.missed.map((u: any) => u.id);
    const missedNames = dayDetails.missed.map((u: any) => u.name);
    const dateFormatted = new Date(selectedDay.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
    const message = `Your daily tracker for ${dateFormatted} is not filled. Please update it.`;
    const link = `/tracker?date=${selectedDay.date}`;

    try {
        await fetch("/api/notifications", {
            method: "POST",
            body: JSON.stringify({ userIds: missedIds, type: "REMINDER", message, link })
        });

        const { getSocket } = await import("@/lib/socket");
        const socket = getSocket(session?.user?.id || "");
        socket.emit("notification:broadcast", {
          targetUserIds: missedIds,
          notification: {
            id: `bulk-remind-${Date.now()}`,
            type: "REMINDER",
            message: `⚠️ Immediate Action: ${message}`,
            link,
            read: false,
            createdAt: new Date().toISOString()
          }
        });
        
        setReminderSuccess({ show: true, type: 'all', date: selectedDay.date, list: missedNames });
        setTimeout(() => setReminderSuccess(prev => ({ ...prev, show: false })), 7000);
    } catch {
        setError("Failed to send some reminders");
    } finally {
        setIsRemindingAll(false);
    }
  };

  const fetchTeamStats = async () => {
    try {
      const d = selectedDept || (session?.user?.role === 'HOD' ? session?.user?.department : '');
      if (!d && session?.user?.role !== 'ADMIN') return; 
      const deptParam = d ? `&dept=${d}` : '';
      
      let url = `/api/team/compliance-stats?month=${complianceMonth}&year=${complianceYear}${deptParam}`;
      if (advFilterStart && advFilterEnd) {
         url = `/api/team/compliance-stats?startDate=${advFilterStart}&endDate=${advFilterEnd}${deptParam}`;
      }
      
      const res = await fetch(url);
      if (res.ok) setTeamStats(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (showTeamGridModal) fetchTeamStats();
  }, [complianceMonth, complianceYear]);


  const downloadTeamReportXlsx = () => {
    window.location.href = `/api/reports/tracker?month=${calMonth}&year=${calYear}${selectedDept ? `&dept=${selectedDept}` : ''}`;
  };

  const downloadUserReportXlsx = (userId: string) => {
    window.location.href = `/api/reports/tracker?userId=${userId}&month=${calMonth}&year=${calYear}`;
  };

  const downloadUserReportPdf = async (userId: string, userName: string) => {
    try {
      const resp = await fetch(`/api/reports/tracker?userId=${userId}&month=${calMonth}&year=${calYear}`);
      // Since our API currently returns JSX/Report data or specific buffer, I'll reuse the logic or fetch data as JSON if it was JSON.
      // Actually my report API returns buffer. For PDF, let's just fetch the RAW data if I can or use a slightly different approach.
      // Wait, let's just use the tracker list for this user for this month directly.
      const res = await fetch(`/api/daily-tracker?userId=${userId}&month=${calMonth}&year=${calYear}`); // Need to ensure it supports these filters
      const entries = await res.json();
      
      const doc = new jsPDF() as any;
      doc.setFontSize(18);
      doc.text("DAILY TRACKER REPORT", 105, 15, { align: "center" });
      doc.setFontSize(11);
      doc.text(`Employee Name: ${userName}`, 14, 25);
      doc.text(`Report Period: ${calMonth + 1}/${calYear}`, 14, 30);
      
      const tableData = entries.map((t: any) => [
        new Date(t.date).toLocaleDateString('en-GB'),
        t.projectCode,
        t.hours,
        t.summary,
        t.blockage || '-',
        t.workStatus
      ]);

      (doc as any).autoTable({
        startY: 40,
        head: [['Date', 'Project', 'Hours', 'Summary', 'Blockages', 'Status']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [30, 41, 59] },
        styles: { fontSize: 8, cellPadding: 2 }
      });

      doc.save(`Report_${userName}_${calMonth + 1}_${calYear}.pdf`);
    } catch (e) {
      console.error(e);
      alert("Failed to generate PDF");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Original Shift+V Shortcut
    if (e.shiftKey && (e.key === "V" || e.key === "v")) {
        const pasteValue = async () => {
            let s = suggestion;
            if (!s) s = await fetchSuggestion();
            if (s) setSummary(prev => prev + (prev ? "\n" : "") + s);
        };
        pasteValue();
        e.preventDefault();
        return;
    }

    // Shift + H History Shortcut
    if (e.shiftKey && (e.key === "H" || e.key === "h")) {
        fetchHistory();
        setShowHistoryModal(true);
        e.preventDefault();
        return;
    }

    // New "ccc" Shortcut
    if (e.key.toLowerCase() === 'c' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
      const now = Date.now();
      const lastKeyTime = (textareaRef.current as any)?.lastCTime || 0;
      const cCount = (textareaRef.current as any)?.cCount || 0;

      if (now - lastKeyTime < 500) {
        const nextCount = cCount + 1;
        (textareaRef.current as any).cCount = nextCount;
        (textareaRef.current as any).lastCTime = now;

        if (nextCount === 3) {
          if (suggestion) {
            // Remove the two 'c's already typed (one more will be prevented by preventDefault)
            setSummary(prev => {
              const base = prev.slice(0, -2);
              return base + (base ? "\n" : "") + suggestion;
            });
            (textareaRef.current as any).cCount = 0;
            e.preventDefault();
          }
        }
      } else {
        (textareaRef.current as any).cCount = 1;
        (textareaRef.current as any).lastCTime = now;
      }
    } else {
      (textareaRef.current as any).cCount = 0;
    }
  };

  const getStatusBadge = (status: string) => {
    const s = WORK_STATUSES.find((ws) => ws.value === status) || WORK_STATUSES[0];
    if (status === 'ABSENT') return <span style={{ padding: "3px 10px", borderRadius: 100, background: "#f1f5f9", color: "#64748b", fontSize: 11, fontWeight: 700 }}>ABSENT</span>;
    return (
      <span style={{
        padding: "3px 10px", borderRadius: 100,
        background: s.bg, color: s.color, fontSize: 11, fontWeight: 700,
        display: "inline-flex", alignItems: "center", gap: 4,
        whiteSpace: "nowrap"
      }}>
        {s.icon} {s.label}
      </span>
    );
  };

  useEffect(() => {
    if (isAdminOrHOD) setViewMode('team');
  }, [isAdminOrHOD]);

  return (
    <div style={{ padding: "0 24px 24px", flex: 1, display: "flex", flexDirection: "column", overflow: "auto" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.02em" }}>Daily Tracker</h2>
          <p style={{ color: "var(--muted)", fontSize: 14, fontWeight: 500 }}>
            {isAdminOrHOD ? "Monitor department-wide tracker compliance and team activity" : "Log your daily project activities and track personal progress"}
          </p>
        </div>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          {isAdminOrHOD && session?.user?.role === "ADMIN" && (
            <select 
              value={selectedDept} 
              onChange={(e) => setSelectedDept(e.target.value)}
              style={{ padding: "8px 12px", borderRadius: 10, border: "1px solid var(--border)", background: "var(--surface)", fontSize: 13, fontWeight: 700, minWidth: 140 }}
            >
              <option value="">All Departments</option>
              {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          )}
          {!isAdminOrHOD && (
            <div style={{ display: "flex", background: "var(--muted-bg)", padding: 4, borderRadius: 10, border: "1px solid var(--border)" }}>
                <button onClick={() => setViewMode('team')} style={{ padding: "8px 16px", border: "none", borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: "pointer", background: viewMode === 'team' ? "var(--surface)" : "transparent", color: viewMode === 'team' ? "var(--primary)" : "var(--muted)", boxShadow: viewMode === 'team' ? "0 2px 8px rgba(0,0,0,0.05)" : "none" }}>Activity Tracker</button>
                <button onClick={() => setViewMode('personal')} style={{ padding: "8px 16px", border: "none", borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: "pointer", background: viewMode === 'personal' ? "var(--surface)" : "transparent", color: viewMode === 'personal' ? "var(--primary)" : "var(--muted)", boxShadow: viewMode === 'personal' ? "0 2px 8px rgba(0,0,0,0.05)" : "none" }}>My History</button>
            </div>
          )}
          <button className="btn btn-primary" onClick={() => setShowForm(!showForm)} title="Add a new entry">
            <Plus size={18} /> New Entry
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 24 }}>
        <div className="stat-card" style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, padding: 24, boxShadow: "0 4px 20px rgba(0,0,0,0.03)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--muted)", marginBottom: 12, fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px" }}>
            <Clock size={16} /> {isAdminOrHOD ? "Total Team Hours" : "My Hours This Month"}
          </div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "var(--primary)" }}>
            {entries.reduce((acc, e) => acc + (isAdminOrHOD || e.userId === session?.user?.id ? e.hours : 0), 0)}h
          </div>
        </div>
        <div className="stat-card" style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, padding: 24, boxShadow: "0 4px 20px rgba(0,0,0,0.03)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--muted)", marginBottom: 12, fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px" }}>
            <List size={16} /> Active Projects
          </div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "#22c55e" }}>
            {new Set(entries.filter(e => isAdminOrHOD || e.userId === session?.user?.id).map(e => e.projectCode)).size}
          </div>
        </div>
        <div className="stat-card" style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, padding: 24, boxShadow: "0 4px 20px rgba(0,0,0,0.03)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--muted)", marginBottom: 12, fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px" }}>
            <CheckCircle size={16} /> {isAdminOrHOD ? "Completion Today" : "My Logins This Month"}
          </div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "#eab308" }}>
            {isAdminOrHOD ? (teamStatus.filter(m => m.trackerStatus === 'green').length) : personalCalendar.filter(d => d.status === "present").length}
          </div>
        </div>
      </div>

      {isAdminOrHOD && teamStatus.length > 0 && (
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: "12px 16px", display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: "var(--muted)", whiteSpace: "nowrap", borderRight: "1px solid var(--border)", paddingRight: 14, textTransform: "uppercase" }}>Live Team</div>
          <div style={{ flex: 1, display: "flex", gap: 10, overflowX: "auto", padding: "2px 0" }}>
            {teamStatus.map(member => (
                <div key={member.id} style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 10px", background: "var(--muted-bg)", borderRadius: 100, border: "1px solid var(--border)", fontSize: 11, whiteSpace: "nowrap" }}>
                  <div style={{ width: 6, height: 6, borderRadius: "50%", background: STATUS_DOTS[member.trackerStatus].color }} />
                  <span style={{ fontWeight: 700, color: "var(--foreground)" }}>{member.name}</span>
                </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, paddingLeft: 12, borderLeft: "1px solid var(--border)" }}>
            {can('tracker', 'exportReports') && (
              <div style={{ display: "flex", gap: 6 }}>
                <button 
                  onClick={downloadTeamReportXlsx}
                  title="Export as XLSX"
                  style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 14px", background: "#1e293b", border: "none", borderRadius: 12, fontSize: 10, fontWeight: 900, cursor: "pointer", color: "#fff" }}
                >
                  <FileSpreadsheet size={14} /> XLSX
                </button>
                <button 
                  onClick={() => window.location.href = `/api/reports/tracker?month=${calMonth}&year=${calYear}${selectedDept ? `&dept=${selectedDept}` : ''}&format=html`}
                  title="Download as HTML"
                  style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 14px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 12, fontSize: 10, fontWeight: 900, cursor: "pointer", color: "#1e293b" }}
                >
                  <DownloadIcon size={14} /> HTML
                </button>
              </div>
            )}
            <button 
              onClick={() => { setShowTeamGridModal(true); fetchTeamStats(); }}
              style={{ padding: "10px 16px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 12, fontSize: 10, fontWeight: 900, cursor: "pointer", color: "#1e293b" }}
            >
              COMPLIANCE
            </button>
          </div>

        </div>
      )}

      <div style={{ 
        display: "grid", 
        gridTemplateColumns: selectedDay && viewMode === 'team' ? "1fr 824px" : "1fr 400px", 
        gap: 24, 
        alignItems: "stretch",
        transition: "all 0.5s cubic-bezier(0.16, 1, 0.3, 1)"
      }}>
        <div style={{ 
            background: "var(--surface)", 
            border: "1px solid var(--border)", 
            borderRadius: 24, 
            padding: 32, 
            boxShadow: "0 10px 40px rgba(0,0,0,0.05)", 
            display: "flex", 
            flexDirection: "column", 
            gap: 24, 
            minHeight: 650,
            position: "sticky",
            top: 24
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ fontSize: 18, fontWeight: 800, margin: 0, display: "flex", alignItems: "center", gap: 10 }}><List size={20} /> Detailed Activity History</h3>
            <div style={{ display: "flex", gap: 8 }}>
                {selectedDay && (
                  <div style={{ padding: "6px 14px", background: "var(--primary-light)", borderRadius: 100, fontSize: 11, fontWeight: 800, color: "var(--primary)" }}>
                    Date: {new Date(selectedDay.date).toLocaleDateString('en-GB')}
                  </div>
                )}
            </div>
          </div>
          
          {isAdminOrHOD && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 8 }}>
              <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
                <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
                <input 
                  value={filterText} 
                  onChange={e => setFilterText(e.target.value)} 
                  placeholder="Search employee name..." 
                  style={{ width: "100%", padding: "10px 12px 10px 36px", borderRadius: 12, border: "1px solid var(--border)", background: "var(--muted-bg)", fontSize: 13, fontWeight: 600, outline: "none" }} 
                />
              </div>
              <select 
                value={filterStatus} 
                onChange={e => setFilterStatus(e.target.value)}
                style={{ padding: "10px 16px", borderRadius: 12, border: "1px solid var(--border)", background: "var(--muted-bg)", fontSize: 13, fontWeight: 700, outline: "none", cursor: "pointer" }}
              >
                <option value="ALL">All Status</option>
                <option value="COMPLETED">Completed</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="ON_LEAVE">On Leave</option>
              </select>
            </div>
          )}

          <div style={{ flex: 1, overflowY: "auto", overflowX: "auto", minHeight: 400, borderRadius: 16, position: "relative" }}>
            <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}>
                <thead>
                    <tr>
                        <th style={{ padding: "16px 20px", textAlign: "left", fontSize: 12, fontWeight: 800, color: "var(--muted)", position: "sticky", top: 0, background: "#f8fafc", zIndex: 11, borderBottom: "2px solid #e2e8f0" }}>DATE</th>
                        {isAdminOrHOD && <th style={{ padding: "16px 20px", textAlign: "left", fontSize: 12, fontWeight: 800, color: "var(--muted)", position: "sticky", top: 0, background: "#f8fafc", zIndex: 11, borderBottom: "2px solid #e2e8f0" }}>EMPLOYEE</th>}
                        <th style={{ padding: "16px 20px", textAlign: "left", fontSize: 12, fontWeight: 800, color: "var(--muted)", position: "sticky", top: 0, background: "#f8fafc", zIndex: 11, borderBottom: "2px solid #e2e8f0" }}>PROJECT</th>
                        <th style={{ padding: "16px 20px", textAlign: "center", fontSize: 12, fontWeight: 800, color: "var(--muted)", position: "sticky", top: 0, background: "#f8fafc", zIndex: 11, borderBottom: "2px solid #e2e8f0" }}>HOURS</th>
                        <th style={{ padding: "16px 20px", textAlign: "left", fontSize: 12, fontWeight: 800, color: "var(--muted)", position: "sticky", top: 0, background: "#f8fafc", zIndex: 11, borderBottom: "2px solid #e2e8f0" }}>SUMMARY</th>
                        <th style={{ padding: "16px 20px", textAlign: "center", fontSize: 12, fontWeight: 800, color: "var(--muted)", position: "sticky", top: 0, background: "#f8fafc", zIndex: 11, borderBottom: "2px solid #e2e8f0" }}>STATUS</th>
                    </tr>
                </thead>
                <tbody style={{ background: "var(--surface)" }}>
                    {(selectedDay ? entries.filter(e => e.date.startsWith(selectedDay.date)) : entries)
                      .filter(e => {
                        const matchesText = filterText === "" || e.user.name.toLowerCase().includes(filterText.toLowerCase());
                        const matchesStatus = filterStatus === "ALL" || e.workStatus === filterStatus;
                        return matchesText && matchesStatus;
                      })
                      .map(entry => (
                        <tr key={entry.id} style={{ borderBottom: "1px solid var(--border)" }}>
                            <td style={{ padding: "16px 20px", fontSize: 13, fontWeight: 600 }}>{new Date(entry.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</td>
                            {isAdminOrHOD && (
                                <td style={{ padding: "16px 20px" }}>
                                    <div style={{ fontSize: 13, fontWeight: 700 }}>{entry.user.name}</div>
                                    <div style={{ fontSize: 11, color: "var(--muted)" }}>{entry.user.department}</div>
                                </td>
                            )}
                            <td style={{ padding: "16px 20px" }}><span style={{ padding: "4px 10px", borderRadius: 8, background: "var(--primary-light)", color: "var(--primary)", fontSize: 11, fontWeight: 800 }}>{entry.projectCode}</span></td>
                            <td style={{ padding: "16px 20px", textAlign: "center", fontWeight: 800, fontSize: 13 }}>{entry.hours}h</td>
                            <td style={{ padding: "16px 20px", fontSize: 13, color: "var(--foreground)", maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {entry.summary}
                                {entry.blockage && <div style={{ fontSize: 10, color: "#ef4444", fontWeight: 800, marginTop: 4 }}>B: {entry.blockage}</div>}
                            </td>
                            <td style={{ padding: "16px 20px", textAlign: "center" }}>
                                <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "center" }}>
                                    {getStatusBadge(entry.workStatus)}
                                    {entry.userId === session?.user?.id && (
                                        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                                            <button 
                                              onClick={() => handleEdit(entry)} 
                                              style={{ border: "none", background: "none", color: "var(--primary)", fontSize: 10, fontWeight: 900, cursor: "pointer", textDecoration: "underline" }}
                                            >
                                              EDIT RESPONSE
                                            </button>
                                            <button 
                                              onClick={() => window.open(`/api/tracker/view-archive?id=${entry.id}`, '_blank')} 
                                              style={{ border: "none", background: "none", color: "#64748b", fontSize: 10, fontWeight: 800, cursor: "pointer", textDecoration: "underline" }}
                                            >
                                              VIEW ARCHIVE
                                            </button>
                                        </div>
                                    )}
                                    {entry.userId !== session?.user?.id && isAdminOrHOD && (
                                        <button 
                                          onClick={() => window.open(`/api/tracker/view-archive?id=${entry.id}`, '_blank')} 
                                          style={{ border: "none", background: "none", color: "#64748b", fontSize: 10, fontWeight: 800, cursor: "pointer", textDecoration: "underline" }}
                                        >
                                          VIEW MASTER FILE
                                        </button>
                                    )}
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
          </div>
        </div>

        <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
            {selectedDay && viewMode === 'team' && (
            <div style={{ position: "fixed", inset: 0, zIndex: 1200, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(15, 23, 42, 0.4)", backdropFilter: "blur(4px)", padding: 20 }}>
              <div className="animate-in fade-in zoom-in duration-300" style={{ width: "100%", maxWidth: 800, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 32, boxShadow: "0 25px 50px -12px rgba(0,0,0,0.2), 0 0 1px rgba(0,0,0,0.1)", overflow: "hidden" }}>
                  <div style={{ padding: "24px 32px", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                      <div>
                          <h4 style={{ fontSize: 20, fontWeight: 900, color: "#1e293b", margin: 0 }}>Daily Compliance Overview</h4>
                          <p style={{ fontSize: 13, color: "#64748b", fontWeight: 500, margin: "4px 0 0 0" }}>Summary for {new Date(selectedDay.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                      </div>
                      <button 
                        onClick={() => setSelectedDay(null)}
                        style={{ width: 40, height: 40, borderRadius: 12, border: "none", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)", color: "#64748b" }}
                      >
                        <X size={20} />
                      </button>
                  </div>
                  
                  <div style={{ padding: 32 }}>
                    {dayDetails?.holiday ? (
                      <div style={{ padding: 24, background: "#7c3aed08", borderRadius: 24, border: "2px dashed #7c3aed30", textAlign: "center", marginBottom: 24 }}>
                        <div style={{ fontSize: 32, marginBottom: 8 }}>🎉</div>
                        <div style={{ fontSize: 18, fontWeight: 900, color: "#7c3aed" }}>{dayDetails.holiday.title}</div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: "#7c3aed", opacity: 0.7, marginTop: 4, textTransform: "uppercase", letterSpacing: "0.5px" }}>Company Holiday / Paid Leave</div>
                      </div>
                    ) : (selectedDay.status === 'weekend' || isWeeklyOff(selectedDay.date)) ? (
                      <div style={{ padding: 24, background: "#f59e0b08", borderRadius: 24, border: "2px dashed #f59e0b30", textAlign: "center", marginBottom: 24 }}>
                        <div style={{ fontSize: 32, marginBottom: 8 }}>☕</div>
                        <div style={{ fontSize: 18, fontWeight: 900, color: "#92400e" }}>Weekly Off</div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: "#b45309", opacity: 0.7, marginTop: 4, textTransform: "uppercase", letterSpacing: "0.5px" }}>Relax & Recharge</div>
                      </div>
                    ) : null}

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32 }}>
                        {/* Left Side: Filled List */}
                        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingBottom: 12, borderBottom: "2px solid #22c55e" }}>
                              <span style={{ fontSize: 13, fontWeight: 900, color: "#15803d", display: "flex", alignItems: "center", gap: 8 }}>
                                <CheckCircle size={16} /> FILLED ({dayDetails?.filled?.length || 0})
                              </span>
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 350, overflowY: "auto" }} className="custom-scrollbar">
                                {dayDetails?.filled?.length > 0 ? dayDetails?.filled?.map((u: any) => (
                                    <div key={u.id} style={{ padding: "12px 16px", background: "#f0fdf4", border: "1px solid #dcfce7", borderRadius: 16, display: "flex", alignItems: "center", gap: 12 }}>
                                        <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, color: "#16a34a", border: "1px solid #bbf7d0" }}>FT</div>
                                        <div>
                                          <div style={{ fontSize: 13, fontWeight: 800, color: "#166534" }}>{u.name}</div>
                                          <div style={{ fontSize: 10, color: "#16a34a", fontWeight: 600 }}>{new Date(u.filledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                        </div>
                                    </div>
                                )) : (
                                  <div style={{ padding: "40px 0", textAlign: "center", color: "#94a3b8", fontSize: 13, fontWeight: 600 }}>No entries yet</div>
                                )}
                            </div>
                        </div>

                        {/* Right Side: Missed List */}
                        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingBottom: 12, borderBottom: "2px solid #ef4444" }}>
                              <span style={{ fontSize: 13, fontWeight: 900, color: "#b91c1c", display: "flex", alignItems: "center", gap: 8 }}>
                                <AlertCircle size={16} /> MISSED ({dayDetails?.missed?.length || 0})
                              </span>
                              {dayDetails?.missed?.length > 0 && (
                                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                  {(isAdminOrHOD || can('tracker', 'sendReminders')) && (
                                    <button 
                                      onClick={sendRemindersToAll} 
                                      disabled={isRemindingAll}
                                      style={{ border: "none", background: "#ef444415", color: "#ef4444", fontSize: 10, fontWeight: 900, padding: "4px 10px", borderRadius: 8, cursor: "pointer", transition: "0.2s" }}
                                      onMouseOver={e => (e.currentTarget.style.background = "#ef444430")}
                                      onMouseOut={e => (e.currentTarget.style.background = "#ef444415")}
                                    >
                                      {isRemindingAll ? "SENDING..." : "REMIND ALL"}
                                    </button>
                                  )}
                                  {cronHealthy && (
                                    <div 
                                      title="Task Scheduler Running"
                                      style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e", boxShadow: "0 0 8px rgba(34, 197, 94, 0.6)", animation: "pulse 2s infinite" }} 
                                    />
                                  )}
                                </div>
                              )}
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 350, overflowY: "auto" }} className="custom-scrollbar">
                                {dayDetails?.missed?.length > 0 ? dayDetails?.missed?.map((u: any) => (
                                    <div key={u.id} style={{ padding: "12px 16px", background: "#fef2f2", border: "1px solid #fee2e2", borderRadius: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                          <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, color: "#ef4444", border: "1px solid #fecaca" }}>NF</div>
                                          <span style={{ fontSize: 13, fontWeight: 800, color: "#991b1b" }}>{u.name}</span>
                                        </div>
                                        {(isAdminOrHOD || can('tracker', 'sendReminders')) && (
                                          <button 
                                            onClick={() => sendReminder(u.id, u.name, selectedDay.date)} 
                                            disabled={reminderLoading === u.id} 
                                            className="btn-primary" 
                                            style={{ padding: "8px 14px", fontSize: 11, borderRadius: 10, background: "#ef4444", border: "none", color: "#fff", fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
                                          >
                                            <Send size={12} /> {reminderLoading === u.id ? "..." : "Remind"}
                                          </button>
                                        )}
                                    </div>
                                )) : (
                                  <div style={{ padding: "40px 0", textAlign: "center", color: "#94a3b8", fontSize: 13, fontWeight: 600 }}>Everyone has filled!</div>
                                )}
                            </div>
                        </div>
                    </div>
                  </div>

                  <div style={{ padding: "20px 32px", background: "#f8fafc", borderTop: "1px solid #f1f5f9", textAlign: "right" }}>
                      <button onClick={() => setSelectedDay(null)} style={{ padding: "10px 24px", borderRadius: 12, border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", fontWeight: 700, cursor: "pointer", fontSize: 13 }}>Done</button>
                  </div>
              </div>
            </div>
            )}

            <div style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: 32, padding: 32, width: 420, boxShadow: "0 25px 50px -12px rgba(0,0,0,0.08)", height: "fit-content" }}>
                {/* Modern Calendar Header */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <button 
                            onClick={(e) => { e.preventDefault(); setCalMonth(prev => prev === 0 ? 11 : prev - 1); if(calMonth === 0) setCalYear(y => y - 1); }} 
                            className="icon-btn" 
                            style={{ width: 32, height: 32, background: "#f8fafc", borderRadius: 10, border: "1px solid #f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                        >
                            <ChevronLeft size={16} color="#64748b" />
                        </button>
                        <div style={{ textAlign: "left", minWidth: 120, padding: "0 8px" }}>
                            <div style={{ fontSize: 18, fontWeight: 900, color: "#1e293b", letterSpacing: "-0.02em" }}>
                                {["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][calMonth]}
                            </div>
                            <div style={{ fontSize: 12, fontWeight: 700, color: "#94a3b8", marginTop: -2 }}>{calYear}</div>
                        </div>
                        <button 
                            onClick={(e) => { e.preventDefault(); setCalMonth(prev => prev === 11 ? 0 : prev + 1); if(calMonth === 11) setCalYear(y => y + 1); }} 
                            className="icon-btn" 
                            style={{ width: 32, height: 32, background: "#f8fafc", borderRadius: 10, border: "1px solid #f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                        >
                            <ChevronRight size={16} color="#64748b" />
                        </button>
                    </div>
                    
                    <div style={{ 
                        width: 52, 
                        height: 52, 
                        background: "linear-gradient(135deg, #fdb022, #f59e0b)", 
                        borderRadius: 16, 
                        display: "flex", 
                        flexDirection: "column",
                        alignItems: "center", 
                        justifyContent: "center", 
                        color: "white", 
                        boxShadow: "0 10px 20px rgba(253, 176, 34, 0.25)",
                        border: "2px solid white"
                    }}>
                        <div style={{ fontSize: 20, fontWeight: 900, lineHeight: 1 }}>{selectedDay ? parseInt(selectedDay.date.split("-")[2]) : new Date().getDate()}</div>
                        <div style={{ fontSize: 8, fontWeight: 800, textTransform: "uppercase", opacity: 0.9 }}>{["SUN","MON","TUE","WED","THU","FRI","SAT"][new Date(selectedDay?.date || new Date()).getDay()]}</div>
                    </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 8, marginBottom: 24 }}>
                    {["SU", "MO", "TU", "WE", "TH", "FR", "SA"].map(d => (
                        <div key={d} style={{ fontSize: 11, fontWeight: 800, textAlign: "center", color: "#94a3b8", letterSpacing: "1px" }}>{d}</div>
                    ))}
                    
                    {Array.from({ length: new Date(calYear, calMonth, 1).getDay() }).map((_, i) => <div key={i} />)}
                    
                    {((viewMode === 'personal' ? personalCalendar : teamCalendar) || []).map((day: any) => {
                        const dateObj = new Date(day.date);
                        const dayNum = dateObj.getDate();
                        const isSelected = selectedDay?.date === day.date;
                        const isHoliday = day.status === 'holiday' || day.status === 'weekend';
                        const isFuture = day.status === 'future';
                        const isToday = day.date === new Date().toISOString().split('T')[0];
                        const filled = viewMode === 'personal' ? day.status === 'present' : (day.filled > 0 && (isAdminOrHOD ? day.filled >= day.total : true));
                        const missing = (viewMode === 'personal' ? day.status === 'absent' : (day.total > 0 && day.filled === 0)) && !isHoliday && !isFuture;
                        const isMarkedAbsent = day.status === 'absent_marked';
                        
                        const weeklyOff = isWeeklyOff(day.date);
                        const holidayTitle = getHolidayTitle(day.date);
                        const isGlobalHoliday = !!holidayTitle;

                        let bg = isSelected ? "#1e293b" : isFuture ? "transparent" : isGlobalHoliday ? "#475569" : weeklyOff ? "#000" : filled ? "#dcfce7" : missing ? "#fee2e2" : isMarkedAbsent ? "#f1f5f9" : "#fff";
                        let textColor = isSelected ? "#fff" : isFuture ? "#cbd5e1" : (isGlobalHoliday || weeklyOff) ? "#fff" : filled ? "#15803d" : missing ? "#b91c1c" : "#334155";
                        let borderColor = isSelected ? "#1e293b" : isToday ? "#fdb022" : isFuture ? "transparent" : "#f1f5f9";

                        return (
                            <div 
                              key={day.date} 
                              onClick={() => { 
                                setSelectedDay(day); 
                                setDate(day.date); 
                                
                                if (isAdminOrHOD) {
                                  fetchDayDetails(day.date);
                                } else if (day.status === 'present') {
                                  // Find existing entry for this date to edit
                                  const existingEntry = entries.find((e: any) => e.date.split('T')[0] === day.date);
                                  if (existingEntry) {
                                    handleEdit(existingEntry);
                                  }
                                } else if (missing) {
                                  setEditingId(null);
                                  setProjectCode(""); setHours("8.0"); setSummary(""); setBlockage(""); setWorkStatus("COMPLETED");
                                  setShowForm(true);
                                }
                              }} 
                              title={holidayTitle || ""}
                              style={{ 
                                height: 48, 
                                display: "flex", 
                                flexDirection: "column", 
                                alignItems: "center", 
                                justifyContent: "center", 
                                borderRadius: 14, 
                                cursor: "pointer", 
                                background: bg, 
                                color: textColor, 
                                fontSize: 14, 
                                fontWeight: 800, 
                                border: isToday ? "2px solid #fdb022" : "1px solid",
                                borderColor: borderColor,
                                position: "relative", 
                                transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                                zIndex: isSelected ? 2 : 1,
                                transform: isSelected ? "scale(1.05)" : "none",
                                boxShadow: isSelected ? "0 10px 25px rgba(30, 41, 59, 0.2)" : isToday ? "0 0 15px rgba(253, 176, 34, 0.3)" : "none"
                              }}
                            >
                                <span style={{ position: "relative", zIndex: 1, fontSize: 13 }}>{dayNum}</span>
                                {isAdminOrHOD && viewMode === 'team' && !isHoliday && !isFuture && (
                                  <div style={{ 
                                    fontSize: 9, 
                                    fontWeight: 900, 
                                    marginTop: 4, 
                                    background: day.filled >= day.total ? "#10b98115" : "#ef444415",
                                    color: day.filled >= day.total ? "#10b981" : "#ef4444",
                                    padding: "2px 6px",
                                    borderRadius: 6,
                                    lineHeight: 1,
                                    border: `1px solid ${day.filled >= day.total ? "#10b98120" : "#ef444420"}`
                                  }}>
                                    {day.filled}/{day.total} filled
                                  </div>
                                )}
                                {holidayTitle && <div style={{ fontSize: 5, fontWeight: 900, position: "absolute", bottom: 3, left: 0, right: 0, textAlign: "center", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", padding: "0 2px", color: "inherit", opacity: 0.9 }}>{holidayTitle.toUpperCase()}</div>}
                                {filled && !isAdminOrHOD && <div style={{ position: "absolute", top: 4, right: 4, color: "#22c55e", background: "white", borderRadius: "50%", padding: 1 }}><CheckCircle2 size={8} /></div>}
                                {isToday && !isSelected && <div style={{ position: "absolute", bottom: -2, width: 4, height: 4, background: "#fdb022", borderRadius: "50%" }} />}
                            </div>
                        );
                    })}
                </div>

                {/* Refined Legend Section */}
                <div style={{ padding: "20px", background: "#f8fafc", borderRadius: 24, border: "1px solid #f1f5f9", marginBottom: 24 }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 10, fontWeight: 800, color: "#64748b" }}>
                            <div style={{ width: 10, height: 10, background: "#dcfce7", borderRadius: 3, border: "1px solid #bbf7d0" }} /> FILLED
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 10, fontWeight: 800, color: "#64748b" }}>
                            <div style={{ width: 10, height: 10, background: "#fee2e2", borderRadius: 3, border: "1px solid #fecaca" }} /> MISSED
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 10, fontWeight: 800, color: "#64748b" }}>
                            <div style={{ width: 10, height: 10, background: "#000", borderRadius: 3 }} /> OFF / SUN
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 10, fontWeight: 800, color: "#64748b" }}>
                            <div style={{ width: 10, height: 10, background: "#475569", borderRadius: 3 }} /> PAID HOL
                        </div>
                    </div>
                </div>

                {/* Compact Actions */}
                <div style={{ display: "flex", gap: 12 }}>
                    {!isAdminOrHOD && selectedDay && selectedDay.status === 'absent' && (
                        <button onClick={handleMarkAbsent} style={{ flex: 1, padding: "14px", borderRadius: 16, border: "1.5px solid #e11d48", color: "#e11d48", background: "white", fontWeight: 800, cursor: "pointer", fontSize: 13, transition: "0.2s" }}>
                            Mark Absent
                        </button>
                    )}
                    {isAdminOrHOD && can('tracker', 'adminEdit') && (
                        <button onClick={() => setShowHolidayModal(true)} style={{ flex: 1, padding: "14px", borderRadius: 16, border: "1.5px solid #7c3aed", color: "#7c3aed", background: "white", fontWeight: 800, cursor: "pointer", fontSize: 13, transition: "0.2s" }}>
                            Add Holiday
                        </button>
                    )}
                    <button 
                        onClick={() => router.push('/admin/user-stats')} 
                        style={{ flex: 1, padding: "14px", borderRadius: 16, border: "1.5px solid #3b82f6", color: "#3b82f6", background: "white", fontWeight: 800, cursor: "pointer", fontSize: 13, transition: "0.2s", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
                    >
                        <BarChart3 size={16} /> Dept Overview
                    </button>
                    <button 
                        onClick={() => selectedDay && setShowForm(true)} 
                        disabled={!selectedDay} 
                        style={{ 
                            flex: 2, 
                            background: selectedDay ? "linear-gradient(135deg, #1e293b, #0f172a)" : "#cbd5e1", 
                            color: "white", 
                            border: "none", 
                            borderRadius: 16, 
                            fontWeight: 900, 
                            cursor: "pointer", 
                            fontSize: 15, 
                            boxShadow: selectedDay ? "0 10px 20px rgba(15, 23, 42, 0.15)" : "none",
                            transition: "all 0.3s"
                        }}
                    >
                        {selectedDay ? 'Log Work Progress' : 'Select a Date'}
                    </button>
                </div>
            </div>
        </div>
    </div>

      {showForm && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1100, background: "rgba(15, 23, 42, 0.4)", backdropFilter: "blur(12px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
            <div style={{ 
                background: "rgba(255, 255, 255, 0.98)", 
                borderRadius: 24, 
                width: "100%",
                maxWidth: 640,
                boxShadow: "0 50px 100px -20px rgba(0,0,0,0.25), 0 30px 60px -30px rgba(0,0,0,0.3), inset 0 0 0 1px rgba(255,255,255,0.5)",
                border: "1px solid rgba(226, 232, 240, 0.8)",
                overflow: "hidden",
                position: "relative"
            }}>
                {/* Premium Nav Bar Header */}
                <div style={{ 
                    background: "linear-gradient(90deg, #1e293b 0%, #334155 100%)", 
                    padding: "16px 24px", 
                    display: "flex", 
                    justifyContent: "space-between", 
                    alignItems: "center",
                    borderBottom: "1px solid rgba(255,255,255,0.1)"
                }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ background: "rgba(255,255,255,0.1)", padding: 4, borderRadius: 10, width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <Activity size={18} color="#94a3b8" />
                        </div>
                        <h3 style={{ fontSize: 16, fontWeight: 900, color: "#fff", letterSpacing: "0.5px", margin: 0 }}>LOG DAILY TRACKER</h3>
                    </div>
                    <button onClick={() => setShowForm(false)} style={{ background: "rgba(255,255,255,0.1)", border: "none", borderRadius: 8, width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#fff" }}><X size={16} /></button>
                </div>

                <div style={{ padding: 40 }}>
                    <div style={{ marginBottom: 32 }}>
                        <h2 style={{ fontSize: 24, fontWeight: 900, color: "#1e293b", letterSpacing: "-0.02em", marginBottom: 8 }}>Track Your Progress</h2>
                        <p style={{ fontSize: 13, fontWeight: 500, color: "#64748b" }}>Document your achievements and milestones for the day.</p>
                    </div>

                    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                <label style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.5px", marginLeft: 4 }}>Date</label>
                                <input type="date" value={date} onChange={e => setDate(e.target.value)} style={{ padding: "14px 16px", borderRadius: 16, border: "1.5px solid #e2e8f0", background: "white", fontSize: 14, fontWeight: 600, outline: "none" }} />
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                <label style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.5px", marginLeft: 4 }}>Project Code</label>
                                <select value={projectCode} onChange={e => setProjectCode(e.target.value)} style={{ padding: "14px 16px", borderRadius: 16, border: "1.5px solid #e2e8f0", background: "white", fontSize: 14, fontWeight: 600, outline: "none", cursor: "pointer" }}>
                                    <option value="">Select Project</option>
                                    {PROJECT_CODES.map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                            <label style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.5px", marginLeft: 4 }}>Working Hours</label>
                            <input type="number" step="0.5" value={hours} onChange={e => setHours(e.target.value)} style={{ padding: "14px 16px", borderRadius: 16, border: "1.5px solid #e2e8f0", background: "white", fontSize: 14, fontWeight: 600, outline: "none" }} />
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 4px" }}>
                                <label style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.5px" }}>Task Summary</label>
                                <div style={{ fontSize: 9, fontWeight: 800, color: "#f59e0b", background: "#fef3c7", padding: "4px 8px", borderRadius: 6, display: "flex", alignItems: "center", gap: 4 }}>
                                    <Info size={10} /> TIP: Press Shift + V to paste yesterday's filled progress or type "ccc"
                                </div>
                            </div>
                            <textarea 
                                ref={textareaRef} 
                                value={summary} 
                                onKeyDown={handleKeyDown} 
                                onChange={e => setSummary(e.target.value)} 
                                placeholder="Detail what you've achieved today..." 
                                rows={5} 
                                style={{ padding: "16px", borderRadius: 16, border: "1.5px solid #e2e8f0", background: "white", fontSize: 14, fontWeight: 500, outline: "none", resize: "none", lineHeight: "1.6" }} 
                            />
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                            <label style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.5px", marginLeft: 4 }}>Blockages : If Any , else leave Blank</label>
                            <textarea 
                                value={blockage} 
                                onChange={e => setBlockage(e.target.value)} 
                                placeholder="Any blockers (network, access, help needed)?" 
                                rows={2} 
                                style={{ padding: "14px 16px", borderRadius: 16, border: "1.5px solid #e2e8f0", background: "white", fontSize: 14, fontWeight: 500, outline: "none", resize: "none" }} 
                            />
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                            <label style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.5px", marginLeft: 4 }}>Current Status</label>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
                                {WORK_STATUSES.map(ws => (
                                    <button 
                                        key={ws.value} 
                                        type="button" 
                                        onClick={() => setWorkStatus(ws.value)} 
                                        style={{ 
                                            padding: "12px 8px", 
                                            borderRadius: 14, 
                                            border: "2px solid", 
                                            borderColor: workStatus === ws.value ? ws.color : "#f1f5f9", 
                                            background: workStatus === ws.value ? ws.bg : "#f8fafc",
                                            color: workStatus === ws.value ? ws.color : "#64748b",
                                            fontSize: 12,
                                            fontWeight: 800,
                                           cursor: "pointer",
                                            transition: "all 0.2s",
                                            display: "flex",
                                            flexDirection: "column",
                                            alignItems: "center",
                                            gap: 6,
                                            boxShadow: workStatus === ws.value ? `0 4px 12px ${ws.bg}` : "none",
                                            transform: workStatus === ws.value ? "translateY(-2px)" : "none"
                                        }}
                                    >
                                        <div style={{ marginBottom: 4 }}>{ws.icon}</div>
                                        {ws.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
                            <button type="button" onClick={() => setShowForm(false)} style={{ flex: 1, padding: "16px", borderRadius: 18, border: "none", background: "#f1f5f9", color: "#475569", fontWeight: 800, cursor: "pointer", fontSize: 15 }}>Discard</button>
                            <button 
                                type="submit" 
                                disabled={loading}
                                style={{ 
                                    flex: 2, 
                                    padding: "16px", 
                                    borderRadius: 18, 
                                    border: "none", 
                                    background: "linear-gradient(135deg, #1e293b, #0f172a)", 
                                    color: "white", 
                                    fontWeight: 900, 
                                    cursor: "pointer", 
                                    fontSize: 15,
                                    boxShadow: "0 10px 20px rgba(15, 23, 42, 0.2)",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: 10
                                }}
                            >
                                {loading ? "Submitting..." : <><CheckCircle size={20} /> Submit Entry</>}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
      )}

      {showHolidayModal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ background: "var(--surface)", padding: 32, borderRadius: 24, width: 400 }}>
                <h3 style={{ marginBottom: 20 }}>Manage Holidays</h3>
                <input type="date" value={holidayForm.date} onChange={e => setHolidayForm({...holidayForm, date: e.target.value})} style={{ width: "100%", padding: 10, marginBottom: 10 }} />
                <input type="text" placeholder="Title" value={holidayForm.title} onChange={e => setHolidayForm({...holidayForm, title: e.target.value})} style={{ width: "100%", padding: 10, marginBottom: 10 }} />
                <div style={{ display: "flex", gap: 10 }}>
                    <button onClick={() => setShowHolidayModal(false)} className="btn btn-ghost">Cancel</button>
                    <button onClick={handleAddHoliday} className="btn btn-primary">Save</button>
                </div>
            </div>
        </div>
      )}

      {showTeamGridModal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1300, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(15, 23, 42, 0.4)", backdropFilter: "blur(12px)", padding: 20 }}>
          <div className="animate-in fade-in zoom-in duration-300" style={{ width: "100%", maxWidth: 1000, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 32, boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)", overflow: "hidden", maxHeight: "90vh", display: "flex", flexDirection: "column" }}>
              <div style={{ padding: "32px 40px", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                  <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 4 }}>
                        <div style={{ background: "#1e293b", padding: 8, borderRadius: 12, color: "#fff" }}><TrendingUp size={24} /></div>
                        <h4 style={{ fontSize: 24, fontWeight: 900, color: "#1e293b", margin: 0 }}>Team Compliance Health</h4>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 12, marginLeft: 44, marginTop: 12 }}>
                          <select 
                             value={complianceMonth} 
                             onChange={(e) => setComplianceMonth(parseInt(e.target.value))}
                             style={{ padding: "6px 12px", borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 13, fontWeight: 700, outline: "none" }}
                          >
                             {["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map((m, i) => (
                               <option key={m} value={i}>{m}</option>
                             ))}
                          </select>
                          <select 
                             value={complianceYear} 
                             onChange={(e) => setComplianceYear(parseInt(e.target.value))}
                             style={{ padding: "6px 12px", borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 13, fontWeight: 700, outline: "none" }}
                          >
                             {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
                          </select>

                          <select 
                             value={selectedDept} 
                             onChange={(e) => { setSelectedDept(e.target.value); setTimeout(fetchTeamStats, 0); }}
                             style={{ padding: "6px 12px", borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 13, fontWeight: 700, outline: "none", background: "#f8fafc", color: "#1e293b" }}
                          >
                             <option value="">All Departments</option>
                             {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                          </select>
                          
                          <div style={{ width: 1, height: 24, background: "#e2e8f0", margin: "0 8px" }} />
                          
                          <div style={{ display: "flex", alignItems: "center", gap: 6, background: "#f1f5f9", padding: "4px 8px", borderRadius: 10, border: "1px solid #e2e8f0" }}>
                              <span style={{ fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>Adv Filter:</span>
                              <input type="date" value={advFilterStart} onChange={e => setAdvFilterStart(e.target.value)} style={{ padding: "4px 8px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 11, outline: "none" }} />
                              <span style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8" }}>-</span>
                              <input type="date" value={advFilterEnd} onChange={e => setAdvFilterEnd(e.target.value)} style={{ padding: "4px 8px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 11, outline: "none" }} />
                              <button onClick={fetchTeamStats} style={{ padding: "4px 10px", background: "#3b82f6", color: "white", borderRadius: 6, border: "none", fontSize: 11, fontWeight: 800, cursor: "pointer" }}>Apply</button>
                              {(advFilterStart || advFilterEnd) && (
                                <button onClick={() => { setAdvFilterStart(""); setAdvFilterEnd(""); setTimeout(fetchTeamStats, 0); }} style={{ padding: "4px", background: "transparent", color: "#64748b", borderRadius: 6, border: "none", cursor: "pointer" }}><X size={14} /></button>
                              )}
                          </div>
                      </div>
                  </div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <button 
                        onClick={() => window.location.href = `/api/reports/tracker?${advFilterStart && advFilterEnd ? `startDate=${advFilterStart}&endDate=${advFilterEnd}` : `month=${complianceMonth}&year=${complianceYear}`}${selectedDept ? `&dept=${selectedDept}` : ''}`}
                        title="Export as XLSX"
                        style={{ padding: "10px 16px", background: "#f0fdf4", color: "#16a34a", border: "1px solid #bbf7d0", borderRadius: 12, fontSize: 12, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
                    >
                        <FileSpreadsheet size={16} /> XLSX
                    </button>
                    <button 
                        onClick={() => window.location.href = `/api/reports/tracker?${advFilterStart && advFilterEnd ? `startDate=${advFilterStart}&endDate=${advFilterEnd}` : `month=${complianceMonth}&year=${complianceYear}`}${selectedDept ? `&dept=${selectedDept}` : ''}&format=html`}
                        title="Download as HTML"
                        style={{ padding: "10px 16px", background: "#f8fafc", color: "#1e293b", border: "1px solid #e2e8f0", borderRadius: 12, fontSize: 12, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
                    >
                        <DownloadIcon size={16} /> HTML
                    </button>
                    <button 
                        onClick={() => setShowTeamGridModal(false)} 
                        title="Close Compliance Health"
                        style={{ width: 42, height: 42, borderRadius: 14, border: "1px solid #fecaca", background: "#fef2f2", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 4px 12px rgba(239, 68, 68, 0.1)", color: "#ef4444", transition: "all 0.2s" }}
                        onMouseEnter={e => { e.currentTarget.style.background = "#fee2e2"; e.currentTarget.style.transform = "scale(1.05)"; }}
                        onMouseLeave={e => { e.currentTarget.style.background = "#fef2f2"; e.currentTarget.style.transform = "scale(1)"; }}
                    >
                        <X size={22} strokeWidth={2.5} />
                    </button>
                  </div>
              </div>

              <div style={{ padding: 40, overflowY: "auto", flex: 1 }} className="custom-scrollbar">
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 24 }}>
                      {teamStats.map((u: any) => (
                          <div key={u.id} style={{ background: "#fff", border: "1.5px solid #f1f5f9", borderRadius: 24, padding: 24, transition: "all 0.3s", position: "relative", overflow: "hidden" }}>
                              <div style={{ background: u.percentage > 80 ? "#22c55e08" : u.percentage > 50 ? "#eab30808" : "#ef444408", position: "absolute", inset: 0, zIndex: 0 }} />
                              <div style={{ position: "relative", zIndex: 1 }}>
                                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
                                      <div style={{ width: 48, height: 48, borderRadius: 16, background: "#1e293b10", color: "#1e293b", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 900 }}>{u.name[0]}</div>
                                      <div style={{ textAlign: "right" }}>
                                        <div style={{ fontSize: 20, fontWeight: 900, color: "#1e293b" }}>{u.filled}<span style={{ fontSize: 12, color: "#94a3b8" }}>/{u.total}</span></div>
                                        <div style={{ fontSize: 10, fontWeight: 900, color: "#64748b", textTransform: "uppercase" }}>Days Filled</div>
                                      </div>
                                  </div>
                                  
                                  <div style={{ marginBottom: 20 }}>
                                      <div style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", marginBottom: 2 }}>#{u.employeeId}</div>
                                      <div style={{ fontSize: 18, fontWeight: 900, color: "#1e293b" }}>{u.name}</div>
                                  </div>

                                  <div style={{ marginBottom: 20 }}>
                                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                                          <span style={{ fontSize: 11, fontWeight: 800, color: "#64748b" }}>Progress</span>
                                          <span style={{ fontSize: 11, fontWeight: 900, color: u.percentage > 80 ? "#22c55e" : "#ef4444" }}>{u.percentage}%</span>
                                      </div>
                                      <div style={{ height: 6, background: "#f1f5f9", borderRadius: 10, overflow: "hidden" }}>
                                          <div style={{ width: `${u.percentage}%`, height: "100%", background: u.percentage > 80 ? "#22c55e" : u.percentage > 50 ? "#f59e0b" : "#ef4444", borderRadius: 10, transition: "width 1s ease-out" }} />
                                      </div>
                                  </div>

                                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
                                      <button 
                                        onClick={() => downloadUserReportXlsx(u.id)}
                                        title="Export as XLSX"
                                        style={{ padding: "10px", borderRadius: 12, border: "1px solid #e2e8f0", background: "#fff", color: "#334155", fontSize: 10, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
                                      >
                                          <FileSpreadsheet size={12} /> XLSX
                                      </button>
                                      <button 
                                        onClick={() => window.location.href = `/api/reports/tracker?userId=${u.id}&month=${complianceMonth}&year=${complianceYear}&format=html`}
                                        title="Download as HTML"
                                        style={{ padding: "10px", borderRadius: 12, border: "1px solid #e2e8f0", background: "#fff", color: "#334155", fontSize: 10, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
                                      >
                                          <DownloadIcon size={12} /> HTML
                                      </button>
                                      <button 
                                        onClick={() => downloadUserReportPdf(u.id, u.name)}
                                        title="Export as PDF"
                                        style={{ padding: "10px", borderRadius: 12, border: "1px solid #e2e8f0", background: "#fff", color: "#334155", fontSize: 10, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
                                      >
                                          <Pdf size={12} /> PDF
                                      </button>
                                  </div>
                                  <button
                                      onClick={() => setSelectedComplianceUser(u)}
                                      style={{ width: "100%", marginTop: 8, padding: "10px", borderRadius: 12, border: "none", background: "#f8fafc", color: "#0f172a", fontSize: 11, fontWeight: 800, cursor: "pointer", transition: "0.2s" }}
                                  >
                                      VIEW DRILLDOWN
                                  </button>
                              </div>
                          </div>
                      ))}
                  </div>
              </div>
          </div>
        </div>
      )}

      {selectedComplianceUser && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1400, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(15, 23, 42, 0.4)", backdropFilter: "blur(12px)", padding: 20 }}>
          <div className="animate-in fade-in zoom-in duration-300" style={{ width: "100%", maxWidth: 640, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 32, boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)", overflow: "hidden", maxHeight: "90vh", display: "flex", flexDirection: "column" }}>
              <div style={{ padding: "24px 32px", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                  <div>
                      <h4 style={{ fontSize: 20, fontWeight: 900, color: "#1e293b", margin: 0 }}>{selectedComplianceUser.name}'s Drilldown</h4>
                      <p style={{ fontSize: 12, color: "#64748b", fontWeight: 600, margin: "4px 0 0 0" }}>Compliance Date Range Analysis</p>
                  </div>
                  <button onClick={() => setSelectedComplianceUser(null)} style={{ width: 40, height: 40, borderRadius: 12, border: "none", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)", color: "#1e293b" }}><X size={20} /></button>
              </div>
              <div style={{ padding: 32, overflowY: "auto" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, padding: "0 8px" }}>
                     {(() => {
                        let sd = new Date(complianceYear, complianceMonth, 1);
                        let ed = new Date(complianceYear, complianceMonth + 1, 0);
                        if (advFilterStart && advFilterEnd) {
                          sd = new Date(advFilterStart);
                          ed = new Date(advFilterEnd);
                        }
                        const datesArray = [];
                        let temp = new Date(sd);
                        while (temp <= ed) {
                          if (temp.getDay() !== 0) datesArray.push(new Date(temp));
                          temp.setDate(temp.getDate() + 1);
                        }
                        
                        const filled = datesArray.filter(d => selectedComplianceUser.filledDates?.includes(d.toISOString().split('T')[0]));
                        const missed = datesArray.filter(d => !selectedComplianceUser.filledDates?.includes(d.toISOString().split('T')[0]));
                        
                        return (
                           <>
                             {/* Left: Filled */}
                             <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                <h5 style={{ fontSize: 13, fontWeight: 900, color: "#166534", margin: 0, paddingBottom: 8, borderBottom: "2px solid #22c55e", position: "sticky", top: 0, background: "#fff", zIndex: 10 }}>✅ FILLED ({filled.length})</h5>
                                <div style={{ display: "flex", flexDirection: "column", gap: 8, overflowY: "auto", paddingRight: 8 }}>
                                  {filled.map(dateObj => {
                                      const isoDate = dateObj.toISOString().split('T')[0];
                                      return (
                                        <div key={isoDate} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 12 }}>
                                            <span style={{ fontSize: 13, fontWeight: 800, color: "#166534" }}>{dateObj.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                                            <button onClick={async () => {
                                               setSelectedDrilldownDate(isoDate);
                                               try {
                                                  const res = await fetch(`/api/daily-tracker?userId=${selectedComplianceUser.id}&date=${isoDate}`);
                                                  if (res.ok) setDrillTrackerData(await res.json());
                                               } catch(e) {}
                                            }} style={{ padding: "6px 12px", background: "#22c55e", color: "white", border: "none", borderRadius: 8, fontSize: 11, fontWeight: 800, cursor: "pointer" }}>VIEW SUBMISSION</button>
                                        </div>
                                      );
                                  })}
                                </div>
                             </div>

                             {/* Right: Missed */}
                             <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                <h5 style={{ fontSize: 13, fontWeight: 900, color: "#991b1b", margin: 0, paddingBottom: 8, borderBottom: "2px solid #ef4444", position: "sticky", top: 0, background: "#fff", zIndex: 10 }}>🛑 MISSED ({missed.length})</h5>
                                <div style={{ display: "flex", flexDirection: "column", gap: 8, overflowY: "auto", paddingRight: 8 }}>
                                  {missed.map(dateObj => {
                                      const isoDate = dateObj.toISOString().split('T')[0];
                                      return (
                                        <div key={isoDate} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 12 }}>
                                            <span style={{ fontSize: 13, fontWeight: 800, color: "#991b1b" }}>{dateObj.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                                            <button onClick={() => sendReminder(selectedComplianceUser.id, selectedComplianceUser.name, isoDate)} style={{ padding: "6px 12px", background: "#ef4444", color: "white", border: "none", borderRadius: 8, fontSize: 11, fontWeight: 800, cursor: "pointer" }}>REMIND</button>
                                        </div>
                                      );
                                  })}
                                </div>
                             </div>
                           </>
                        );
                     })()}
                  </div>
              </div>
          </div>
        </div>
      )}

      {selectedDrilldownDate && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1500, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(15, 23, 42, 0.4)", backdropFilter: "blur(12px)", padding: 20 }}>
           <div className="animate-in fade-in zoom-in duration-300" style={{ width: "100%", maxWidth: 720, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 32, boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)", overflow: "hidden", maxHeight: "85vh", display: "flex", flexDirection: "column" }}>
              {/* Sticky Header with X Close */}
              <div style={{ padding: "20px 32px", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc", position: "sticky", top: 0, zIndex: 20 }}>
                  <div>
                      <h4 style={{ fontSize: 20, fontWeight: 900, color: "#1e293b", margin: 0 }}>
                        {selectedComplianceUser?.name} — {new Date(selectedDrilldownDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </h4>
                      <p style={{ fontSize: 12, color: "#64748b", fontWeight: 600, margin: "4px 0 0 0" }}>
                        {drillTrackerData && drillTrackerData.length > 0 ? `${drillTrackerData.length} submission(s) found` : "No submissions found for this date"}
                      </p>
                  </div>
                  <button onClick={() => { setSelectedDrilldownDate(null); setDrillTrackerData(null); }} style={{ width: 40, height: 40, borderRadius: 12, border: "1px solid #e2e8f0", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 2px 4px rgba(0,0,0,0.04)", color: "#64748b", flexShrink: 0 }}><X size={20} /></button>
              </div>

              {/* Scrollable Body */}
              <div style={{ padding: 32, minHeight: 150, overflowY: "auto", flex: 1 }} className="custom-scrollbar">
                   {drillTrackerData && drillTrackerData.length > 0 ? (
                      drillTrackerData.map((t: any) => (
                         <div key={t.id} style={{ padding: 0, background: "#fff", borderRadius: 20, border: "1.5px solid #e2e8f0", marginBottom: 16, overflow: "hidden" }}>
                           {/* Card Header */}
                           <div style={{ padding: "16px 20px", background: "#f8fafc", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                             <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                               <span style={{ padding: "4px 10px", background: "#3b82f620", color: "#3b82f6", borderRadius: 8, fontSize: 11, fontWeight: 900 }}>{t.projectCode}</span>
                               <span style={{ fontSize: 13, fontWeight: 800, color: "#1e293b" }}>{t.hours}h logged</span>
                             </div>
                             <span style={{ padding: "4px 10px", background: t.workStatus === "COMPLETED" ? "#22c55e18" : t.workStatus === "IN_PROGRESS" ? "#eab30818" : "#3b82f618", color: t.workStatus === "COMPLETED" ? "#22c55e" : t.workStatus === "IN_PROGRESS" ? "#eab308" : "#3b82f6", borderRadius: 8, fontSize: 10, fontWeight: 900 }}>{t.workStatus}</span>
                           </div>

                           {/* Card Body - Full Data View */}
                           <div style={{ padding: "20px" }}>
                             <div style={{ marginBottom: 16 }}>
                               <div style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", marginBottom: 6 }}>Task Summary</div>
                               <div style={{ fontSize: 14, fontWeight: 600, color: "#1e293b", lineHeight: 1.6, whiteSpace: "pre-wrap", background: "#f8fafc", padding: "12px 16px", borderRadius: 12, border: "1px solid #f1f5f9" }}>{t.summary}</div>
                             </div>

                             {t.blockage && (
                               <div style={{ marginBottom: 16 }}>
                                 <div style={{ fontSize: 11, fontWeight: 800, color: "#ef4444", textTransform: "uppercase", marginBottom: 6 }}>Blockages Reported</div>
                                 <div style={{ fontSize: 13, fontWeight: 600, color: "#991b1b", background: "#fef2f2", padding: "12px 16px", borderRadius: 12, border: "1px solid #fecaca" }}>{t.blockage}</div>
                               </div>
                             )}

                             <div style={{ display: "flex", gap: 10 }}>
                               <button 
                                 onClick={() => { handleEdit(t); setSelectedDrilldownDate(null); setSelectedComplianceUser(null); setShowTeamGridModal(false); }} 
                                 style={{ padding: "10px 18px", background: "#1e293b", color: "white", border: "none", borderRadius: 12, fontSize: 12, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
                               >
                                 <Edit2 size={14} /> Edit Submission
                               </button>
                             </div>
                           </div>
                         </div>
                      ))
                   ) : (
                      <div style={{ textAlign: "center", padding: 40 }}>
                         <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#fef2f2", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                           <AlertCircle size={32} color="#ef4444" />
                         </div>
                         <div style={{ fontSize: 18, fontWeight: 900, color: "#ef4444", marginBottom: 8 }}>NOT FILLED</div>
                         <p style={{ fontSize: 13, color: "#64748b", marginBottom: 20 }}>This user has not submitted any tracker entries for this date.</p>
                         <button onClick={() => sendReminder(selectedComplianceUser.id, selectedComplianceUser.name, selectedDrilldownDate)} style={{ padding: "12px 24px", background: "#ef4444", color: "white", border: "none", borderRadius: 12, fontSize: 13, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, margin: "0 auto" }}>
                           <Send size={14} /> Send Notification / Reminder
                         </button>
                      </div>
                   )}
              </div>
           </div>
        </div>
      )}

      {showHistoryModal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1200, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(15, 23, 42, 0.4)", backdropFilter: "blur(12px)", padding: 20 }}>
            <div className="animate-in fade-in zoom-in duration-300" style={{ width: "100%", maxWidth: 640, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 32, boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)", overflow: "hidden" }}>
                <div style={{ padding: "24px 32px", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                    <div>
                        <h4 style={{ fontSize: 20, fontWeight: 900, color: "#1e293b", margin: 0 }}>Select Progress Summary</h4>
                        <p style={{ fontSize: 12, color: "#64748b", fontWeight: 600, margin: "4px 0 0 0" }}>Chronological history of "Will Continue Tomorrow" summaries</p>
                    </div>
                    <button onClick={() => setShowHistoryModal(false)} style={{ width: 40, height: 40, borderRadius: 12, border: "none", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)", color: "#1e293b" }}><X size={20} /></button>
                </div>
                
                <div style={{ padding: 32, maxHeight: 500, overflowY: "auto" }} className="custom-scrollbar">
                    {historyLoading ? (
                        <div style={{ padding: "40px 0", textAlign: "center", color: "#64748b", fontSize: 14, fontWeight: 600 }}>Loading History...</div>
                    ) : wipHistory.length === 0 ? (
                        <div style={{ padding: "40px 0", textAlign: "center", color: "#94a3b8", fontSize: 14, fontWeight: 600 }}>No previous "Will Continue" summaries found</div>
                    ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                            {wipHistory.map((h: any) => (
                                <button 
                                    key={h.id}
                                    onClick={() => {
                                        setSummary(prev => prev + (prev ? "\n" : "") + h.summary);
                                        setShowHistoryModal(false);
                                    }}
                                    style={{ 
                                        padding: 20, 
                                        background: "#f8fafc", 
                                        border: "1.5px solid #f1f5f9", 
                                        borderRadius: 20, 
                                        textAlign: "left", 
                                        cursor: "pointer", 
                                        transition: "all 0.2s" 
                                    }}
                                    onMouseEnter={e => e.currentTarget.style.borderColor = "#1e293b30"}
                                    onMouseLeave={e => e.currentTarget.style.borderColor = "#f1f5f9"}
                                >
                                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                                        <span style={{ fontSize: 11, fontWeight: 800, color: "#1e293b" }}>{new Date(h.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</span>
                                        <span style={{ fontSize: 10, fontWeight: 900, color: "#4f46e5", padding: "2px 8px", background: "#eef2ff", borderRadius: 100 }}>{h.projectCode}</span>
                                    </div>
                                    <div style={{ fontSize: 13, color: "#334155", fontWeight: 500, lineHeight: 1.5 }}>{h.summary}</div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                <div style={{ padding: "20px 32px", background: "#f8fafc", borderTop: "1px solid #f1f5f9", textAlign: "right" }}>
                    <button onClick={() => setShowHistoryModal(false)} style={{ padding: "10px 24px", borderRadius: 12, border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", fontWeight: 700, cursor: "pointer", fontSize: 13 }}>Close</button>
                </div>
            </div>
        </div>
      )}

      {reminderSuccess.show && (
        <div style={{ position: "fixed", inset: 0, zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(15, 23, 42, 0.4)", backdropFilter: "blur(8px)" }}>
            <div className="animate-in zoom-in duration-500" style={{ background: "#fff", padding: 48, borderRadius: 40, textAlign: "center", maxWidth: 500, width: "100%", boxShadow: "0 40px 100px -20px rgba(0,0,0,0.3)" }}>
                <div style={{ width: 120, height: 120, background: "linear-gradient(45deg, #22c55e, #10b981)", borderRadius: "30% 70% 70% 30% / 30% 30% 70% 70%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 32px", color: "#fff", boxShadow: "0 20px 60px rgba(34, 197, 94, 0.4)", animation: "float 4s ease-in-out infinite" }}>
                    <div style={{ animation: "bounce 2s infinite" }}>
                        <UserCheck size={64} />
                    </div>
                </div>
                <h2 style={{ fontSize: 42, fontWeight: 900, color: "#0f172a", marginBottom: 12, letterSpacing: "-1px" }}>Great Job!</h2>
                <div style={{ fontSize: 18, color: "#475569", fontWeight: 700, lineHeight: 1.6, marginBottom: 40, background: "#f8fafc", padding: "24px", borderRadius: "32px", border: "1px solid #e2e8f0" }}>
                    {reminderSuccess.type === 'single' ? (
                      <p>Success! Instant reminder broadcasted to <span style={{ color: "#1e293b", fontWeight: 900 }}>{reminderSuccess.target}</span>.</p>
                    ) : (
                      <div>
                        <p style={{ marginBottom: 16 }}>Bulk reminders dispatched for <span style={{ color: "#1e293b", fontWeight: 900 }}>{new Date(reminderSuccess.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'long' })}</span></p>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center" }}>
                          {reminderSuccess.list?.map(name => (
                            <span key={name} style={{ padding: "6px 16px", background: "#fff", border: "1.5px solid #dcfce7", borderRadius: "100px", fontSize: 12, fontWeight: 900, color: "#15803d", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)" }}>{name}</span>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
                <button 
                    onClick={() => setReminderSuccess({ ...reminderSuccess, show: false })} 
                    style={{ width: "100%", padding: "20px", borderRadius: "24px", background: "#0f172a", color: "#fff", border: "none", fontWeight: 900, fontSize: 16, cursor: "pointer", boxShadow: "0 20px 40px rgba(15, 23, 42, 0.2)", transition: "all 0.3s" }}
                    onMouseOver={e => e.currentTarget.style.transform = "translateY(-4px)"}
                    onMouseOut={e => e.currentTarget.style.transform = "translateY(0)"}
                >
                    Acknowledge & Sync
                </button>
            </div>
        </div>
      )}
    </div>
  );
}
