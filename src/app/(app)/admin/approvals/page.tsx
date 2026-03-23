"use client";

import { useState, useEffect } from "react";
import { CheckCircle, XCircle, Clock, Search, Shield, Building2, Calendar, FileText, UserCircle } from "lucide-react";
import { toast } from "react-hot-toast";
import { format } from "date-fns";

export default function PendingApprovalsPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchPendingUsers = async () => {
    try {
      const res = await fetch("/api/users/manage");
      if (res.ok) {
        let allUsers = await res.json();
        // Filter only PENDING
        const pending = allUsers.filter((u: any) => u.approvalStatus === "PENDING");
        setUsers(pending);
      }
    } catch(e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingUsers();
    // Poll every 10 mins optionally, or just on mount
  }, []);

  const handleAction = async (userId: string, status: "APPROVED" | "DECLINED") => {
    try {
      const res = await fetch("/api/users/manage", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, approvalStatus: status, role: "USER" })
      });
      if (res.ok) {
        toast.success(`User ${status.toLowerCase()} successfully`);
        setUsers(users.filter(u => u.id !== userId));
        
        // Mark their notifications as read would happen here or globally
      } else {
        toast.error("Failed to update status.");
      }
    } catch(e) { console.error(e); }
  };

  const filteredUsers = users.filter(u => 
    u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.employeeId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.department?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ padding: "32px 40px", maxWidth: 1200, margin: "0 auto", width: "100%" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: "#0F172A", margin: "0 0 8px", display: "flex", alignItems: "center", gap: 12 }}>
            Pending Approvals <span style={{ background: "#EF4444", color: "white", fontSize: 13, padding: "2px 10px", borderRadius: 12 }}>{users.length}</span>
          </h1>
          <p style={{ fontSize: 14, color: "#475569", margin: 0 }}>Review and manage requested accounts safely from your organizational portal.</p>
        </div>
        
        <div style={{ position: "relative", width: 300 }}>
          <Search size={16} color="#64748B" style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)" }} />
          <input 
            placeholder="Search by ID, Name or Department..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: "100%", padding: "10px 14px 10px 40px", borderRadius: 8, border: "1px solid #CBD5E1", fontSize: 14, outline: "none", fontFamily: "inherit" }}
          />
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: 60, color: "#94A3B8" }}>Loading pending requests...</div>
      ) : filteredUsers.length === 0 ? (
        <div style={{ textAlign: "center", padding: 60, background: "#FFFFFF", borderRadius: 16, border: "1px solid #E2E8F0" }}>
          <Shield color="#CBD5E1" size={48} style={{ margin: "0 auto 16px" }} />
          <h3 style={{ fontSize: 18, fontWeight: 700, color: "#64748B", margin: "0 0 8px" }}>No Pending Approvals</h3>
          <p style={{ fontSize: 14, color: "#94A3B8", margin: 0 }}>You are all caught up!</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(350px, 1fr))", gap: 24 }}>
          {filteredUsers.map(user => (
            <div key={user.id} style={{ background: "#FFFFFF", borderRadius: 16, border: "1px solid #E2E8F0", padding: 24, boxShadow: "0 4px 6px rgba(0,0,0,0.02)", display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 16, marginBottom: 20 }}>
                <div style={{ width: 48, height: 48, borderRadius: "50%", background: "#EFF6FF", color: "#3B82F6", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: 800 }}>
                  {user.name?.charAt(0) || "U"}
                </div>
                <div style={{ flex: 1 }}>
                  <h3 style={{ margin: "0 0 4px", fontSize: 16, fontWeight: 800, color: "#0F172A" }}>{user.name}</h3>
                  <p style={{ margin: 0, fontSize: 13, color: "#64748B", fontFamily: "monospace", fontWeight: 700 }}>ID: {user.employeeId}</p>
                </div>
                <div style={{ fontSize: 11, fontWeight: 700, background: "#FEF3C7", color: "#D97706", padding: "4px 10px", borderRadius: 12, display: "flex", alignItems: "center", gap: 4 }}>
                  <Clock size={12}/> PENDING
                </div>
              </div>

              <div style={{ background: "#F8FAFC", borderRadius: 8, padding: 12, display: "flex", flexDirection: "column", gap: 8, marginBottom: 24, border: "1px dashed #CBD5E1" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569" }}>
                   <Building2 size={14} color="#64748B"/> <b>Department:</b> {user.department || "N/A"}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569" }}>
                   <UserCircle size={14} color="#64748B"/> <b>Registered Email:</b> {user.email || "N/A"}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569" }}>
                   <Calendar size={14} color="#64748B"/> <b>Requested:</b> {format(new Date(user.createdAt), "dd MMM yyyy, HH:mm")}
                </div>
              </div>

              <div style={{ borderTop: "1px solid #E2E8F0", margin: "auto -24px -24px", padding: "16px 24px", display: "flex", gap: 12 }}>
                <button onClick={() => handleAction(user.id, "DECLINED")} style={{ flex: 1, background: "#FEF2F2", color: "#EF4444", border: "1px solid #FECACA", padding: "10px", borderRadius: 8, fontWeight: 700, cursor: "pointer", display: "flex", justifyContent: "center", alignItems: "center", gap: 8, transition: "0.2s" }} onMouseEnter={e => e.currentTarget.style.background = "#FEE2E2"} onMouseLeave={e => e.currentTarget.style.background = "#FEF2F2"}>
                  <XCircle size={16}/> Reject
                </button>
                <button onClick={() => handleAction(user.id, "APPROVED")} style={{ flex: 1, background: "#10B981", color: "white", border: "none", padding: "10px", borderRadius: 8, fontWeight: 700, cursor: "pointer", display: "flex", justifyContent: "center", alignItems: "center", gap: 8, transition: "0.2s" }} onMouseEnter={e => e.currentTarget.style.opacity = "0.9"} onMouseLeave={e => e.currentTarget.style.opacity = "1"}>
                  <CheckCircle size={16}/> Approve
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
