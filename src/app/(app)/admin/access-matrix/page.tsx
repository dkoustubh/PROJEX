"use client";

export const dynamic = 'force-dynamic';

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import {
  Shield, Users, ChevronDown, ChevronRight, Save, RotateCcw,
  LayoutDashboard, ClipboardList, Folder, BarChart3, Settings,
  Bell, Send, FileSpreadsheet, Eye, Edit2, UserPlus, Trash2,
  MessageSquare, AlertTriangle, X, Check, Search, LayoutGrid, List
} from "lucide-react";

const DEPARTMENTS = ["IT", "Mechanical Design", "Electrical Design", "Finance", "HR", "QUALITY", "PRODUCTION", "LOGISTICS", "ACCOUNTS", "R&D", "Projects"];

const CATEGORY_META: Record<string, { label: string; icon: any; color: string; bg: string }> = {
  navbar: { label: "Navbar & Global Controls", icon: LayoutDashboard, color: "#3b82f6", bg: "#eff6ff" },
  sidebar: { label: "Sidebar Navigation Items", icon: ClipboardList, color: "#8b5cf6", bg: "#f5f3ff" },
  tracker: { label: "Daily Tracker Capabilities", icon: FileSpreadsheet, color: "#22c55e", bg: "#f0fdf4" },
  tasks: { label: "Task Board Capabilities", icon: Edit2, color: "#f59e0b", bg: "#fffbeb" },
};

const PERM_LABELS: Record<string, string> = {
  // Navbar
  cron: "Cron Status Indicator",
  reminderSummary: "Activity Reminder Summary Button (5:00 PM)",
  diagnostics: "Diagnostics / Stethoscope Icon",
  globalSearch: "Global Search / Search Bar",
  
  // Sidebar
  dailyTracker: "Daily Tracker Link",
  teamDashboard: "Team Dashboard Link",
  masterArchive: "Master Archive Link",
  manageProjects: "Manage Projects Link",
  deptAnalytics: "Department Analytics Link",
  approvals: "Approvals Link",
  userStats: "User Stats Link",
  accessMatrix: "Access Matrix Link",
  createNewProject: "Create New Project Button (Sidebar)",
  myTasks: "My Tasks Board Link",
  teamChat: "Team Chat Link",
  masterArchiveSidebar: "Master Archive (Sidebar)",
  
  // Tracker
  sendReminders: "Send Reminders Button",
  exportReports: "Export / Download Reports",
  adminEdit: "Edit Other Users' Submissions",
  
  // Tasks
  assignTasks: "Assign Tasks to Team members",
  editTasks: "Edit Existing Task Details",
  deleteTasks: "Delete Tasks",
};

export default function AccessMatrixPage() {
  const [mounted, setMounted] = useState(false);
  const { data: session, status } = useSession();
  const [users, setUsers] = useState<any[]>([]);
  const [defaults, setDefaults] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [selectedDept, setSelectedDept] = useState("");
  const [expandedUser, setExpandedUser] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (status === "unauthenticated") {
      // Redirect or handle
    }
  }, [status]);

  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({});
  const [searchText, setSearchText] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [rosterView, setRosterView] = useState<"grid" | "list">("grid");
  const [editingUser, setEditingUser] = useState<any>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const isAdmin = session?.user?.role === "ADMIN";

  useEffect(() => {
    if (session?.user?.role === "HOD") setSelectedDept((session.user as any).department);
  }, [session]);

  useEffect(() => {
    fetchMatrix();
  }, [selectedDept]);

  const fetchMatrix = async () => {
    setLoading(true);
    try {
      const url = `/api/admin/access-matrix${selectedDept ? `?dept=${selectedDept}` : ""}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users);
        setDefaults(data.defaults);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const togglePerm = (userId: string, category: string, key: string) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        const perms = { ...u.permissions };
        perms[category] = { ...perms[category], [key]: !perms[category]?.[key] };
        return { ...u, permissions: perms };
      }),
    );
  };

  const toggleAllInCategory = (userId: string, category: string, value: boolean) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        const perms = { ...u.permissions };
        const catPerms = { ...perms[category] };
        Object.keys(catPerms).forEach((k) => (catPerms[k] = value));
        perms[category] = catPerms;
        return { ...u, permissions: perms };
      }),
    );
  };

  const resetPerms = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        return { ...u, permissions: JSON.parse(JSON.stringify(defaults)) };
      }),
    );
  };

  const savePerms = async (userId: string) => {
    const user = users.find((u) => u.id === userId);
    if (!user) return;
    setSaving(userId);
    try {
      const res = await fetch("/api/admin/access-matrix", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, permissions: user.permissions }),
      });
      if (res.ok) {
        setSuccessMsg(`Permissions saved for ${user.name}`);
        setTimeout(() => setSuccessMsg(""), 3000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(null);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm("Are you sure you want to delete this user? This cannot be undone.")) return;
    setDeletingId(userId);
    try {
      const res = await fetch(`/api/admin/users?userId=${userId}`, { method: "DELETE" });
      if (res.ok) {
        setUsers(prev => prev.filter(u => u.id !== userId));
        setSuccessMsg("User deleted successfully");
        setTimeout(() => setSuccessMsg(""), 3000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setDeletingId(null);
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      const res = await fetch("/api/admin/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: editingUser.id,
          name: editingUser.name,
          employeeId: editingUser.employeeId,
          role: editingUser.role,
          department: editingUser.department
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        setUsers(prev => prev.map(u => u.id === updated.id ? { ...u, ...updated } : u));
        setEditingUser(null);
        setSuccessMsg("User credentials updated");
        setTimeout(() => setSuccessMsg(""), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredUsers = users.filter((u) => {
    if (searchText && !u.name?.toLowerCase().includes(searchText.toLowerCase()) && !u.employeeId?.toLowerCase().includes(searchText.toLowerCase())) return false;
    return true;
  });

  const getPermCount = (perms: any) => {
    let on = 0, total = 0;
    Object.values(perms || {}).forEach((cat: any) => {
      if (typeof cat === "object") {
        Object.values(cat).forEach((v) => {
          total++;
          if (v) on++;
        });
      }
    });
    return { on, total };
  };

  if (!mounted) return null;

  return (
    <div style={{ padding: "32px 40px", maxWidth: 1400, margin: "0 auto", width: "100%", display: "flex", flexDirection: "column" }}>
      {/* Success Toast */}
      {successMsg && (
        <div style={{
          position: "fixed", top: 32, right: 32, zIndex: 9999,
          background: "#10b981", color: "white", padding: "14px 24px",
          borderRadius: 14, boxShadow: "0 10px 30px rgba(16,185,129,0.3)",
          display: "flex", alignItems: "center", gap: 10, fontSize: 14, fontWeight: 700,
          animation: "slideIn 0.3s ease-out"
        }}>
          <Check size={18} /> {successMsg}
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)' }}>
          <div style={{ background: 'white', padding: 32, borderRadius: 24, width: '100%', maxWidth: 450, boxShadow: '0 20px 50px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Edit User Credentials</h3>
              <button onClick={() => setEditingUser(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleUpdateUser} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#64748b', display: 'block', marginBottom: 6 }}>Full Name</label>
                <input required value={editingUser.name} onChange={e => setEditingUser({ ...editingUser, name: e.target.value })} style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 14, outline: 'none' }} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#64748b', display: 'block', marginBottom: 6 }}>Employee ID</label>
                <input required value={editingUser.employeeId} onChange={e => setEditingUser({ ...editingUser, employeeId: e.target.value })} style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 14, outline: 'none' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#64748b', display: 'block', marginBottom: 6 }}>Role</label>
                  <select value={editingUser.role} onChange={e => setEditingUser({ ...editingUser, role: e.target.value })} style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 14, outline: 'none' }}>
                    <option value="USER">USER</option>
                    <option value="HOD">HOD</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#64748b', display: 'block', marginBottom: 6 }}>Department</label>
                  <select value={editingUser.department} onChange={e => setEditingUser({ ...editingUser, department: e.target.value })} style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 14, outline: 'none' }}>
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <button type="submit" style={{ marginTop: 8, padding: '14px', background: '#1e293b', color: 'white', border: 'none', borderRadius: 12, fontWeight: 700, cursor: 'pointer' }}>Update User</button>
            </form>
          </div>
        </div>
      )}

      {/* Page Header */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 8 }}>
          <div style={{ background: "#1e293b", padding: 10, borderRadius: 14, color: "#fff" }}><Shield size={24} /></div>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 900, color: "#0f172a", margin: 0, letterSpacing: "-0.02em" }}>Access Matrix Control</h1>
            <p style={{ fontSize: 14, color: "#64748b", margin: "4px 0 0", fontWeight: 500 }}>
              Configure granular sidebar, navbar, and feature-level permissions for department members.
            </p>
          </div>
        </div>
      </div>

      {/* Controls Row */}
      <div style={{ display: "flex", gap: 12, marginBottom: 16, alignItems: "center" }}>
        {isAdmin && (
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            style={{ padding: "10px 16px", borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 13, fontWeight: 700, outline: "none", cursor: "pointer", minWidth: 180 }}
          >
            <option value="">All Departments</option>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        )}
        <div style={{ position: "relative", flex: 1 }}>
          <Search size={14} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
          <input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search employee by name or ID..."
            style={{ width: "100%", padding: "10px 14px 10px 38px", borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 13, fontWeight: 600, outline: "none" }}
          />
        </div>
        <div style={{ display: "flex", background: "#f1f5f9", borderRadius: 10, border: "1px solid #e2e8f0", overflow: "hidden" }}>
          <button onClick={() => setRosterView("grid")} style={{ padding: "8px 14px", border: "none", background: rosterView === "grid" ? "#1e293b" : "transparent", color: rosterView === "grid" ? "white" : "#64748b", cursor: "pointer", display: "flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 700 }}>
            <LayoutGrid size={14} /> Grid
          </button>
          <button onClick={() => setRosterView("list")} style={{ padding: "8px 14px", border: "none", background: rosterView === "list" ? "#1e293b" : "transparent", color: rosterView === "list" ? "white" : "#64748b", cursor: "pointer", display: "flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 700 }}>
            <List size={14} /> List
          </button>
        </div>
        <div style={{ padding: "10px 16px", background: "#f8fafc", borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12, fontWeight: 800, color: "#64748b" }}>
          {filteredUsers.length} users
        </div>
      </div>

      {/* Users */}
      {loading ? (
        <div style={{ textAlign: "center", padding: 80, color: "#94a3b8", fontSize: 16, fontWeight: 600 }}>Loading access matrix...</div>
      ) : filteredUsers.length === 0 ? (
        <div style={{ textAlign: "center", padding: 80 }}>
          <Users size={48} color="#cbd5e1" />
          <p style={{ color: "#94a3b8", fontSize: 16, fontWeight: 600, marginTop: 16 }}>No users found{selectedDept ? ` in ${selectedDept}` : ""}.</p>
          <p style={{ color: "#cbd5e1", fontSize: 13 }}>Try selecting a different department or adjusting the search.</p>
        </div>
      ) : (
        <>
          {/* USER ROSTER — Grid or List view */}
          {rosterView === "grid" ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12, marginBottom: 24, borderRadius: 16, background: "#f8fafc", padding: 16, border: "1px solid #e2e8f0" }}>
              {filteredUsers.map((user) => {
                const counts = getPermCount(user.permissions);
                const isSelected = expandedUser === user.id;
                return (
                  <div key={user.id} onClick={() => setExpandedUser(isSelected ? null : user.id)}
                    style={{
                      background: isSelected ? "#eff6ff" : "#fff", border: "1.5px solid",
                      borderColor: isSelected ? "#3b82f6" : "#e2e8f0", borderRadius: 14,
                      padding: "14px 16px", cursor: "pointer", transition: "all 0.2s",
                      boxShadow: isSelected ? "0 4px 12px rgba(59,130,246,0.1)" : "none",
                      position: 'relative'
                    }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, position: 'absolute', top: 12, right: 12 }}>
                      <button onClick={(e) => { e.stopPropagation(); setEditingUser(user); }} style={{ background: 'none', border: 'none', padding: 4, cursor: 'pointer', color: '#64748b' }}><Edit2 size={12} /></button>
                      <button onClick={(e) => { e.stopPropagation(); handleDeleteUser(user.id); }} style={{ background: 'none', border: 'none', padding: 4, cursor: 'pointer', color: '#ef4444' }}><Trash2 size={12} /></button>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                      <div style={{ width: 36, height: 36, borderRadius: 10, background: "#1e293b10", color: "#1e293b", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 900 }}>
                        {user.name?.[0] || "?"}
                      </div>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 800, color: "#0f172a", lineHeight: 1.2 }}>{user.name}</div>
                        <div style={{ fontSize: 11, color: "#64748b", fontFamily: "monospace" }}>{user.employeeId}</div>
                      </div>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 6px", borderRadius: 6, background: user.role === "ADMIN" ? "#fef2f2" : user.role === "HOD" ? "#eff6ff" : "#f1f5f9", color: user.role === "ADMIN" ? "#ef4444" : user.role === "HOD" ? "#3b82f6" : "#475569" }}>{user.role}</span>
                      <span style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8" }}>{counts.on}/{counts.total}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ marginBottom: 24, borderRadius: 16, overflow: "hidden", border: "1px solid #e2e8f0" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                    <th style={{ padding: "12px 16px", fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase", textAlign: "left" }}>Employee</th>
                    <th style={{ padding: "12px 16px", fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase", textAlign: "left" }}>Emp ID</th>
                    <th style={{ padding: "12px 16px", fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase", textAlign: "left" }}>Department</th>
                    <th style={{ padding: "12px 16px", fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase", textAlign: "left" }}>Role</th>
                    <th style={{ padding: "12px 16px", fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase", textAlign: "center" }}>Permissions</th>
                    <th style={{ padding: "12px 16px", fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase", textAlign: "right" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => {
                    const counts = getPermCount(user.permissions);
                    const isSelected = expandedUser === user.id;
                    return (
                      <tr key={user.id} onClick={() => setExpandedUser(isSelected ? null : user.id)} style={{ borderBottom: "1px solid #f1f5f9", cursor: "pointer", background: isSelected ? "#eff6ff" : "transparent", transition: "0.2s" }}>
                        <td style={{ padding: "12px 16px", fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{user.name}</td>
                        <td style={{ padding: "12px 16px", fontSize: 12, fontWeight: 600, color: "#64748b", fontFamily: "monospace" }}>{user.employeeId}</td>
                        <td style={{ padding: "12px 16px", fontSize: 12, fontWeight: 600, color: "#475569" }}>{user.department}</td>
                        <td style={{ padding: "12px 16px" }}>
                          <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 6, background: user.role === "ADMIN" ? "#fef2f2" : user.role === "HOD" ? "#eff6ff" : "#f1f5f9", color: user.role === "ADMIN" ? "#ef4444" : user.role === "HOD" ? "#3b82f6" : "#475569" }}>{user.role}</span>
                        </td>
                        <td style={{ padding: "12px 16px", textAlign: "center", fontSize: 12, fontWeight: 700, color: "#64748b" }}>{counts.on}/{counts.total}</td>
                        <td style={{ padding: "12px 16px", textAlign: "right" }}>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, alignItems: 'center' }}>
                            <button onClick={(e) => { e.stopPropagation(); setEditingUser(user); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}><Edit2 size={16} /></button>
                            <button onClick={(e) => { e.stopPropagation(); handleDeleteUser(user.id); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}><Trash2 size={16} /></button>
                            <button style={{ marginLeft: 6, padding: "5px 12px", background: isSelected ? "#3b82f6" : "#f1f5f9", color: isSelected ? "white" : "#475569", border: "none", borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: "pointer" }}>
                              {isSelected ? "Close" : "Configure"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Expanded Permission Editor for selected user */}
          {expandedUser && (() => {
            const user = filteredUsers.find(u => u.id === expandedUser);
            if (!user) return null;
            const counts = getPermCount(user.permissions);

            return (
              <div style={{ background: "#fff", border: "1.5px solid #3b82f680", borderRadius: 20, overflow: "hidden", boxShadow: "0 10px 40px rgba(59,130,246,0.08)", marginBottom: 24 }}>
                {/* Header */}
                <div style={{ padding: "20px 28px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#f8fafc", borderBottom: "1px solid #f1f5f9" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 14, background: "#1e293b10", color: "#1e293b", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 900 }}>
                      {user.name?.[0] || "?"}
                    </div>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 800, color: "#0f172a" }}>{user.name}</div>
                      <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>
                        {user.employeeId} · {user.department} · <span style={{ padding: "2px 6px", borderRadius: 6, fontSize: 10, fontWeight: 800, background: user.role === "ADMIN" ? "#fef2f2" : user.role === "HOD" ? "#eff6ff" : "#f1f5f9", color: user.role === "ADMIN" ? "#ef4444" : user.role === "HOD" ? "#3b82f6" : "#475569" }}>{user.role}</span>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <div style={{ padding: "6px 14px", borderRadius: 100, fontSize: 12, fontWeight: 800, background: counts.on > counts.total * 0.7 ? "#f0fdf4" : counts.on > counts.total * 0.3 ? "#fef3c7" : "#fef2f2", color: counts.on > counts.total * 0.7 ? "#16a34a" : counts.on > counts.total * 0.3 ? "#d97706" : "#ef4444" }}>
                      {counts.on}/{counts.total} Active
                    </div>
                    <button onClick={() => setExpandedUser(null)} style={{ width: 36, height: 36, borderRadius: 10, border: "1px solid #e2e8f0", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#64748b" }}><X size={18} /></button>
                  </div>
                </div>
                
                {/* Permission Editor */}
                <div style={{ padding: "0 28px 28px" }}>
                  <div style={{ display: "flex", gap: 10, padding: "20px 0 16px", borderBottom: "1px solid #f1f5f9", marginBottom: 20 }}>
                    <button onClick={() => savePerms(user.id)} disabled={saving === user.id} style={{ padding: "10px 20px", background: "#1e293b", color: "white", border: "none", borderRadius: 12, fontSize: 13, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                      <Save size={14} /> {saving === user.id ? "Saving..." : "Save Permissions"}
                    </button>
                    <button onClick={() => resetPerms(user.id)} style={{ padding: "10px 20px", background: "#f8fafc", color: "#64748b", border: "1px solid #e2e8f0", borderRadius: 12, fontSize: 13, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                      <RotateCcw size={14} /> Reset to Default
                    </button>
                  </div>

                  {Object.entries(CATEGORY_META).map(([catKey, meta]) => {
                    const CatIcon = meta.icon;
                    const catPerms = user.permissions?.[catKey] || {};
                    const catExpanded = expandedCats[`${user.id}-${catKey}`] !== false;
                    const onCount = Object.values(catPerms).filter(Boolean).length;
                    const totalCount = Object.keys(catPerms).length;

                    return (
                      <div key={catKey} style={{ marginBottom: 16, border: "1px solid #f1f5f9", borderRadius: 16, overflow: "hidden" }}>
                        <div onClick={() => setExpandedCats(prev => ({ ...prev, [`${user.id}-${catKey}`]: !catExpanded }))} style={{ padding: "14px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", background: meta.bg }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <CatIcon size={16} color={meta.color} />
                            <span style={{ fontSize: 13, fontWeight: 800, color: meta.color }}>{meta.label}</span>
                            <span style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8" }}>({onCount}/{totalCount})</span>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <button onClick={(e) => { e.stopPropagation(); toggleAllInCategory(user.id, catKey, true); }} style={{ padding: "4px 10px", background: "#22c55e20", color: "#22c55e", border: "none", borderRadius: 6, fontSize: 10, fontWeight: 800, cursor: "pointer" }}>ALL ON</button>
                            <button onClick={(e) => { e.stopPropagation(); toggleAllInCategory(user.id, catKey, false); }} style={{ padding: "4px 10px", background: "#ef444420", color: "#ef4444", border: "none", borderRadius: 6, fontSize: 10, fontWeight: 800, cursor: "pointer" }}>ALL OFF</button>
                            {catExpanded ? <ChevronDown size={14} color="#94a3b8" /> : <ChevronRight size={14} color="#94a3b8" />}
                          </div>
                        </div>

                        {catExpanded && (
                          <div style={{ padding: "12px 20px" }}>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                              {Object.entries(catPerms).map(([permKey, val]) => (
                                <div key={permKey} onClick={() => togglePerm(user.id, catKey, permKey)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", borderRadius: 12, cursor: "pointer", background: val ? "#f0fdf4" : "#fafafa", border: "1px solid", borderColor: val ? "#bbf7d0" : "#f1f5f9", transition: "all 0.2s" }}>
                                  <span style={{ fontSize: 13, fontWeight: 700, color: val ? "#166534" : "#64748b" }}>
                                    {PERM_LABELS[permKey] || permKey}
                                  </span>
                                  <div style={{ width: 40, height: 22, borderRadius: 100, background: val ? "#22c55e" : "#e2e8f0", position: "relative", transition: "0.3s", boxShadow: val ? "0 4px 10px rgba(34,197,94,0.25)" : "none" }}>
                                    <div style={{ width: 18, height: 18, borderRadius: "50%", background: "white", position: "absolute", top: 2, left: val ? 20 : 2, transition: "0.3s", boxShadow: "0 1px 3px rgba(0,0,0,0.15)" }} />
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
}


