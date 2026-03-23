"use client";

import { useState, useEffect } from "react";
import { Server, Play, Square, Pause, RotateCcw, Activity, AlertTriangle, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const SERVICES = [
  { id: "cron", name: "CRON Scheduler Service" },
  { id: "notification", name: "Notification Service" },
  { id: "chat", name: "Chat Real-time DB" },
  { id: "calling", name: "WebRTC Calling Node" },
  { id: "attendance", name: "Attendance Log Service" },
  { id: "files", name: "NAS File Storage Wrapper" },
  { id: "analytics", name: "Analytics Aggregate Node" },
];

export default function MicroservicesControl({ isAdmin }: { isAdmin: boolean }) {
  const [showPopup, setShowPopup] = useState(false);
  const [statuses, setStatuses] = useState<Record<string, string>>({});
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [hardRestartStatus, setHardRestartStatus] = useState<"IDLE" | "RESTARTING" | "HEALTH_CHECK" | "FAILED" | "SUCCESS">("IDLE");
  const [failedServices, setFailedServices] = useState<string[]>([]);

  useEffect(() => {
    if (!isAdmin) return;
    fetchServices();
    const int = setInterval(fetchServices, 10000);
    return () => clearInterval(int);
  }, [isAdmin]);

  const fetchServices = async () => {
    try {
      const res = await fetch("/api/admin/microservices");
      if (res.ok) {
        const data = await res.json();
        setStatuses(data.statuses);
      }
    } catch (e) { console.error(e); }
  };

  const handleAction = async (serviceId: string, action: string) => {
    setLoadingAction(`${serviceId}-${action}`);
    try {
      const res = await fetch("/api/admin/microservices/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceId, action })
      });
      if (res.ok) {
        const data = await res.json();
        setStatuses(prev => ({ ...prev, [serviceId]: data.newStatus }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingAction(null);
    }
  };

  const performHardRestart = async () => {
    setHardRestartStatus("RESTARTING");
    try {
      // Simulate stopping backend
      await new Promise(r => setTimeout(r, 2000));
      
      setHardRestartStatus("HEALTH_CHECK");
      // Simulate health check taking time
      await new Promise(r => setTimeout(r, 2500));
      
      const res = await fetch("/api/admin/microservices/restart", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.failed.length === 0) {
           setHardRestartStatus("SUCCESS");
           setTimeout(() => setHardRestartStatus("IDLE"), 3000);
        } else {
           setHardRestartStatus("FAILED");
           setFailedServices(data.failed || ["Unknown System Panic"]);
        }
      } else {
        setHardRestartStatus("FAILED");
        setFailedServices(["Critical Connectivity Loss"]);
      }
      fetchServices();
    } catch (e) {
      setHardRestartStatus("FAILED");
      setFailedServices(["API Gateway Offline"]);
    }
  };

  if (!isAdmin) return null;

  return (
    <div style={{ position: "relative" }}>
      <button
        onClick={() => setShowPopup(!showPopup)}
        style={{
          background: showPopup ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.1)",
          border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: "6px 14px",
          display: "flex", alignItems: "center", gap: 8, cursor: "pointer",
          color: "white", fontSize: 13, fontWeight: 700, transition: "0.2s"
        }}
        onMouseEnter={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.2)"}
        onMouseLeave={(e) => !showPopup && (e.currentTarget.style.background = "rgba(255,255,255,0.1)")}
      >
        <Server size={16} /> System Control
      </button>

      <AnimatePresence>
        {showPopup && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            style={{
              position: "absolute", top: "100%", right: 0, marginTop: 12,
              background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: 16,
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)", width: 440,
              zIndex: 9999, color: "#0F172A", overflow: "hidden"
            }}
          >
            <div style={{ padding: "20px 24px", background: "#F8FAFC", borderBottom: "1px solid #E5E7EB" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}>
                  <Server size={18} color="#3B82F6" /> Enterprise Microservices
                </h3>
              </div>

              {/* CRITICAL RESTART BUTTON */}
              <button
                onClick={performHardRestart}
                disabled={hardRestartStatus !== "IDLE" && hardRestartStatus !== "FAILED" && hardRestartStatus !== "SUCCESS"}
                style={{
                  width: "100%", padding: "12px", borderRadius: 12, border: "none",
                  background: hardRestartStatus === "FAILED" ? "#FEE2E2" : "linear-gradient(135deg, #EF4444, #B91C1C)",
                  color: hardRestartStatus === "FAILED" ? "#991B1B" : "white",
                  fontWeight: 800, fontSize: 14, cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
                  boxShadow: "0 4px 6px -1px rgba(239,68,68,0.3)"
                }}
              >
                {hardRestartStatus === "IDLE" && <><RotateCcw size={18} /> Restart Project (Safe State)</>}
                {hardRestartStatus === "RESTARTING" && <><RotateCcw size={18} className="spin" /> Sending Kill Signals...</>}
                {hardRestartStatus === "HEALTH_CHECK" && <><Activity size={18} className="pulse" /> Running Diagnostics...</>}
                {hardRestartStatus === "SUCCESS" && <><CheckCircle2 size={18} /> System Restored Online</>}
                {hardRestartStatus === "FAILED" && <><AlertTriangle size={18} /> Restart Failed. Retry?</>}
              </button>

              {/* FAILURE DETECTION CARD */}
              <AnimatePresence>
                {hardRestartStatus === "FAILED" && failedServices.length > 0 && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} style={{ marginTop: 12 }}>
                    <div style={{ background: "#7F1D1D", color: "white", padding: 16, borderRadius: 12 }}>
                      <h4 style={{ margin: "0 0 8px", fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}><AlertTriangle size={14} /> Service Casualties Detected</h4>
                      <ul style={{ margin: 0, paddingLeft: 20, fontSize: 12, opacity: 0.9 }}>
                        {failedServices.map(fs => <li key={fs} style={{ marginBottom: 4 }}>{fs} - Degraded</li>)}
                      </ul>
                      <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                        <button onClick={() => performHardRestart()} style={{ flex: 1, background: "rgba(255,255,255,0.2)", border: "none", color: "white", padding: 6, borderRadius: 6, cursor: "pointer", fontSize: 11, fontWeight: 600 }}>Retry System Boot</button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

            </div>

            <div style={{ maxHeight: 380, overflowY: "auto", padding: "16px 24px" }} className="custom-scrollbar">
              {SERVICES.map(svc => {
                const status = statuses[svc.id] || "RUNNING";
                const isRunning = status === "RUNNING";
                const isPaused = status === "PAUSED";
                
                return (
                  <div key={svc.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid #F1F5F9" }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A", marginBottom: 4 }}>{svc.name}</div>
                      <div style={{ fontSize: 11, fontWeight: 600, color: isRunning ? "#10B981" : isPaused ? "#F59E0B" : "#EF4444", display: "flex", alignItems: "center", gap: 4 }}>
                        <span style={{ width: 8, height: 8, borderRadius: "50%", background: isRunning ? "#10B981" : isPaused ? "#F59E0B" : "#EF4444" }} />
                        {status}
                      </div>
                    </div>
                    
                    <div style={{ display: "flex", gap: 6 }}>
                      <button 
                        disabled={loadingAction === `${svc.id}-start` || isRunning}
                        onClick={() => handleAction(svc.id, "start")}
                        title="Start Service"
                        style={{ width: 28, height: 28, borderRadius: 6, border: "1px solid #E2E8F0", background: "white", display: "flex", alignItems: "center", justifyContent: "center", cursor: isRunning ? "not-allowed" : "pointer", color: isRunning ? "#CBD5E1" : "#10B981" }}
                      >
                        <Play size={14} />
                      </button>
                      <button 
                        disabled={loadingAction === `${svc.id}-pause` || !isRunning}
                        onClick={() => handleAction(svc.id, "pause")}
                        title="Pause Service"
                        style={{ width: 28, height: 28, borderRadius: 6, border: "1px solid #E2E8F0", background: "white", display: "flex", alignItems: "center", justifyContent: "center", cursor: !isRunning ? "not-allowed" : "pointer", color: !isRunning ? "#CBD5E1" : "#F59E0B" }}
                      >
                        <Pause size={14} />
                      </button>
                      <button 
                        disabled={loadingAction === `${svc.id}-stop` || status === "STOPPED"}
                        onClick={() => handleAction(svc.id, "stop")}
                        title="Kill Service"
                        style={{ width: 28, height: 28, borderRadius: 6, border: "1px solid #E2E8F0", background: "white", display: "flex", alignItems: "center", justifyContent: "center", cursor: status === "STOPPED" ? "not-allowed" : "pointer", color: status === "STOPPED" ? "#CBD5E1" : "#EF4444" }}
                      >
                        <Square size={14} />
                      </button>
                      <button 
                         onClick={() => handleAction(svc.id, "restart")}
                         title="Restart"
                         style={{ width: 28, height: 28, borderRadius: 6, border: "1px solid #E2E8F0", background: "white", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#3B82F6" }}
                      >
                        <RotateCcw size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            
            <style jsx>{`
              @keyframes spin { 100% { transform: rotate(360deg); } }
              .spin { animation: spin 1s linear infinite; }
              @keyframes pulse { 0% { opacity: 0.5; } 50% { opacity: 1; } 100% { opacity: 0.5; } }
              .pulse { animation: pulse 1.5s ease infinite; }
            `}</style>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
