"use client";

import { X, Search, Clock } from "lucide-react";
import { useState, useEffect } from "react";
import Avatar from "./Avatar";

interface TeamMember {
  id: string;
  name: string;
  employeeId: string;
  department: string;
  status: string;
  lastSeen: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  members?: TeamMember[];
  title?: string;
}

export default function TeamMembersModal({ isOpen, onClose, members: initialMembers, title = "Team Members" }: Props) {
  const [members, setMembers] = useState<TeamMember[]>(initialMembers || []);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(!initialMembers);

  useEffect(() => {
    if (!initialMembers) {
        fetch("/api/users/list")
          .then(res => res.json())
          .then(data => {
            setMembers(data);
            setLoading(false);
          });
    } else {
        setMembers(initialMembers);
        setLoading(false);
    }
  }, [initialMembers]);

  if (!isOpen) return null;

  const filtered = members.filter(m => 
    m.name?.toLowerCase().includes(search.toLowerCase()) ||
    m.employeeId?.toLowerCase().includes(search.toLowerCase()) ||
    m.department?.toLowerCase().includes(search.toLowerCase())
  );

  const formatLastSeen = (dateStr: string, status: string) => {
    if (status === "ONLINE") return "Online Now";
    const date = new Date(dateStr);
    const diffMs = new Date().getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} mins ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hours ago`;
    return date.toLocaleDateString();
  };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", backdropFilter: "blur(4px)",
      zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20
    }}>
      <div className="animate-scale-in" style={{
        width: "100%", maxWidth: 500, background: "var(--surface)", 
        borderRadius: "var(--radius-lg)", boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
        display: "flex", flexDirection: "column", maxHeight: "80vh", overflow: "hidden"
      }}>
        <div style={{ padding: "20px 24px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h3 style={{ fontSize: 18, fontWeight: 700 }}>{title}</h3>
            <p style={{ fontSize: 13, color: "var(--muted)" }}>{members.length} members</p>
          </div>
          <button className="icon-btn" onClick={onClose}><X size={20} /></button>
        </div>

        <div style={{ padding: "16px 24px", background: "var(--muted-bg)" }}>
          <div style={{ position: "relative" }}>
            <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
            <input 
              type="text" 
              placeholder="Search by name, ID, or department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: "100%", padding: "10px 12px 10px 40px", borderRadius: "10px",
                border: "1px solid var(--border)", background: "var(--surface)", outline: "none",
                fontSize: 14
              }}
            />
          </div>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "8px 0" }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: "center", color: "var(--muted)" }}>Loading...</div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: 40, textAlign: "center", color: "var(--muted)" }}>No members found</div>
          ) : (
            filtered.map(m => (
              <div key={m.id} style={{
                padding: "12px 24px", display: "flex", alignItems: "center", gap: 14,
                borderBottom: "1px solid var(--border)", transition: "background 0.2s"
              }}>
                <Avatar name={m.name} size={40} showStatus status={m.status as any} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <span style={{ fontWeight: 700, fontSize: 15 }}>{m.name}</span>
                    <span style={{ fontSize: 11, color: "var(--muted)", display: "flex", alignItems: "center", gap: 4 }}>
                      <Clock size={10} /> {formatLastSeen(m.lastSeen, m.status)}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                    {m.employeeId} • {m.department}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
