"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { 
  Plus, Calendar, Filter, History, Trash2, GripVertical, 
  CheckCircle2, Crown, Loader2, X, Send, FileText, Search, List, Columns, MoreVertical, 
  Clock, ShieldCheck, PartyPopper, Sparkles, MessageSquare
} from "lucide-react";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { getSocket } from "@/lib/socket";
import { usePerms } from "@/context/PermissionContext";

/* ─── Helpers ────────────────────────────────────────────── */
function getInitials(name: string | null) {
  if (!name) return "?";
  const p = name.trim().split(/\s+/);
  return p.length >= 2 ? (p[0][0] + p[p.length - 1][0]).toUpperCase() : name.substring(0, 2).toUpperCase();
}

/* ─── Types ─────────────────────────────────────────────── */
type User = { id: string; name: string | null; image: string | null; email: string | null; department?: string | null };

type TaskLog = {
  id: string;
  userId: string;
  action: string;
  details: string | null;
  createdAt: string;
  user: { name: string | null };
  task?: { title: string };
};

type Milestone = {
  id: string;
  label: string;
  completed: boolean;
};

type Comment = {
  id: string;
  content: string;
  createdAt: string;
  author: User;
};

type Task = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  tags: string | null;
  assignees: User[];
  lead: User | null;
  leadId: string | null;
  milestones: Milestone[];
  comments: Comment[];
  createdAt: string;
  deadline: string | null;
  projectId: string;
  project?: { name: string, description: string | null };
};

/* ─── Column Definitions ─────────────────────────────────── */
const COLUMNS = [
  { id: "TODO", label: "To Do", icon: <List size={16} />, bg: "#F8F5FF", border: "#C4B5FD", text: "#6D28D9" },
  { id: "IN_PROGRESS", label: "In Progress", icon: <History size={16} />, bg: "#FFF8F1", border: "#FDBA74", text: "#EA580C" },
  { id: "UNDER_REVIEW", label: "Under Review", icon: <ShieldCheck size={16} />, bg: "#F0FDFA", border: "#5EEAD4", text: "#0F766E" },
  { id: "PENDING", label: "Pending", icon: <Clock size={16} />, bg: "#FEFDE8", border: "#FCE69A", text: "#CA8A04" },
  { id: "COMPLETED", label: "Completed", icon: <CheckCircle2 size={16} />, bg: "#F0F7FF", border: "#93C5FD", text: "#2563EB" },
];

/* ─── User Search / Picker ───────────────────────────────── */
function UserPicker({
  label, onSelect, selectedUsers, onRemove, single = false, placeholder = "Search..."
}: {
  label: string; onSelect: (u: User) => void; selectedUsers: User[]; onRemove: (id: string) => void; single?: boolean; placeholder?: string;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!query) { setResults([]); return; }
    setLoading(true);
    const timer = setTimeout(() => {
      fetch(`/api/users?search=${query}`).then(r => r.json()).then(setResults).finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const click = (e: MouseEvent) => { if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", click);
    return () => document.removeEventListener("mousedown", click);
  }, []);

  return (
    <div style={{ position: "relative" }} ref={pickerRef}>
      {label && <label style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", display: "block", marginBottom: 6, textTransform: "uppercase" }}>{label}</label>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: query || selectedUsers.length > 0 ? 8 : 0 }}>
        {selectedUsers.map(u => (
          <div key={u.id} style={{ display: "flex", alignItems: "center", gap: 6, background: "#f1f5f9", padding: "4px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600 }}>
            {u.name || u.email}
            <button onClick={() => onRemove(u.id)} style={{ padding: 0, background: "none", border: "none", cursor: "pointer", color: "#ef4444" }}><X size={12} /></button>
          </div>
        ))}
      </div>
      {(!single || selectedUsers.length === 0) && (
        <input value={query} onChange={e => { setQuery(e.target.value); setOpen(true); }} placeholder={placeholder} style={{ width: "100%", padding: "10px 14px", border: "1px solid #e2e8f0", borderRadius: 10, fontSize: 13, outline: "none", boxSizing: "border-box" }} />
      )}
      {open && (query || loading) && (
        <div style={{ position: "absolute", top: "100%", left: 0, right: 0, background: "white", borderRadius: 10, border: "1px solid #e2e8f0", boxShadow: "0 10px 30px rgba(0,0,0,0.1)", zIndex: 1100, marginTop: 4, overflow: "hidden" }}>
          {loading ? <div style={{ padding: 12, textAlign: "center", color: "#64748b", fontSize: 12 }}><Loader2 size={14} className="animate-spin" /></div> :
           results.length === 0 ? <div style={{ padding: 12, textAlign: "center", color: "#64748b", fontSize: 12 }}>No members found</div> :
           results.map(u => (
            <button key={u.id} onClick={() => { onSelect(u); setQuery(""); setOpen(false); }} disabled={selectedUsers.some(s => s.id === u.id)} style={{ width: "100%", padding: "10px 14px", textAlign: "left", background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 10, borderBottom: "1px solid #f1f5f9" }}>
              <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#4f46e5", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700 }}>{u.name?.[0].toUpperCase() || "?"}</div>
              <div><div style={{ fontSize: 13, fontWeight: 600 }}>{u.name}</div><div style={{ fontSize: 11, color: "#64748b" }}>{u.department}</div></div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Task Log Modals ────────────────────────────────────── */
function ProjectLogsModal({ projectId, onClose }: { projectId: string; onClose: () => void }) {
  const [logs, setLogs] = useState<TaskLog[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { fetch(`/api/projects/${projectId}/logs`).then(r => r.json()).then(setLogs).finally(() => setLoading(false)); }, [projectId]);
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center" }} onClick={onClose}>
      <div style={{ background: "white", borderRadius: 20, width: 550, maxHeight: "85vh", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)", display: "flex", flexDirection: "column" }} onClick={e => e.stopPropagation()}>
        <div style={{ padding: "20px 24px", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div><h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Activity History</h3><p style={{ margin: "4px 0 0", fontSize: 12, color: "#64748b" }}>Recent events across all tasks</p></div>
          <button onClick={onClose} style={{ background: "#f1f5f9", border: "none", width: 32, height: 32, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><X size={18} /></button>
        </div>
        <div style={{ padding: 24, overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
          {loading ? <div style={{ textAlign: "center", padding: 40 }}><Loader2 className="animate-spin" /></div> :
           logs.length === 0 ? <div style={{ textAlign: "center", padding: 40, color: "#94a3b8" }}>No activity recorded yet</div> :
           logs.map(log => (
             <div key={log.id} style={{ display: "flex", gap: 12, padding: 12, background: "#f8fafc", borderRadius: 12, border: "1px solid #f1f5f9" }}>
               <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#4f46e5", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, flexShrink: 0 }}>{log.user.name?.[0].toUpperCase()}</div>
               <div style={{ flex: 1 }}>
                 <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}><span style={{ fontSize: 13, fontWeight: 700 }}>{log.user.name}</span><span style={{ fontSize: 11, color: "#94a3b8" }}>{new Date(log.createdAt).toLocaleString()}</span></div>
                 <div style={{ fontSize: 13 }}><span style={{ color: "#4f46e5", fontWeight: 600 }}>{log.action.replace(/_/g, " ")}</span>: {log.details}</div>
                 {log.task && <div style={{ fontSize: 11, color: "#64748b", marginTop: 4, display: "flex", alignItems: "center", gap: 4 }}><FileText size={10} /> Task: {log.task.title}</div>}
               </div>
             </div>
           ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Create Task Modal ──────────────────────────────────── */
function CreateTaskModal({ column, projectId, isAdmin, onClose, onCreate }: { column: typeof COLUMNS[number]; projectId: string; isAdmin: boolean; onClose: () => void; onCreate: (t: Task) => void }) {
  const { can } = usePerms();
  const [f, setF] = useState({ title: "", description: "", tags: "", deadline: "" });
  const [lead, setLead] = useState<User | null>(null);
  const [assignees, setAssignees] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.title.trim()) return setError("Title required");
    setLoading(true);
    try {
      const res = await fetch("/api/tasks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, status: column.id, projectId, leadId: lead?.id, assigneeIds: assignees.map(a => a.id) }) });
      if (!res.ok) throw new Error(await res.text());
      onCreate(await res.json());
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center" }} onClick={onClose}>
      <div style={{ background: "white", borderRadius: 20, padding: 32, width: 500, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}><h3 style={{ fontSize: 20, fontWeight: 800 }}>New Task</h3><button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8" }}><X size={20} /></button></div>
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div><label style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", display: "block", marginBottom: 6, textTransform: "uppercase" }}>TITLE</label>
            <input value={f.title} onChange={e => setF({ ...f, title: e.target.value })} autoFocus style={{ width: "100%", padding: "12px", border: "1px solid #e2e8f0", borderRadius: 12, outline: "none", boxSizing: "border-box" }} /></div>
          <div><label style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", display: "block", marginBottom: 6, textTransform: "uppercase" }}>DESCRIPTION</label>
            <textarea value={f.description} onChange={e => setF({ ...f, description: e.target.value })} rows={3} style={{ width: "100%", padding: "12px", border: "1px solid #e2e8f0", borderRadius: 12, outline: "none", resize: "none", boxSizing: "border-box" }} /></div>
          {can('tasks', 'assignTasks') && <UserPicker label="Task Lead (Crown Icon)" single selectedUsers={lead ? [lead] : []} onSelect={setLead} onRemove={() => setLead(null)} placeholder="Select Lead..." />}
          {can('tasks', 'assignTasks') && <UserPicker label="Teammates" selectedUsers={assignees} onSelect={u => setAssignees([...assignees, u])} onRemove={id => setAssignees(assignees.filter(a => a.id !== id))} placeholder="Mention members..." />}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div><label style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", display: "block", marginBottom: 6, textTransform: "uppercase" }}>DEADLINE</label><input type="date" value={f.deadline} onChange={e => setF({ ...f, deadline: e.target.value })} style={{ width: "100%", padding: "11px", border: "1px solid #e2e8f0", borderRadius: 12, boxSizing: "border-box" }} /></div>
            <div><label style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", display: "block", marginBottom: 6, textTransform: "uppercase" }}>TAGS</label><input value={f.tags} onChange={e => setF({ ...f, tags: e.target.value })} placeholder="e.g. Design" style={{ width: "100%", padding: "11px", border: "1px solid #e2e8f0", borderRadius: 12, boxSizing: "border-box" }} /></div>
          </div>
          {error && <p style={{ color: "#ef4444", fontSize: 13 }}>{error}</p>}
          <div style={{ display: "flex", gap: 12, marginTop: 10 }}><button type="button" onClick={onClose} style={{ flex: 1, padding: "12px", border: "1px solid #e2e8f0", borderRadius: 12, background: "white", fontWeight: 700, cursor: "pointer" }}>Cancel</button>
            <button type="submit" disabled={loading} style={{ flex: 2, padding: "12px", border: "none", borderRadius: 12, background: "#4f46e5", color: "white", fontWeight: 800, cursor: "pointer", opacity: loading ? 0.7 : 1 }}>{loading ? "Creating..." : "Create Task"}</button></div>
        </form>
      </div>
    </div>
  );
}

/* ─── Edit Task Modal ────────────────────────────────────── */
function EditTaskModal({ task, isAdmin, onClose, onUpdated }: { task: Task; isAdmin: boolean; onClose: () => void; onUpdated: (t: Task) => void }) {
  const { can } = usePerms();
  const [f, setF] = useState({ title: task.title, description: task.description || "", tags: task.tags || "", deadline: task.deadline ? new Date(task.deadline).toISOString().split('T')[0] : "" });
  const [lead, setLead] = useState<User | null>(task.lead);
  const [assignees, setAssignees] = useState<User[]>(task.assignees);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.title.trim()) return setError("Title required");
    setLoading(true);
    try {
      const res = await fetch(`/api/tasks/${task.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, leadId: lead?.id, assigneeIds: assignees.map(a => a.id) }) });
      if (!res.ok) throw new Error(await res.text());
      onUpdated(await res.json());
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center" }} onClick={onClose}>
      <div style={{ background: "white", borderRadius: 20, padding: 32, width: 500, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}><h3 style={{ fontSize: 20, fontWeight: 800 }}>Edit Task</h3><button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8" }}><X size={20} /></button></div>
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div><label style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", display: "block", marginBottom: 6, textTransform: "uppercase" }}>TITLE</label>
            <input value={f.title} onChange={e => setF({ ...f, title: e.target.value })} autoFocus style={{ width: "100%", padding: "12px", border: "1px solid #e2e8f0", borderRadius: 12, outline: "none", boxSizing: "border-box" }} /></div>
          <div><label style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", display: "block", marginBottom: 6, textTransform: "uppercase" }}>DESCRIPTION</label>
            <textarea value={f.description} onChange={e => setF({ ...f, description: e.target.value })} rows={3} style={{ width: "100%", padding: "12px", border: "1px solid #e2e8f0", borderRadius: 12, outline: "none", resize: "none", boxSizing: "border-box" }} /></div>
          {can('tasks', 'assignTasks') && <UserPicker label="Task Lead (Crown Icon)" single selectedUsers={lead ? [lead] : []} onSelect={setLead} onRemove={() => setLead(null)} placeholder="Select Lead..." />}
          {can('tasks', 'assignTasks') && <UserPicker label="Teammates" selectedUsers={assignees} onSelect={u => setAssignees([...assignees, u])} onRemove={id => setAssignees(assignees.filter(a => a.id !== id))} placeholder="Mention members..." />}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div><label style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", display: "block", marginBottom: 6, textTransform: "uppercase" }}>DEADLINE</label><input type="date" value={f.deadline} onChange={e => setF({ ...f, deadline: e.target.value })} style={{ width: "100%", padding: "11px", border: "1px solid #e2e8f0", borderRadius: 12, boxSizing: "border-box" }} /></div>
            <div><label style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", display: "block", marginBottom: 6, textTransform: "uppercase" }}>TAGS</label><input value={f.tags} onChange={e => setF({ ...f, tags: e.target.value })} placeholder="e.g. Design" style={{ width: "100%", padding: "11px", border: "1px solid #e2e8f0", borderRadius: 12, boxSizing: "border-box" }} /></div>
          </div>
          {error && <p style={{ color: "#ef4444", fontSize: 13 }}>{error}</p>}
          <div style={{ display: "flex", gap: 12, marginTop: 10 }}><button type="button" onClick={onClose} style={{ flex: 1, padding: "12px", border: "1px solid #e2e8f0", borderRadius: 12, background: "white", fontWeight: 700, cursor: "pointer" }}>Cancel</button>
            <button type="submit" disabled={loading} style={{ flex: 2, padding: "12px", border: "none", borderRadius: 12, background: "#4f46e5", color: "white", fontWeight: 800, cursor: "pointer", opacity: loading ? 0.7 : 1 }}>{loading ? "Saving..." : "Save Changes"}</button></div>
        </form>
      </div>
    </div>
  );
}

/* ─── Task Celebration ─────────────────────────────────── */
function TaskCelebration({ task, onComplete }: { task: Task; onComplete: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 3000);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.5, y: 50 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 1.2, y: -50 }}
      style={{ 
        position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", 
        zIndex: 5000, pointerEvents: "none", display: "flex", flexDirection: "column", alignItems: "center", gap: 20
      }}
    >
      <motion.div
        animate={{ rotate: [0, 10, -10, 10, 0], scale: [1, 1.2, 1] }}
        transition={{ repeat: Infinity, duration: 1 }}
        style={{ color: "#4f46e5" }}
      >
        <PartyPopper size={120} />
      </motion.div>
      <div style={{ textAlign: "center", background: "white", padding: "24px 40px", borderRadius: 32, boxShadow: "0 20px 60px rgba(0,0,0,0.15)", border: "1px solid #f1f5f9" }}>
        <h2 style={{ margin: 0, fontSize: 32, fontWeight: 900, background: "linear-gradient(135deg, #4f46e5, #9333ea)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>MILESTONE REACHED!</h2>
        <p style={{ margin: "10px 0 0", fontSize: 18, color: "#64748b", fontWeight: 700 }}>{task.title}</p>
        <div style={{ marginTop: 16, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, color: "#22c55e", fontWeight: 800 }}>
          <Sparkles size={20} />
          <span>Stage Updated Successfully</span>
          <Sparkles size={20} />
        </div>
      </div>
    </motion.div>
  );
}


/* ─── Task Card ──────────────────────────────────────────── */
function TaskCard({ 
  task, col, isAdmin, onUpdate, onDelete, onShowLogs, onEditTask, onOpenDetail 
}: { 
  task: Task; col: typeof COLUMNS[number]; isAdmin: boolean; onUpdate: (id: string, d: any) => void; onDelete: (id: string) => void; onShowLogs: (id: string) => void; onEditTask: (t: Task) => void; onOpenDetail: (t: Task) => void 
}) {
  const { can } = usePerms();
  const [hover, setHover] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const isReview = task.status === "UNDER_REVIEW";

  const completedMilestones = task.milestones?.filter(m => m.completed).length || 0;
  const totalMilestones = task.milestones?.length || 0;
  const progressPercent = totalMilestones > 0 ? (completedMilestones / totalMilestones) * 100 : 0;

  return (
    <div draggable onDragStart={e => { e.dataTransfer.setData("taskId", task.id); }} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} 
         onClick={() => onOpenDetail(task)}
         style={{ 
           background: "white", 
           border: "1px solid #f1f5f9", 
           borderRadius: 24, 
           padding: "24px", 
           display: "flex", 
           flexDirection: "column", 
           gap: 16, 
           cursor: "grab", 
           transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)", 
           transform: hover ? "translateY(-6px) scale(1.02)" : "none", 
           boxShadow: hover ? "0 30px 60px -12px rgba(0,0,0,0.15), 0 18px 36px -18px rgba(0,0,0,0.12)" : "0 4px 12px rgba(0,0,0,0.03)", 
           position: "relative", 
           overflow: "hidden" 
         }}>
      
      {/* Progress Line Background */}
      {totalMilestones > 0 && (
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 6, background: "#f1f5f9" }}>
          <div style={{ width: `${progressPercent}%`, height: "100%", background: "linear-gradient(90deg, #22c55e, #4ade80)", transition: "width 0.6s cubic-bezier(0.16, 1, 0.3, 1)" }} />
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          {task.tags ? <span style={{ background: "white", color: "#475569", fontSize: 10, fontWeight: 800, padding: "4px 12px", borderRadius: 20, border: "1px solid rgba(0,0,0,0.05)", textTransform: "uppercase" }}>{task.tags.split(",")[0]}</span> : null}
        </div>
        <div style={{ display: "flex", gap: 6, opacity: hover ? 1 : 0.4, transition: "opacity 0.2s" }}>
          {can('tasks', 'deleteTasks') && <button onClick={(e) => { e.stopPropagation(); onDelete(task.id); }} style={{ width: 28, height: 28, borderRadius: 10, border: "none", background: "#fee2e2", color: "#ef4444", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><Trash2 size={13} /></button>}
          {can('tasks', 'editTasks') && <button onClick={(e) => { e.stopPropagation(); onEditTask(task); }} style={{ width: 28, height: 28, borderRadius: 10, border: "none", background: "#f1f5f9", color: "#64748b", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><MoreVertical size={13} /></button>}
        </div>
      </div>
      
      <div>
        <h4 style={{ fontSize: 15, fontWeight: 800, margin: 0, color: "#1e293b", lineHeight: 1.4 }}>{task.title}</h4>
        {task.description && <p style={{ fontSize: 12, color: "#64748b", margin: "6px 0 0", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", lineHeight: 1.5 }}>{task.description}</p>}
      </div>

      {/* Milestone Progress Dots */}
      {totalMilestones > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "4px 0" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 4, flex: 1 }}>
            {task.milestones?.map((m, i) => (
              <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 4, flex: 1 }}>
                <div style={{ 
                  width: 10, height: 10, borderRadius: "50%", 
                  background: m.completed ? "#22c55e" : "white", 
                  border: m.completed ? "none" : "2px solid #e2e8f0", 
                  boxShadow: m.completed ? "0 0 10px rgba(34, 197, 94, 0.4)" : "none",
                  transition: "all 0.3s" 
                }} />
                {i < totalMilestones - 1 && (
                  <div style={{ height: 2, flex: 1, background: "#e2e8f0", position: "relative" }}>
                    <div style={{ 
                      position: "absolute", inset: 0, 
                      background: m.completed && task.milestones[i+1].completed ? "#22c55e" : "transparent",
                      transition: "background 0.3s"
                    }} />
                  </div>
                )}
              </div>
            ))}
          </div>
          <span style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", marginLeft: 4 }}>{completedMilestones}/{totalMilestones}</span>
        </div>
      )}
      
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: "auto" }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          {task.lead && (
            <div style={{ position: "relative", zIndex: 10 }} title={`Lead: ${task.lead.name}`}>
              <div style={{ 
                width: 32, 
                height: 32, 
                borderRadius: "50%", 
                background: "linear-gradient(135deg, #f59e0b, #d97706)", 
                border: "2px solid white", 
                display: "flex", 
                alignItems: "center", 
                justifyContent: "center", 
                color: "white", 
                fontSize: 11, 
                fontWeight: 900,
                boxShadow: "0 4px 10px rgba(245, 158, 11, 0.2)"
              }}>
                {getInitials(task.lead.name)}
              </div>
              <div style={{ 
                position: "absolute", 
                top: -6, 
                right: -6, 
                background: "white", 
                borderRadius: "50%", 
                width: 16, 
                height: 16, 
                display: "flex", 
                alignItems: "center", 
                justifyContent: "center", 
                boxShadow: "0 2px 5px rgba(0,0,0,0.2)",
                border: "1px solid #fef3c7"
              }}>
                <Crown size={10} color="#d97706" fill="#d97706" />
              </div>
            </div>
          )}
          {task.assignees?.slice(0, 2).map((a, i) => (
            <div key={a.id} title={a.name || ""} style={{ width: 28, height: 28, borderRadius: "50%", background: "#4f46e5", border: "2px solid white", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 800, marginLeft: -10, zIndex: 5 - i }}>{getInitials(a.name)}</div>
          ))}
          {(task.assignees?.length || 0) > 2 && (
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#f1f5f9", border: "2px solid white", color: "#64748b", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 800, marginLeft: -10, zIndex: 0 }}>+{(task.assignees?.length || 0) - 2}</div>
          )}
        </div>
        
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10 }}>
          {task.comments?.length > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: "#94a3b8", fontWeight: 700 }}>
              <MessageSquare size={12} /> {task.comments.length}
            </div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 4, color: "#64748b", fontSize: 11, fontWeight: 700 }}>
            <Calendar size={12} /> {task.deadline ? new Date(task.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "No date"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Task Detail Modal ──────────────────────────────────── */
function TaskDetailModal({ task, onClose, onUpdate }: { task: Task; onClose: () => void; onUpdate: (id: string, d: any) => void }) {
  const [newComment, setNewComment] = useState("");
  const [newMilestone, setNewMilestone] = useState("");
  const [milestones, setMilestones] = useState(task.milestones || []);
  const [comments, setComments] = useState(task.comments || []);
  const [loading, setLoading] = useState(false);

  const addComment = async () => {
    if (!newComment.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/tasks/${task.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newComment })
      });
      if (res.ok) {
        const comment = await res.json();
        setComments([...comments, comment]);
        setNewComment("");
        onUpdate(task.id, { comments: [...comments, comment] });
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const addMilestone = async () => {
    if (!newMilestone.trim()) return;
    try {
      const res = await fetch(`/api/tasks/${task.id}/milestones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: newMilestone })
      });
      if (res.ok) {
        const milestone = await res.json();
        setMilestones([...milestones, milestone]);
        setNewMilestone("");
        onUpdate(task.id, { milestones: [...milestones, milestone] });
      }
    } catch (e) { console.error(e); }
  };

  const toggleMilestone = async (mId: string, completed: boolean) => {
    try {
      const res = await fetch(`/api/tasks/milestones/${mId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed })
      });
      if (res.ok) {
        const updated = milestones.map(m => m.id === mId ? { ...m, completed } : m);
        setMilestones(updated);
        onUpdate(task.id, { milestones: updated });
      }
    } catch (e) { console.error(e); }
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1300, background: "rgba(0,0,0,0.5)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }} onClick={onClose}>
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        style={{ background: "white", borderRadius: 28, width: "100%", maxWidth: 800, maxHeight: "90vh", display: "flex", overflow: "hidden", boxShadow: "0 25px 50px rgba(0,0,0,0.25)" }}
        onClick={e => e.stopPropagation()}
      >
        {/* Left: Content & Milestones */}
        <div style={{ flex: 1.2, padding: 40, overflowY: "auto", borderRight: "1px solid #f1f5f9" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 32 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                 <span style={{ padding: "4px 12px", background: "#f0f7ff", color: "#3b82f6", borderRadius: 100, fontSize: 10, fontWeight: 900, textTransform: "uppercase" }}>{task.status.replace("_", " ")}</span>
                 {task.tags && <span style={{ padding: "4px 12px", background: "#f8fafc", border: "1px solid #e2e8f0", color: "#64748b", borderRadius: 100, fontSize: 10, fontWeight: 800 }}>{task.tags}</span>}
              </div>
              <h2 style={{ fontSize: 28, fontWeight: 900, color: "#1e293b", margin: 0, letterSpacing: "-0.02em" }}>{task.title}</h2>
            </div>
            <button onClick={onClose} style={{ width: 40, height: 40, borderRadius: "50%", background: "#f1f5f9", border: "none", cursor: "pointer" }}><X size={20} /></button>
          </div>

          <div style={{ marginBottom: 32 }}>
            <h4 style={{ fontSize: 12, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", marginBottom: 12 }}>Description</h4>
            <p style={{ fontSize: 15, color: "#475569", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{task.description || "No description provided."}</p>
          </div>

          <div>
             <h4 style={{ fontSize: 12, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", marginBottom: 16 }}>Checklist / Milestones</h4>
             <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
                {milestones.map(m => (
                  <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", background: m.completed ? "#f0fdf4" : "#f8fafc", borderRadius: 16, border: "1px solid", borderColor: m.completed ? "#dcfce7" : "#e2e8f0", transition: "all 0.2s" }}>
                    <input type="checkbox" checked={m.completed} onChange={e => toggleMilestone(m.id, e.target.checked)} style={{ width: 18, height: 18, borderRadius: 6, cursor: "pointer" }} />
                    <span style={{ fontSize: 14, fontWeight: 700, color: m.completed ? "#16a34a" : "#1e293b", textDecoration: m.completed ? "line-through" : "none" }}>{m.label}</span>
                  </div>
                ))}
             </div>
             <div style={{ display: "flex", gap: 8 }}>
                <input value={newMilestone} onChange={e => setNewMilestone(e.target.value)} onKeyDown={e => e.key === 'Enter' && addMilestone()} placeholder="Add a milestone..." style={{ flex: 1, padding: "12px 16px", borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 14, fontWeight: 600, outline: "none" }} />
                <button onClick={addMilestone} style={{ padding: "12px 20px", background: "#fdb022", color: "white", borderRadius: 12, border: "none", fontWeight: 800, cursor: "pointer" }}>Add</button>
             </div>
          </div>
        </div>

        {/* Right: Comments */}
        <div style={{ flex: 0.8, background: "#f8fafc", padding: 40, display: "flex", flexDirection: "column" }}>
            <h4 style={{ fontSize: 12, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", marginBottom: 24, display: "flex", alignItems: "center", gap: 8 }}>
               <MessageSquare size={14} /> Activity & Comments
            </h4>
            <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 16, marginBottom: 24 }}>
                {comments.map(c => (
                  <div key={c.id} style={{ display: "flex", gap: 12 }}>
                    <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#4f46e5", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, flexShrink: 0 }}>{getInitials(c.author?.name)}</div>
                    <div style={{ flex: 1 }}>
                       <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                         <span style={{ fontSize: 13, fontWeight: 800, color: "#1e293b" }}>{c.author?.name}</span>
                         <span style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600 }}>{new Date(c.createdAt).toLocaleDateString()}</span>
                       </div>
                       <p style={{ margin: 0, fontSize: 13, color: "#475569", lineHeight: 1.4 }}>{c.content}</p>
                    </div>
                  </div>
                ))}
                {comments.length === 0 && <div style={{ textAlign: "center", padding: 40, color: "#94a3b8", fontSize: 13 }}>No comments yet.</div>}
            </div>
            
            <div style={{ position: "relative" }}>
               <textarea value={newComment} onChange={e => setNewComment(e.target.value)} placeholder="Write a comment..." rows={3} style={{ width: "100%", padding: "16px", borderRadius: 16, border: "1px solid #e2e8f0", fontSize: 14, fontWeight: 500, outline: "none", resize: "none" }} />
               <button onClick={addComment} disabled={loading} style={{ position: "absolute", bottom: 12, right: 12, width: 36, height: 36, borderRadius: 10, background: "#4f46e5", color: "white", border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                  <Send size={16} />
               </button>
            </div>
        </div>
      </motion.div>
    </div>
  );
}

/* ─── Main Board ─────────────────────────────────────────── */
export default function MyTasksBoard({ initialTasks, projectId }: { initialTasks: Task[]; projectId: string }) {
  const { data: session } = useSession();
  const { can } = usePerms();
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [createCol, setCreateCol] = useState<any>(null);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [detailTask, setDetailTask] = useState<Task | null>(null);
  const [showLogId, setShowLogId] = useState<string | null>(null);
  const [showPLogs, setShowPLogs] = useState(false);
  const [celebrationTask, setCelebrationTask] = useState<Task | null>(null);
  const [filterText, setFilterText] = useState("");

  const isAdmin = session?.user?.role === "ADMIN" || session?.user?.role === "HOD";

  useEffect(() => { 
    setTasks(initialTasks);
  }, [initialTasks]);

  // Real-time Socket Integration
  useEffect(() => {
    if (!session?.user?.id) return;
    const socket = getSocket(session.user.id, session.user.name || undefined, (session.user as any).department);

    socket.on("task:new", (task: Task) => {
      // Check if user is assigned or lead or author
      const isAssigned = (task.assignees || []).some(u => u.id === session.user.id) || 
                        task.leadId === session.user.id || 
                        (task as any).authorId === session.user.id;
      
      if (isAssigned) {
        setTasks(prev => {
          if (prev.some(t => t.id === task.id)) return prev;
          return [task, ...prev];
        });
      }
    });

    socket.on("task:update", (task: Task) => {
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, ...task } : t));
    });

    socket.on("task:delete", ({ taskId }) => {
      setTasks(prev => prev.filter(t => t.id !== taskId));
    });

    return () => {
      socket.off("task:new");
      socket.off("task:update");
      socket.off("task:delete");
    };
  }, [session?.user?.id]);

  const update = async (id: string, d: any) => {
    const targetTask = tasks.find(t => t.id === id);
    if (d.status && targetTask && d.status !== targetTask.status) {
       setCelebrationTask(targetTask);
    }
    
    setTasks(prev => prev.map(t => t.id === id ? { ...t, ...d } : t));
    const res = await fetch(`/api/tasks/${id}`, { method: "PATCH", body: JSON.stringify(d) });
    const updated = await res.json();
    setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));

    // Emit socket update
    const socket = getSocket(session?.user?.id || "");
    socket.emit("task:update", updated);
  };

  return (
    <div className="custom-scrollbar" style={{ flex: 1, display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 30, padding: "0 12px" }}>
        
        {/* Left Toggle */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ display: "flex", background: "#F8FAFC", borderRadius: "10px", padding: 4, border: "1px solid #E2E8F0" }}>
            <button style={{ padding: "8px 16px", borderRadius: 6, background: "transparent", border: "none", display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 600, color: "#64748B", cursor: "pointer" }}>
              <List size={16} /> List View
            </button>
            <button style={{ padding: "8px 16px", borderRadius: 6, background: "white", boxShadow: "0 2px 8px rgba(0,0,0,0.06)", border: "none", display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 700, color: "#3B82F6", cursor: "pointer" }}>
              <Columns size={16} /> Kanban
            </button>
          </div>
           {isAdmin && <button onClick={() => setShowPLogs(true)} style={{ background: "transparent", color: "#64748b", border: "none", fontSize: 14, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}><History size={16} /> Logs</button>}
           {projectId && filterText && <button onClick={() => setFilterText("")} style={{ background: "transparent", color: "#ef4444", border: "none", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Clear Filter</button>}
         </div>

        {/* Right Actions */}
         <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
           <div style={{ position: "relative" }}>
             <Filter size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
             <input value={filterText} onChange={e => setFilterText(e.target.value)} placeholder="Filter tasks..." style={{ padding: "10px 12px 10px 36px", borderRadius: 12, border: "1px solid #E2E8F0", background: "white", fontSize: 14, fontWeight: 600, outline: "none", width: 200 }} />
           </div>
           <button onClick={() => setCreateCol(COLUMNS[0])} style={{ background: "#3B82F6", color: "white", border: "none", borderRadius: "10px", padding: "10px 20px", fontSize: 14, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, boxShadow: "0 4px 12px rgba(59, 130, 246, 0.3)" }}>
             <Plus size={18} /> New Event
           </button>
         </div>
      </div>

      <div style={{ flex: 1, display: "flex", gap: 24, overflowX: "auto", overflowY: "hidden", padding: "0 12px 20px" }} className="custom-scrollbar">
        {COLUMNS.map(col => (
          <div key={col.id} onDragOver={e => e.preventDefault()} onDrop={e => { update(e.dataTransfer.getData("taskId"), { status: col.id }); }} style={{ width: 320, minWidth: 320, display: "flex", flexDirection: "column", gap: 16, height: "100%" }}>
            
            {/* Column Header Design */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", border: `1px solid ${col.border}`, borderRadius: 12, background: "white", flexShrink: 0 }}>
               <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                 <span style={{ fontSize: 16, display: "flex" }}>{col.icon}</span>
                 <span style={{ fontWeight: 700, fontSize: 15, color: col.text }}>{col.label}</span>
               </div>
               {can('tasks', 'editTasks') && <button onClick={() => setCreateCol(col)} style={{ background: "none", border: "none", color: col.border, cursor: "pointer", display: "flex" }}><Plus size={18} /></button>}
            </div>

             <div style={{ display: "flex", flexDirection: "column", gap: 16, overflowY: "auto", flex: 1, paddingRight: 4 }} className="custom-scrollbar">
               {tasks
                 .filter(t => t.status === col.id)
                 .filter(t => t.title.toLowerCase().includes(filterText.toLowerCase()) || (t.description || "").toLowerCase().includes(filterText.toLowerCase()))
                 .map(t => <TaskCard key={t.id} task={t} col={col} isAdmin={isAdmin} onUpdate={update} onDelete={id => { if (confirm("Delete?")) fetch(`/api/tasks/${id}`, { method: "DELETE" }).then(() => setTasks(tasks.filter(x => x.id !== id))); }} onShowLogs={id => alert("Feature coming soon: Per-task logs are accessible via the project-wide Logs button.")} onEditTask={setEditTask} onOpenDetail={setDetailTask} />)}
             </div>

            {/* Add Task bottom button */}
            <button onClick={() => setCreateCol(col)} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", padding: "14px", border: "none", borderRadius: 12, background: "white", color: "#64748B", fontSize: 13, fontWeight: 700, cursor: "pointer", boxShadow: "0 1px 3px rgba(0,0,0,0.02)", flexShrink: 0 }}>
              <Plus size={14} /> Add Task
            </button>
          </div>
        ))}
      </div>
      {createCol && <CreateTaskModal column={createCol} projectId={projectId} isAdmin={isAdmin} onClose={() => setCreateCol(null)} onCreate={t => { 
        setTasks([t, ...tasks]); 
        setCreateCol(null); 
        // Emit socket
        const socket = getSocket(session?.user?.id || "");
        socket.emit("task:new", t);
      }} />}
      {editTask && <EditTaskModal task={editTask} isAdmin={isAdmin} onClose={() => setEditTask(null)} onUpdated={t => { 
        setTasks(prev => prev.map(x => x.id === t.id ? t : x)); 
        setEditTask(null); 
        // Emit socket
        const socket = getSocket(session?.user?.id || "");
        socket.emit("task:update", t);
      }} />}
      {detailTask && <TaskDetailModal task={detailTask} onClose={() => setDetailTask(null)} onUpdate={update} />}
      {showPLogs && <ProjectLogsModal projectId={projectId} onClose={() => setShowPLogs(false)} />}
      
      <AnimatePresence>
        {celebrationTask && (
          <TaskCelebration 
            task={celebrationTask} 
            onComplete={() => setCelebrationTask(null)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}
