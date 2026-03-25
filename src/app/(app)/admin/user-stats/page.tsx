"use client";

export const dynamic = 'force-dynamic';

import { useEffect, useState, useMemo, useRef } from "react";
import { 
  Users, Monitor, Globe, Clock, Activity, Shield, 
  Search, Filter, ArrowUpRight, CheckCircle2, AlertCircle, XCircle,
  HardDrive, Cpu, Wifi, ChevronDown, ChevronRight, Mail, 
  Info, BarChart3, LayoutGrid, ListTree, UserCheck, UserPlus, Send,
  Crown, Navigation, Layers, TrendingUp, Zap
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";

const DEPT_COLORS: Record<string, string> = {
  "IT": "#3B82F6",
  "HR & ADMIN": "#EC4899",
  "PROJECTS": "#10B981",
  "FINANCE": "#F59E0B",
  "DESIGN - MECHANICAL": "#8B5CF6",
  "DESIGN - ELECTRICAL": "#6366F1",
  "PRODUCTION PLANNING": "#06B6D4",
  "PURCHASE": "#F97316",
  "STORES": "#64748B",
  "QUALITY CONTROL": "#EF4444",
  "MANUFACTURING": "#14B8A6",
};

const getDeptColor = (dept: string) => DEPT_COLORS[dept.toUpperCase()] || "#94A3B8";

export default function UserStatsPage() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [expandedDept, setExpandedDept] = useState<string | null>(null);

  const tableRef = useRef<HTMLDivElement>(null);
  const treeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch("/api/admin/user-stats");
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const filteredUsers = useMemo(() => {
    if (!data?.allUsers) return [];
    return data.allUsers.filter((u: any) => {
      const matchSearch = u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          u.employeeId.toLowerCase().includes(searchQuery.toLowerCase());
      const matchStatus = statusFilter === "ALL" || u.status === statusFilter;
      const matchDept = deptFilter === "ALL" || u.department === deptFilter;
      return matchSearch && matchStatus && matchDept;
    });
  }, [data, searchQuery, statusFilter, deptFilter]);

  const scrollTo = (ref: React.RefObject<any>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth' });
  };

  if (loading) return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
        <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ repeat: Infinity, duration: 2, repeatType: "reverse" }}
        >
            <Activity color="#3b82f6" size={48} strokeWidth={3} />
        </motion.div>
    </div>
  );

  if (!data) return <div style={{ padding: 40 }}>Failed to load organizational intelligence.</div>;

  const isAdmin = data.type === "ADMIN";

  return (
    <div className="custom-scrollbar" style={{ padding: '32px 40px', height: '100%', overflowY: 'auto', background: '#fcfdfe' }}>
      
      {/* Premium Header & Quick Navigation */}
      <header style={{ marginBottom: 40 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
                <motion.div 
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}
                >
                    <div style={{ padding: 10, background: 'linear-gradient(135deg, #3b82f6, #2563eb)', color: 'white', borderRadius: 14, boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)' }}>
                        <Shield size={24} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: 36, fontWeight: 900, color: '#0f172a', margin: 0, letterSpacing: '-0.03em' }}>User Intelligence</h1>
                        <p style={{ color: '#64748b', fontSize: 14, fontWeight: 500, margin: 0 }}>
                            {isAdmin ? "Global Enterprise Status • Real-time Monitoring" : `Live metrics for ${data.department}`}
                        </p>
                    </div>
                </motion.div>
            </div>
            
            <div style={{ display: 'flex', gap: 12 }}>
                <button onClick={() => scrollTo(treeRef)} className="nav-btn">
                    <ListTree size={16} /> Department View
                </button>
                <button onClick={() => scrollTo(tableRef)} className="nav-btn">
                    <LayoutGrid size={16} /> Personnel Table
                </button>
                <div style={{ width: 1, height: 40, background: '#e2e8f0', margin: '0 12px' }} />
                <button 
                  onClick={() => router.push('/admin/projects')}
                  className="btn-primary-3d"
                >
                    <Zap size={18} fill="currentColor" />
                    PROJECTS MODULE
                </button>
            </div>
        </div>
      </header>

      {/* 3D Dynamic Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 24, marginBottom: 48 }}>
          <StatCard3D 
            title="Active Force" 
            value={data.total?.active || 0} 
            total={data.total?.total || 1}
            color="#3b82f6" 
            icon={<Monitor size={20} />} 
            subtitle="Live Production Sessions"
          />
          <StatCard3D 
            title="Onboarded" 
            value={data.total?.onboarded || 0} 
            total={data.total?.total || 1}
            color="#10b981" 
            icon={<UserCheck size={20} />} 
            subtitle="Verified Personnel"
          />
          <StatCard3D 
            title="Idle Mode" 
            value={data.total?.idle || 0} 
            total={data.total?.active || 1}
            color="#f59e0b" 
            icon={<Activity size={20} />} 
            subtitle="System Latency Threshold"
          />
          <StatCard3D 
            title="Total Reach" 
            value={data.total?.total || 0} 
            color="#6366F1" 
            icon={<Globe size={20} />} 
            subtitle={isAdmin ? "Across 25 Departments" : "Department Coverage"}
          />
      </div>

      {/* Organizational Structure - Tree View */}
      {(isAdmin || data.type === "HOD") && (
        <section ref={treeRef} style={{ marginBottom: 64, scrollMarginTop: 32 }}>
           <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
             <div style={{ width: 4, height: 24, background: '#3b82f6', borderRadius: 2 }} />
             <h2 style={{ fontSize: 20, fontWeight: 800, color: '#1e293b', margin: 0 }}>
               {isAdmin ? "Department Node Structure" : "Department Node Overview"}
             </h2>
           </div>
           
           <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 32 }}>
             {(data.departments || []).map((dept: any, i: number) => (
                <DepartmentCard 
                  key={dept.name || i} 
                  dept={dept} 
                  isExpanded={expandedDept === dept.name || data.type === "HOD"}
                  onToggle={() => setExpandedDept(expandedDept === dept.name ? null : dept.name)}
                />
             ))}
           </div>
        </section>
      )}

      {/* Master Personnel Control Table */}
      <section ref={tableRef} style={{ scrollMarginTop: 32 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 4, height: 24, background: '#6366F1', borderRadius: 2 }} />
                <h2 style={{ fontSize: 20, fontWeight: 800, color: '#1e293b', margin: 0 }}>Personnel Intelligence Matrix</h2>
            </div>
            
            <div style={{ display: 'flex', gap: 16 }}>
                <div style={{ position: 'relative' }}>
                    <Search size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input 
                        type="text" 
                        placeholder="Search employee or ID..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="table-input"
                        style={{ width: 280 }}
                    />
                </div>
                <div style={{ display: 'flex', background: 'white', border: '1px solid #e2e8f0', borderRadius: 14, padding: 2 }}>
                    <select 
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="table-select"
                    >
                        <option value="ALL">All Events</option>
                        <option value="ONBOARDED">Onboarded</option>
                        <option value="INVITE_SENT">Invite Sent</option>
                        <option value="NOT_ONBOARDED">Pending Action</option>
                    </select>
                    <select 
                        value={deptFilter}
                        onChange={(e) => setDeptFilter(e.target.value)}
                        className="table-select"
                        style={{ borderLeft: '1px solid #f1f5f9', color: deptFilter === "ALL" ? "#64748b" : getDeptColor(deptFilter) }}
                    >
                        <option value="ALL" style={{ color: '#64748b' }}>Cross-Department</option>
                        {data.departments.map((d: any) => (
                            <option key={d.name} value={d.name} style={{ color: getDeptColor(d.name), fontWeight: 700 }}>
                                {d.name}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
        </div>

        <div style={{ background: 'white', borderRadius: 28, border: '1px solid #eef2f6', overflow: 'hidden', boxShadow: '0 10px 40px rgba(15, 23, 42, 0.04)' }}>
            <div className="custom-scrollbar" style={{ overflowY: 'auto', maxHeight: '700px' }}>
                <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, textAlign: 'left' }}>
                    <thead>
                        <tr>
                            <th className="table-th" style={{ width: 100 }}>ACCESS</th>
                            <th className="table-th">IDENTITY</th>
                            <th className="table-th">NODE / DEPT</th>
                            <th className="table-th">NETWORK SIGNATURE</th>
                            <th className="table-th">SESSION</th>
                            <th className="table-th" style={{ textAlign: 'center' }}>CONTROL</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredUsers.map((user: any, i: number) => (
                            <tr key={user.employeeId} className="table-row">
                                <td style={{ padding: '20px 24px' }}>
                                    <StatusPill status={user.status} />
                                </td>
                                <td style={{ padding: '20px 24px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                                        <div style={{ position: 'relative' }}>
                                            <Avatar name={user.name} dept={user.department} />
                                            {user.isHOD && (
                                                <div style={{ position: 'absolute', top: -8, right: -8, background: '#F59E0B', color: 'white', borderRadius: '50%', width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                                                    <Crown size={10} fill="currentColor" />
                                                </div>
                                            )}
                                        </div>
                                        <div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                                <span style={{ fontWeight: 800, color: '#0f172a', fontSize: 15 }}>{user.name}</span>
                                            </div>
                                            <div style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', letterSpacing: '0.02em', marginTop: 2 }}>{user.employeeId.toUpperCase()}</div>
                                        </div>
                                    </div>
                                </td>
                                <td style={{ padding: '20px 24px' }}>
                                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 12px', borderRadius: 10, background: `${getDeptColor(user.department)}10`, border: `1px solid ${getDeptColor(user.department)}25` }}>
                                        <div style={{ width: 6, height: 6, borderRadius: '50%', background: getDeptColor(user.department) }} />
                                        <span style={{ fontSize: 12, fontWeight: 800, color: getDeptColor(user.department) }}>{user.department}</span>
                                    </div>
                                </td>
                                <td style={{ padding: '20px 24px' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: '#475569' }}>
                                            <span style={{ fontSize: 10, color: '#94a3b8' }}>IP</span> {user.ip}
                                        </div>
                                        <div style={{ fontSize: 10, fontWeight: 600, color: '#94a3b8', fontFamily: 'monospace' }}>{user.mac}</div>
                                    </div>
                                </td>
                                <td style={{ padding: '20px 24px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: user.activeStatus === "ONLINE" ? "#10b981" : "#94a3b8", boxShadow: user.activeStatus === "ONLINE" ? "0 0 8px rgba(16, 185, 129, 0.4)" : "none" }}></div>
                                        <span style={{ fontSize: 13, fontWeight: 800, color: user.activeStatus === "ONLINE" ? "#10b981" : "#64748b" }}>{user.uptime} Pulse</span>
                                    </div>
                                </td>
                                <td style={{ padding: '20px 24px', textAlign: 'center' }}>
                                    <button 
                                      onClick={() => router.push(`/admin/communication/custom-invite?name=${encodeURIComponent(user.name)}`)}
                                      className="control-btn"
                                      title="Send Secure Invite"
                                    >
                                        <Send size={16} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
      </section>

      <style jsx>{`
        .nav-btn {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 10px 16px;
            background: white;
            color: #475569;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            font-size: 13px;
            font-weight: 700;
            cursor: pointer;
            transition: all 0.2s;
            box-shadow: 0 2px 4px rgba(0,0,0,0.02);
        }
        .nav-btn:hover {
            background: #f8fafc;
            border-color: #cbd5e1;
            transform: translateY(-1px);
        }
        .btn-primary-3d {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 24px;
            background: linear-gradient(135deg, #0f172a, #1e293b);
            color: white;
            border-radius: 14px;
            font-size: 14px;
            font-weight: 900;
            border: none;
            cursor: pointer;
            transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
            box-shadow: 0 4px 12px rgba(15, 23, 42, 0.2), inset 0 1px 1px rgba(255,255,255,0.1);
        }
        .btn-primary-3d:hover {
            transform: translateY(-2px) scale(1.02);
            box-shadow: 0 8px 24px rgba(15, 23, 42, 0.3);
        }
        .table-input {
            padding: 12px 14px 12px 42px;
            border-radius: 14px;
            border: 1px solid #e2e8f0;
            font-size: 14px;
            font-weight: 600;
            background: white;
            outline: none;
            transition: all 0.2s;
        }
        .table-input:focus {
            border-color: #3b82f6;
            box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.1);
        }
        .table-select {
            padding: 10px 16px;
            border: none;
            background: transparent;
            font-size: 13px;
            font-weight: 800;
            cursor: pointer;
            outline: none;
            appearance: none;
        }
        .table-th {
            padding: 20px 24px;
            background: #f8fafc;
            font-size: 11px;
            font-weight: 900;
            color: #94a3b8;
            text-transform: uppercase;
            letter-spacing: 0.1em;
            border-bottom: 2px solid #f1f5f9;
            position: sticky;
            top: 0;
            z-index: 10;
        }
        .table-row {
            transition: background 0.2s;
            border-bottom: 1px solid #f8fafc;
        }
        .table-row:hover {
            background: #fcfdfe;
        }
        .control-btn {
            width: 38px;
            height: 38px;
            border-radius: 12px;
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            color: #475569;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.2s;
        }
        .control-btn:hover {
            background: #3b82f6;
            color: white;
            border-color: #3b82f6;
            transform: scale(1.05);
            box-shadow: 0 4px 12px rgba(59, 130, 246, 0.2);
        }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
      `}</style>
    </div>
  );
}

function StatCard3D({ title, value, total, color, icon, subtitle }: any) {
    return (
        <motion.div 
            whileHover={{ y: -10, scale: 1.02 }}
            style={{ 
                background: 'rgba(255, 255, 255, 0.7)', 
                backdropFilter: 'blur(10px)',
                padding: 32, 
                borderRadius: 36, 
                border: '1px solid rgba(255, 255, 255, 0.5)',
                boxShadow: '0 4px 24px rgba(0,0,0,0.02), 0 30px 60px -12px rgba(0,0,0,0.04)',
                position: 'relative',
                overflow: 'hidden',
                cursor: 'default',
                transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
        >
            <div style={{ position: 'absolute', top: -30, right: -30, width: 140, height: 140, background: `${color}08`, borderRadius: '50%', filter: 'blur(40px)' }} />
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
                <div style={{ padding: 14, background: `linear-gradient(135deg, ${color}15, ${color}05)`, color: color, borderRadius: 18, border: `1px solid ${color}10` }}>
                    {icon}
                </div>
                {total && (
                    <div style={{ fontSize: 13, fontWeight: 900, color: color, background: `${color}10`, padding: '6px 14px', borderRadius: 10, letterSpacing: '0.02em' }}>
                        {Math.round((value/total)*100)}%
                    </div>
                )}
            </div>
            
            <h3 style={{ margin: 0, fontSize: 13, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{title}</h3>
            <div style={{ fontSize: 44, fontWeight: 950, color: '#0f172a', margin: '6px 0 10px', letterSpacing: '-0.04em', display: 'flex', alignItems: 'baseline' }}>
                {value}
                {total && <span style={{ fontSize: 18, color: '#94a3b8', fontWeight: 700, marginLeft: 4 }}>/ {total}</span>}
            </div>
            <p style={{ margin: 0, fontSize: 13, color: '#64748b', fontWeight: 600, opacity: 0.8 }}>{subtitle}</p>
            
            <div style={{ marginTop: 28, height: 6, background: '#f1f5f9', borderRadius: 3, overflow: 'hidden' }}>
                <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: total ? `${(value/total)*100}%` : '100%' }}
                    transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
                    style={{ height: '100%', background: `linear-gradient(90deg, ${color}, ${color}dd)`, borderRadius: 3 }}
                />
            </div>
        </motion.div>
    );
}

function Avatar({ name, dept }: { name: string, dept: string }) {
    const color = getDeptColor(dept);
    const initials = name.split(" ").map(n => n?.[0]).join("").toUpperCase().substring(0, 2);
    
    return (
        <div style={{ 
            width: 44, height: 44, borderRadius: 16, 
            background: `linear-gradient(135deg, ${color}, ${color}cc)`, 
            color: 'white', display: 'flex', alignItems: 'center', 
            justifyContent: 'center', fontSize: 15, fontWeight: 900,
            boxShadow: `0 4px 12px ${color}30`,
            textShadow: '0 1px 2px rgba(0,0,0,0.1)'
        }}>
            {initials}
        </div>
    );
}

function StatusPill({ status }: { status: string }) {
    const config: any = {
        "ONBOARDED": { color: '#10b981', bg: '#ecfdf5', label: 'ONBOARDED', icon: <CheckCircle2 size={12} /> },
        "INVITE_SENT": { color: '#f59e0b', bg: '#fffbeb', label: 'INVITED', icon: <Send size={12} /> },
        "SIGNUP_PENDING": { color: '#3b82f6', bg: '#eff6ff', label: 'NEW', icon: <UserPlus size={12} /> },
        "NOT_ONBOARDED": { color: '#ef4444', bg: '#fef2f2', label: 'IDLE', icon: <AlertCircle size={12} /> },
    };
    
    const s = config[status] || config["NOT_ONBOARDED"];
    
    return (
        <div style={{ 
            display: 'inline-flex', alignItems: 'center', gap: 6, 
            padding: '6px 12px', borderRadius: 20, background: s.bg, 
            color: s.color, border: `1px solid ${s.color}20` 
        }}>
            <span style={{ fontSize: 10, fontWeight: 900, letterSpacing: '0.02em' }}>{s.label}</span>
        </div>
    );
}

function DepartmentCard({ dept, isExpanded, onToggle }: any) {
  const color = getDeptColor(dept.name);
  
  return (
    <motion.div 
        layout
        onClick={onToggle}
        style={{ 
            background: 'white', borderRadius: 32, padding: 32, 
            border: '1px solid #eef2f6',
            boxShadow: '0 4px 24px rgba(0,0,0,0.02), 0 40px 80px -20px rgba(0,0,0,0.03)', 
            cursor: 'pointer', overflow: 'hidden',
            position: 'relative'
        }}
    >
        <div style={{ position: 'absolute', top: 0, left: 0, width: 6, height: '100%', background: color }} />
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ width: 56, height: 56, borderRadius: 20, background: `${color}10`, color: color, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 8px 16px ${color}15` }}>
                    <Layers size={28} />
                </div>
                <div>
                    <h3 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: '#0f172a', letterSpacing: '-0.02em' }}>{dept.name}</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                        <div style={{ width: 40, height: 4, background: '#f1f5f9', borderRadius: 2, overflow: 'hidden', flexShrink: 0 }}>
                            <div style={{ width: `${dept.totalEmployees > 0 ? (dept.onboarded/dept.totalEmployees)*100 : 0}%`, height: '100%', background: color }} />
                        </div>
                        <span style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8' }}>{dept.onboarded}/{dept.totalEmployees || 0} ONBOARDED</span>
                    </div>
                </div>
            </div>
            <div style={{ padding: 10, background: isExpanded ? `${color}10` : '#f8fafc', borderRadius: 14, color: isExpanded ? color : '#94a3b8', transition: '0.3s' }}>
                {isExpanded ? <ChevronDown size={24} /> : <ChevronRight size={24} />}
            </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
            <div className="dept-stat">
                <div style={{ fontSize: 24, fontWeight: 900, color: '#10b981' }}>{dept.active || 0}</div>
                <div style={{ fontSize: 10, fontWeight: 800, color: '#94a3b8' }}>ACTIVE</div>
            </div>
            <div className="dept-stat">
                <div style={{ fontSize: 24, fontWeight: 900, color: '#f59e0b' }}>{dept.idle || 0}</div>
                <div style={{ fontSize: 10, fontWeight: 800, color: '#94a3b8' }}>IDLE</div>
            </div>
            <div className="dept-stat">
                <div style={{ fontSize: 24, fontWeight: 900, color: '#94a3b8' }}>{dept.offline || 0}</div>
                <div style={{ fontSize: 10, fontWeight: 800, color: '#94a3b8' }}>OFFLINE</div>
            </div>
        </div>

        <AnimatePresence>
            {isExpanded && (
                <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    style={{ marginTop: 32, borderTop: '1px solid #f1f5f9', paddingTop: 32 }}
                >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                        {/* HOD Node */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 16, background: '#f8fafc', padding: '16px 20px', borderRadius: 24, border: '1px solid #f1f5f9' }}>
                            <div style={{ position: 'relative' }}>
                                <Avatar name={dept.hodName || "Vacant"} dept={dept.name} />
                                <Crown size={14} fill="#F59E0B" color="#F59E0B" style={{ position: 'absolute', top: -8, right: -8 }} />
                            </div>
                            <div>
                                <div style={{ fontSize: 10, fontWeight: 900, color: '#F59E0B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Node Commander (HOD)</div>
                                <div style={{ fontSize: 16, fontWeight: 900, color: '#0f172a' }}>{dept.hodName || "Position Vacant"}</div>
                            </div>
                        </div>
                        
                        {/* Team Grid */}
                        <div>
                            <div style={{ fontSize: 11, fontWeight: 900, color: '#94a3b8', marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Department Personnel ({dept.totalEmployees || 0})</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                                {(dept.users || []).map((u: any) => (
                                    <Avatar key={u.id} name={u.name} dept={u.department} />
                                ))}
                                {(!dept.users || dept.users.length === 0) && <span style={{ fontSize: 13, color: '#94a3b8', fontStyle: 'italic' }}>No members assigned</span>}
                            </div>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
        
        <style jsx>{`
            .dept-stat {
                background: #fcfdfe;
                padding: 16px;
                border-radius: 20px;
                text-align: center;
                border: 1px solid #f8fafc;
            }
        `}</style>
    </motion.div>
  );
}
