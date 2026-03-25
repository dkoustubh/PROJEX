"use client";

import { MessageSquare, Plus, CheckCircle, Clock, AlertTriangle, ChevronRight, X, Send, Calendar, Users, Crown, ArrowRight, Paperclip, MoreVertical } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useSession } from "next-auth/react";
import { getSocket } from "@/lib/socket";
import { usePerms } from "@/context/PermissionContext";
import UserPicker from "@/components/UserPicker";
import { getInitials } from "@/lib/utils";

type User = { id: string; name: string | null; image: string | null; email: string | null; department?: string | null };

type TaskComment = {
  id: string;
  content: string;
  author: User;
  createdAt: string;
};

type Task = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  tags: string | null;
  assignees: User[];
  lead?: User | null;
  leadId?: string | null;
  createdAt: string;
  deadline: string | null;
  projectId: string;
  overdueNotified?: boolean;
  comments?: TaskComment[];
};

const COLUMNS = [
  { id: "Projects", label: "Projects", desc: "Initial projects and raw ideas" },
  { id: "Analysis", label: "Analysis", desc: "Requirements gathering and analysis phase" },
  { id: "Design & Planning", label: "Design Planning", desc: "UI/UX design and architectural planning" },
  { id: "Frontend Development", label: "Frontend", desc: "Implementation of the user interface" },
  { id: "Testing", label: "Testing", desc: "QA and bug fixing before deployment" },
  { id: "Completed", label: "Completed", desc: "Tasks finished perfectly on time" }
];

const getNextStatus = (status: string) => {
  const index = COLUMNS.findIndex(c => c.id === status);
  if (index >= 0 && index < COLUMNS.length - 1) return COLUMNS[index + 1].id;
  return "Completed";
};

export default function KanbanBoard({ initialTasks, projectId }: { initialTasks: Task[], projectId: string }) {
  const { data: session } = useSession();
  const { can } = usePerms();
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [isAdding, setIsAdding] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDesc, setNewTaskDesc] = useState("");
  const [newTaskDeadline, setNewTaskDeadline] = useState("");
  const [newTaskLead, setNewTaskLead] = useState<User | null>(null);
  const [newTaskAssignees, setNewTaskAssignees] = useState<User[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [zoom, setZoom] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [commentText, setCommentText] = useState("");
  const searchParams = useSearchParams();
  const highlightTaskId = searchParams.get('taskId');
  const [highlighted, setHighlighted] = useState<string | null>(null);

  useEffect(() => {
    if (highlightTaskId) {
        setHighlighted(highlightTaskId);
        setTimeout(() => {
            const el = document.getElementById(`task-${highlightTaskId}`);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 500);
        const timer = setTimeout(() => setHighlighted(null), 5000);
        return () => clearTimeout(timer);
    }
  }, [highlightTaskId, tasks]);

  // Users list fetch removed since UserPicker handles it internally

  // Real-time Socket Integration
  useEffect(() => {
    if (!session?.user?.id) return;
    const socket = getSocket(session.user.id, session.user.name || undefined, (session.user as any).department);

    socket.on("task:new", (task: Task) => {
      // Only care if it's for this project
      if (task.projectId === projectId) {
        setTasks(prev => {
          if (prev.some(t => t.id === task.id)) return prev;
          return [task, ...prev];
        });
      }
    });

    socket.on("task:update", (task: Task) => {
      if (task.projectId === projectId) {
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, ...task } : t));
      }
    });

    socket.on("task:delete", ({ taskId }) => {
      setTasks(prev => prev.filter(t => t.id !== taskId));
    });

    return () => {
      socket.off("task:new");
      socket.off("task:update");
      socket.off("task:delete");
    };
  }, [session?.user?.id, projectId]);

  const handleAddTask = async (status: string) => {
    if (!newTaskTitle.trim()) {
      setIsAdding(null);
      return;
    }

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTaskTitle,
          description: newTaskDesc,
          deadline: newTaskDeadline || null,
          status,
          projectId,
          tags: "New Task",
          leadId: newTaskLead?.id,
          assigneeIds: newTaskAssignees.map(a => a.id)
        })
      });

      if (res.ok) {
        const newTask = await res.json();
        setTasks(prev => [newTask, ...prev]);

        // Emit socket
        const socket = getSocket(session?.user?.id || "");
        socket.emit("task:new", newTask);
      }
    } catch (e) {
      console.error("Failed to add task", e);
    } finally {
      setNewTaskTitle("");
      setNewTaskDesc("");
      setNewTaskDeadline("");
      setNewTaskLead(null);
      setNewTaskAssignees([]);
      setIsAdding(null);
    }
  };

  const handleCompleteTask = async (task: Task) => {
    const nextStatus = getNextStatus(task.status);
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) {
        const updated = await res.json();
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
        if (selectedTask?.id === updated.id) setSelectedTask(updated);

        const socket = getSocket(session?.user?.id || "");
        socket.emit("task:update", updated);
        
        // Emit live activity for HODs
        socket.emit("task:activity", {
          userName: session?.user?.name || "Someone",
          taskId: updated.id,
          taskTitle: updated.title,
          oldStatus: COLUMNS.find(c => c.id === task.status)?.label || task.status,
          newStatus: COLUMNS.find(c => c.id === nextStatus)?.label || nextStatus,
          projectId: updated.projectId
        });
      }
    } catch (error) {
      console.error("Failed to complete task", error);
    }
  };

  const notifyOverdueFallback = (task: Task) => {
    if (task.overdueNotified || task.status === "Completed") return; // Avoid spam client side checks
    
    // Optimistic fallback just to prevent loop while it saves
    task.overdueNotified = true;
    
    fetch("/api/tasks/notify-overdue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId: task.id })
    }).catch(console.error);
  };

  const handlePostComment = async () => {
    if (!selectedTask || !commentText.trim()) return;
    try {
      const res = await fetch(`/api/tasks/${selectedTask.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: commentText.trim() })
      });
      if (res.ok) {
        const comment = await res.json();
        const updatedTask = { ...selectedTask, comments: [...(selectedTask.comments || []), comment] };
        setSelectedTask(updatedTask);
        setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
        setCommentText("");
      }
    } catch(err) {
      console.error(err);
    }
  };

  const statusColors: Record<string, string> = {
    'DevOps': 'tag-blue',
    'Developer': 'tag-cyan',
    'Designer': 'tag-purple',
    'Cyber Security': 'tag-green',
    'New Task': 'tag-orange'
  };

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
      {/* Kanban Toolbar */}
      <div style={{ padding: "0 0 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <div style={{ display: "flex", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "4px" }}>
            <button onClick={() => setZoom(Math.max(0.5, zoom - 0.1))} style={{ width: 32, height: 32, border: "none", background: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 8 }} onMouseEnter={e => e.currentTarget.style.background = "var(--background)"} onMouseLeave={e => e.currentTarget.style.background = "none"}>-</button>
            <div style={{ width: 60, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800 }}>{Math.round(zoom * 100)}%</div>
            <button onClick={() => setZoom(Math.min(1.5, zoom + 0.1))} style={{ width: 32, height: 32, border: "none", background: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 8 }} onMouseEnter={e => e.currentTarget.style.background = "var(--background)"} onMouseLeave={e => e.currentTarget.style.background = "none"}>+</button>
          </div>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }}><Plus size={14} style={{ transform: 'rotate(45deg)' }} /></span>
            <input 
              type="text" 
              placeholder="Filter tasks..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ padding: "8px 12px 8px 32px", fontSize: 13, borderRadius: 12, border: "1px solid var(--border)", background: "var(--surface)", outline: "none", width: 220 }}
            />
          </div>
        </div>
      </div>

      <div id="tour-kanban-board" className="board-container custom-scrollbar" style={{ display: "flex", overflowX: "auto", gap: 16, paddingBottom: 24, flex: 1 }}>
        <div style={{ display: "flex", gap: 16, transform: `scale(${zoom})`, transformOrigin: "top left", width: `${100/zoom}%`, height: `${100/zoom}%` }}>

      {COLUMNS.map((col) => {
        const colTasks = tasks.filter((t) => t.status === col.id);
        return (
          <div key={col.id} className="column animate-fade-in" style={{ flexShrink: 0, width: 320, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, padding: 16 }}>
            <div className="column-header" title={col.desc} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, cursor: "help" }}>
              <div className="column-title" style={{ fontWeight: 800, fontSize: 13, textTransform: "capitalize", display: "flex", alignItems: "center", gap: 8, color: "var(--foreground)" }}>
                {col.label} <span style={{ color: "var(--muted)", fontWeight: 400, fontSize: 12 }}>{colTasks.length}</span>
              </div>
              <button className="icon-btn" style={{ background: 'none', color: 'var(--muted)' }}><MoreVertical size={14}/></button>
            </div>

            {isAdding === col.id ? (
              <div className="task-card" style={{ marginBottom: 16, background: "var(--background)", padding: 12, borderRadius: 12, border: "1px solid var(--border)" }}>
                <input
                  autoFocus
                  type="text"
                  placeholder="Task title..."
                  style={{ width: "100%", marginBottom: 8, fontSize: 14, padding: '8px', background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, outline: "none" }}
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                />
                <textarea
                  placeholder="Description..."
                  style={{ width: "100%", marginBottom: 8, fontSize: 12, padding: '8px', background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, outline: "none", resize: "none" }}
                  rows={2}
                  value={newTaskDesc}
                  onChange={(e) => setNewTaskDesc(e.target.value)}
                />
                <input 
                  type="date"
                  style={{ width: "100%", marginBottom: 8, fontSize: 12, padding: '8px', background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, outline: "none" }}
                  value={newTaskDeadline}
                  onChange={(e) => setNewTaskDeadline(e.target.value)}
                  title="Deadline"
                />
                {can('tasks', 'assignTasks') && (
                  <div style={{ marginBottom: 12 }}>
                    <UserPicker
                      label="Project Lead (Crown Icon)"
                      single
                      selectedUsers={newTaskLead ? [newTaskLead] : []}
                      onSelect={setNewTaskLead}
                      onRemove={() => setNewTaskLead(null)}
                      placeholder="Select Lead..."
                    />
                    <div style={{ marginTop: 12 }}>
                      <UserPicker
                        label="Team members"
                        selectedUsers={newTaskAssignees}
                        onSelect={u => setNewTaskAssignees([...newTaskAssignees, u])}
                        onRemove={id => setNewTaskAssignees(newTaskAssignees.filter(a => a.id !== id))}
                        placeholder="Add members..."
                      />
                    </div>
                  </div>
                )}
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn btn-primary" style={{ padding: "4px 12px", fontSize: 11 }} onClick={() => handleAddTask(col.id)}>Save</button>
                  <button className="btn btn-ghost" style={{ padding: "4px 12px", fontSize: 11 }} onClick={() => setIsAdding(null)}>Cancel</button>
                </div>
              </div>
            ) : (
              can('tasks', 'editTasks') && (
                <button id="tour-create-task" className="add-task-btn" onClick={() => setIsAdding(col.id)} style={{ width: "100%", padding: "10px", display: "flex", alignItems: "center", gap: 8, background: "transparent", border: "1px dashed var(--border)", borderRadius: 12, color: "var(--muted)", fontWeight: 600, fontSize: 13, cursor: "pointer", transition: "all 0.2s", marginBottom: 16 }}>
                  <Plus size={16} /> Add new task
                </button>
              )
            )}

            <div className="cards-list" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {colTasks.map((task) => {
                let progress = 0;
                let color = "#22c55e"; // green
                let isOverdue = false;
                
                if (task.deadline && task.status !== "Completed") {
                  const start = new Date(task.createdAt).getTime();
                  const end = new Date(task.deadline).getTime();
                  const now = Date.now();
                  const total = end - start;
                  const elapsed = now - start;
                  
                  progress = total > 0 ? Math.min(100, Math.max(0, (elapsed / total) * 100)) : 100;
                  
                  if (now > end) {
                    isOverdue = true;
                    color = "#ef4444"; // red
                    notifyOverdueFallback(task);
                  } else if (progress > 90) color = "#ea580c"; // dark orange
                  else if (progress > 75) color = "#f97316"; // orange
                  else if (progress > 50) color = "#eab308"; // yellow
                }

                return (
                  <motion.div 
                    key={task.id} 
                    id={`task-${task.id}`}
                    layoutId={task.id}
                    animate={highlighted === task.id ? { 
                        boxShadow: ["0 0 0px var(--primary)", "0 0 20px var(--primary)", "0 0 0px var(--primary)"],
                        scale: [1, 1.02, 1],
                        borderColor: ["var(--border)", "var(--primary)", "var(--border)"]
                    } : {}}
                    transition={{ duration: 1, repeat: highlighted === task.id ? Infinity : 0 }}
                    className="task-card" 
                    style={{ 
                        background: "var(--background)", padding: 16, borderRadius: 16, 
                        border: highlighted === task.id ? "2px solid var(--primary)" : "1px solid var(--border)", 
                        cursor: "pointer", transition: "all 0.2s", position: "relative",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.03)"
                    }} 
                    onClick={() => setSelectedTask(task)}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                        <span style={{ fontSize: 11, color: "var(--muted)", fontWeight: 500 }}>
                            {new Date(task.deadline || task.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                        </span>
                        <div className="avatar-group" style={{ display: "flex", alignItems: "center" }}>
                            {task.lead && (
                                <div key={task.lead.id} style={{ position: 'relative' }}>
                                    <div style={{ width: 26, height: 26, borderRadius: "50%", background: "var(--primary)", border: "2px solid white", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 800 }}>
                                    {getInitials(task.lead.name)}
                                    </div>
                                    <div style={{ position: 'absolute', top: -4, right: -4, width: 8, height: 8, borderRadius: '50%', background: '#EF4444', border: '1px solid white' }} />
                                </div>
                            )}
                        </div>
                    </div>

                    <h3 className="task-title" style={{ fontSize: 14, fontWeight: 600, marginBottom: 16, color: "#1e293b", lineHeight: 1.4 }}>{task.title}</h3>
                    
                    <div style={{ borderTop: "1px dashed #e2e8f0", paddingTop: 12, marginTop: 12, display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {task.tags?.split(",").map(t => t.trim()).map((tag, i) => (
                        <span key={i} className={`tag ${statusColors[tag] || 'tag-blue'}`} style={{ fontSize: 10, padding: "3px 8px", borderRadius: 6, fontWeight: 700 }}>
                          {tag}
                        </span>
                      ))}
                      {isOverdue && (
                        <span style={{ display: "flex", alignItems: "center", color: "#ef4444", background: "#fef2f2", padding: "3px 8px", borderRadius: 6, fontSize: 10, fontWeight: 800 }}>
                          Urgent
                        </span>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Expanded Task Modal (Image 2 Style) */}
      <AnimatePresence>
      {selectedTask && (
        <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
            <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                style={{ background: "#FFFFFF", width: "100%", maxWidth: 1000, borderRadius: 24, overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "0 50px 100px -20px rgba(0,0,0,0.3)" }}
            >
                {/* Modal Header */}
                <div style={{ padding: "16px 32px", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                    <div style={{ display: "flex", gap: 32, alignItems: "center" }}>
                        <div style={{ borderBottom: "2px solid #3b82f6", paddingBottom: 4 }}>
                            <span style={{ fontSize: 12, fontWeight: 700, color: "#1e293b", textTransform: "uppercase" }}>
                                {new Date(selectedTask.deadline || selectedTask.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}
                            </span>
                        </div>
                        <div style={{ opacity: 0.5 }}>
                            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>$ PROJECT BUDGET</span>
                        </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ textAlign: 'right', marginRight: 4 }}>
                            <div style={{ fontSize: 13, fontWeight: 800, color: "#1e293b" }}>{selectedTask.lead?.name}</div>
                            <div style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: 'uppercase' }}>Project Lead</div>
                        </div>
                        <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#3b82f6", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800 }}>
                            {selectedTask.lead?.name?.[0].toUpperCase()}
                        </div>
                        <button onClick={() => setSelectedTask(null)} style={{ marginLeft: 16, background: "none", border: "none", color: "#94a3b8", cursor: "pointer" }}><X size={24}/></button>
                    </div>
                </div>

                <div style={{ display: "flex", flex: 1, height: 600 }}>
                    {/* Left Panel: Description */}
                    <div style={{ width: "35%", borderRight: "1px solid #f1f5f9", padding: 40, display: "flex", flexDirection: "column", gap: 32 }}>
                        <div style={{ display: "flex", gap: 12 }}>
                            <button className="icon-btn" style={{ background: '#f8fafc', border: '1px solid #e2e8f0', width: 32, height: 32 }}><Paperclip size={14}/></button>
                            <button className="icon-btn" style={{ background: '#f8fafc', border: '1px solid #e2e8f0', width: 32, height: 32 }}><Users size={14}/></button>
                        </div>

                        <div>
                            <h2 style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", marginBottom: 20, lineHeight: 1.3 }}>{selectedTask.title}</h2>
                            <p style={{ fontSize: 14, color: "#64748b", lineHeight: 1.8 }}>
                                {selectedTask.description || "Project details and client requirements will appear here."}
                                <br/><br/>
                                Once complete, the project will be moved to final review.
                            </p>
                        </div>

                        <div style={{ display: "flex", gap: 8 }}>
                             {selectedTask.tags?.split(",").map((t: string, i: number) => (
                                 <span key={i} style={{ background: '#eff6ff', color: '#1d4ed8', padding: '6px 16px', borderRadius: 8, fontSize: 12, fontWeight: 700 }}>{t.trim()}</span>
                             ))}
                        </div>
                    </div>

                    {/* Right Panel: Discussion (Image 2) */}
                    <div style={{ background: "#f8fafc", flex: 1, display: "flex", flexDirection: "column" }}>
                        <div style={{ flex: 1, overflowY: "auto", padding: 40, display: "flex", flexDirection: "column", gap: 24 }}>
                             <div style={{ textAlign: "center", position: "relative", margin: "20px 0" }}>
                                <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: "1px", background: "#e2e8f0" }} />
                                <span style={{ position: "relative", background: "#f8fafc", padding: "0 16px", fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase" }}>NEW DISCUSSION</span>
                             </div>

                             {selectedTask.comments?.map((c: TaskComment) => (
                                <div key={c.id} style={{ alignSelf: c.author.id === session?.user?.id ? "flex-end" : "flex-start", maxWidth: "80%" }}>
                                    <div style={{ display: "flex", gap: 12, flexDirection: c.author.id === session?.user?.id ? "row-reverse" : "row" }}>
                                        <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#3b82f6", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, flexShrink: 0 }}>
                                            {getInitials(c.author.name)}
                                        </div>
                                        <div style={{ background: "white", padding: 20, borderRadius: 20, border: "1px solid #e2e8f0", boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)" }}>
                                            <p style={{ margin: 0, fontSize: 13, color: "#334155", lineHeight: 1.5 }}>{c.content}</p>
                                        </div>
                                    </div>
                                    <div style={{ textAlign: c.author.id === session?.user?.id ? "right" : "left", marginTop: 8, fontSize: 10, fontWeight: 700, color: "#94a3b8" }}>{new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • REPLY</div>
                                </div>
                             ))}
                             
                             {(!selectedTask.comments || selectedTask.comments.length === 0) && (
                                 <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                                     <MessageSquare size={48} style={{ opacity: 0.1, marginBottom: 16 }} />
                                     <p style={{ fontSize: 14, fontWeight: 600 }}>Start the discussion for this task</p>
                                 </div>
                             )}
                        </div>

                        {/* Comment Input */}
                        <div style={{ padding: "24px 40px", background: "white", borderTop: "1px solid #f1f5f9" }}>
                            <div style={{ background: "#f8fafc", borderRadius: 16, padding: "12px 20px", display: "flex", alignItems: "center", gap: 16 }}>
                                <textarea 
                                    rows={1}
                                    placeholder="Type your message..."
                                    value={commentText}
                                    onChange={(e) => setCommentText(e.target.value)}
                                    style={{ flex: 1, background: "none", border: "none", outline: "none", fontSize: 14, fontWeight: 600, color: "#1e293b", resize: "none" }}
                                    onKeyDown={e => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                            handlePostComment();
                                        }
                                    }}
                                />
                                <div style={{ display: "flex", gap: 12 }}>
                                    <button style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer" }}><Paperclip size={18}/></button>
                                    <button onClick={handlePostComment} style={{ background: "none", border: "none", color: "#3b82f6", cursor: "pointer" }}><Send size={18} /></button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </motion.div>
        </div>
      )}
      </AnimatePresence>
      </div>
    </div>
  </div>
  );
}
