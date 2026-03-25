"use client";

export const dynamic = 'force-dynamic';

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { 
  Activity, Database, Server, RefreshCw, Zap, 
  Users, CheckCircle, XCircle, Clock, Shield,
  HardDrive, Cpu, Network, Layout
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface DiagnosticStats {
  database: { status: string; latency: string; connections: string };
  redis: { status: string; latency: string };
  server: { cpu: string; memory: string; uptime: string };
}

interface RedisKey {
  key: string;
  type: string;
}

export default function DiagnosticsPage() {
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState<'HEALTH' | 'REDIS' | 'USERS'>('HEALTH');
  const [stats, setStats] = useState<DiagnosticStats | null>(null);
  const [redisKeys, setRedisKeys] = useState<RedisKey[]>([]);
  const [pendingUsers, setPendingUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const isAdmin = session?.user?.role === "ADMIN";
  const router = useRouter();

  useEffect(() => {
    if (isAdmin) {
      router.replace("/admin/user-stats");
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      fetchAllData();
      const interval = setInterval(fetchStats, 10000);
      return () => clearInterval(interval);
    }
  }, [isAdmin]);

  const fetchAllData = async () => {
    setLoading(true);
    await Promise.all([fetchStats(), fetchRedis(), fetchPendingUsers()]);
    setLoading(false);
  };

  const fetchStats = async () => {
    try {
      const res = await fetch("/api/admin/diagnostics?type=health");
      if (res.ok) setStats(await res.json());
    } catch (e) { console.error(e); }
  };

  const fetchRedis = async () => {
    try {
      const res = await fetch("/api/admin/diagnostics?type=redis_keys");
      if (res.ok) setRedisKeys(await res.json());
    } catch (e) { console.error(e); }
  };

  const fetchPendingUsers = async () => {
    try {
      const res = await fetch("/api/admin/users");
      if (res.ok) setPendingUsers(await res.json());
    } catch (e) { console.error(e); }
  };

  const handleUserAction = async (userId: string, action: "APPROVED" | "DECLINED") => {
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action })
      });
      if (res.ok) fetchPendingUsers();
    } catch (e) { console.error(e); }
  };

  if (!isAdmin) {
    return (
      <div style={{ padding: 48, textAlign: "center" }}>
        <Shield size={64} style={{ opacity: 0.2, marginBottom: 20 }} />
        <h2>Access Denied</h2>
        <p>This deep diagnostics panel is restricted to the system administrator.</p>
      </div>
    );
  }

  return (
    <div style={{ padding: 32, flex: 1, display: "flex", flexDirection: "column", gap: 32, overflowY: "auto" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 900, margin: 0 }}>System Diagnostics</h1>
          <p style={{ color: "var(--muted)", marginTop: 4 }}>Real-time health monitoring and cache visualization</p>
        </div>
        <button 
          onClick={() => { setRefreshing(true); fetchAllData().then(() => setRefreshing(false)); }}
          style={{ 
            display: "flex", alignItems: "center", gap: 8, padding: "10px 20px", 
            background: "var(--surface)", border: "1px solid var(--border)", 
            borderRadius: 12, fontWeight: 700, cursor: "pointer" 
          }}
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          Refresh Pulse
        </button>
      </header>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 32, borderBottom: "1px solid var(--border)", paddingBottom: 0 }}>
        {['HEALTH', 'REDIS', 'USERS'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            style={{
              padding: "12px 4px", fontSize: 14, fontWeight: 800,
              background: "none", border: "none", cursor: "pointer",
              color: activeTab === tab ? "var(--primary)" : "var(--muted)",
              borderBottom: activeTab === tab ? "2px solid var(--primary)" : "none",
              marginBottom: -1
            }}
          >
            {tab === 'HEALTH' ? 'System Health' : tab === 'REDIS' ? 'Cache Intelligence' : 'User Approval'}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'HEALTH' && (
          <motion.div 
            key="health" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 24 }}
          >
            {/* Database Card */}
            <div style={{ padding: 24, background: "white", borderRadius: 24, boxShadow: "var(--shadow-sm)", border: "1px solid var(--border)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
                <div style={{ padding: 10, background: "#f0fdf4", color: "#10b981", borderRadius: 12 }}><Database size={20} /></div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Database (SQLite)</h3>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Status</span><span style={{ fontWeight: 800, color: "#10b981" }}>{stats?.database.status || 'Checking...'}</span></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Latency</span><span style={{ fontWeight: 800 }}>{stats?.database.latency || '0ms'}</span></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Connections</span><span style={{ fontWeight: 800, color: "var(--primary)" }}>{stats?.database.connections || 'Active'}</span></div>
              </div>
            </div>

            {/* Server Card */}
            <div style={{ padding: 24, background: "white", borderRadius: 24, boxShadow: "var(--shadow-sm)", border: "1px solid var(--border)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
                <div style={{ padding: 10, background: "#eff6ff", color: "#3b82f6", borderRadius: 12 }}><Cpu size={20} /></div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Compute Resources</h3>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>CPU Load</span><span style={{ fontWeight: 800 }}>{stats?.server.cpu || '0%'}</span></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Memory Usage</span><span style={{ fontWeight: 800 }}>{stats?.server.memory || '0GB'}</span></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>System Uptime</span><span style={{ fontWeight: 800 }}>{stats?.server.uptime || '0h'}</span></div>
              </div>
            </div>

            {/* Network/API Card */}
            <div style={{ padding: 24, background: "white", borderRadius: 24, boxShadow: "var(--shadow-sm)", border: "1px solid var(--border)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
                <div style={{ padding: 10, background: "#fef2f2", color: "#ef4444", borderRadius: 12 }}><Network size={20} /></div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Edge & API</h3>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>API Gateway</span><span style={{ fontWeight: 800, color: "#10b981" }}>Operational</span></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Avg Resp Time</span><span style={{ fontWeight: 800 }}>{stats?.redis.latency || "4ms"}</span></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>SSL Status</span><span style={{ fontWeight: 800, color: "#10b981" }}>Valid</span></div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'REDIS' && (
          <motion.div 
            key="redis" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }}
            style={{ flex: 1, position: "relative", minHeight: 400, background: "#0F172A", borderRadius: 32, padding: 40, color: "white", overflow: "hidden" }}
          >
            <div style={{ position: "absolute", inset: 0, opacity: 0.1, backgroundImage: "radial-gradient(#3b82f6 1px, transparent 1px)", backgroundSize: "20px 20px" }} />
            
            <div style={{ position: "relative", zIndex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 40 }}>
                <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, display: "flex", alignItems: "center", gap: 12 }}>
                  <Zap size={24} color="#3b82f6" /> Live Cache Graph
                </h3>
                <div style={{ fontSize: 13, color: "rgba(255,255,255,0.5)", fontWeight: 700 }}>{redisKeys.length} ACTIVE KEYS</div>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 20, justifyContent: "center" }}>
                {redisKeys.map((item, idx) => (
                  <motion.div
                    key={item.key}
                    initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: idx * 0.05 }}
                    style={{ 
                      padding: "16px 24px", background: "rgba(255,255,255,0.05)", 
                      border: "1px solid rgba(255,255,255,0.1)", borderRadius: 16,
                      display: "flex", flexDirection: "column", gap: 4, minWidth: 140,
                      backdropFilter: "blur(10px)"
                    }}
                  >
                    <div style={{ fontSize: 10, fontWeight: 900, color: "#3b82f6", textTransform: "uppercase" }}>{item.type}</div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{item.key}</div>
                  </motion.div>
                ))}
                {redisKeys.length === 0 && <p style={{ opacity: 0.5 }}>No active cache keys found.</p>}
              </div>

              {/* Graphical connections simulation */}
              <div style={{ marginTop: 60, display: "flex", justifyContent: "center" }}>
                 <div style={{ width: 120, height: 120, borderRadius: "50%", background: "rgba(59, 130, 246, 0.2)", border: "2px solid #3b82f6", display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
                    <Server size={32} color="#3b82f6" />
                    <motion.div 
                      animate={{ scale: [1, 2.5], opacity: [0.5, 0] }}
                      transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
                      style={{ position: "absolute", inset: -10, border: "2px solid #3b82f6", borderRadius: "50%" }}
                    />
                 </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'USERS' && (
          <motion.div 
            key="users" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {pendingUsers.length === 0 ? (
                <div style={{ padding: 60, textAlign: "center", color: "var(--muted)", background: "white", borderRadius: 24 }}>
                  <Users size={48} style={{ opacity: 0.2, marginBottom: 16 }} />
                  <p>No pending user registration requests.</p>
                </div>
              ) : (
                pendingUsers.map(user => (
                  <div key={user.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 32px", background: "white", borderRadius: 24, boxShadow: "var(--shadow-sm)", border: "1px solid var(--border)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                      <div style={{ width: 44, height: 44, borderRadius: "50%", background: "var(--primary-light)", color: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}>{user.name?.[0]}</div>
                      <div>
                        <div style={{ fontWeight: 800 }}>{user.name}</div>
                        <div style={{ fontSize: 12, color: "var(--muted)" }}>{user.department} • {user.employeeId}</div>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 12 }}>
                      <button onClick={() => handleUserAction(user.id, 'APPROVED')} style={{ padding: "8px 16px", borderRadius: 10, background: "#f0fdf4", color: "#10b981", border: "none", fontWeight: 700, cursor: "pointer" }}>Approve</button>
                      <button onClick={() => handleUserAction(user.id, 'DECLINED')} style={{ padding: "8px 16px", borderRadius: 10, background: "#fef2f2", color: "#ef4444", border: "none", fontWeight: 700, cursor: "pointer" }}>Decline</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <style jsx>{`
        .animate-spin { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
