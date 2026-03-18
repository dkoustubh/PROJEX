"use client";

import { useEffect, useState } from "react";
import { BarChart3, Users, CheckCircle, Clock, TrendingUp, Grid, Info, Calendar, Activity, Zap, Sparkles, Loader2, FileText, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function DepartmentAnalytics() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [heatmap, setHeatmap] = useState<any>(null);
  const [aiDigest, setAiDigest] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    fetch("/api/admin/analytics/heatmap?days=14")
      .then(res => res.json())
      .then(d => setHeatmap(d))
      .catch(console.error);

    // Simulated fetching for other HOD Analytics
    setTimeout(() => {
      setData({
        deptName: "Mechanical Design",
        tasksCompleted: 42,
        activeProjects: 5,
        productivity: "+12%",
        members: [
          { name: "Rahul S.", tasks: 12, completion: 95, color: "#3b82f6" },
          { name: "Priya K.", tasks: 10, completion: 88, color: "#10b981" },
          { name: "Amit V.", tasks: 8, completion: 72, color: "#f59e0b" },
          { name: "Sneha M.", tasks: 7, completion: 90, color: "#8b5cf6" },
          { name: "Vikram P.", tasks: 5, completion: 65, color: "#ef4444" },
        ],
        workDistribution: [
          { label: "Design", value: 45 },
          { label: "Review", value: 25 },
          { label: "Testing", value: 15 },
          { label: "Planning", value: 15 },
        ]
      });
      setLoading(false);
    }, 1000);
  }, []);

  const generateAiDigest = async () => {
    setAiLoading(true);
    try {
      const res = await fetch("/api/admin/analytics/ai-digest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ department: data?.deptName })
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

  if (loading || !data) return (
    <div style={{ padding: 100, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        <Loader2 className="animate-spin" size={48} color="#3b82f6" />
        <p style={{ fontWeight: 800, color: "#64748b" }}>Synthesizing Departmental Insights...</p>
    </div>
  );

  return (
    <div style={{ padding: 32, maxWidth: 1200, margin: "0 auto" }}>
      <header style={{ marginBottom: 40, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
           <h1 style={{ fontSize: 28, fontWeight: 900, color: "#1e293b", margin: 0 }}>Department Intelligence</h1>
           <p style={{ color: "#64748b", marginTop: 8 }}>Real-time productivity analytics for {data.deptName}</p>
        </div>
        <button 
           onClick={generateAiDigest}
           disabled={aiLoading}
           style={{ 
               padding: "14px 24px", background: "linear-gradient(135deg, #4f46e5, #3b82f6)", 
               color: "white", borderRadius: 16, border: "none", fontWeight: 800, fontSize: 13,
               display: "flex", alignItems: "center", gap: 10, cursor: "pointer",
               boxShadow: "0 10px 20px -5px rgba(59, 130, 246, 0.4)",
               opacity: aiLoading ? 0.7 : 1,
               transition: "transform 0.2s"
           }}
           onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"}
           onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
        >
           {aiLoading ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
           Generate Weekly AI Digest
        </button>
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
                        <h2 style={{ fontSize: 18, fontWeight: 800, color: "#1e1b4b", margin: 0 }}>Departmental Executive Summary</h2>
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
                <div style={{ padding: "20px 40px", background: "#f8fafc", borderTop: "1px solid #f1f5f9", display: "flex", justifyContent: "flex-end" }}>
                    <button style={{ color: "#4f46e5", background: "none", border: "none", fontWeight: 800, fontSize: 13, display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                        Export to PDF <FileText size={16} />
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

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))", gap: 24 }}>
        {/* Performance Chart */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          style={{ padding: 32, background: "white", borderRadius: 30, boxShadow: "0 10px 25px rgba(0,0,0,0.05)", border: "1px solid #f1f5f9", minHeight: 400 }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Member Performance</h3>
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>TASKS COMPLETED</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            {data.members.map((m: any, i: number) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 20 }}>
                <div style={{ width: 100, fontSize: 13, fontWeight: 700, color: "#475569", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.name}</div>
                <div style={{ flex: 1, height: 12, background: "#f1f5f9", borderRadius: 6, position: "relative", overflow: "hidden" }}>
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(m.tasks / 15) * 100}%` }}
                    transition={{ duration: 1, delay: 0.5 + i * 0.1 }}
                    style={{ height: "100%", background: m.color, borderRadius: 6 }}
                  />
                </div>
                <div style={{ width: 40, fontSize: 14, fontWeight: 800, color: "#1e293b", textAlign: "right" }}>{m.tasks}</div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Work Distribution */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          style={{ padding: 32, background: "white", borderRadius: 30, boxShadow: "0 10px 25px rgba(0,0,0,0.05)", border: "1px solid #f1f5f9" }}
        >
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, marginBottom: 32 }}>Work Distribution</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {data.workDistribution.map((w: any, i: number) => (
                <div key={i} style={{ padding: "16px 20px", background: "#f8fafc", borderRadius: 20, border: "1px solid #e2e8f0" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: "#475569" }}>{w.label}</span>
                        <span style={{ fontSize: 13, fontWeight: 800, color: "#1e293b" }}>{w.value}%</span>
                    </div>
                    <div style={{ height: 6, background: "#e2e8f0", borderRadius: 3, overflow: "hidden" }}>
                        <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${w.value}%` }}
                            style={{ height: "100%", background: "#3b82f6" }}
                        />
                    </div>
                </div>
            ))}
          </div>
          <div style={{ marginTop: 32, padding: 20, background: "#fffbeb", borderRadius: 20, border: "1px solid #fef3c7" }}>
             <p style={{ margin: 0, fontSize: 13, color: "#92400e", fontWeight: 600 }}>
                💡 Insight: Your team spent 45% of their time on Design this week. Consider resource leveling for Review phase.
             </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
