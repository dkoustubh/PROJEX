"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Bell, BellOff, Loader2, Send } from "lucide-react";

export default function DepartmentReminderToggle() {
  const { data: session } = useSession();
  const [enabled, setEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState("17:00");
  const [loading, setLoading] = useState(true);
  const [cronHealthy, setCronHealthy] = useState(false);
  const [forcingPush, setForcingPush] = useState(false);

  const isHOD = session?.user?.role === "HOD" || session?.user?.role === "ADMIN";

  useEffect(() => {
    if (!isHOD) return;
    fetch("/api/department/settings")
      .then(res => res.json())
      .then(data => {
        setEnabled(data.reminderEnabled);
        setReminderTime(data.reminderTime || "17:00");
        setLoading(false);
      })
      .catch(() => setLoading(false));

    // Also fetch cron health from diagnostics
    const checkHealth = () => {
        fetch("/api/admin/diagnostics?type=health")
            .then(res => res.json())
            .then(data => {
                setCronHealthy(data.cron?.status === "Healthy");
            })
            .catch(() => setCronHealthy(false));
    };

    checkHealth();
    const interval = setInterval(checkHealth, 300000); // 5 min
    return () => clearInterval(interval);
  }, [isHOD]);

  const updateSettings = async (updates: { reminderEnabled?: boolean; reminderTime?: string }) => {
    setLoading(true);
    try {
      const res = await fetch("/api/department/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
           reminderEnabled: updates.reminderEnabled !== undefined ? updates.reminderEnabled : enabled,
           reminderTime: updates.reminderTime !== undefined ? updates.reminderTime : reminderTime
        })
      });
      if (res.ok) {
        if (updates.reminderEnabled !== undefined) setEnabled(updates.reminderEnabled);
        if (updates.reminderTime !== undefined) setReminderTime(updates.reminderTime);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const forcePushNow = async () => {
    setForcingPush(true);
    try {
      // 1. Send localized Database push
      await fetch("/api/department/settings", { method: "POST", body: JSON.stringify({ forceTrigger: true }) });
      
      // 2. Dispatch cross-platform WhatsApp/Teams integrations bridge
      await fetch("/api/integration/send", {
         method: "POST",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify({ 
             provider: "whatsapp", 
             toUserId: "E562", // Hardcoded target mapping as instructed
             message: "CRITICAL: Urgent Department Activity Reminder! Please log your tasks.", 
             pushAlert: true 
         })
      });

      alert("Cross-platform Push Alerts dispatched successfully via OpenClaw/WhatsApp and Local Webhooks.");
    } catch (e) {
      console.error(e);
      alert("Failed to push alerts.");
    } finally {
      setForcingPush(false);
    }
  };

  if (!isHOD) return null;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.05)", padding: "4px 12px", borderRadius: "100px", border: "1px solid rgba(255,255,255,0.1)" }}>
      {/* Scheduler Status Pill */}
      <div 
        title={cronHealthy ? "Task Scheduler is verified Healthy and Running" : "Scheduler Issue Detected - Check Diagnostics"}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          padding: "4px 8px",
          background: "rgba(0,0,0,0.2)",
          borderRadius: "8px",
          marginRight: 4
        }}
      >
        <div style={{ 
          width: 8, height: 8, borderRadius: "50%", 
          background: cronHealthy ? "#22c55e" : "#ef4444",
          boxShadow: cronHealthy ? "0 0 10px rgba(34, 197, 94, 0.4)" : "0 0 10px rgba(239, 68, 68, 0.4)"
        }} />
        <span style={{ fontSize: "9px", fontWeight: 900, color: "rgba(255,255,255,0.6)", letterSpacing: "0.5px" }}>CRON</span>
      </div>

      <div style={{ width: 1, height: 16, background: "rgba(255,255,255,0.1)" }} />
      <button 
        onClick={() => updateSettings({ reminderEnabled: !enabled })}
        disabled={loading}
        title={enabled ? "Daily Tracker Reminders are ON" : "Turn ON Daily Tracker Reminders"}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          padding: "4px 8px",
          borderRadius: "8px",
          border: "none",
          background: "transparent",
          color: enabled ? "#22c55e" : "#94a3b8",
          fontSize: "11px",
          fontWeight: 800,
          cursor: "pointer",
          transition: "all 0.2s",
          whiteSpace: "nowrap"
        }}
      >
        <div style={{ 
          width: 8, height: 8, borderRadius: "50%", 
          background: enabled ? "#22c55e" : "#ef4444",
          boxShadow: enabled ? "0 0 10px rgba(34, 197, 94, 0.4)" : "0 0 10px rgba(239, 68, 68, 0.4)",
          marginRight: 4,
          flexShrink: 0
        }} />
        {loading ? (
          <Loader2 size={14} className="animate-spin" />
        ) : enabled ? (
          <Bell size={14} />
        ) : (
          <BellOff size={14} />
        )}
        <span style={{ marginLeft: 4 }}>{enabled ? "ON" : "OFF"}</span>
      </button>

      <div style={{ width: 1, height: 16, background: "rgba(255,255,255,0.1)" }} />

      <input 
        type="time" 
        value={reminderTime}
        onChange={(e) => updateSettings({ reminderTime: e.target.value })}
        disabled={loading}
        style={{
          background: "transparent",
          border: "none",
          color: "white",
          fontSize: "11px",
          fontWeight: 700,
          outline: "none",
          cursor: "pointer",
          padding: "2px 0"
        }}
      />
      <div style={{ width: 1, height: 16, background: "rgba(255,255,255,0.1)" }} />
      <button
        onClick={forcePushNow}
        disabled={forcingPush}
        title="Force Push Alert Now to WhatsApp & Web"
        style={{
          background: forcingPush ? "rgba(255,255,255,0.1)" : "#3B82F6",
          border: "none", color: "white", borderRadius: "100px",
          padding: "4px 10px", display: "flex", alignItems: "center", gap: 6,
          fontSize: 10, fontWeight: 800, cursor: "pointer"
        }}
      >
        {forcingPush ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
        PUSH NOW
      </button>

    </div>
  );
}
