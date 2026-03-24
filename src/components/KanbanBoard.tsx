"use client";

import { MessageSquare, Plus, CheckCircle, Clock, AlertTriangle, ChevronRight, X, Send, Calendar, Users, Crown } from "lucide-react";
import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { getSocket } from "@/lib/socket";
import { usePerms } from "@/context/PermissionContext";
import UserPicker from "@/components/UserPicker";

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
  const [commentText, setCommentText] = useState("");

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

        // Emit socket update
        const socket = getSocket(session?.user?.id || "");
        socket.emit("task:update", updated);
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
    <div id="tour-kanban-board" className="board-container" style={{ display: "flex", overflowX: "auto", gap: 16, paddingBottom: 24 }}>
      {COLUMNS.map((col) => {
        const colTasks = tasks.filter((t) => t.status === col.id);
        return (
          <div key={col.id} className="column animate-fade-in" style={{ flexShrink: 0, width: 320, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, padding: 16 }}>
            <div className="column-header" title={col.desc} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, cursor: "help" }}>
              <div className="column-title" style={{ fontWeight: 800, fontSize: 13, textTransform: "uppercase", display: "flex", alignItems: "center", gap: 8, color: "var(--foreground)" }}>
                <span style={{ color: "var(--muted)" }}>⋮</span>
                {col.label}
              </div>
              <span className="column-count" style={{ background: "var(--muted-bg)", padding: "2px 8px", borderRadius: 12, fontSize: 12, fontWeight: 700 }}>
                {colTasks.length}
              </span>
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
                      label="Task Lead (Crown Icon)"
                      single
                      selectedUsers={newTaskLead ? [newTaskLead] : []}
                      onSelect={setNewTaskLead}
                      onRemove={() => setNewTaskLead(null)}
                      placeholder="Select Lead..."
                    />
                    <div style={{ marginTop: 12 }}>
                      <UserPicker
                        label="Teammates"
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
                  <div key={task.id} className="task-card" style={{ background: "var(--background)", padding: 16, borderRadius: 12, border: "1px solid var(--border)", cursor: "pointer", transition: "all 0.2s" }} onClick={() => setSelectedTask(task)}>
                    <div className="tag-list" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
                      {task.tags?.split(",").map(t => t.trim()).map((tag, i) => (
                        <span key={i} className={`tag ${statusColors[tag] || 'tag-blue'}`} style={{ fontSize: 10, padding: "2px 8px", borderRadius: 10, background: "var(--muted-bg)", fontWeight: 600 }}>
                          {tag}
                        </span>
                      ))}
                      {isOverdue && (
                        <span title="Missed Deadline!" style={{ display: "flex", alignItems: "center", color: "#ef4444", background: "#ef444420", padding: "2px 6px", borderRadius: 10, fontSize: 10, fontWeight: 800 }}>
                          <AlertTriangle size={12} style={{ marginRight: 4 }} /> Overdue
                        </span>
                      )}
                    </div>

                    <h3 className="task-title" style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>{task.title}</h3>
                    
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                        <span style={{ fontSize: 10, color: "var(--muted)" }}>
                            Added {new Date(task.createdAt).toLocaleDateString()}
                        </span>
                    </div>

                    {task.deadline && task.status !== "Completed" && (
                      <div title={`Deadline Progress`} style={{ marginBottom: 16 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, fontWeight: 700, marginBottom: 4, color: isOverdue ? "#ef4444" : "var(--muted)" }}>
                          <span>Deadline</span>
                          <span>{new Date(task.deadline).toLocaleDateString()}</span>
                        </div>
                        <div style={{ width: "100%", background: "var(--muted-bg)", height: 6, borderRadius: 10, overflow: "hidden" }}>
                          <div style={{ width: `${progress}%`, background: color, height: "100%", transition: "all 0.3s" }} />
                        </div>
                      </div>
                    )}

                    <div className="task-footer" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--border)", paddingTop: 12 }}>
                      <div className="avatar-group" style={{ display: "flex", alignItems: "center", marginLeft: 4 }}>
                        {task.lead && (
                          <div title={`Lead: ${task.lead.name}`} style={{ position: "relative", zIndex: 10 }}>
                            <div style={{ width: 28, height: 28, borderRadius: "50%", background: "linear-gradient(135deg, #f59e0b, #d97706)", border: "2px solid var(--background)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 900, boxShadow: "0 2px 5px rgba(245, 158, 11, 0.3)" }}>
                              {task.lead.name?.[0].toUpperCase()}
                            </div>
                            <div style={{ position: "absolute", top: -4, right: -4, background: "white", borderRadius: "50%", width: 14, height: 14, display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid #fef3c7" }}>
                              <Crown size={10} color="#d97706" fill="#d97706" />
                            </div>
                          </div>
                        )}
                        {task.assignees?.map((user) => (
                          <div key={user.id} title={user.name || "User"} style={{ width: 24, height: 24, borderRadius: "50%", background: "var(--primary)", border: "2px solid var(--background)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, marginLeft: task.lead ? -6 : 0 }}>
                            {user.image ? <img src={user.image} alt="Avatar" style={{width: 20, height: 20, borderRadius: "50%"}} /> : user.name?.[0].toUpperCase() || user.email?.[0].toUpperCase()}
                          </div>
                        ))}
                      </div>
                      
                      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: "var(--muted)", fontWeight: 600 }}>
                            <MessageSquare size={14} /> {task.comments?.length || 0}
                          </div>
                      </div>
                    </div>

                    {task.status !== "Completed" && can('tasks', 'editTasks') && (
                        <button onClick={(e) => { e.stopPropagation(); handleCompleteTask(task); }} style={{ width: "100%", marginTop: 12, padding: "6px", background: "var(--primary-light)", color: "var(--primary)", border: "none", borderRadius: 8, fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, cursor: "pointer" }}>
                            <CheckCircle size={14} /> Mark Complete <ChevronRight size={14}/>
                        </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Task Details Modal */}
      {selectedTask && (
        <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "flex-end" }}>
            <div className="animate-slide-in-right" style={{ background: "var(--surface)", width: "100%", maxWidth: 500, height: "100%", borderLeft: "1px solid var(--border)", display: "flex", flexDirection: "column", boxShadow: "-20px 0 50px rgba(0,0,0,0.2)" }}>
                <div style={{ padding: "24px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <span style={{ fontSize: 12, fontWeight: 800, background: "var(--primary-light)", color: "var(--primary)", padding: "4px 10px", borderRadius: 12, textTransform: "uppercase" }}>{selectedTask.status}</span>
                        <span style={{ fontSize: 14, fontWeight: 700, color: "var(--muted)" }}>Task Details</span>
                    </div>
                    <button className="icon-btn" onClick={() => setSelectedTask(null)}><X size={20} /></button>
                </div>
                
                <div style={{ flex: 1, overflowY: "auto", padding: 24 }}>
                    <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 16 }}>{selectedTask.title}</h2>
                    <p style={{ fontSize: 14, color: "var(--foreground)", background: "var(--muted-bg)", padding: 16, borderRadius: 12, lineHeight: 1.6, marginBottom: 32 }}>
                        {selectedTask.description || "No description provided."}
                    </p>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 32 }}>
                        <div style={{ border: "1px solid var(--border)", padding: 16, borderRadius: 12 }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}><Calendar size={14}/> Created</div>
                            <div style={{ fontSize: 14, fontWeight: 600 }}>{new Date(selectedTask.createdAt).toLocaleString()}</div>
                        </div>
                        <div style={{ border: "1px solid var(--border)", padding: 16, borderRadius: 12 }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}><Clock size={14}/> Deadline</div>
                            <div style={{ fontSize: 14, fontWeight: 600 }}>{selectedTask.deadline ? new Date(selectedTask.deadline).toLocaleString() : "None"}</div>
                        </div>
                    </div>

                    <h4 style={{ fontSize: 13, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}><Users size={16}/> Assignees</h4>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 32 }}>
                        {selectedTask.assignees?.map(u => (
                            <div key={u.id} style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--muted-bg)", padding: "6px 12px", borderRadius: 20, border: "1px solid var(--border)" }}>
                                <div style={{ width: 20, height: 20, borderRadius: "50%", background: "var(--primary)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 800 }}>
                                    {u.name?.[0].toUpperCase()}
                                </div>
                                <span style={{ fontSize: 13, fontWeight: 600 }}>{u.name}</span>
                            </div>
                        ))}
                    </div>

                    <h4 style={{ fontSize: 13, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}><MessageSquare size={16}/> Discussion</h4>
                    <div style={{ display: "flex", flexDirection: "column", gap: 16, marginBottom: 24 }}>
                        {selectedTask.comments?.map(c => (
                            <div key={c.id} style={{ background: "var(--muted-bg)", padding: 16, borderRadius: 12, border: "1px solid var(--border)" }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                        <div style={{ width: 20, height: 20, borderRadius: "50%", background: "var(--primary)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700 }}>
                                            {c.author.name?.[0].toUpperCase()}
                                        </div>
                                        <span style={{ fontSize: 13, fontWeight: 700 }}>{c.author.name}</span>
                                    </div>
                                    <span style={{ fontSize: 11, color: "var(--muted)", fontWeight: 500 }}>{new Date(c.createdAt).toLocaleString()}</span>
                                </div>
                                <p style={{ fontSize: 14, color: "var(--foreground)", whiteSpace: "pre-wrap", margin: 0 }}>{c.content}</p>
                            </div>
                        ))}
                        {(!selectedTask.comments || selectedTask.comments.length === 0) && (
                            <div style={{ fontSize: 13, color: "var(--muted)", fontStyle: "italic", textAlign: "center", padding: 24 }}>No comments yet. Start the discussion!</div>
                        )}
                    </div>
                </div>

                <div style={{ padding: 24, borderTop: "1px solid var(--border)", background: "var(--background)" }}>
                    <div style={{ display: "flex", gap: 12 }}>
                        <textarea 
                            rows={2}
                            placeholder="Add a comment..."
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                            style={{ flex: 1, padding: 12, borderRadius: 12, border: "1px solid var(--border)", background: "var(--surface)", fontSize: 13, outline: "none", resize: "none" }}
                            onKeyDown={e => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handlePostComment();
                                }
                            }}
                        />
                        <button onClick={handlePostComment} className="btn btn-primary" style={{ padding: "0 20px", borderRadius: 12 }}>
                            <Send size={18} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
      )}
    </div>
  );
}
