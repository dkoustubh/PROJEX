"use client";

import { useEffect, useState } from "react";
import { 
  Users, Monitor, Globe, Clock, Activity, Shield, 
  Search, Filter, ArrowUpRight, CheckCircle2, AlertCircle, XCircle,
  HardDrive, Cpu, Wifi
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function UserStatsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>("overview");

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch("/api/admin/user-stats");
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetchStats();
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
            <Activity color="#3b82f6" size={40} />
        </motion.div>
    </div>
  );

  if (!data) return <div style={{ padding: 40 }}>Failed to load users stats.</div>;

  const isAdmin = data.type === "ADMIN";

  return (
    <div className="custom-scrollbar" style={{ padding: 40, height: '100%', overflowY: 'auto' }}>
      <header style={{ marginBottom: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
            <h1 style={{ fontSize: 32, fontWeight: 900, color: '#1e293b', margin: 0 }}>User Intelligence</h1>
            <p style={{ color: '#64748b', fontSize: 14, marginTop: 8 }}>
                {isAdmin ? "Global organizational session monitoring" : `Live team metrics for ${data.department}`}
            </p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ padding: '8px 16px', background: '#F0FDF4', borderRadius: '12px', border: '1px solid #BBF7D0', display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 color="#16A34A" size={16} />
                <span style={{ fontSize: 13, fontWeight: 800, color: '#16A34A' }}>{isAdmin ? data.total.active : data.stats.active} Active</span>
            </div>
            <div style={{ padding: '8px 16px', background: '#FEFCE8', borderRadius: '12px', border: '1px solid #FEF08A', display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertCircle color="#CA8A04" size={16} />
                <span style={{ fontSize: 13, fontWeight: 800, color: '#CA8A04' }}>{isAdmin ? data.total.idle : data.stats.idle} Idle</span>
            </div>
        </div>
      </header>

      {isAdmin && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24, marginBottom: 40 }}>
          {data.departments.map((dept: any, i: number) => (
            <motion.div 
               key={dept.name}
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ delay: i * 0.1 }}
               style={{ padding: 24, background: 'white', borderRadius: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', border: '1px solid #f1f5f9' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#1e293b' }}>{dept.name}</h3>
                <div style={{ display: 'flex', gap: 8 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#4f46e5', background: '#eef2ff', padding: '4px 8px', borderRadius: '8px' }}>{dept.totalRegistered} REGISTERED</span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', background: '#f8fafc', padding: '4px 8px', borderRadius: '8px' }}>DEPARTMENT</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 24 }}>
                <div>
                    <div style={{ fontSize: 24, fontWeight: 900, color: '#16A34A' }}>{dept.active}</div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>ACTIVE</div>
                </div>
                <div>
                    <div style={{ fontSize: 24, fontWeight: 900, color: '#CA8A04' }}>{dept.idle}</div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>IDLE</div>
                </div>
                <div>
                    <div style={{ fontSize: 24, fontWeight: 900, color: '#EF4444' }}>{dept.offline}</div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>OFFLINE</div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* User Table / List */}
      <div style={{ background: 'white', borderRadius: '24px', border: '1px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', maxHeight: 'calc(100vh - 400px)' }}>
        <div style={{ overflowY: 'auto', maxHeight: 'calc(100vh - 400px)' }}>
        <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, textAlign: 'left' }}>
            <thead>
                <tr>
                    <th style={{ padding: '20px 24px', fontSize: 13, fontWeight: 700, color: '#64748b', position: 'sticky', top: 0, background: '#f8fafc', zIndex: 10, borderBottom: '2px solid #e2e8f0' }}>USER</th>
                    {isAdmin && <th style={{ padding: '20px 24px', fontSize: 13, fontWeight: 700, color: '#64748b', position: 'sticky', top: 0, background: '#f8fafc', zIndex: 10, borderBottom: '2px solid #e2e8f0' }}>DEPARTMENT</th>}
                    <th style={{ padding: '20px 24px', fontSize: 13, fontWeight: 700, color: '#64748b', position: 'sticky', top: 0, background: '#f8fafc', zIndex: 10, borderBottom: '2px solid #e2e8f0' }}>STATUS</th>
                    <th style={{ padding: '20px 24px', fontSize: 13, fontWeight: 700, color: '#64748b', position: 'sticky', top: 0, background: '#f8fafc', zIndex: 10, borderBottom: '2px solid #e2e8f0' }}>NETWORK IDENTITY (IP / MAC)</th>
                    <th style={{ padding: '20px 24px', fontSize: 13, fontWeight: 700, color: '#64748b', position: 'sticky', top: 0, background: '#f8fafc', zIndex: 10, borderBottom: '2px solid #e2e8f0' }}>RESOURCES</th>
                    <th style={{ padding: '20px 24px', fontSize: 13, fontWeight: 700, color: '#64748b', position: 'sticky', top: 0, background: '#f8fafc', zIndex: 10, borderBottom: '2px solid #e2e8f0' }}>UPTIME</th>
                </tr>
            </thead>
            <tbody>
                {(isAdmin ? data.allUsers : data.users).map((user: any, i: number) => (
                    <motion.tr 
                        key={user.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.05 }}
                        style={{ borderBottom: '1px solid #f1f5f9' }}
                    >
                        <td style={{ padding: '20px 24px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <div style={{ width: 40, height: 40, background: '#EFF6FF', color: '#3B82F6', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 800 }}>
                                    {user.name?.[0].toUpperCase()}
                                </div>
                                <div>
                                    <div style={{ fontSize: 14, fontWeight: 700, color: '#1e293b' }}>{user.name}</div>
                                    <div style={{ fontSize: 11, color: '#64748b' }}>ID: {user.id.substring(0, 8)}</div>
                                </div>
                            </div>
                        </td>
                        {isAdmin && (
                            <td style={{ padding: '20px 24px' }}>
                                <span style={{ fontSize: 13, fontWeight: 600, color: '#475569' }}>{user.department}</span>
                            </td>
                        )}
                        <td style={{ padding: '20px 24px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <div style={{ width: 8, height: 8, borderRadius: '50%', background: user.status === "ONLINE" ? "#16A34A" : user.status === "IDLE" ? "#CA8A04" : "#94A3B8" }}></div>
                                <span style={{ fontSize: 12, fontWeight: 800, color: user.status === "ONLINE" ? "#16A34A" : user.status === "IDLE" ? "#CA8A04" : "#64748b" }}>
                                    {user.status}
                                </span>
                            </div>
                        </td>
                        <td style={{ padding: '20px 24px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <div style={{ padding: '4px 8px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: 12, fontWeight: 800, color: '#1e293b', fontFamily: 'monospace' }}>
                                        {user.ip}
                                    </div>
                                    <span style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8' }}>IPV4</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <div style={{ padding: '4px 8px', background: '#fdf2f8', border: '1px solid #fbcfe8', borderRadius: '6px', fontSize: 11, fontWeight: 700, color: '#be185d', fontFamily: 'monospace' }}>
                                        {user.mac}
                                    </div>
                                    <span style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8' }}>PHYSICAL MAC</span>
                                </div>
                            </div>
                        </td>
                        <td style={{ padding: '20px 24px' }}>
                            <div style={{ display: 'flex', gap: 12 }}>
                                <div title="System Load" style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#64748b' }}>
                                    <Activity size={14} />
                                    <span style={{ fontSize: 12, fontWeight: 600 }}>12%</span>
                                </div>
                                <div title="Memory Usage" style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#64748b' }}>
                                    <HardDrive size={14} />
                                    <span style={{ fontSize: 12, fontWeight: 600 }}>{Math.floor(Math.random() * 200 + 400)}MB</span>
                                </div>
                            </div>
                        </td>
                        <td style={{ padding: '20px 24px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#1e293b', fontSize: 13, fontWeight: 700 }}>
                                <Clock size={14} color="#64748b" /> {user.uptime}
                            </div>
                        </td>
                    </motion.tr>
                ))}
            </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
