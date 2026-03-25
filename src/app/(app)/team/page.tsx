"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Shield, Users, Download, Calendar, ChevronLeft, ChevronRight, Check, X, AlertCircle, Clock, BarChart2, PieChart, TrendingUp, Info, FileSpreadsheet, Download as DownloadIcon } from "lucide-react";
import Image from "next/image";

interface TeamMember {
  id: string;
  name: string;
  employeeId: string;
  department: string;
  role: string;
  trackerStatus: "green" | "yellow" | "red";
  todayEntries: { projectCode: string; hours: number }[];
  totalHoursToday: number;
}

interface PendingUser {
  id: string;
  name: string;
  employeeId: string;
  department: string;
  createdAt: string;
}

interface CalendarDay {
  date: string;
  dayOfWeek: number;
  status: string;
}

const STATUS_CONFIG = {
  green: { label: "Filled", bg: "#16a34a", dot: "#22c55e" },
  yellow: { label: "Pending", bg: "#ca8a04", dot: "#eab308" },
  red: { label: "Not Filled", bg: "#dc2626", dot: "#ef4444" },
};

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DEPARTMENTS = ["IT", "Mechanical Design", "R&D", "Electrical Design", "HR Admin", "Purchase", "Sales", "Controls", "Mechanical Workshop", "Electrical Workshop", "Walter", "Installation & Commissioning", "Finance", "Projects"];

export default function TeamDashboardPage() {
  const { data: session } = useSession();
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [calendar, setCalendar] = useState<CalendarDay[]>([]);
  const [calMonth, setCalMonth] = useState(new Date().getMonth());
  const [calYear, setCalYear] = useState(new Date().getFullYear());
  const [selectedDept, setSelectedDept] = useState<string>("");
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);
  const [actionLoading, setActionLoading] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const isAdmin = session?.user?.role === "ADMIN";
  const isHOD = session?.user?.role === "HOD";
  const isAdminOrHOD = isAdmin || isHOD;

  useEffect(() => {
    if (!isAdminOrHOD) return;
    let cancelled = false;
    (async () => {
      const url = isAdmin && selectedDept 
        ? `/api/team/status?dept=${encodeURIComponent(selectedDept)}` 
        : "/api/team/status";
      const res = await fetch(url);
      if (res.ok && !cancelled) setTeam(await res.json());
    })();
    return () => { cancelled = true; };
  }, [isAdminOrHOD, selectedDept, isAdmin]);

  useEffect(() => {
    if (!isAdminOrHOD) return;
    fetchPending();
  }, [isAdminOrHOD]);

  const fetchPending = async () => {
    try {
      const res = await fetch("/api/users/pending");
      if (res.ok) setPendingUsers(await res.json());
    } catch { /* silent */ }
  };

  const handleApprove = async (userIds: string | string[]) => {
    setActionLoading(true);
    try {
      const res = await fetch("/api/users/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userIds, action: "APPROVE" })
      });
      if (res.ok) {
        fetchPending();
        // Also refresh team list
        const teamRes = await fetch(isAdmin && selectedDept ? `/api/team/status?dept=${encodeURIComponent(selectedDept)}` : "/api/team/status");
        if (teamRes.ok) setTeam(await teamRes.json());
      }
    } catch { /* silent */ } finally { setActionLoading(false); }
  };

  useEffect(() => {
    if (!selectedUser) return;
    let cancelled = false;
    (async () => {
      const res = await fetch(`/api/team/attendance?userId=${selectedUser}&month=${calMonth}&year=${calYear}`);
      if (res.ok && !cancelled) {
        const data = await res.json();
        setCalendar(data.calendar);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedUser, calMonth, calYear]);

  useEffect(() => {
    if (showAnalytics) {
        fetchAnalytics();
    }
  }, [showAnalytics, selectedDept]);

  const fetchAnalytics = async () => {
    setAnalyticsLoading(true);
    setAnalyticsData(null);
    try {
        const dept = (isAdmin && selectedDept) ? selectedDept : (session?.user?.department || "");
        const normalizedDept = dept.replace(" - ", " – ");
        const url = isAdmin && selectedDept 
            ? `/api/team/analytics?dept=${encodeURIComponent(normalizedDept)}` 
            : "/api/team/analytics";
        const res = await fetch(url);
        if (res.ok) {
            setAnalyticsData(await res.json());
        } else {
            const errText = await res.text();
            console.error("Analytics Error:", errText);
        }
    } catch (err) { 
        console.error("Fetch failed:", err);
    } 
    finally { setAnalyticsLoading(false); }
  };

  const handleExportIndividual = (userId: string) => {
    window.open(`/api/daily-tracker/export?userId=${userId}`, "_blank");
  };

  const handleExportTeam = () => {
    const url = isAdmin && selectedDept 
      ? `/api/daily-tracker/export?dept=${encodeURIComponent(selectedDept)}` 
      : "/api/daily-tracker/export";
    window.open(url, "_blank");
  };

  if (!isAdminOrHOD) {
    return (
      <div style={{ padding: 48, textAlign: "center", color: "var(--muted)" }}>
        <Shield size={64} style={{ marginBottom: 16, opacity: 0.3 }} />
        <h3 style={{ color: "var(--foreground)", marginBottom: 8 }}>Access Denied</h3>
        <p>Only Admin and HOD users can access this dashboard.</p>
      </div>
    );
  }

  const filledCount = team.filter((m) => m.trackerStatus === "green").length;
  const pendingCount = team.filter((m) => m.trackerStatus === "yellow").length;
  const missedCount = team.filter((m) => m.trackerStatus === "red").length;

  return (
    <div style={{ padding: "0 24px 24px", flex: 1, display: "flex", flexDirection: "column", overflow: "auto" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700 }}>
            {isAdmin ? "Department Dashboard" : (session?.user?.department || "Team") + " Dashboard"}
          </h2>
          <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 4 }}>
            Monitor team activity, tracker status & attendance history
          </p>
        </div>
        
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          {isAdmin && (
            <div 
              style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--muted-bg)", padding: "4px 12px", borderRadius: "10px", border: "1px solid var(--border)" }}
              title="Filter by department"
            >
              <span style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>View:</span>
              <select 
                value={selectedDept} 
                onChange={(e) => setSelectedDept(e.target.value)}
                style={{ background: "transparent", border: "none", fontSize: 13, fontWeight: 600, color: "var(--foreground)", outline: "none", cursor: "pointer" }}
              >
                <option value="">Default ({session?.user?.department})</option>
                {DEPARTMENTS.filter(d => d !== session?.user?.department).map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          )}
          <div style={{ display: "flex", gap: 8 }}>
            <button 
                className="btn btn-outline" 
                onClick={handleExportTeam}
                title="Export as XLSX"
                style={{ fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}
            >
                <FileSpreadsheet size={16} /> XLSX
            </button>
            <button 
                className="btn btn-outline" 
                onClick={() => window.open((isAdmin && selectedDept ? `/api/daily-tracker/export?dept=${encodeURIComponent(selectedDept)}` : "/api/daily-tracker/export") + "&format=html", "_blank")}
                title="Download as HTML"
                style={{ fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}
            >
                <DownloadIcon size={16} /> HTML
            </button>
          </div>
          <button 
            className="btn btn-outline" 
            onClick={() => {
              if (confirm("Link & Sync department data with Google Drive and Sheets?\n\nThis will export active projects and member tasks to your department's shared workspace.")) {
                window.location.href = "/api/reports/google-sync";
              }
            }}
            style={{ color: "#34a853", borderColor: "#34a853" }}
          >
             <img src="https://www.google.com/favicon.ico" alt="G" width={14} height={14} style={{ marginRight: 6 }} /> Google Sync
          </button>
          <button className="btn btn-primary" onClick={() => setShowAnalytics(true)} style={{ gap: 8 }}>
            <BarChart2 size={16} /> Analytics
          </button>
        </div>
      </div>

      {/* Summary Row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
        {[
          { label: "Total Members", value: team.length, color: "var(--primary)", icon: <Users size={16} /> },
          { label: "Tracker Filled", value: filledCount, color: "#22c55e", icon: <Check size={16} /> },
          { label: "Pending Today", value: pendingCount, color: "#eab308", icon: <Clock size={16} /> },
          { label: "Missed Today", value: missedCount, color: "#ef4444", icon: <AlertCircle size={16} /> },
        ].map((card) => (
          <div key={card.label} style={{
            background: "var(--surface)", border: "1px solid var(--border)",
            borderRadius: "var(--radius-lg)", padding: "20px",
            display: "flex", flexDirection: "column", gap: 8, boxShadow: "0 2px 4px rgba(0,0,0,0.02)"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--muted)", fontSize: 12, fontWeight: 600 }}>
                {card.icon} {card.label}
            </div>
            <span style={{ fontSize: 32, fontWeight: 800, color: card.color }}>{card.value}</span>
          </div>
        ))}
      </div>

      {/* Team Member Table */}
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", overflow: "hidden", maxHeight: "calc(100vh - 380px)" }}>
        <div style={{ overflowY: "auto", maxHeight: "calc(100vh - 380px)" }}>
        <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0, fontSize: 14 }}>
            <thead>
                <tr>
                    <th style={{ padding: "14px 20px", textAlign: "left", fontWeight: 700, color: "var(--muted)", position: "sticky", top: 0, background: "#f8fafc", zIndex: 10, borderBottom: "2px solid #e2e8f0" }}>TEAM MEMBER</th>
                    <th style={{ padding: "14px 20px", textAlign: "left", fontWeight: 700, color: "var(--muted)", position: "sticky", top: 0, background: "#f8fafc", zIndex: 10, borderBottom: "2px solid #e2e8f0" }}>EMPLOYEE ID</th>
                    <th style={{ padding: "14px 20px", textAlign: "left", fontWeight: 700, color: "var(--muted)", position: "sticky", top: 0, background: "#f8fafc", zIndex: 10, borderBottom: "2px solid #e2e8f0" }}>TODAY'S WORK</th>
                    <th style={{ padding: "14px 20px", textAlign: "center", fontWeight: 700, color: "var(--muted)", position: "sticky", top: 0, background: "#f8fafc", zIndex: 10, borderBottom: "2px solid #e2e8f0" }}>STATUS</th>
                    <th style={{ padding: "14px 20px", textAlign: "center", fontWeight: 700, color: "var(--muted)", position: "sticky", top: 0, background: "#f8fafc", zIndex: 10, borderBottom: "2px solid #e2e8f0" }}>ACTIONS</th>
                </tr>
            </thead>
            <tbody>
                {team.map((member) => {
                    const st = STATUS_CONFIG[member.trackerStatus];
                    return (
                        <tr key={member.id} style={{ borderBottom: "1px solid var(--border)", transition: "background 0.2s" }} className="hover:bg-surface-hover">
                            <td style={{ padding: "16px 20px" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                    <div style={{ position: "relative" }}>
                                        <div style={{ width: 40, height: 40, borderRadius: "50%", background: "var(--primary-light)", color: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 15 }}>
                                            {member.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
                                        </div>
                                        <div style={{ position: "absolute", bottom: 0, right: 0, width: 10, height: 10, borderRadius: "50%", background: st.dot, border: "2px solid white" }} />
                                    </div>
                                    <div>
                                        <div style={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
                                            {member.name}
                                            <button 
                                                onClick={() => setSelectedUser(member.id)}
                                                style={{ border: "none", background: "var(--muted-bg)", color: "var(--primary)", padding: "4px 8px", borderRadius: 6, cursor: "pointer", display: "flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 700 }}
                                            >
                                                <Calendar size={12} /> History
                                            </button>
                                        </div>
                                        <div style={{ fontSize: 11, color: "var(--muted)", fontWeight: 500 }}>{member.role} • {member.department}</div>
                                    </div>
                                </div>
                            </td>
                            <td style={{ padding: "16px 20px", fontWeight: 600 }}>{member.employeeId}</td>
                            <td style={{ padding: "16px 20px" }}>
                                {member.todayEntries.length > 0 ? (
                                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                                        {member.todayEntries.map((e, idx) => (
                                            <span key={idx} style={{ background: "var(--primary-light)", color: "var(--primary)", padding: "2px 8px", borderRadius: 4, fontSize: 11, fontWeight: 700 }}>
                                                {e.hours}h {e.projectCode}
                                            </span>
                                        ))}
                                    </div>
                                ) : (
                                    <span style={{ color: "var(--muted)", fontSize: 13 }}>No entries logged yet</span>
                                )}
                            </td>
                            <td style={{ padding: "16px 20px", textAlign: "center" }}>
                                <span style={{ padding: "4px 12px", borderRadius: "20px", background: st.bg, color: "#fff", fontSize: 11, fontWeight: 800, textTransform: "uppercase" }}>
                                    {st.label}
                                </span>
                            </td>
                            <td style={{ padding: "16px 20px", textAlign: "center" }}>
                                <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                                    <button className="icon-btn" title="Export XLSX" onClick={() => handleExportIndividual(member.id)}><FileSpreadsheet size={16} /></button>
                                    <button className="icon-btn" title="Download HTML" onClick={() => window.open(`/api/daily-tracker/export?userId=${member.id}&format=html`, "_blank")}><DownloadIcon size={16} /></button>
                                    <button className="icon-btn" title="View Tracker History" onClick={() => setSelectedUser(member.id)}><Calendar size={16} /></button>
                                </div>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
        {team.length === 0 && (
            <div style={{ padding: 60, textAlign: "center", color: "var(--muted)" }}>
                <Users size={48} style={{ opacity: 0.1, marginBottom: 16 }} />
                <p>No team members found for this view.</p>
            </div>
        )}
        </div>
      </div>

      {/* Attendance Calendar Modal Overlay */}
      {selectedUser && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ background: "var(--surface)", borderRadius: "var(--radius-xl)", width: "100%", maxWidth: 500, boxShadow: "0 20px 40px rgba(0,0,0,0.3)", animation: "scaleIn 0.2s ease-out" }}>
            <div style={{ padding: "20px 24px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                    <h3 style={{ fontSize: 18, fontWeight: 800 }}>Tracker History</h3>
                    <p style={{ fontSize: 13, color: "var(--muted)" }}>Viewing attendance for <strong>{team.find(m => m.id === selectedUser)?.name}</strong></p>
                </div>
                <button className="icon-btn" onClick={() => setSelectedUser(null)}><X size={20} /></button>
            </div>
            
            <div style={{ padding: "24px" }}>
                {/* Calendar Navigation */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                    <button className="icon-btn" onClick={() => {
                        if (calMonth === 0) { setCalMonth(11); setCalYear(calYear - 1); }
                        else setCalMonth(calMonth - 1);
                    }}><ChevronLeft size={20} /></button>
                    <span style={{ fontWeight: 800, fontSize: 16, color: "var(--primary)" }}>
                        {MONTH_NAMES[calMonth]} {calYear}
                    </span>
                    <button className="icon-btn" onClick={() => {
                        if (calMonth === 11) { setCalMonth(0); setCalYear(calYear + 1); }
                        else setCalMonth(calMonth + 1);
                    }}><ChevronRight size={20} /></button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6 }}>
                    {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(d => (
                        <div key={d} style={{ fontSize: 11, fontWeight: 800, color: "var(--muted)", textAlign: "center", paddingBottom: 8 }}>{d}</div>
                    ))}
                    {Array.from({ length: new Date(calYear, calMonth, 1).getDay() }).map((_, i) => (
                        <div key={`empty-${i}`} />
                    ))}
                    {calendar.map((day) => {
                        const dayNum = parseInt(day.date.split("-")[2]);
                        let bg = "white";
                        let color = "var(--foreground)";
                        let border = "1px solid var(--border)";
                        
                        if (day.status === "present") { bg = "#DCFCE7"; color = "#166534"; border = "1px solid #E2E8F0"; }
                        else if (day.status === "absent") { bg = "#FCE7F3"; color = "#BE185D"; border = "1px solid #E2E8F0"; }
                        else if (day.status === "weekend") { bg = "#78350F"; color = "white"; border = "1px solid #E2E8F0"; }

                        return (
                            <div key={day.date} style={{ 
                                height: 44, borderRadius: 10, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                                background: bg, color, fontSize: 14, fontWeight: 700, border, cursor: "default", position: "relative"
                            }}>
                                {dayNum}
                                {(day.status === "present" || day.status === "absent") && (
                                    <div style={{ width: 4, height: 4, borderRadius: "50%", background: "rgba(255,255,255,0.6)", marginTop: 2 }} />
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* Legend */}
                <div style={{ display: "flex", justifyContent: "center", gap: 20, marginTop: 24, fontSize: 12, fontWeight: 600 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ width: 12, height: 12, borderRadius: 4, background: "#22c55e" }} /> Filled
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ width: 12, height: 12, borderRadius: 4, background: "#ef4444" }} /> Missed
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ width: 12, height: 12, borderRadius: 4, background: "var(--muted-bg)", border: "1px solid var(--border)" }} /> N/A
                    </div>
                </div>
            </div>
            
            <div style={{ padding: "16px 24px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "flex-end" }}>
                <button className="btn btn-primary" onClick={() => setSelectedUser(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {/* Analytics Modal */}
      {showAnalytics && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)", zIndex: 1001, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div style={{ background: "var(--surface)", borderRadius: "24px", width: "100%", maxWidth: 1000, maxHeight: "90vh", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)", display: "flex", flexDirection: "column", overflow: "hidden", border: "1px solid var(--border)", animation: "fadeIn 0.3s ease-out" }}>
            <div style={{ padding: "24px 32px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", background: "linear-gradient(to right, var(--primary-light), transparent)" }}>
                <div>
                    <h3 style={{ fontSize: 20, fontWeight: 800, display: "flex", alignItems: "center", gap: 10 }}>
                        <TrendingUp size={24} style={{ color: "var(--primary)" }} /> Team Insights & Productivity Analytics
                    </h3>
                    <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>Visual reports for <strong>{selectedDept || session?.user?.department}</strong> department performance</p>
                </div>
                <button className="icon-btn" style={{ background: "var(--muted-bg)" }} onClick={() => setShowAnalytics(false)}><X size={20} /></button>
            </div>

            <div style={{ padding: "32px", overflowY: "auto", flex: 1 }}>
                {analyticsLoading ? (
                    <div style={{ padding: 100, textAlign: "center", color: "var(--muted)" }}>
                        <div className="animate-spin" style={{ width: 40, height: 40, border: "4px solid var(--primary-light)", borderTopColor: "var(--primary)", borderRadius: "50%", margin: "0 auto 16px" }} />
                        <p style={{ fontWeight: 600 }}>Analyzing team data...</p>
                    </div>
                ) : analyticsData ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
                        {/* Key Metrics Row */}
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 20 }}>
                            <div style={{ background: "var(--muted-bg)", padding: 20, borderRadius: 16, border: "1px solid var(--border)" }}>
                                <div style={{ fontSize: 11, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}><Check size={14}/> Completion Rate</div>
                                <div style={{ fontSize: 28, fontWeight: 800, color: "var(--primary)" }}>{analyticsData.productivity.completionRate.toFixed(1)}%</div>
                                <div style={{ fontSize: 11, color: "var(--success-text)", marginTop: 4, fontWeight: 600 }}>Tasks finalized vs Total</div>
                            </div>
                            <div style={{ background: "var(--muted-bg)", padding: 20, borderRadius: 16, border: "1px solid var(--border)" }}>
                                <div style={{ fontSize: 11, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}><Clock size={14}/> Total Hours</div>
                                <div style={{ fontSize: 28, fontWeight: 800, color: "var(--primary)" }}>{analyticsData.productivity.totalHours}</div>
                                <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4, fontWeight: 600 }}>Invested in projects</div>
                            </div>
                            <div style={{ background: "var(--muted-bg)", padding: 20, borderRadius: 16, border: "1px solid var(--border)" }}>
                                <div style={{ fontSize: 11, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}><Users size={14}/> Engagement</div>
                                <div style={{ fontSize: 28, fontWeight: 800, color: "var(--primary)" }}>{analyticsData.productivity.activeMembers}/{analyticsData.productivity.totalMembers}</div>
                                <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4, fontWeight: 600 }}>Active team members</div>
                            </div>
                            <div style={{ background: "var(--muted-bg)", padding: 20, borderRadius: 16, border: "1px solid var(--border)" }}>
                                <div style={{ fontSize: 11, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}><Info size={14}/> Productivity</div>
                                <div style={{ fontSize: 28, fontWeight: 800, color: "#16a34a" }}>High</div>
                                <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4, fontWeight: 600 }}>Based on tracker consistency</div>
                            </div>
                        </div>

                        {/* Charts Section */}
                        <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 24 }}>
                            {/* Bar Chart: Hours per User */}
                            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 20, padding: 24 }}>
                                <div style={{ marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <h4 style={{ fontSize: 15, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}><BarChart2 size={18} color="var(--primary)"/> Hours per Employee (Last 30 Days)</h4>
                                </div>
                                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                                    {analyticsData.workPerUser.length > 0 ? analyticsData.workPerUser.map((u: any, i: number) => {
                                        const maxHours = Math.max(...analyticsData.workPerUser.map((x: any) => x.hours), 10);
                                        const pct = (u.hours / maxHours) * 100;
                                        return (
                                            <div key={u.name}>
                                                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 12, fontWeight: 700 }}>
                                                    <span>{u.name}</span>
                                                    <span>{u.hours} hrs</span>
                                                </div>
                                                <div style={{ height: 8, width: "100%", background: "var(--muted-bg)", borderRadius: 4, overflow: "hidden" }}>
                                                    <div style={{ height: "100%", width: `${pct}%`, background: `linear-gradient(to right, var(--primary), #60a5fa)`, borderRadius: 4, transition: "width 1s cubic-bezier(0.4, 0, 0.2, 1)" }} />
                                                </div>
                                            </div>
                                        );
                                    }) : (
                                        <div style={{ textAlign: "center", padding: 40, border: "1px dashed var(--border)", borderRadius: 12, color: "var(--muted)", fontSize: 13 }}>No data available for this department</div>
                                    )}
                                </div>
                            </div>

                            {/* Donut Chart: Task Distribution */}
                            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 20, padding: 24 }}>
                                <h4 style={{ fontSize: 15, fontWeight: 800, display: "flex", alignItems: "center", gap: 8, marginBottom: 20 }}><PieChart size={18} color="var(--primary)"/> Task Completion Stats</h4>
                                <div style={{ display: "flex", justifyContent: "center", position: "relative", padding: 20 }}>
                                    <svg width="180" height="180" viewBox="0 0 42 42">
                                        <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="var(--muted-bg)" strokeWidth="4" />
                                        <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="var(--primary)" strokeWidth="4" 
                                            strokeDasharray={`${analyticsData.productivity.completionRate} ${100 - analyticsData.productivity.completionRate}`} 
                                            strokeDashoffset="25" />
                                        <text x="50%" y="54%" textAnchor="middle" style={{ fontSize: "6px", fontWeight: 800, fill: "var(--foreground)" }}>{analyticsData.taskStats.completed}/{analyticsData.taskStats.total}</text>
                                    </svg>
                                </div>
                                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 12 }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12, fontWeight: 600 }}>
                                        <div style={{ width: 10, height: 10, borderRadius: "50%", background: "var(--primary)" }} /> Completed Tasks ({analyticsData.taskStats.completed})
                                    </div>
                                    <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12, fontWeight: 600 }}>
                                        <div style={{ width: 10, height: 10, borderRadius: "50%", background: "var(--muted-bg)" }} /> Pending/Active ({analyticsData.taskStats.pending})
                                    </div>
                                </div>
                                
                                <h4 style={{ fontSize: 13, fontWeight: 800, marginTop: 24, marginBottom: 12, color: "var(--muted)", textTransform: "uppercase" }}>Project Distribution</h4>
                                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                    {analyticsData.projectStats.length > 0 ? analyticsData.projectStats.map((p: any) => (
                                        <div key={p.name} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 600, padding: "8px 12px", background: "var(--muted-bg)", borderRadius: 8 }}>
                                            <span>{p.name}</span>
                                            <span style={{ color: "var(--primary)" }}>{p.value} logs</span>
                                        </div>
                                    )) : <div style={{ fontSize: 11, color: "var(--muted)", fontStyle: "italic" }}>No project logs yet</div>}
                                </div>
                            </div>
                        </div>

                        {/* Submission Trends (Mini Bar Chart) */}
                        <div style={{ background: "var(--foreground)", color: "var(--background)", borderRadius: 20, padding: 24 }}>
                            <h4 style={{ fontSize: 15, fontWeight: 800, display: "flex", alignItems: "center", gap: 8, marginBottom: 24, color: "var(--background)" }}>
                                <TrendingUp size={18} /> Daily Submission Trends (Last 7 Days)
                            </h4>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", height: 120, padding: "0 20px" }}>
                                {analyticsData.submissionTrends.map((d: any) => {
                                    const maxSub = Math.max(...analyticsData.submissionTrends.map((x: any) => x.count), 5);
                                    const h = (d.count / maxSub) * 100;
                                    return (
                                        <div key={d.date} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, flex: 1 }}>
                                            <div style={{ width: 30, height: `${h}%`, background: "rgba(255,255,255,0.9)", borderRadius: "6px 6px 0 0", minHeight: 4, transition: "height 0.5s ease" }} />
                                            <span style={{ fontSize: 11, fontWeight: 700, opacity: 0.8 }}>{d.date}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div style={{ padding: 40, textAlign: "center" }}>Failed to load analytics data.</div>
                )}
            </div>
            
            <div style={{ padding: "24px 32px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "flex-end", gap: 12, background: "var(--surface)" }}>
                <button className="btn btn-ghost" onClick={() => setShowAnalytics(false)}>Close Overview</button>
                <button className="btn btn-primary" onClick={fetchAnalytics} disabled={analyticsLoading}>Refresh Data</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
