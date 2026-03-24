"use client";

import { useEffect, useState, useMemo } from "react";
import { 
  CheckSquare, Clock, MessageSquare, AlertCircle, 
  ChevronRight, ArrowRight, CheckCircle2, MoreHorizontal,
  Send, User, Calendar, Tag, Activity, Layout, Search,
  Filter, MoreVertical, Edit2, Play, Pause, BarChart3
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";

export default function MyTasksPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [comment, setComment] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const res = await fetch("/api/tasks/my-tasks");
      if (res.ok) setTasks(await res.json());
    } catch (e) {} finally { setLoading(false); }
  };

  const updateTaskStatus = async (taskId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchTasks();
        if (selectedTask?.id === taskId) {
           setSelectedTask({ ...selectedTask, status: newStatus });
        }
      }
    } catch (e) {}
  };

  const postComment = async (taskId: string) => {
    if (!comment.trim()) return;
    try {
      const res = await fetch(`/api/tasks/${taskId}/comments`, {
        method: "POST",
        body: JSON.stringify({ content: comment })
      });
      if (res.ok) {
        const newComm = await res.json();
        setTasks(prev => prev.map(t => t.id === taskId ? { ...t, comments: [...(t.comments || []), newComm] } : t));
        if (selectedTask?.id === taskId) {
            setSelectedTask({ ...selectedTask, comments: [...(selectedTask.comments || []), newComm] });
        }
        setComment("");
      }
    } catch (e) {}
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter(t => {
      const matchSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchStatus = filterStatus === "ALL" || t.status === filterStatus;
      return matchSearch && matchStatus;
    });
  }, [tasks, searchQuery, filterStatus]);

  if (loading) return (
    <div style={{ height: 'calc(100vh - 64px)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
        <Activity color="#3b82f6" size={32} className="animate-spin" />
    </div>
  );

  return (
    <div className="custom-scrollbar" style={{ padding: '32px 40px', height: '100%', overflowY: 'auto', background: '#fcfdfe' }}>
      
      <header style={{ marginBottom: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
            <h1 style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', margin: 0 }}>My Active Focus</h1>
            <p style={{ color: '#64748b', fontSize: 13, fontWeight: 600, marginTop: 4 }}>MANAGE ASSIGNED MISSIONS & TRACK PROGRESS</p>
        </div>
        
        <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ position: 'relative' }}>
                <Search size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                <input 
                    type="text" 
                    placeholder="Search mission ID or title..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ padding: '12px 14px 12px 42px', borderRadius: 14, border: '1px solid #e2e8f0', width: 280, fontSize: 14, fontWeight: 600 }}
                />
            </div>
            
            <select 
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                style={{ padding: '10px 16px', borderRadius: 14, border: '1px solid #e2e8f0', fontSize: 13, fontWeight: 800, background: 'white' }}
            >
                <option value="ALL">All States</option>
                <option value="Projects">To Do</option>
                <option value="Ongoing">In Progress</option>
                <option value="Review">Review</option>
                <option value="COMPLETED">Completed</option>
            </select>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(400px, 1.2fr) 2fr', gap: 40, alignItems: 'start' }}>
          
          {/* Task List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {filteredTasks.length === 0 && (
                <div style={{ padding: 60, textAlign: 'center', background: 'white', borderRadius: 32, border: '1px dashed #e2e8f0' }}>
                    <div style={{ width: 64, height: 64, background: '#f8fafc', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', color: '#cbd5e1' }}>
                        <CheckSquare size={32} />
                    </div>
                    <div style={{ fontWeight: 800, color: '#0f172a' }}>All Clear!</div>
                    <div style={{ fontSize: 13, color: '#94a3b8', marginTop: 4 }}>No tasks currently in this view.</div>
                </div>
            )}
            {filteredTasks.map((task) => (
                <div 
                    key={task.id} 
                    onClick={() => setSelectedTask(task)}
                    style={{ 
                        background: 'white', 
                        padding: 24, 
                        borderRadius: 24, 
                        border: selectedTask?.id === task.id ? '2px solid #3b82f6' : '1px solid #eef2f6',
                        boxShadow: selectedTask?.id === task.id ? '0 10px 30px rgba(59, 130, 246, 0.1)' : '0 4px 12px rgba(0,0,0,0.02)',
                        cursor: 'pointer',
                        transition: 'all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)'
                    }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <StatusDot status={task.status} />
                            <span style={{ fontSize: 10, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{task.status}</span>
                        </div>
                        <div style={{ fontSize: 10, fontWeight: 800, color: '#64748b', background: '#f1f5f9', padding: '4px 8px', borderRadius: 6 }}>
                             {task.priority || "MEDIUM"}
                        </div>
                    </div>
                    
                    <h3 style={{ fontSize: 17, fontWeight: 800, color: '#1e293b', margin: '0 0 10px', height: 42, overflow: 'hidden' }}>{task.title}</h3>
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 20 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: '#94a3b8' }}>
                            <MessageSquare size={14} /> {task.comments?.length || 0} Comments
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: '#64748b' }}>
                            <Calendar size={14} /> Due {task.deadline ? format(new Date(task.deadline), 'MMM d') : 'None'}
                        </div>
                    </div>
                </div>
            ))}
          </div>

          {/* Task Detail View */}
          <div style={{ position: 'sticky', top: 32 }}>
            <AnimatePresence mode="wait">
                {selectedTask ? (
                    <motion.div 
                        key={selectedTask.id}
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        style={{ background: 'white', borderRadius: 32, border: '1px solid #eef2f6', boxShadow: '0 20px 60px rgba(15, 23, 42, 0.05)', overflow: 'hidden' }}
                    >
                        {/* Header Image/Background Segment */}
                        <div style={{ height: 120, background: 'linear-gradient(135deg, #0f172a, #3b82f6)', position: 'relative', overflow: 'hidden' }}>
                            <div style={{ position: 'absolute', top: 20, right: 20, display: 'flex', gap: 10 }}>
                                <button className="action-circle"><Edit2 size={16} /></button>
                                <button className="action-circle"><MoreHorizontal size={16} /></button>
                            </div>
                            <div style={{ position: 'absolute', bottom: 16, left: 24, fontSize: 11, fontWeight: 800, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                                TASK ID: {selectedTask.id.slice(0, 8)}
                            </div>
                        </div>

                        <div style={{ padding: 40 }}>
                            <h2 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', lineHeight: 1.2, marginBottom: 16 }}>{selectedTask.title}</h2>
                            
                            <div style={{ display: 'flex', gap: 32, marginBottom: 32 }}>
                                <div>
                                    <div style={{ fontSize: 10, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>CURRENT PHASE</div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                        <div style={{ padding: '8px 16px', background: `${getStatusColor(selectedTask.status)}10`, border: `1px solid ${getStatusColor(selectedTask.status)}20`, borderRadius: 12, color: getStatusColor(selectedTask.status), fontSize: 12, fontWeight: 900 }}>
                                            {selectedTask.status.toUpperCase()}
                                        </div>
                                        <ChevronRight size={16} color="#cbd5e1" />
                                        <select 
                                            onChange={(e) => updateTaskStatus(selectedTask.id, e.target.value)}
                                            style={{ background: 'transparent', border: 'none', color: '#3b82f6', fontWeight: 800, fontSize: 13, cursor: 'pointer', outline: 'none' }}
                                        >
                                            <option value="">Move to Phase...</option>
                                            <option value="Projects">To Do</option>
                                            <option value="Ongoing">In Progress</option>
                                            <option value="Review">Review</option>
                                            <option value="COMPLETED">Completed</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <div style={{ fontSize: 10, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>DEADLINE</div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 800, color: '#1e293b' }}>
                                        <Calendar size={16} color="#3b82f6" /> {selectedTask.deadline ? format(new Date(selectedTask.deadline), 'MMMM d, yyyy') : "Flexible"}
                                    </div>
                                </div>
                            </div>

                            <div style={{ fontSize: 15, lineHeight: 1.8, color: '#475569', marginBottom: 40, whiteSpace: 'pre-wrap' }}>
                                {selectedTask.description || "The commander hasn't provided details yet. Proceed with standard operational guidelines."}
                            </div>

                            {/* Comments System */}
                            <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 40 }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
                                    <h3 style={{ fontSize: 16, fontWeight: 900, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 10 }}>
                                        <MessageSquare size={20} color="#3b82f6" fill="#3b82f615" />
                                        Mission Intelligence/Comments ({selectedTask.comments?.length || 0})
                                    </h3>
                                </div>

                                <div className="custom-scrollbar" style={{ display: 'flex', flexDirection: 'column', gap: 20, maxHeight: 400, overflowY: 'auto', marginBottom: 32, paddingRight: 10 }}>
                                    {selectedTask.comments?.map((c: any) => (
                                        <div key={c.id} style={{ display: 'flex', gap: 14 }}>
                                            <div style={{ width: 36, height: 36, borderRadius: 10, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 12, fontWeight: 900, color: '#64748b' }}>
                                                {c.author?.name?.[0].toUpperCase()}
                                            </div>
                                            <div style={{ flex: 1, background: '#f8fafc', padding: '14px 20px', borderRadius: '4px 20px 20px 20px', border: '1px solid #f1f5f9' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                                    <span style={{ fontSize: 12, fontWeight: 800, color: '#1e293b' }}>{c.author?.name}</span>
                                                    <span style={{ fontSize: 10, color: '#94a3b8', fontWeight: 600 }}>{format(new Date(c.createdAt), 'h:mm a')}</span>
                                                </div>
                                                <div style={{ fontSize: 13, color: '#475569', lineHeight: 1.5 }}>{c.content}</div>
                                            </div>
                                        </div>
                                    ))}
                                    {(!selectedTask.comments || selectedTask.comments.length === 0) && (
                                        <div style={{ padding: 20, textAlign: 'center', color: '#94a3b8', fontSize: 13, fontStyle: 'italic' }}>No intelligence recorded for this mission yet.</div>
                                    )}
                                </div>

                                <div style={{ background: '#f8fafc', padding: 20, borderRadius: 24, border: '1px solid #f1f5f9' }}>
                                    <div style={{ position: 'relative' }}>
                                        <textarea 
                                            placeholder="Update mission progress... use @name to mention colleagues"
                                            value={comment}
                                            onChange={(e) => setComment(e.target.value)}
                                            style={{ width: '100%', minHeight: 80, background: 'transparent', border: 'none', outline: 'none', resize: 'none', fontSize: 14, fontWeight: 600, color: '#1e293b' }}
                                        />
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
                                            <div style={{ display: 'flex', gap: 8 }}>
                                                <button className="icon-btn"><Tag size={16} /></button>
                                                <button className="icon-btn"><Activity size={16} /></button>
                                            </div>
                                            <button 
                                              onClick={() => postComment(selectedTask.id)}
                                              style={{ background: '#3b82f6', color: 'white', border: 'none', borderRadius: 12, padding: '10px 24px', fontSize: 13, fontWeight: 900, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)' }}
                                            >
                                                <Send size={16} /> Update Force
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                ) : (
                    <div style={{ height: 600, border: '2px dashed #e2e8f0', borderRadius: 32, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                        <Layout size={48} style={{ opacity: 0.3, marginBottom: 20 }} />
                        <div style={{ fontWeight: 800, fontSize: 18 }}>Mission Dossier</div>
                        <div style={{ fontSize: 13, marginTop: 4 }}>Select a task to view full operational details.</div>
                    </div>
                )}
            </AnimatePresence>
          </div>
      </div>

      <style jsx>{`
        .action-circle {
            width: 36px;
            height: 36px;
            border-radius: 50%;
            background: rgba(255,255,255,0.2);
            backdrop-filter: blur(8px);
            border: 1px solid rgba(255,255,255,0.1);
            color: white;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: 0.2s;
        }
        .action-circle:hover { background: rgba(255,255,255,0.3); }
        .icon-btn {
            padding: 8px;
            border: none;
            background: transparent;
            color: #94a3b8;
            cursor: pointer;
            transition: 0.2s;
        }
        .icon-btn:hover { color: #3b82f6; background: #eef2f6; border-radius: 8px; }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
      `}</style>
    </div>
  );
}

function StatusDot({ status }: { status: string }) {
    return <div style={{ width: 10, height: 10, borderRadius: '50%', background: getStatusColor(status), boxShadow: `0 0 8px ${getStatusColor(status)}60` }} />;
}

const getStatusColor = (status: string) => {
    switch (status) {
        case "Projects": return "#94A3B8";
        case "Ongoing": return "#3B82F6";
        case "Review": return "#A855F7";
        case "COMPLETED": return "#10B981";
        default: return "#94A3B8";
    }
};
