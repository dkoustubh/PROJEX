"use client";

import { useState, useEffect } from "react";
import { Activity, Play, Square, Check, X, ShieldAlert } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function CronStatus({ isAdmin, isHOD }: { isAdmin: boolean, isHOD: boolean }) {
  const [cronStatus, setCronStatus] = useState<"ACTIVE" | "INACTIVE">("INACTIVE");
  const [showPopup, setShowPopup] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Poll CRON status every 10s
    const fetchStatus = async () => {
      try {
        const res = await fetch("/api/admin/cron-toggle");
        if (res.ok) {
          const data = await res.json();
          setCronStatus(data.status);
        }
      } catch (e) {
        console.error("Cron status check failed", e);
      }
    };
    fetchStatus();
    const int = setInterval(fetchStatus, 10000);
    return () => clearInterval(int);
  }, []);

  const toggleCron = async (turnOn: boolean) => {
    if (!isAdmin && !isHOD) return;
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/cron-toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: turnOn ? "START" : "STOP", enableRedundancy: true, nasSync: true })
      });
      if (res.ok) {
        const data = await res.json();
        setCronStatus(data.status);
        setTimeout(() => setShowPopup(false), 1500);
      }
    } catch (e) {
      console.error("Failed to toggle cron", e);
    } finally {
      setIsLoading(false);
    }
  };

  const isGreen = cronStatus === "ACTIVE";

  return (
    <div style={{ position: "relative" }}>
      <button
        onClick={() => (isAdmin || isHOD) ? setShowPopup(!showPopup) : null}
        className="tooltip-wrap"
        style={{
          background: "rgba(255,255,255,0.1)",
          border: "none",
          borderRadius: "50%",
          width: 36,
          height: 36,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: (isAdmin || isHOD) ? "pointer" : "default",
          color: isGreen ? "#10B981" : "#EF4444",
          transition: "0.2s"
        }}
      >
        <Activity size={18} />
        <span className="tooltip-text">{isGreen ? "CRON Microservice Active" : "CRON Service Offline"}</span>
      </button>

      <AnimatePresence>
        {showPopup && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            style={{
              position: "absolute",
              top: "100%",
              right: 0,
              marginTop: 12,
              background: "#FFFFFF",
              border: "1px solid #E5E7EB",
              borderRadius: 16,
              boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
              width: 280,
              padding: 20,
              zIndex: 9999,
              color: "#0F172A"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <div style={{ padding: 8, background: isGreen ? "#D1FAE5" : "#FEE2E2", borderRadius: 8, color: isGreen ? "#10B981" : "#EF4444" }}>
                <Activity size={20} />
              </div>
              <div>
                <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>CRON Microservice</h4>
                <p style={{ margin: 0, fontSize: 11, color: "#64748B", fontWeight: 600 }}>
                  {isGreen ? "Running (NAS Sync Active)" : "Offline"}
                </p>
              </div>
            </div>

            <div style={{ background: "#F8FAFC", borderRadius: 12, padding: 12, marginBottom: 16, border: "1px dashed #CBD5E1" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700, marginBottom: 8, color: "#475569" }}>
                <span>Redundancy:</span> <span style={{ color: "#10B981" }}><Check size={12} /> Enabled</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700, color: "#475569" }}>
                <span>NAS Real-time Sync:</span> <span style={{ color: isGreen ? "#10B981" : "#EF4444" }}>{isGreen ? "Active" : "Paused"}</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, background: "#F1F5F9", padding: 4, borderRadius: 12 }}>
              <button
                onClick={() => toggleCron(false)}
                disabled={isLoading}
                style={{
                  flex: 1, padding: "8px 0", borderRadius: 8, border: "none",
                  background: !isGreen ? "#FFFFFF" : "transparent",
                  color: !isGreen ? "#EF4444" : "#64748B",
                  fontWeight: 800, fontSize: 12, cursor: "pointer",
                  boxShadow: !isGreen ? "0 2px 4px rgba(0,0,0,0.05)" : "none",
                  transition: "0.2s", display: "flex", justifyContent: "center", alignItems: "center", gap: 6
                }}
              >
                <Square size={14} /> OFF
              </button>
              
              <button
                onClick={() => toggleCron(true)}
                disabled={isLoading}
                style={{
                  flex: 1, padding: "8px 0", borderRadius: 8, border: "none",
                  background: isGreen ? "#FFFFFF" : "transparent",
                  color: isGreen ? "#10B981" : "#64748B",
                  fontWeight: 800, fontSize: 12, cursor: "pointer",
                  boxShadow: isGreen ? "0 2px 4px rgba(0,0,0,0.05)" : "none",
                  transition: "0.2s", display: "flex", justifyContent: "center", alignItems: "center", gap: 6
                }}
              >
                {isLoading ? "..." : <Play size={14} />} ON
              </button>
            </div>
            
            <p style={{ margin: "12px 0 0", fontSize: 10, color: "#94A3B8", textAlign: "center", fontStyle: "italic" }}>
              Changes reflect immediately on backend.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
