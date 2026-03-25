"use client";

export const dynamic = 'force-dynamic';

import { useEffect, useState, useMemo, useRef } from "react";
import { 
  BarChart3, LayoutGrid, List, Search, Plus, 
  ChevronRight, MoreVertical, Layers, Users, Clock, 
  TrendingUp, TrendingDown, Target, Zap, Building2,
  Calendar, CheckCircle2, MoreHorizontal, ArrowRight,
  PieChart, Activity, User
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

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

export default function ProjectsPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"grid" | "table">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [selectedDeptModule, setSelectedDeptModule] = useState<any>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const isAdmin = session?.user?.role === "ADMIN";
  const isHOD = session?.user?.role === "HOD";
  const userDept = (session?.user as any).department;

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await fetch("/api/admin/projects");
      if (res.ok) setProjects(await res.json());
    } catch (e) {} finally { setLoading(false); }
  };

  const filteredProjects = useMemo(() => {
    return projects.filter(p => 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [projects, searchQuery]);

  const onboardToDept = async (projectId: string) => {
    if (!userDept) return;
    try {
      const res = await fetch("/api/admin/projects", {
        method: "POST",
        body: JSON.stringify({ projectId, department: userDept })
      });
      if (res.ok) {
        fetchProjects();
        window.dispatchEvent(new CustomEvent('projex-refresh-projects'));
      }
    } catch (e) {}
  };

  if (loading) return (
    <div style={{ height: 'calc(100vh - 64px)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
        <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ repeat: Infinity, duration: 1, repeatType: "reverse" }}
        >
            <Activity color="#3b82f6" size={48} strokeWidth={3} />
        </motion.div>
    </div>
  );

  return (
    <div className="custom-scrollbar" style={{ padding: '32px 40px', height: '100%', overflowY: 'auto', background: '#fcfdfe' }}>
      
      {/* Header section */}
      <header style={{ marginBottom: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
            <motion.div 
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 8 }}
            >
                <div style={{ padding: 12, background: 'linear-gradient(135deg, #4f46e5, #4338ca)', color: 'white', borderRadius: 16, boxShadow: '0 8px 16px rgba(79, 70, 229, 0.2)' }}>
                    <Layers size={24} />
                </div>
                <div>
                    <h1 style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', margin: 0, letterSpacing: '-0.03em' }}>Projects Matrix</h1>
                    <p style={{ color: '#64748b', fontSize: 13, fontWeight: 600, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Enterprise Growth & Resource Tracking</p>
                </div>
            </motion.div>
        </div>

        <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ position: 'relative' }}>
                <Search size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                <input 
                    type="text" 
                    placeholder="Search projects..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ padding: '12px 14px 12px 42px', borderRadius: 14, border: '1px solid #e2e8f0', width: 260, fontSize: 14, fontWeight: 600, outline: 'none' }}
                />
            </div>
            
            <div style={{ display: 'flex', background: 'white', border: '1px solid #e2e8f0', borderRadius: 14, padding: 4 }}>
                <button 
                  onClick={() => setView("grid")} 
                  className={`view-toggle ${view === "grid" ? 'active' : ''}`}
                >
                    <LayoutGrid size={18} />
                </button>
                <button 
                  onClick={() => setView("table")} 
                  className={`view-toggle ${view === "table" ? 'active' : ''}`}
                >
                    <List size={18} />
                </button>
            </div>
            
            {(isAdmin || isHOD) && (
                <button onClick={() => setShowCreateModal(true)} className="btn-primary-3d">
                    <Plus size={18} strokeWidth={3} />
                    New Project
                </button>
            )}
        </div>
      </header>

      {/* Grid View */}
      {view === "grid" && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 32 }}>
            <AnimatePresence>
                {filteredProjects.map((proj, i) => (
                    <ProjectCard
                      key={proj.id}
                      project={proj}
                      delay={i * 0.05}
                      onClick={() => setSelectedProject(proj)}
                      onboardToDept={onboardToDept}
                      isHOD={isHOD}
                    />
                ))}
            </AnimatePresence>
          </div>
      )}

      {/* Table View */}
      {view === "table" && (
          <div style={{ background: 'white', borderRadius: 28, border: '1px solid #eef2f6', overflow: 'hidden', boxShadow: '0 8px 40px rgba(0,0,0,0.03)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead style={{ background: '#f8fafc' }}>
                      <tr>
                        <th className="table-th">Project Name / Code</th>
                        <th className="table-th">Departments</th>
                        <th className="table-th">Total Effort</th>
                        <th className="table-th">Onboarding Status</th>
                        <th className="table-th" style={{ textAlign: 'right' }}>Action</th>
                      </tr>
                  </thead>
                  <tbody>
                      {filteredProjects.map((p) => (
                          <tr key={p.id} className="table-tr">
                              <td style={{ padding: '24px' }}>
                                  <div style={{ fontWeight: 800, color: '#0f172a' }}>{p.name}</div>
                                  <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>ID: {p.id.slice(0, 8)}</div>
                              </td>
                              <td style={{ padding: '24px' }}>
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                      {p.onboardedDepts.length > 0 ? p.onboardedDepts.map((d: any) => (
                                          <div key={d} style={{ fontSize: 10, fontWeight: 900, padding: '4px 8px', background: `${getDeptColor(d)}10`, color: getDeptColor(d), borderRadius: 6, border: `1px solid ${getDeptColor(d)}20` }}>
                                              {d}
                                          </div>
                                      )) : <span style={{ fontSize: 11, color: '#94a3b8' }}>None</span>}
                                  </div>
                              </td>
                              <td style={{ padding: '24px' }}>
                                  <div style={{ fontSize: 16, fontWeight: 800 }}>{p.totalHours}h</div>
                                  <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 900 }}>Consolidated</div>
                              </td>
                              <td style={{ padding: '24px' }}>
                                  {p.onboardedDepts.includes(userDept) ? (
                                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 800, color: '#10b981' }}>
                                          <CheckCircle2 size={12} /> ONGOING
                                      </div>
                                  ) : (
                                      <div style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8' }}>NOT ONBOARDED</div>
                                  )}
                              </td>
                              <td style={{ padding: '24px', textAlign: 'right' }}>
                                  <button 
                                    onClick={() => setSelectedProject(p)}
                                    className="table-action-btn"
                                  >
                                      Analytics
                                  </button>
                              </td>
                          </tr>
                      ))}
                  </tbody>
              </table>
          </div>
      )}

      {/* Analytics Slide-over for ADMIN */}
      <AnimatePresence>
        {selectedProject && (
            <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', justifyContent: 'flex-end' }}>
                <motion.div 
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    onClick={() => { setSelectedProject(null); setSelectedDeptModule(null); }}
                    style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(8px)' }}
                />
                <motion.div 
                    initial={{ x: 600 }} animate={{ x: 0 }} exit={{ x: 600 }}
                    transition={{ ease: [0.16, 1, 0.3, 1], duration: 0.6 }}
                    style={{ width: 640, background: 'white', position: 'relative', height: '100%', boxShadow: '-20px 0 60px rgba(0,0,0,0.2)', overflowY: 'auto' }}
                    className="custom-scrollbar"
                >
                    <div style={{ padding: 48 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 40 }}>
                            <div>
                                <h3 style={{ fontSize: 11, fontWeight: 900, color: '#3b82f6', letterSpacing: '0.1em', marginBottom: 8 }}>ANALYTICS COMMAND CENTER</h3>
                                <h1 style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>{selectedProject.name}</h1>
                                <p style={{ color: '#64748b', fontSize: 14, fontWeight: 500, marginTop: 8 }}>{selectedProject.description}</p>
                            </div>
                            <button onClick={() => { setSelectedProject(null); setSelectedDeptModule(null); }} style={{ padding: 10, borderRadius: 14, background: '#f8fafc', border: '1px solid #e2e8f0', cursor: 'pointer' }}>
                                <ChevronRight size={24} color="#64748b" />
                            </button>
                        </div>

                        {/* Top Consolidated Metrics */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 20, marginBottom: 40 }}>
                            <div style={{ padding: 24, background: '#f8fafc', borderRadius: 24, border: '1px solid #f1f5f9' }}>
                                <div style={{ fontSize: 11, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Effort</div>
                                <div style={{ fontSize: 42, fontWeight: 900, color: '#0f172a', marginTop: 4 }}>{selectedProject.totalHours}<span style={{ fontSize: 18, color: '#cbd5e1' }}>h</span></div>
                            </div>
                            <div style={{ padding: 24, background: '#f8fafc', borderRadius: 24, border: '1px solid #f1f5f9' }}>
                                <div style={{ fontSize: 11, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Involved Units</div>
                                <div style={{ fontSize: 42, fontWeight: 900, color: '#0f172a', marginTop: 4 }}>{selectedProject.departmentStats.length}</div>
                            </div>
                        </div>

                        {/* Departmental Distribution Chart */}
                        <div style={{ marginBottom: 48 }}>
                            <div style={{ fontSize: 13, fontWeight: 900, color: '#0f172a', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 10 }}>
                                <BarChart3 size={18} color="#3b82f6" />
                                EFFORT DISTRIBUTION BY DEPARTMENT
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                                {selectedProject.departmentStats.map((d: any) => (
                                    <div key={d.name} onClick={() => setSelectedDeptModule(d)} style={{ cursor: 'pointer' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                                <div style={{ width: 12, height: 12, borderRadius: 4, background: getDeptColor(d.name) }} />
                                                <span style={{ fontSize: 13, fontWeight: 800, color: '#1e293b' }}>{d.name}</span>
                                            </div>
                                            <span style={{ fontSize: 13, fontWeight: 900, color: '#475569' }}>{d.totalHours}h / {Math.round(d.percentage)}%</span>
                                        </div>
                                        <div style={{ height: 10, background: '#f1f5f9', borderRadius: 6, overflow: 'hidden' }}>
                                            <motion.div 
                                                initial={{ width: 0 }} animate={{ width: `${d.percentage}%` }}
                                                style={{ height: '100%', background: getDeptColor(d.name) }}
                                            />
                                        </div>
                                    </div>
                                ))}
                                {selectedProject.departmentStats.length === 0 && <div style={{ padding: 40, textAlign: 'center', background: '#f8fafc', borderRadius: 24, color: '#94a3b8', fontSize: 13, fontWeight: 600 }}>No project data logged yet.</div>}
                            </div>
                        </div>

                        {/* User Specific Breakdown (when project/dept clicked) */}
                        <AnimatePresence>
                            {selectedDeptModule && (
                                <motion.div 
                                    initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
                                    style={{ borderTop: '2px dashed #f1f5f9', paddingTop: 40 }}
                                >
                                    <h2 style={{ fontSize: 18, fontWeight: 900, color: '#0f172a', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12 }}>
                                        <div style={{ width: 12, height: 12, borderRadius: 4, background: getDeptColor(selectedDeptModule.name) }} />
                                        Personnel Efforts in {selectedDeptModule.name}
                                    </h2>
                                    
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                        {selectedDeptModule.users.map((u: any) => (
                                            <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 16, background: '#f8fafc', borderRadius: 20, border: '1px solid #f1f5f9' }}>
                                                <div style={{ width: 44, height: 44, borderRadius: 14, background: 'white', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
                                                    <User size={20} />
                                                </div>
                                                <div style={{ flex: 1 }}>
                                                    <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a' }}>{u.name}</div>
                                                    <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', marginTop: 2 }}>
                                                        {u.activeHours} ACTIVE WORKING HOURS • {Math.round(u.percentage)}% CONTRIBUTION
                                                    </div>
                                                </div>
                                                <div style={{ textAlign: 'right' }}>
                                                    <div style={{ fontSize: 18, fontWeight: 900, color: '#0f172a' }}>{u.hours}h</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </motion.div>
            </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCreateModal && (
            <CreateProjectModal 
                onClose={() => setShowCreateModal(false)} 
                onCreated={(p: any) => {
                    setProjects([p, ...projects]);
                    setShowCreateModal(false);
                }}
                isHOD={isHOD}
                userDept={userDept}
            />
        )}
      </AnimatePresence>

      <style jsx>{`
        .view-toggle {
            padding: 8px 12px;
            border-radius: 10px;
            border: none;
            background: transparent;
            color: #94a3b8;
            cursor: pointer;
            transition: 0.2s;
        }
        .view-toggle.active {
            background: #f1f5f9;
            color: #3b82f6;
        }
        .btn-primary-3d {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 12px 24px;
            background: linear-gradient(135deg, #0f172a, #1e293b);
            color: white;
            border: none;
            border-radius: 14px;
            font-size: 13px;
            font-weight: 800;
            cursor: pointer;
            box-shadow: 0 4px 12px rgba(15, 23, 42, 0.2);
            transition: all 0.2s;
        }
        .btn-primary-3d:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 24px rgba(15, 23, 42, 0.3);
        }
        .table-th {
            text-align: left;
            padding: 16px 24px;
            font-size: 11px;
            font-weight: 900;
            color: #94a3b8;
            text-transform: uppercase;
            letter-spacing: 0.1em;
            border-bottom: 2px solid #f1f5f9;
        }
        .table-tr {
            transition: background 0.2s;
        }
        .table-tr:hover {
            background: #f8fafc;
        }
        .table-action-btn {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            padding: 8px 16px;
            border-radius: 10px;
            font-size: 12px;
            font-weight: 800;
            color: #475569;
            cursor: pointer;
        }
        .table-action-btn:hover {
            background: #3b82f6;
            color: white;
            border-color: #3b82f6;
        }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
      `}</style>
    </div>
  );
}

function ProjectCard({ project, delay, onClick, onboardToDept, isHOD }: any) {
    const [showOptions, setShowOptions] = useState(false);
    const [isExpanded, setIsExpanded] = useState(false);
    const optionsRef = useRef<HTMLDivElement>(null);
    const initials = project.name.split(" ").map((n: string) => n[0]).join("").toUpperCase().substring(0, 2);

    // Close options on outside click
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (optionsRef.current && !optionsRef.current.contains(event.target as Node)) {
                setShowOptions(false);
            }
        }
        if (showOptions) {
            document.addEventListener("mousedown", handleClickOutside);
        }
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [showOptions]);

    return (
        <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            style={{ 
                background: 'rgba(255, 255, 255, 0.8)', 
                backdropFilter: 'blur(20px)',
                borderRadius: 40, 
                border: '1px solid rgba(255, 255, 255, 0.4)', 
                boxShadow: '0 8px 32px rgba(0,0,0,0.02), 0 1px 2px rgba(0,0,0,0.01)',
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
                display: 'flex',
                flexDirection: 'column'
            }}
        >
            {/* Liquid Glass Initials Area */}
            <div style={{ padding: 12 }}>
                <div style={{ 
                    height: 240, 
                    borderRadius: 32, 
                    background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(16, 185, 129, 0.1))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    overflow: 'hidden',
                    border: '1px solid rgba(255, 255, 255, 0.5)'
                }}>
                    {/* Animated Glass background blobs */}
                    <div style={{ position: 'absolute', top: -40, left: -40, width: 140, height: 140, background: 'rgba(59, 130, 246, 0.2)', filter: 'blur(60px)', borderRadius: '50%' }} />
                    <div style={{ position: 'absolute', bottom: -20, right: -20, width: 120, height: 120, background: 'rgba(16, 185, 129, 0.2)', filter: 'blur(50px)', borderRadius: '50%' }} />
                    
                    <div style={{ 
                        fontSize: 72, 
                        fontWeight: 900, 
                        color: 'rgba(15, 23, 42, 0.15)', 
                        letterSpacing: '-0.05em',
                        background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.4), rgba(15, 23, 42, 0.2))',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        textShadow: '0 2px 10px rgba(255,255,255,0.5)'
                    }}>
                        {initials}
                    </div>

                    <div style={{ 
                        position: 'absolute', 
                        bottom: 16, 
                        right: 16,
                        opacity: 0.6
                    }}>
                        <Target size={24} color="#64748b" />
                    </div>
                </div>
            </div>

            <div style={{ padding: '24px 32px 32px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                    <div style={{ flex: 1 }}>
                        <h3 style={{ fontSize: 24, fontWeight: 900, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>{project.name}</h3>
                        <p style={{ fontSize: 13, color: '#64748b', fontWeight: 500, margin: '4px 0 0', opacity: 0.8 }}>
                            {project.description?.substring(0, 60) || "Enterprise engineering project solution."}{project.description?.length > 60 ? '...' : ''}
                        </p>
                    </div>
                    
                    <div ref={optionsRef} style={{ position: 'relative' }}>
                        <button 
                            onClick={(e) => { e.stopPropagation(); setShowOptions(!showOptions); }}
                            style={{ background: '#f8fafc', border: '1px solid #f1f5f9', color: '#94a3b8', cursor: 'pointer', padding: 8, borderRadius: 12, display: 'flex' }}
                        >
                            <MoreHorizontal size={18} />
                        </button>
                        <AnimatePresence>
                            {showOptions && (
                                <motion.div 
                                    initial={{ opacity: 0, scale: 0.9, y: 10, x: -10 }} animate={{ opacity: 1, scale: 1, y: 0, x: 0 }} exit={{ opacity: 0, scale: 0.9, y: 10 }}
                                    style={{ position: 'absolute', top: '100%', right: 0, width: 220, background: 'white', borderRadius: 20, border: '1px solid #f1f5f9', boxShadow: '0 10px 30px rgba(0,0,0,0.1)', zIndex: 100, overflow: 'hidden', marginTop: 8 }}
                                >
                                    {isHOD && (
                                        <div 
                                            onClick={(e) => { e.stopPropagation(); onboardToDept(project.id); setShowOptions(false); }}
                                            style={{ padding: '14px 16px', fontSize: 13, fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
                                            className="dropdown-item"
                                        >
                                            <Plus size={16} /> Onboard to Dept
                                        </div>
                                    )}
                                    <div style={{ padding: '14px 16px', fontSize: 13, fontWeight: 700, color: '#ef4444', display: 'flex', alignItems: 'center', gap: 10, borderTop: '1px solid #f8fafc' }}>
                                        Archive Project
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

                {/* Sophie Bennett style bottom bar with expand + */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', paddingTop: 24, marginTop: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                             <Users size={14} color="#94a3b8" />
                             <span style={{ fontSize: 13, fontWeight: 800, color: '#475569' }}>{project.onboardedDepts.length}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                             <Clock size={14} color="#94a3b8" />
                             <span style={{ fontSize: 13, fontWeight: 800, color: '#475569' }}>{project.totalHours}</span>
                        </div>
                    </div>

                    <button 
                        onClick={(e) => { e.stopPropagation(); setIsExpanded(!isExpanded); }}
                        style={{ 
                            background: isExpanded ? '#0f172a' : '#f1f5f9', 
                            color: isExpanded ? 'white' : '#0f172a', 
                            border: 'none', 
                            padding: '10px 24px', 
                            borderRadius: 14, 
                            fontSize: 13, 
                            fontWeight: 800, 
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            transition: 'all 0.3s ease'
                        }}
                    >
                        {isExpanded ? 'Minimize' : 'Expand'}
                        <motion.div animate={{ rotate: isExpanded ? 45 : 0 }}>
                            <Plus size={16} strokeWidth={3} />
                        </motion.div>
                    </button>
                </div>

                <AnimatePresence>
                    {isExpanded && (
                        <motion.div 
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            style={{ overflow: 'hidden' }}
                        >
                            <div style={{ paddingTop: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                                    <div style={{ padding: 16, background: '#f8fafc', borderRadius: 20, border: '1px solid #f1f5f9' }}>
                                        <div style={{ fontSize: 10, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 4 }}>Effort Units</div>
                                        <div style={{ fontSize: 18, fontWeight: 900, color: '#0f172a' }}>{project.totalHours}h</div>
                                    </div>
                                    <div style={{ padding: 16, background: '#f8fafc', borderRadius: 20, border: '1px solid #f1f5f9' }}>
                                        <div style={{ fontSize: 10, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 4 }}>Units Onboarded</div>
                                        <div style={{ fontSize: 18, fontWeight: 900, color: '#0f172a' }}>{project.onboardedDepts.length} Depts</div>
                                    </div>
                                </div>
                                
                                <button 
                                    onClick={(e) => { e.stopPropagation(); onClick(); }}
                                    style={{ 
                                        width: '100%', 
                                        padding: '16px', 
                                        background: 'linear-gradient(135deg, #3b82f6, #2563eb)', 
                                        color: 'white', 
                                        border: 'none', 
                                        borderRadius: 18, 
                                        fontSize: 14, 
                                        fontWeight: 800, 
                                        cursor: 'pointer',
                                        boxShadow: '0 4px 12px rgba(59, 130, 246, 0.2)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: 10
                                    }}
                                >
                                    <BarChart3 size={18} />
                                    Deep Dive Analytics
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <style jsx>{`
                .dropdown-item:hover { background: #f8fafc; }
            `}</style>
        </motion.div>
    );
}

function CreateProjectModal({ onClose, onCreated, isHOD, userDept }: any) {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [loading, setLoading] = useState(false);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) return;
        setLoading(true);
        try {
            const res = await fetch("/api/admin/projects", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, description, department: userDept })
            });
            if (res.ok) {
                onCreated(await res.json());
            }
        } catch (e) {} finally { setLoading(false); }
    };

    return (
        <div style={{ position: 'fixed', inset: 0, zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
            <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={onClose}
                style={{ position: 'absolute', inset: 0, background: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(12px)' }}
            />
            <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 40 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 40 }}
                style={{ width: 480, background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(32px) saturate(180%)', borderRadius: 40, padding: 48, position: 'relative', boxShadow: '0 40px 100px rgba(0,0,0,0.25), 0 0 0 1px rgba(255,255,255,0.4) inset', border: '1px solid rgba(255,255,255,0.5)' }}
                onClick={e => e.stopPropagation()}
            >
                <h2 style={{ fontSize: 24, fontWeight: 900, color: '#0f172a', marginBottom: 8, letterSpacing: '-0.02em' }}>Initialize Matrix Project</h2>
                <p style={{ color: '#64748b', fontSize: 13, fontWeight: 600, marginBottom: 32, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Create a new engineering node</p>
                
                <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                    <div>
                        <label style={{ fontSize: 11, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 10 }}>PROJECT NAME / CODE</label>
                        <input 
                            value={name} onChange={e => setName(e.target.value)}
                            placeholder="e.g. PRJ-2024-X"
                            style={{ width: '100%', padding: '16px 20px', borderRadius: 16, border: '1px solid rgba(0,0,0,0.1)', background: 'white', fontSize: 14, fontWeight: 700, outline: 'none', boxSizing: 'border-box' }}
                        />
                    </div>
                    <div>
                        <label style={{ fontSize: 11, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 10 }}>PROJECT ARCHITECTURE DESCRIPTION</label>
                        <textarea 
                            value={description} onChange={e => setDescription(e.target.value)}
                            rows={4}
                            placeholder="Describe primary goals and milestones..."
                            style={{ width: '100%', padding: '16px 20px', borderRadius: 16, border: '1px solid rgba(0,0,0,0.1)', background: 'white', fontSize: 14, fontWeight: 700, outline: 'none', resize: 'none', boxSizing: 'border-box' }}
                        />
                    </div>
                    
                    <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
                        <button type="button" onClick={onClose} style={{ flex: 1, padding: 18, borderRadius: 18, border: '1px solid #e2e8f0', background: 'white', color: '#64748b', fontSize: 14, fontWeight: 800, cursor: 'pointer' }}>Cancel</button>
                        <button type="submit" disabled={loading} style={{ flex: 2, padding: 18, borderRadius: 18, border: 'none', background: 'linear-gradient(135deg, #0f172a, #1e293b)', color: 'white', fontSize: 14, fontWeight: 800, cursor: 'pointer', boxShadow: '0 8px 24px rgba(15, 23, 42, 0.2)' }}>
                            {loading ? 'Initializing...' : 'Launch Project'}
                        </button>
                    </div>
                </form>
            </motion.div>
        </div>
    );
}
