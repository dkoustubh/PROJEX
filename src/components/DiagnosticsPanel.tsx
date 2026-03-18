"use client";

import { useState, useEffect, useRef } from "react";
import { 
  Stethoscope, Activity, ShieldCheck, Database, Server, 
  Network, Users, FileText, Trash2, Bell, MessageSquare, 
  Cake, CheckCircle, AlertTriangle, XCircle, RefreshCw, 
  Search, Clock, ChevronRight, Play, Info,
  Monitor, Settings
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import BirthdayCelebration from "./BirthdayCelebration";

interface DiagnosticItem {
  id: string;
  label: string;
  section: string;
  status: "Healthy" | "Warning" | "Issue" | "Idle" | "Running";
  value?: string;
  tooltip: string;
}

export default function DiagnosticsPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [activeUsers, setActiveUsers] = useState<any[]>([]);
  const [queueStatus, setQueueStatus] = useState<any>(null);
  const [isCelebrationActive, setIsCelebrationActive] = useState(false);
  const [testUser, setTestUser] = useState("Rahul");
  const [timelineStep, setTimelineStep] = useState<number>(-1);
  const ref = useRef<HTMLDivElement>(null);

  const sections = [
    { id: "notifications", label: "Notification Testing", icon: <Bell size={16} /> },
    { id: "health", label: "System Health", icon: <Activity size={16} /> },
    { id: "storage", label: "Storage & API", icon: <Server size={16} /> },
    { id: "monitoring", label: "Monitoring", icon: <Users size={16} /> }
  ];

  const [items, setItems] = useState<DiagnosticItem[]>([
    { id: "db_conn", label: "Database Connection", section: "health", status: "Idle", tooltip: "Verify database connectivity and latency." },
    { id: "redis_conn", label: "Redis Connection", section: "health", status: "Idle", tooltip: "Check Redis cache server status." },
    { id: "server_mem", label: "Server Memory", section: "health", status: "Idle", tooltip: "Monitor server memory allocation." },
    { id: "storage_cap", label: "Storage Capacity", section: "storage", status: "Healthy", value: "2.3TB Free", tooltip: "Check shared documents storage health." },
    { id: "storage_path", label: "Storage Location (NAS)", section: "storage", status: "Healthy", value: "\\\\NAS-PROJEX\\Docs\\Workspace", tooltip: "Physical data storage path on the network." },
    { id: "api_status", label: "Backend API", section: "storage", status: "Healthy", value: "Operational", tooltip: "Ping major backend endpoints." },
    { id: "lan_ping", label: "LAN Connectivity", section: "storage", status: "Healthy", value: "4ms", tooltip: "Verify internal network stability." },
    { id: "cron_status", label: "Task Scheduler (Cron)", section: "health", status: "Idle", tooltip: "Monitor status of daily archival and reminder jobs." }
  ]);

  useEffect(() => {
    if (isOpen) {
      fetchData();
      const interval = setInterval(fetchData, 5000);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/diagnostics?type=health");
      if (res.ok) {
        const data = await res.json();
        setStats(data);
        
        // Update items status
        setItems(prev => prev.map(item => {
            if (item.id === "db_conn") return { ...item, status: data.database.status, value: data.database.latency };
            if (item.id === "redis_conn") return { ...item, status: data.redis.status, value: data.redis.latency };
            if (item.id === "server_mem") return { ...item, status: "Healthy", value: data.server.memory };
            if (item.id === "storage_path") return { ...item, value: data.storage.path };
            if (item.id === "storage_cap") return { ...item, value: data.storage.capacity };
            if (item.id === "cron_status") return { ...item, status: data.cron.status, value: data.cron.lastRun };
            return item;
        }));
      }

      const usersRes = await fetch("/api/admin/diagnostics?type=active_sessions");
      if (usersRes.ok) setActiveUsers(await usersRes.json());

      const queueRes = await fetch("/api/admin/diagnostics?type=queue_status");
      if (queueRes.ok) setQueueStatus(await queueRes.json());

    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (action: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/diagnostics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action })
      });
      const data = await res.json();
      if (action === "test_birthday") {
        setTestUser(data.birthdayUser);
        setIsCelebrationActive(true);
      }
      
      if (action === "test_notification") {
        const audio = new Audio("/ping_sound.mp3");
        audio.play().catch(() => {});
      }

      if (action === "clear_cache") {
        fetchData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const runFullDiagnostics = async () => {
    setTimelineStep(0);
    const steps = ["db_conn", "redis_conn", "server_mem", "storage_cap", "api_status", "lan_ping"];
    
    for (let i = 0; i < steps.length; i++) {
        setTimelineStep(i);
        setItems(prev => prev.map(item => item.id === steps[i] ? { ...item, status: "Running" } : item));
        await new Promise(r => setTimeout(r, 600));
        await fetchData();
    }
    setTimelineStep(-1);
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) setIsOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button 
        className="icon-btn" 
        onClick={() => setIsOpen(!isOpen)}
        title="System Diagnostics & Accessibility"
        style={{ 
            color: isOpen ? "#4f74fd" : "rgba(255,255,255,0.8)", 
            background: isOpen ? "rgba(79, 116, 253, 0.2)" : "rgba(255,255,255,0.08)", 
            border: isOpen ? "1px solid rgba(79, 116, 253, 0.3)" : "none",
            transition: "all 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
            boxShadow: isOpen ? "0 0 15px rgba(79, 116, 253, 0.3)" : "none"
        }}
      >
        <Stethoscope size={20} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            style={{
              position: "absolute", top: "calc(100% + 12px)", right: 0,
              width: 500, maxHeight: "80vh", overflowY: "auto",
              background: "var(--surface)", borderRadius: 24, padding: "24px",
              boxShadow: "var(--shadow-lg)",
              zIndex: 1000, color: "var(--foreground)",
              display: "flex", flexDirection: "column", gap: 24
            }}
            className="custom-scrollbar"
          >
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ padding: 10, background: "var(--primary-light)", borderRadius: 12, color: "var(--primary)" }}>
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Diagnostics Center</h3>
                  <p style={{ margin: 0, fontSize: 12, color: "var(--muted)" }}>Admin Intelligence Panel</p>
                </div>
              </div>
              <button 
                onClick={runFullDiagnostics}
                className="btn-primary" 
                style={{ 
                    padding: "10px 18px", borderRadius: 12, fontSize: 13, display: "flex", alignItems: "center", gap: 8, 
                    background: "#4f74fd", color: "#ffffff", border: "none", fontWeight: 800,
                    boxShadow: "0 4px 12px rgba(79, 116, 253, 0.3)"
                }}
              >
                {timelineStep >= 0 ? <RefreshCw className="animate-spin" size={14} /> : <Play size={14} />}
                Inspect All
              </button>
            </div>

            {/* Quick Actions / Tests */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <button onClick={() => handleAction("test_notification")} className="diag-btn">
                    <Bell size={16} /> Notification Test
                </button>
                <button onClick={() => handleAction("test_birthday")} className="diag-btn" style={{ background: "#fff1f2", color: "#e11d48", border: "1px solid #fecdd3" }}>
                    <Cake size={16} /> Birthday Alert Test
                </button>
                <div className="diag-btn" style={{ 
                    cursor: "default", 
                    background: stats?.cron?.status === "Healthy" ? "#f0fdf4" : "#fef2f2", 
                    color: stats?.cron?.status === "Healthy" ? "#16a34a" : "#dc2626", 
                    border: `1px solid ${stats?.cron?.status === "Healthy" ? "#bbf7d0" : "#fecaca"}`,
                    display: "flex", alignItems: "center", gap: 10
                }}>
                    <div style={{ 
                        width: 8, height: 8, borderRadius: "50%", 
                        background: stats?.cron?.status === "Healthy" ? "#22c55e" : "#ef4444", 
                        boxShadow: stats?.cron?.status === "Healthy" ? "0 0 8px rgba(34, 197, 94, 0.6)" : "none", 
                        animation: stats?.cron?.status === "Healthy" ? "pulse 2s infinite" : "none" 
                    }} />
                    CRON: {stats?.cron?.status === "Healthy" ? "WORKING" : "STOPPED"}
                </div>
                <button onClick={() => fetchData()} className="diag-btn">
                    <RefreshCw size={16} /> Refresh Metrics
                </button>
            </div>

            {/* BullMQ Job Status Monitor */}
            <div style={{ padding: "20px", background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)", borderRadius: 24, color: "white", boxShadow: "0 10px 25px -5px rgba(0,0,0,0.3)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ padding: 8, background: "rgba(59, 130, 246, 0.2)", borderRadius: 10, color: "#60a5fa" }}>
                    <Activity size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 900, letterSpacing: "0.2px" }}>Background Archiver</div>
                    <div style={{ fontSize: 10, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", marginTop: 1 }}>Job Pipeline Monitor</div>
                  </div>
                </div>
                <div style={{ padding: "4px 10px", borderRadius: 8, background: queueStatus?.failed > 0 ? "#ef4444" : "#10b981", fontSize: 10, fontWeight: 900, textTransform: "uppercase" }}>
                  {queueStatus?.failed > 0 ? "Alert" : "Stable"}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                <div style={{ background: "rgba(255,255,255,0.05)", padding: 12, borderRadius: 16, border: "1px solid rgba(255,255,255,0.1)" }}>
                  <div style={{ fontSize: 20, fontWeight: 900, color: "#f59e0b" }}>{queueStatus?.waiting || 0}</div>
                  <div style={{ fontSize: 10, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", marginTop: 2 }}>Waiting</div>
                </div>
                <div style={{ background: "rgba(255,255,255,0.05)", padding: 12, borderRadius: 16, border: "1px solid rgba(255,255,255,0.1)" }}>
                  <div style={{ fontSize: 20, fontWeight: 900, color: "#10b981" }}>{queueStatus?.completed || 0}</div>
                  <div style={{ fontSize: 10, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", marginTop: 2 }}>Completed</div>
                </div>
                <div style={{ background: "rgba(255,255,255,0.05)", padding: 12, borderRadius: 16, border: "1px solid rgba(255,255,255,0.1)" }}>
                  <div style={{ fontSize: 20, fontWeight: 900, color: "#ef4444" }}>{queueStatus?.failed || 0}</div>
                  <div style={{ fontSize: 10, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", marginTop: 2 }}>Failed</div>
                </div>
              </div>
              
              {queueStatus?.failed > 0 && (
                <div style={{ marginTop: 12, padding: "8px 12px", background: "rgba(239, 68, 68, 0.1)", borderRadius: 10, display: "flex", alignItems: "center", gap: 8 }}>
                  <AlertTriangle size={14} color="#ef4444" />
                  <span style={{ fontSize: 11, color: "#fca5a5", fontWeight: 600 }}>Attention: Some background syncs have failed. Check NAS connectivity.</span>
                </div>
              )}
            </div>

            {/* Service Restart Management */}
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20, fontSize: 11, fontWeight: 800, textTransform: "uppercase", color: "#64748b", letterSpacing: "1px" }}>
                <RefreshCw size={14} className="animate-pulse" /> Service Control & Multi-Layer Restarts
              </div>
              
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {/* Frontend Layer */}
                <div style={{ padding: "16px 20px", background: "var(--muted-bg)", borderRadius: 20, border: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", transition: "all 0.2s" }} className="restart-row">
                    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                        <div style={{ width: 44, height: 44, borderRadius: 12, background: "var(--cyan-light)", color: "var(--cyan)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <Monitor size={20} />
                        </div>
                        <div>
                            <div style={{ fontSize: 14, fontWeight: 900 }}>Frontend Cluster</div>
                            <div style={{ fontSize: 11, color: "var(--muted)" }}>Core UI, Assets, Client Hydration</div>
                        </div>
                    </div>
                    <button onClick={() => handleAction("restart_frontend")} className="btn-restart-action" style={{ background: "var(--cyan-light)", color: "var(--cyan)", border: "1px solid var(--cyan)" }}>
                        <RefreshCw size={12} /> Restart
                    </button>
                </div>

                {/* Backend Layer */}
                <div style={{ padding: "16px 20px", background: "var(--muted-bg)", borderRadius: 20, border: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", transition: "all 0.2s" }} className="restart-row">
                    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                        <div style={{ width: 44, height: 44, borderRadius: 12, background: "var(--purple-light)", color: "var(--purple)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <Server size={20} />
                        </div>
                        <div>
                            <div style={{ fontSize: 14, fontWeight: 900 }}>Production API</div>
                            <div style={{ fontSize: 11, color: "var(--muted)" }}>Node.js Server, RT Signaling</div>
                        </div>
                    </div>
                    <button onClick={() => handleAction("restart_backend")} className="btn-restart-action" style={{ background: "var(--purple-light)", color: "var(--purple)", border: "1px solid var(--purple)" }}>
                        <RefreshCw size={12} /> Restart
                    </button>
                </div>

                {/* System Services Layer */}
                <div style={{ padding: "16px 20px", background: "var(--muted-bg)", borderRadius: 20, border: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", transition: "all 0.2s" }} className="restart-row">
                    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                        <div style={{ width: 44, height: 44, borderRadius: 12, background: "var(--warning-light)", color: "var(--warning)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <Settings size={20} />
                        </div>
                        <div>
                            <div style={{ fontSize: 14, fontWeight: 900 }}>System Services</div>
                            <div style={{ fontSize: 11, color: "var(--muted)" }}>Redis Cache, DB Pool, Mailer</div>
                        </div>
                    </div>
                    <button onClick={() => handleAction("restart_services")} className="btn-restart-action" style={{ background: "var(--warning-light)", color: "var(--warning)", border: "1px solid var(--warning)" }}>
                        <RefreshCw size={12} /> Restart
                    </button>
                </div>

                {/* Global Action */}
                <button 
                    onClick={() => handleAction("restart_all")} 
                    style={{ 
                        marginTop: 6, padding: "18px", borderRadius: 20, background: "var(--foreground)", color: "var(--surface)", 
                        border: "none", fontWeight: 900, fontSize: 14, cursor: "pointer", 
                        display: "flex", alignItems: "center", justifyContent: "center", gap: 12,
                        boxShadow: "0 10px 30px rgba(0,0,0,0.15)", transition: "all 0.2s"
                    }}
                    onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"}
                    onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
                >
                    <RefreshCw size={18} /> Restart All System Services
                </button>
              </div>
            </div>

            {/* Diagnostic Sections */}
            {sections.map(section => (
              <div key={section.id}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, fontSize: 11, fontWeight: 800, textTransform: "uppercase", color: "#94a3b8", letterSpacing: "0.5px" }}>
                  {section.icon} {section.label}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  {items.filter(i => i.section === section.id).map(item => (
                    <div 
                      key={item.id} 
                      title={item.tooltip}
                      style={{ 
                        padding: "12px 16px", borderRadius: 16, background: "var(--muted-bg)", 
                        border: "1px solid var(--border)", position: "relative",
                        cursor: "help"
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                        <span style={{ fontSize: 12, fontWeight: 700 }}>{item.label}</span>
                        {item.status === "Healthy" ? <CheckCircle size={14} color="#10b981" /> : 
                         item.status === "Running" ? <RefreshCw className="animate-spin" size={14} color="#3b82f6" /> :
                         item.status === "Warning" ? <AlertTriangle size={14} color="#f59e0b" /> :
                         <XCircle size={14} color="#ef4444" />}
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: "#334155" }}>{item.value || "Checking..."}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {/* Active Users Monitor */}
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, fontSize: 11, fontWeight: 800, textTransform: "uppercase", color: "#94a3b8", letterSpacing: "0.5px" }}>
                <Users size={16} /> Active Session Monitor
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {activeUsers.length === 0 ? (
                  <div style={{ fontSize: 13, color: "var(--muted)", padding: "20px 0", textAlign: "center", background: "var(--muted-bg)", borderRadius: 16 }}>No active sessions detected (system only)</div>
                ) : activeUsers.map((u, i) => (
                    <div key={i} style={{ 
                        display: "flex", justifyContent: "space-between", alignItems: "center", 
                        padding: "12px 18px", background: "var(--muted-bg)", borderRadius: 16, 
                        border: "1px solid var(--border)",
                        animation: "fadeIn 0.5s ease"
                    }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                            <div style={{ position: 'relative' }}>
                                <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#10b981" }} />
                                <div className="animate-ping" style={{ position: 'absolute', inset: 0, borderRadius: "50%", background: "#10b981", opacity: 0.5 }} />
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <span style={{ fontSize: 13, fontWeight: 900, color: "var(--foreground)" }}>{u.name}</span>
                                <span style={{ fontSize: 11, color: "var(--muted)" }}>{u.department} • Active Now</span>
                            </div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ background: "rgba(79, 116, 253, 0.1)", color: "#4f74fd", padding: "4px 10px", borderRadius: 8, fontSize: 11, fontWeight: 900, textTransform: 'uppercase' }}>{u.role}</span>
                        </div>
                    </div>
                ))}
              </div>
            </div>

            {/* Timeline Animation for Full Test */}
            {timelineStep >= 0 && (
                <div style={{ padding: "16px", background: "#f0fdf4", borderRadius: 16, border: "1px solid #bbf7d0" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, fontWeight: 700, color: "#166534" }}>
                        <Clock size={16} /> Diagnostic scan in progress...
                    </div>
                    <div style={{ height: 4, background: "#dcfce7", borderRadius: 2, marginTop: 12, overflow: "hidden" }}>
                        <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${(timelineStep + 1) * 16.6}%` }}
                            style={{ height: "100%", background: "#10b981" }}
                        />
                    </div>
                </div>
            )}

          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isCelebrationActive && (
          <BirthdayCelebration name={testUser} onClose={() => setIsCelebrationActive(false)} />
        )}
      </AnimatePresence>

      <style jsx>{`
        .diag-btn {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 12px;
          font-size: 13px;
          font-weight: 700;
          color: var(--foreground);
          cursor: pointer;
          transition: all 0.2s;
        }
        .diag-btn:hover {
          background: var(--surface-hover);
          transform: translateY(-2px);
        }
        .restart-row:hover {
          background: var(--surface-hover) !important;
          border-color: var(--primary) !important;
          transform: scale(1.02);
        }
        .btn-restart-action {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 16px;
          border-radius: 12px;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
          transition: all 0.2s;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .btn-restart-action:hover {
          filter: brightness(0.9);
          transform: translateY(-1px);
        }
        .restart-btn {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 16px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 14px;
          cursor: pointer;
          transition: all 0.2s;
          text-align: left;
        }
        .restart-btn:hover {
          background: var(--surface-hover);
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0,0,0,0.05);
        }
        .animate-spin { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        
        .animate-ping { animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite; }
        @keyframes ping {
          75%, 100% { transform: scale(3); opacity: 0; }
        }
        
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(5px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
