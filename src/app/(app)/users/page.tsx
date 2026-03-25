"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Users, CheckCircle2, XCircle, Trash2, Key, Search,
  Shield, UserCheck, Clock, Loader2, RefreshCw, Eye, EyeOff, X, Download, UserPlus
} from "lucide-react";
import * as XLSX from "xlsx";
import Avatar from "@/components/Avatar";
import { getSocket } from "@/lib/socket";
import { downloadAsHtml } from "@/lib/utils";

type UserRecord = {
  id: string;
  name: string | null;
  email: string | null;
  employeeId: string | null;
  role: string;
  department: string | null;
  approvalStatus: string;
  status: string;
  lastSeen: string;
  createdAt: string;
  ipAddress: string | null;
  macAddress: string | null;
};

const ROLE_COLORS: Record<string, { bg: string; text: string }> = {
  ADMIN: { bg: "#fef3c7", text: "#92400e" },
  HOD:   { bg: "#e0e7ff", text: "#3730a3" },
  USER:  { bg: "#f0fdf4", text: "#166534" },
};

const STATUS_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  APPROVED: { bg: "#f0fdf4", text: "#166534", dot: "#16a34a" },
  PENDING:  { bg: "#fffbeb", text: "#92400e", dot: "#f59e0b" },
  DECLINED: { bg: "#fef2f2", text: "#991b1b", dot: "#ef4444" },
};

const AVATAR_COLORS = [
  "#4f74fd", "#19c97b", "#f89d33", "#ff5b5b", "#9d71ff", 
  "#50d2f0", "#ec4899", "#8b5cf6", "#f59e0b", "#10b981"
];

function getInitials(name: string | null, email: string | null) {
  if (!name) return email?.[0]?.toUpperCase() || "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return name.substring(0, 1).toUpperCase();
}

function getColor(name: string | null) {
  if (!name) return AVATAR_COLORS[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getDeptColor(dept: string | null) {
  if (!dept) return "var(--muted)";
  let hash = 0;
  for (let i = 0; i < dept.length; i++) hash = dept.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

/* ─── Password Modal ─────────────────────────────────────── */
function PasswordModal({ user, onClose, onUpdated }: { user: UserRecord; onClose: () => void; onUpdated: (u: UserRecord) => void }) {
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handle() {
    if (!pw || pw.length < 6) { setError("Minimum 6 characters"); return; }
    setLoading(true); setError("");
    const res = await fetch("/api/users/manage", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id, newPassword: pw }),
    });
    setLoading(false);
    if (!res.ok) { setError(await res.text()); return; }
    const updated = await res.json();
    setSuccess("Password updated!");
    onUpdated(updated);
    setTimeout(onClose, 1200);
  }

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center" }} onClick={onClose}>
      <div style={{ background: "white", borderRadius: 16, padding: 28, width: 400, boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Update Password — {user.name || user.email}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#6b7280" }}><X size={18} /></button>
        </div>
        <div style={{ position: "relative", marginBottom: 14 }}>
          <input
            type={show ? "text" : "password"}
            value={pw}
            onChange={e => setPw(e.target.value)}
            placeholder="New password..."
            autoFocus
            style={{ width: "100%", padding: "10px 40px 10px 14px", border: "1px solid #e5e7eb", borderRadius: 10, fontSize: 14, fontFamily: "inherit", outline: "none", boxSizing: "border-box" }}
          />
          <button onClick={() => setShow(!show)} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#6b7280" }}>
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        {error && <p style={{ color: "#ef4444", fontSize: 13, marginBottom: 12 }}>{error}</p>}
        {success && <p style={{ color: "#16a34a", fontSize: 13, marginBottom: 12 }}>{success}</p>}
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onClose} style={{ flex: 1, padding: "10px 0", border: "1px solid #e5e7eb", borderRadius: 10, background: "white", fontSize: 14, fontWeight: 600, cursor: "pointer", color: "#6b7280" }}>Cancel</button>
          <button onClick={handle} disabled={loading} style={{ flex: 2, padding: "10px 0", border: "none", borderRadius: 10, background: "#4f46e5", fontSize: 14, fontWeight: 600, cursor: "pointer", color: "white", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            {loading ? <><Loader2 size={14} /> Saving...</> : <><Key size={14} /> Update Password</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Add User Modal ---
function AddUserModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [tab, setTab] = useState<"MANUAL" | "BULK">("MANUAL");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  // Manual State
  const [manual, setManual] = useState({ employeeId: "", name: "", department: "", role: "USER", email: "" });
  
  // Bulk State
  const [jsonInput, setJsonInput] = useState("");

  const handleManual = async () => {
    if (!manual.employeeId || !manual.name) { setError("Employee ID and Name are required"); return; }
    setLoading(true); setError("");
    const res = await fetch("/api/users/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(manual)
    });
    setLoading(false);
    if (res.ok) { onCreated(); onClose(); }
    else setError(await res.text());
  };

  const handleBulk = async () => {
    try {
      const data = JSON.parse(jsonInput);
      if (!Array.isArray(data)) { setError("Data must be an array of objects"); return; }
      setLoading(true); setError("");
      const res = await fetch("/api/users/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      setLoading(false);
      if (res.ok) { onCreated(); onClose(); }
      else setError(await res.text());
    } catch (e) {
      setError("Invalid JSON format");
    }
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 2000, background: "rgba(0,0,0,0.45)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ background: "var(--surface)", borderRadius: 20, width: "100%", maxWidth: 500, boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)", overflow: "hidden" }}>
        <div style={{ padding: "24px 28px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Add New Users</h3>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>Add members manually or import from JSON</p>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted)" }}><X size={20} /></button>
        </div>

        <div style={{ display: "flex", background: "var(--muted-bg)", padding: 6, margin: "20px 28px", borderRadius: 12 }}>
          <button onClick={() => setTab("MANUAL")} style={{ flex: 1, padding: "8px", border: "none", borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: "pointer", background: tab === "MANUAL" ? "var(--surface)" : "transparent", color: tab === "MANUAL" ? "var(--primary)" : "var(--muted)", boxShadow: tab === "MANUAL" ? "0 2px 8px rgba(0,0,0,0.05)" : "none" }}>Manual Add</button>
          <button onClick={() => setTab("BULK")} style={{ flex: 1, padding: "8px", border: "none", borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: "pointer", background: tab === "BULK" ? "var(--surface)" : "transparent", color: tab === "BULK" ? "var(--primary)" : "var(--muted)", boxShadow: tab === "BULK" ? "0 2px 8px rgba(0,0,0,0.05)" : "none" }}>Bulk Import</button>
        </div>

        <div style={{ padding: "0 28px 28px" }}>
          {tab === "MANUAL" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)" }}>EMPLOYEE ID *</label>
                  <input value={manual.employeeId} onChange={e => setManual({...manual, employeeId: e.target.value})} placeholder="E562" style={{ padding: 12, borderRadius: 10, border: "1px solid var(--border)", background: "var(--background)", fontSize: 14 }} />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)" }}>FULL NAME *</label>
                  <input value={manual.name} onChange={e => setManual({...manual, name: e.target.value})} placeholder="Koustubh" style={{ padding: 12, borderRadius: 10, border: "1px solid var(--border)", background: "var(--background)", fontSize: 14 }} />
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)" }}>DEPARTMENT</label>
                <input value={manual.department} onChange={e => setManual({...manual, department: e.target.value})} placeholder="IT" style={{ padding: 12, borderRadius: 10, border: "1px solid var(--border)", background: "var(--background)", fontSize: 14 }} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)" }}>ROLE</label>
                  <select value={manual.role} onChange={e => setManual({...manual, role: e.target.value})} style={{ padding: 12, borderRadius: 10, border: "1px solid var(--border)", background: "var(--background)", fontSize: 14 }}>
                    <option value="USER">USER</option>
                    <option value="HOD">HOD</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)" }}>EMAIL (OPTIONAL)</label>
                  <input value={manual.email} onChange={e => setManual({...manual, email: e.target.value})} placeholder="internal@projex.local" style={{ padding: 12, borderRadius: 10, border: "1px solid var(--border)", background: "var(--background)", fontSize: 14 }} />
                </div>
              </div>
              <button onClick={handleManual} disabled={loading} style={{ marginTop: 10, padding: 14, border: "none", borderRadius: 12, background: "var(--primary)", color: "white", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                {loading ? <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> : <UserCheck size={16} />} 
                Add Employee
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)" }}>JSON DATA (Array of Users)</label>
              <textarea 
                value={jsonInput} 
                onChange={e => setJsonInput(e.target.value)} 
                placeholder='[ { "employeeId": "E1001", "name": "Abhijeet S", "department": "Mechanical" } ]'
                style={{ width: "100%", height: 200, padding: 14, borderRadius: 12, border: "1px solid var(--border)", background: "var(--background)", fontSize: 13, fontFamily: "monospace", resize: "none" }}
              />
              <button onClick={handleBulk} disabled={loading} style={{ marginTop: 10, padding: 14, border: "none", borderRadius: 12, background: "#16a34a", color: "white", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                {loading ? <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> : <Shield size={16} />}
                Import All Users
              </button>
            </div>
          )}
          {error && <p style={{ margin: "14px 0 0", color: "#dc2626", fontSize: 13, fontWeight: 600 }}>{error}</p>}
        </div>
      </div>
    </div>
  );
}

/* ─── User Row ───────────────────────────────────────────── */
function UserRow({
  user, isAdmin,
  onApprove, onDecline, onDelete, onPasswordClick, onRoleChange
}: {
  user: UserRecord; isAdmin: boolean;
  onApprove: (id: string) => void;
  onDecline: (id: string) => void;
  onDelete: (id: string) => void;
  onRoleChange: (id: string, role: string) => void;
  onPasswordClick: (u: UserRecord) => void;
}) {
  const roleMeta = ROLE_COLORS[user.role] || ROLE_COLORS.USER;
  const statusMeta = STATUS_COLORS[user.approvalStatus] || STATUS_COLORS.PENDING;

  return (
    <tr style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)", transition: "all 0.2s" }} className="hover:bg-muted-bg">
      <td style={{ padding: "16px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Avatar name={user.name} size={40} showStatus status={user.status as any} />
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: "var(--foreground)" }}>{user.name || "—"}</div>
            <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{user.email || "—"}</div>
          </div>
        </div>
      </td>
      <td style={{ padding: "16px 20px", fontSize: 13, fontWeight: 600, color: "var(--foreground)" }}>{user.employeeId || "—"}</td>
      <td style={{ padding: "16px 20px" }}>
        <select 
          value={user.role} 
          onChange={(e) => onRoleChange(user.id, e.target.value)}
          disabled={!isAdmin}
          style={{ 
            background: roleMeta.bg, color: roleMeta.text, padding: "6px 12px", 
            borderRadius: 20, fontSize: 11, fontWeight: 800, border: "none", 
            outline: "none", cursor: isAdmin ? "pointer" : "default", appearance: isAdmin ? "auto" : "none"
          }}
        >
          <option value="USER">USER</option>
          <option value="HOD">HOD</option>
          <option value="ADMIN">ADMIN</option>
        </select>
      </td>
      <td style={{ padding: "16px 20px", fontSize: 13, color: "var(--foreground)", fontWeight: 500 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {user.department || "—"}
          {user.department && <div style={{ width: 6, height: 6, borderRadius: "50%", background: getDeptColor(user.department) }} />}
        </div>
      </td>
      <td style={{ padding: "16px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, background: statusMeta.bg, padding: "6px 12px", borderRadius: 20, width: "fit-content" }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: statusMeta.dot, boxShadow: `0 0 6px ${statusMeta.dot}80` }} />
          <span style={{ color: statusMeta.text, fontSize: 11, fontWeight: 800 }}>{user.approvalStatus}</span>
        </div>
      </td>
      <td style={{ padding: "16px 20px" }}>
        <div style={{ fontSize: 13, color: "var(--foreground)", fontWeight: 600 }}>{user.ipAddress || "—"}</div>
        <div style={{ fontSize: 11, color: "var(--muted)" }}>{user.macAddress || "—"}</div>
      </td>
      <td style={{ padding: "16px 20px", fontSize: 13, color: "var(--muted)", fontWeight: 500 }}>
        {new Date(user.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
      </td>
      <td style={{ padding: "16px 20px" }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {user.approvalStatus === "PENDING" && (
            <>
              <button onClick={() => onApprove(user.id)} title="Approve" style={{ width: 34, height: 34, borderRadius: 10, background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#16a34a", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all 0.2s" }} className="hover:scale-105">
                <CheckCircle2 size={16} />
              </button>
              <button onClick={() => onDecline(user.id)} title="Decline" style={{ width: 34, height: 34, borderRadius: 10, background: "#fff7ed", border: "1px solid #fed7aa", color: "#ea580c", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all 0.2s" }} className="hover:scale-105">
                <XCircle size={16} />
              </button>
            </>
          )}
          {user.approvalStatus === "DECLINED" && (
            <button onClick={() => onApprove(user.id)} title="Re-approve" style={{ width: 34, height: 34, borderRadius: 10, background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#16a34a", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all 0.2s" }} className="hover:scale-105">
              <UserCheck size={16} />
            </button>
          )}
          <button onClick={() => onPasswordClick(user)} title="Update Password" style={{ width: 34, height: 34, borderRadius: 10, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#2563eb", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all 0.2s" }} className="hover:scale-105">
            <Key size={16} />
          </button>
          {isAdmin && (
            <button onClick={() => onDelete(user.id)} title="Remove User" style={{ width: 34, height: 34, borderRadius: 10, background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all 0.2s" }} className="hover:scale-105">
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

/* ─── Main Page ──────────────────────────────────────────── */
export default function UsersPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"ALL" | "APPROVED" | "PENDING" | "DECLINED">("ALL");
  const [pwModal, setPwModal] = useState<UserRecord | null>(null);
  const [addUserModal, setAddUserModal] = useState(false);
  const [myRole, setMyRole] = useState<string>("USER");

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users/manage");
      if (!res.ok) { setLoading(false); return; }
      const data = await res.json();
      setUsers(data);
      // infer own role from response
      const sessionRes = await fetch("/api/auth/session");
      const sess = await sessionRes.json();
      setMyRole(sess?.user?.role || "USER");
    } catch { /* ignore */ }
    setLoading(false);
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  async function patchUser(userId: string, update: Record<string, string>) {
    const res = await fetch("/api/users/manage", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...update }),
    });
    if (res.ok) {
      const updated = await res.json();
      setUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
    }
  }

  const downloadXLSX = () => {
    const dataToExport = filtered.map(u => ({
      Name: u.name || "—",
      Email: u.email || "—",
      "Employee ID": u.employeeId || "—",
      Role: u.role,
      Department: u.department || "—",
      Status: u.approvalStatus,
      Joined: new Date(u.createdAt).toLocaleDateString()
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Users");
    XLSX.writeFile(workbook, `PROJEX_Users_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const downloadHTML = () => {
    const headers = ["Name", "Email", "Emp ID", "Role", "Dept", "Status", "Joined"];
    const rows = filtered.map(u => [
      u.name || "—",
      u.email || "—",
      u.employeeId || "—",
      u.role,
      u.department || "—",
      u.approvalStatus,
      new Date(u.createdAt).toLocaleDateString()
    ]);
    downloadAsHtml(`PROJEX_Users_${new Date().toISOString().split('T')[0]}`, "PROJEX User Management Report", headers, rows);
  };

  async function deleteUser(userId: string) {
    if (!confirm("Are you sure you want to permanently remove this user?")) return;
    const res = await fetch(`/api/users/manage?userId=${userId}`, { method: "DELETE" });
    if (res.ok) setUsers(prev => prev.filter(u => u.id !== userId));
  }

  const filtered = users.filter(u => {
    const matchSearch = search.trim() === "" || [u.name, u.email, u.employeeId, u.department].some(v => v?.toLowerCase().includes(search.toLowerCase()));
    const matchFilter = filter === "ALL" || u.approvalStatus === filter;
    return matchSearch && matchFilter;
  });

  const pending = users.filter(u => u.approvalStatus === "PENDING");
  const approved = users.filter(u => u.approvalStatus === "APPROVED");
  const isAdmin = myRole === "ADMIN";

  return (
    <div style={{ flex: 1, padding: "0 24px 24px", display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0, color: "var(--foreground)" }}>User Management</h2>
          <p style={{ color: "var(--muted)", fontSize: 14, margin: "4px 0 0" }}>Manage team members, approvals, and access.</p>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          {isAdmin && (
            <button onClick={() => setAddUserModal(true)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 16px", background: "var(--primary)", border: "none", borderRadius: 10, fontSize: 13, fontWeight: 700, color: "white", cursor: "pointer", boxShadow: "0 4px 12px rgba(79, 70, 229, 0.2)" }}>
              <UserPlus size={16} /> Add User
            </button>
          )}
          <button onClick={fetchUsers} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 16px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 13, fontWeight: 600, color: "var(--foreground)", cursor: "pointer" }}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 20 }}>
        {[
          { label: "Total Users", value: users.length, icon: <Users size={24} />, color: "#4f46e5", bg: "rgba(79, 70, 229, 0.1)" },
          { label: "Active / Approved", value: approved.length, icon: <CheckCircle2 size={24} />, color: "#16a34a", bg: "rgba(22, 163, 74, 0.1)" },
          { label: "Pending Requests", value: pending.length, icon: <Clock size={24} />, color: "#ca8a04", bg: "rgba(202, 138, 4, 0.1)" },
          { label: "Admins & HODs", value: users.filter(u => u.role !== "USER").length, icon: <Shield size={24} />, color: "#7c3aed", bg: "rgba(124, 58, 237, 0.1)" },
        ].map(stat => (
          <div key={stat.label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, padding: "24px", display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: "0 4px 12px rgba(0,0,0,0.03)", transition: "all 0.2s" }} className="hover:-translate-y-1 hover:shadow-md">
            <div>
              <div style={{ fontSize: 13, color: "var(--muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 8 }}>{stat.label}</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: "var(--foreground)", lineHeight: 1 }}>{stat.value}</div>
            </div>
            <div style={{ width: 56, height: 56, borderRadius: 14, background: stat.bg, display: "flex", alignItems: "center", justifyContent: "center", color: stat.color, flexShrink: 0 }}>
              {stat.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Pending banner */}
      {pending.length > 0 && (
        <div style={{ background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 12, padding: "12px 18px", display: "flex", alignItems: "center", gap: 10, color: "#92400e", fontSize: 14, fontWeight: 600 }}>
          <Clock size={16} style={{ color: "#f59e0b" }} />
          {pending.length} user{pending.length > 1 ? "s" : ""} awaiting approval — action required below.
        </div>
      )}

      {/* Controls */}
      <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap", background: "var(--surface)", padding: "16px", borderRadius: 16, border: "1px solid var(--border)", boxShadow: "0 2px 8px rgba(0,0,0,0.02)" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 250 }}>
          <Search size={18} style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, email, ID, department..."
            style={{ width: "100%", padding: "12px 16px 12px 42px", border: "1px solid var(--border)", borderRadius: "12px", fontSize: 14, fontWeight: 500, outline: "none", background: "var(--background)", color: "var(--foreground)", fontFamily: "inherit", boxSizing: "border-box", transition: "all 0.2s" }}
            onFocus={(e) => e.target.style.borderColor = "var(--primary)"}
            onBlur={(e) => e.target.style.borderColor = "var(--border)"}
          />
        </div>
        <div style={{ display: "flex", background: "var(--background)", padding: 4, borderRadius: 12, border: "1px solid var(--border)" }}>
          {(["ALL", "APPROVED", "PENDING", "DECLINED"] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{ padding: "8px 20px", borderRadius: 8, border: "none", fontSize: 13, fontWeight: 700, cursor: "pointer", background: filter === f ? "var(--primary)" : "transparent", color: filter === f ? "white" : "var(--muted)", transition: "all 0.2s", letterSpacing: "0.5px" }}>
              {f}
            </button>
          ))}
        </div>
        
        <div style={{ display: "flex", gap: 10 }}>
          <button 
            onClick={downloadXLSX}
            style={{ 
              display: "flex", alignItems: "center", gap: 8, padding: "10px 18px", 
              background: "#16a34a", color: "white", border: "none", borderRadius: 12, 
              fontSize: 13, fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 12px rgba(22, 163, 74, 0.2)"
            }}
          >
            <Download size={16} /> XLSX
          </button>
          <button 
            onClick={downloadHTML}
            style={{ 
              display: "flex", alignItems: "center", gap: 8, padding: "10px 18px", 
              background: "white", color: "#1e293b", border: "1.5px solid #e2e8f0", borderRadius: 12, 
              fontSize: 13, fontWeight: 700, cursor: "pointer"
            }}
          >
            <Download size={16} /> HTML
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="custom-scrollbar" style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, overflow: "hidden", maxHeight: "calc(100vh - 420px)", overflowY: "auto", boxShadow: "0 1px 4px rgba(0,0,0,0.03)" }}>
        {loading ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 60, gap: 12, color: "var(--muted)" }}>
            <Loader2 size={20} style={{ animation: "spin 1s linear infinite" }} /> Loading users...
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 60, gap: 12, color: "var(--muted)" }}>
            <Users size={40} style={{ opacity: 0.3 }} />
            <span style={{ fontWeight: 600 }}>No users found</span>
          </div>
        ) : (
          <div style={{ overflowX: "auto", maxHeight: "calc(100vh - 480px)", overflowY: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}>
              <thead>
                <tr>
                  {["User", "Employee ID", "Role", "Department", "Status", "Network (IP/MAC)", "Joined", "Actions"].map(h => (
                    <th key={h} style={{ padding: "12px 16px", fontSize: 11, fontWeight: 700, color: "var(--muted)", textAlign: "left", textTransform: "uppercase", letterSpacing: "0.5px", position: "sticky", top: 0, background: "#f8fafc", zIndex: 10, borderBottom: "2px solid #e2e8f0" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(user => (
                  <UserRow
                    key={user.id}
                    user={user}
                    isAdmin={isAdmin}
                    onApprove={id => patchUser(id, { approvalStatus: "APPROVED" })}
                    onDecline={id => patchUser(id, { approvalStatus: "DECLINED" })}
                    onRoleChange={(id, role) => patchUser(id, { role })}
                    onDelete={deleteUser}
                    onPasswordClick={setPwModal}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {addUserModal && (
        <AddUserModal 
          onClose={() => setAddUserModal(false)}
          onCreated={fetchUsers}
        />
      )}

      {pwModal && (
        <PasswordModal
          user={pwModal}
          onClose={() => setPwModal(null)}
          onUpdated={u => { setUsers(prev => prev.map(x => x.id === u.id ? u : x)); }}
        />
      )}

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
