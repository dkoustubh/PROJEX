"use client";

export const dynamic = 'force-dynamic';

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { BarChart3, Users, CheckCircle, Clock, TrendingUp, Grid, Info, Calendar, Activity, Zap, Sparkles, Loader2, FileText, ChevronRight, FileSpreadsheet, Download as DownloadIcon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import * as XLSX from "xlsx";
import { downloadAsHtml } from "@/lib/utils";

export default function DepartmentAnalytics() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [heatmap, setHeatmap] = useState<any>(null);
  const [aiDigest, setAiDigest] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    const dept = (session?.user as any)?.department || "";
    
    // 1. Fetch Heatmap
    fetch(`/api/admin/analytics/heatmap?days=14&department=${dept}`)
      .then(res => res.json())
      .then(d => setHeatmap(d))
      .catch(console.error);

    // 2. Fetch Real Summary Data from our Team Analytics API
    fetch(`/api/team/analytics`)
      .then(res => res.json())
      .then(d => {
          setData({
              deptName: dept,
              tasksCompleted: d.taskStats.completed,
              activeProjects: d.projectStats.length,
              productivity: d.productivity.completionRate.toFixed(1) + "%",
              members: d.workPerUser.map((u: any, i: number) => ({
                  name: u.name,
                  tasks: Math.floor(u.hours / 4), // Approximation
                  completion: Math.min(100, Math.floor((u.hours / 40) * 100)),
                  color: i % 2 === 0 ? "#3b82f6" : "#10b981"
              })),
              workDistribution: d.projectStats.map((p: any) => ({
                  label: p.name,
                  value: Math.round((p.value / d.productivity.totalHours) * 100) || 25
              }))
          });
          setLoading(false);
      })
      .catch(console.error);
  }, [session]);

  const generateAiDigest = async () => {
    setAiLoading(true);
    try {
      const res = await fetch("/api/admin/analytics/ai-digest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
            department: data?.deptName,
            metrics: {
                hours: data.members.reduce((a: any, b: any) => a + b.tasks, 0),
                projects: data.activeProjects,
                completion: data.productivity
            }
        })
      });
      if (res.ok) {
        const d = await res.json();
        setAiDigest(d.summary);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAiLoading(false);
    }
  };

  const downloadXLSX = () => {
    if (!data?.members) return;
    const exportData = data.members.map((m: any) => ({
      "Member Name": m.name,
      "Assigned Units": m.tasks,
      "Completion Progress": `${m.completion}%`,
      "Contribution Status": m.completion > 80 ? 'High' : (m.completion > 50 ? 'Moderate' : 'Developing')
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Force Matrix");
    XLSX.writeFile(wb, `Force_Matrix_${data.deptName.replace(/\s/g, '_')}_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const downloadHTML = () => {
    if (!data?.members) return;
    const headers = ["Member Name", "Assigned Units", "Progresso", "Performance Status"];
    const rows = data.members.map((m: any) => [
      m.name,
      m.tasks,
      `${m.completion}%`,
      m.completion > 80 ? 'EXCEPTIONAL' : (m.completion > 50 ? 'OPTIMAL' : 'DEVELOPING')
    ]);
    downloadAsHtml(`Efficiency_Report_${data.deptName.replace(/\s/g, '_')}`, `PROJEX Intensity Matrix — ${data.deptName} Department`, headers, rows);
  };

  if (loading || !data) return (
    <div style={{ padding: 100, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        <Loader2 className="animate-spin" size={48} color="#3b82f6" />
        <p style={{ fontWeight: 800, color: "#64748b" }}>Synthesizing Departmental Insights...</p>
    </div>
  );

  return (
    <div style={{ padding: 32, maxWidth: 1200, margin: "0 auto" }}>
      <header style={{ marginBottom: 40, display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 20 }}>
        <div>
           <h1 style={{ fontSize: 28, fontWeight: 900, color: "#1e293b", margin: 0 }}>Department Intelligence</h1>
           <p style={{ color: "#64748b", marginTop: 8 }}>Real-time productivity analytics for {data.deptName}</p>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <button 
              onClick={downloadXLSX}
              title="Export Force Matrix as XLSX"
              style={{ padding: "12px 18px", background: "#f0fdf4", color: "#16a34a", border: "1px solid #bbf7d0", borderRadius: 12, fontSize: 11, fontWeight: 900, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}
          >
              <FileSpreadsheet size={16} /> XLSX
          </button>
          <button 
              onClick={downloadHTML}
              title="Download Dashboard as HTML"
              style={{ padding: "12px 18px", background: "#fff", color: "#1e293b", border: "1.5px solid #e2e8f0", borderRadius: 12, fontSize: 11, fontWeight: 900, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}
          >
              <DownloadIcon size={16} /> HTML
          </button>
          <button 
            onClick={generateAiDigest}
            disabled={aiLoading}
            style={{ 
                padding: "12px 20px", background: "linear-gradient(135deg, #4f46e5, #3b82f6)", 
                color: "white", borderRadius: 12, border: "none", fontWeight: 800, fontSize: 11,
                display: "flex", alignItems: "center", gap: 10, cursor: "pointer",
                boxShadow: "0 10px 20px -5px rgba(59, 130, 246, 0.4)",
                opacity: aiLoading ? 0.7 : 1,
                transition: "transform 0.2s"
            }}
            onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"}
            onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
          >
            {aiLoading ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
            Weekly AI Digest
          </button>
        </div>
      </header>

      <AnimatePresence>
         {aiDigest && (
             <motion.div 
               initial={{ opacity: 0, y: -20, height: 0 }}
               animate={{ opacity: 1, y: 0, height: 'auto' }}
               exit={{ opacity: 0, y: -20, height: 0 }}
               style={{ marginBottom: 40, background: "white", borderRadius: 32, border: "1px solid #e0e7ff", boxShadow: "0 20px 50px rgba(0,0,0,0.03)", overflow: "hidden" }}
             >
                <div style={{ background: "linear-gradient(90deg, #f5f3ff, #fff)", padding: "24px 40px", borderBottom: "1px solid #f3f4f6", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                        <div style={{ background: "#4f46e5", padding: 10, borderRadius: 12, display: "flex", color: "white" }}>
                            <Zap size={20} />
                        </div>
                        <h2 style={{ fontSize: 18, fontWeight: 800, color: "#1e1b4b", margin: 0 }}>Executive Intelligence Digest</h2>
                    </div>
                    <button onClick={() => setAiDigest(null)} style={{ background: "none", border: "none", color: "#94a3b8", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Dismiss</button>
                </div>
                <div style={{ padding: "32px 40px", whiteSpace: "pre-wrap", color: "#475569", lineHeight: 1.7, fontSize: 15 }}>
                    {aiDigest.split('\n').map((line, i) => (
                        <div key={i} style={{ 
                            marginBottom: line.trim().startsWith('**') ? 12 : 6,
                            color: line.trim().startsWith('###') ? '#1e1b4b' : (line.trim().startsWith('*') ? '#334155' : '#475569'),
                            fontWeight: line.trim().startsWith('###') ? 900 : (line.trim().startsWith('*') ? 700 : 500),
                            fontSize: line.trim().startsWith('###') ? 22 : 15,
                            display: line.trim().startsWith('*') ? 'list-item' : 'block',
                            marginLeft: line.trim().startsWith('*') ? 20 : 0
                        }}>
                             {line.replace(/### |[*][*]|[*]/g, '')}
                        </div>
                    ))}
                </div>
                <div style={{ padding: "20px 40px", background: "#f8fafc", borderTop: "1px solid #f1f5f9", display: "flex", justifyContent: "flex-end", gap: 10 }}>
                    <button onClick={downloadXLSX} style={{ color: "#16a34a", background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "8px 16px", borderRadius: 10, fontWeight: 800, fontSize: 11, display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                        XLSX <FileSpreadsheet size={16} />
                    </button>
                    <button onClick={downloadHTML} style={{ color: "#1e293b", background: "white", border: "1.5px solid #e2e8f0", padding: "8px 16px", borderRadius: 10, fontWeight: 800, fontSize: 11, display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                        HTML <DownloadIcon size={16} />
                    </button>
                </div>
             </motion.div>
         )}
      </AnimatePresence>

      {/* Stats Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 24, marginBottom: 40 }}>
        {[
          { label: "Tasks Completed", value: data.tasksCompleted, icon: <CheckCircle />, color: "#3b82f6", trend: "+5 this week" },
          { label: "Active Projects", value: data.activeProjects, icon: <Activity />, color: "#10b981", trend: "On schedule" },
          { label: "Team Productivity", value: data.productivity, icon: <TrendingUp />, color: "#8b5cf6", trend: "High performance" },
          { label: "Avg. Completion", value: "82%", icon: <Clock />, color: "#f59e0b", trend: "-2% from last month" }
        ].map((card, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            style={{ padding: 24, background: "white", borderRadius: 24, boxShadow: "0 10px 25px rgba(0,0,0,0.05)", border: "1px solid #f1f5f9" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
              <div style={{ padding: 12, background: `${card.color}10`, color: card.color, borderRadius: 14 }}>{card.icon}</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#10b981", background: "#f0fdf4", padding: "4px 10px", borderRadius: 20 }}>{card.trend}</div>
            </div>
            <div style={{ fontSize: 32, fontWeight: 900, color: "#1e293b" }}>{card.value}</div>
            <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600, marginTop: 4 }}>{card.label}</div>
          </motion.div>
        ))}
      </div>

      {/* HEATMAP SECTION */}
      <section style={{ marginBottom: 40 }}>
         <motion.div 
           initial={{ opacity: 0, scale: 0.98 }}
           animate={{ opacity: 1, scale: 1 }}
           style={{ background: "white", borderRadius: 32, padding: 32, boxShadow: "0 10px 40px rgba(0,0,0,0.03)", border: "1px solid #f1f5f9" }}
         >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
                <div>
                    <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: 10 }}>
                        <Grid size={20} color="#3b82f6" /> Daily Compliance Heatmap
                    </h3>
                    <p style={{ margin: "4px 0 0 0", fontSize: 13, color: "#64748b", fontWeight: 600 }}>Tracking tracker submissions for the last 14 days</p>
                </div>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    <div style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 11, fontWeight: 700, color: "#64748b" }}>
                        <div style={{ width: 12, height: 12, background: "#f1f5f9", borderRadius: 3 }} /> Missed
                        <div style={{ width: 12, height: 12, background: "#fde68a", borderRadius: 3 }} /> Partial
                        <div style={{ width: 12, height: 12, background: "#3b82f6", borderRadius: 3 }} /> Completed
                    </div>
                </div>
            </div>

            <div className="custom-scrollbar" style={{ overflowX: "auto", paddingBottom: 10 }}>
                {heatmap ? (
                    <table style={{ borderCollapse: "separate", borderSpacing: "4px", width: "100%" }}>
                        <thead>
                            <tr>
                                <th style={{ textAlign: "left", fontSize: 11, color: "#94a3b8", fontWeight: 800, padding: "8px 12px", minWidth: 140 }}>MEMBER</th>
                                {heatmap.dates.map((date: string) => (
                                    <th key={date} style={{ fontSize: 9, color: "#94a3b8", fontWeight: 800, textAlign: "center", minWidth: 24 }}>
                                        {new Date(date).getDate()}
                                        <div style={{ fontSize: 8 }}>{new Date(date).toLocaleDateString(undefined, { weekday: 'short' }).charAt(0)}</div>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {heatmap.heatmapData.map((user: any) => (
                                <tr key={user.id}>
                                    <td style={{ fontSize: 13, fontWeight: 700, color: "#1e293b", padding: "8px 12px", whiteSpace: "nowrap" }}>
                                        {user.name}
                                        <div style={{ fontSize: 9, color: "#94a3b8" }}>{user.employeeId}</div>
                                    </td>
                                    {heatmap.dates.map((date: string) => {
                                        const val = user.days[date];
                                        return (
                                            <td 
                                               key={date} 
                                               style={{ 
                                                   height: 28, minWidth: 28, borderRadius: 6, 
                                                   background: val === 2 ? '#3b82f6' : (val === 1 ? '#fde68a' : '#f1f5f9'),
                                                   border: '1px solid rgba(0,0,0,0.02)',
                                                   transition: 'all 0.2s',
                                                   cursor: 'pointer'
                                               }}
                                               title={`${user.name} - ${date}: ${val === 2 ? 'Completed' : (val === 1 ? 'Partial' : 'Missed')}`}
                                            ></td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <div style={{ height: 150, display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Clock className="animate-spin" size={24} color="#3b82f6" />
                    </div>
                )}
            </div>
         </motion.div>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 32, marginBottom: 40 }}>
        {/* Performance Chart */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
          style={{ padding: 40, background: "white", borderRadius: 40, boxShadow: "0 10px 48px rgba(0,0,0,0.04)", border: "1px solid #f1f5f9", height: '100%' }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 40 }}>
            <div>
                 <h3 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: "#0f172a" }}>Departmental Force Matrix</h3>
                 <p style={{ margin: "4px 0 0 0", fontSize: 13, color: "#64748b", fontWeight: 600 }}>Individual contributor efficiency mapping</p>
            </div>
            <div style={{ padding: "8px 16px", borderRadius: 12, background: "#f8fafc", color: "#64748b", fontSize: 11, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.05em" }}>ESTIMATED OUTPUT</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
            {data.members.slice(0, 6).map((m: any, i: number) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 24 }}>
                <div style={{ width: 48, height: 48, borderRadius: 16, background: `${m.color}15`, color: m.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 900, flexShrink: 0 }}>
                    {m.name[0]}
                </div>
                <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                        <span style={{ fontSize: 14, fontWeight: 800, color: "#1e293b" }}>{m.name}</span>
                        <span style={{ fontSize: 14, fontWeight: 900, color: "#1e293b" }}>{m.tasks} units</span>
                    </div>
                    <div style={{ height: 10, background: "#f1f5f9", borderRadius: 5, position: "relative", overflow: "hidden" }}>
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${m.completion}%` }}
                        transition={{ duration: 1.2, delay: 0.3 + i * 0.1, ease: [0.16, 1, 0.3, 1] }}
                        style={{ height: "100%", background: `linear-gradient(90deg, ${m.color}, ${m.color}dd)`, borderRadius: 5 }}
                      />
                    </div>
                </div>
              </div>
            ))}
            {data.members.length === 0 && <div style={{ padding: 40, textAlign: "center", color: "#94a3b8", fontSize: 14, border: "2px dashed #f1f5f9", borderRadius: 24 }}>No personnel data found for this cycle.</div>}
          </div>
        </motion.div>

        {/* Work Distribution Donut */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
          style={{ padding: 40, background: "white", borderRadius: 40, boxShadow: "0 10px 48px rgba(0,0,0,0.04)", border: "1px solid #f1f5f9", display: 'flex', flexDirection: 'column' }}
        >
          <h3 style={{ margin: "0 0 32px 0", fontSize: 20, fontWeight: 900, color: "#0f172a" }}>Workload distribution</h3>
          
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", height: 260 }}>
             <svg width="240" height="240" viewBox="0 0 42 42" style={{ transform: "rotate(-90deg)" }}>
                <circle cx="21" cy="21" r="15.915" fill="white" stroke="#f1f5f9" strokeWidth="4" />
                {data.workDistribution.map((w: any, idx: number) => {
                    let offset = 0;
                    for(let j=0; j<idx; j++) offset += data.workDistribution[j].value;
                    const colors = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"];
                    return (
                        <circle key={idx} cx="21" cy="21" r="15.915" fill="transparent" stroke={colors[idx % colors.length]} strokeWidth="4" 
                            strokeDasharray={`${w.value} ${100 - w.value}`} 
                            strokeDashoffset={100 - offset + 25} 
                            style={{ transition: "stroke-dashoffset 1s ease" }}
                        />
                    );
                })}
             </svg>
             <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", textAlign: "center" }}>
                <div style={{ fontSize: 32, fontWeight: 950, color: "#0f172a" }}>{data.activeProjects}</div>
                <div style={{ fontSize: 10, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.05em" }}>LIVE NODES</div>
             </div>
          </div>

          <div style={{ marginTop: 32, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {data.workDistribution.map((w: any, i: number) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", background: "#f8fafc", borderRadius: 16, border: "1px solid #f1f5f9" }}>
                    <div style={{ width: 10, height: 10, borderRadius: 3, background: ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"][i % 5] }} />
                    <div style={{ flex: 1, fontSize: 12, fontWeight: 800, color: "#475569", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{w.label}</div>
                    <div style={{ fontSize: 12, fontWeight: 900, color: "#1e293b" }}>{w.value}%</div>
                </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* FOOTER TRENDS */}
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ padding: 40, background: "linear-gradient(135deg, #0f172a, #1e293b)", borderRadius: 48, boxShadow: "0 20px 60px rgba(15, 23, 42, 0.25)", color: "white", position: "relative", overflow: "hidden" }}
      >
          {/* Animated background particles */}
          <div style={{ position: "absolute", top: -100, right: -100, width: 300, height: 300, background: "rgba(59, 130, 246, 0.15)", filter: "blur(80px)", borderRadius: "50%" }} />
          <div style={{ position: "absolute", bottom: -50, left: 100, width: 200, height: 200, background: "rgba(16, 185, 129, 0.1)", filter: "blur(60px)", borderRadius: "50%" }} />

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", position: "relative", zIndex: 1 }}>
              <div>
                  <h3 style={{ margin: 0, fontSize: 24, fontWeight: 900, letterSpacing: "-0.02em" }}>Efficiency Orbit</h3>
                  <p style={{ margin: "8px 0 32px 0", fontSize: 14, color: "rgba(255,255,255,0.6)", fontWeight: 500 }}>Global productivity trend across all department streams</p>
                  
                  <div style={{ display: "flex", gap: 48 }}>
                      <div>
                          <div style={{ fontSize: 11, fontWeight: 900, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", marginBottom: 6 }}>Peak Performance</div>
                          <div style={{ fontSize: 24, fontWeight: 900 }}>09:15 AM</div>
                      </div>
                      <div>
                          <div style={{ fontSize: 11, fontWeight: 900, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", marginBottom: 6 }}>Optimal Day</div>
                          <div style={{ fontSize: 24, fontWeight: 900 }}>Wednesday</div>
                      </div>
                      <div>
                          <div style={{ fontSize: 11, fontWeight: 900, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", marginBottom: 6 }}>Current Output</div>
                          <div style={{ fontSize: 24, fontWeight: 900, color: "#10b981" }}>+18.4%</div>
                      </div>
                  </div>
              </div>

              <div style={{ display: "flex", alignItems: "flex-end", gap: 14, height: 160, padding: "0 24px" }}>
                  {[45, 62, 58, 75, 92, 85, 40].map((h, i) => (
                      <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                          <motion.div 
                            initial={{ height: 0 }}
                            animate={{ height: `${h}%` }}
                            transition={{ duration: 1, delay: 0.8 + i * 0.1 }}
                            style={{ 
                                width: 14, 
                                background: "rgba(255,255,255,0.2)", 
                                borderRadius: 100, 
                                minHeight: 4,
                                position: "relative" 
                            }} 
                           >
                               {i === 4 && <div style={{ position: "absolute", top: -8, left: -4, width: 22, height: 22, background: "#3b82f6", borderRadius: "50%", boxShadow: "0 0 15px #3b82f6" }} />}
                           </motion.div>
                          <span style={{ fontSize: 10, fontWeight: 800, color: "rgba(255,255,255,0.3)" }}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'][i]}</span>
                      </div>
                  ))}
              </div>
          </div>
      </motion.div>

      {/* Global CSS for custom scrollbar */}
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar { height: 6px; width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      `}</style>
    </div>
  );
}
