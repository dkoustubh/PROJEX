"use client";

import { useEffect, useState } from "react";
import { 
  Megaphone, Send, Users, ChevronDown, ChevronRight, 
  Crown, Check, Trash2, Search, Filter, Loader2,
  AlertCircle, ShieldCheck, UserPlus, Mail, LayoutGrid
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function AdminNoticePage() {
  const [departments, setDepartments] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedDepts, setExpandedDepts] = useState<Set<string>>(new Set());
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [targetType, setTargetType] = useState<"ALL" | "DEPT" | "USERS">("ALL");
  const [selectedDept, setSelectedDept] = useState<string>("");
  const [sending, setSending] = useState(false);
  
  const [notice, setNotice] = useState({ title: "", message: "" });
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/notice/users")
      .then(res => res.json())
      .then(data => {
        setDepartments(data);
        const keys = Object.keys(data);
        if (keys.length > 0) setExpandedDepts(new Set(keys)); // Auto-expand for better visibility
      })
      .catch(console.error);

    fetch("/api/admin/user-stats") // Quick way to check role
      .then(res => res.json())
      .then(d => {
        setIsAdmin(d.type === "ADMIN");
        if (d.type === "HOD") setTargetType("DEPT");
      })
      .finally(() => setLoading(false));
  }, []);

  const toggleDept = (dept: string) => {
    const next = new Set(expandedDepts);
    if (next.has(dept)) next.delete(dept);
    else next.add(dept);
    setExpandedDepts(next);
  };

  const toggleUser = (userId: string) => {
    const next = new Set(selectedUsers);
    if (next.has(userId)) next.delete(userId);
    else next.add(userId);
    setSelectedUsers(next);
  };

  const selectAllInDept = (dept: string, users: any[]) => {
    const next = new Set(selectedUsers);
    const allIn = users.every(u => next.has(u.id));
    if (allIn) {
      users.forEach(u => next.delete(u.id));
    } else {
      users.forEach(u => next.add(u.id));
    }
    setSelectedUsers(next);
  };

  const handleSend = async () => {
    if (!notice.message) return alert("Please enter a message");
    
    setSending(true);
    try {
      const res = await fetch("/api/admin/notice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType,
          department: selectedDept,
          userIds: Array.from(selectedUsers),
          message: notice.message,
          title: notice.title
        })
      });
      
      if (res.ok) {
        const data = await res.json();
        setSuccess(`Notice sent successfully to ${data.count} users!`);
        setNotice({ title: "", message: "" });
        setSelectedUsers(new Set());
        setTimeout(() => setSuccess(null), 5000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSending(false);
    }
  };

  if (loading) return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Loader2 className="animate-spin" size={40} color="#3b82f6" />
    </div>
  );

  return (
    <div className="custom-scrollbar" style={{ padding: 40, height: '100%', overflowY: 'auto', background: '#f8fafc' }}>
      <header style={{ marginBottom: 40 }}>
        <h1 style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', margin: 0 }}>Notice Center</h1>
        <p style={{ color: '#64748b', fontSize: 16, marginTop: 8 }}>Broadcast important updates to your organization</p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 32 }}>
        
        {/* Left: Compose Form */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ background: 'white', borderRadius: 24, padding: 32, boxShadow: '0 4px 20px rgba(0,0,0,0.03)', border: '1px solid #f1f5f9' }}>
            <h2 style={{ fontSize: 18, fontWeight: 800, color: '#1e293b', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 10 }}>
              <Megaphone size={20} color="#3b82f6" /> New Announcement
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 800, color: '#94a3b8', display: 'block', marginBottom: 8, textTransform: 'uppercase' }}>Target Audience</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                  {[
                    ...(isAdmin ? [{ id: "ALL", label: "Everyone", icon: <Globe size={14} /> }] : []),
                    { id: "DEPT", label: isAdmin ? "Single Dept" : "My Department", icon: <LayoutGrid size={14} /> },
                    { id: "USERS", label: "Selected Users", icon: <Users size={14} /> }
                  ].map(t => (
                    <button 
                      key={t.id}
                      onClick={() => setTargetType(t.id as any)}
                      style={{ 
                        padding: '12px', borderRadius: 12, border: '1.5px solid', 
                        borderColor: targetType === t.id ? '#3b82f6' : '#e2e8f0',
                        background: targetType === t.id ? '#eff6ff' : 'white',
                        color: targetType === t.id ? '#3b82f6' : '#64748b',
                        fontWeight: 700, fontSize: 13, cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                        transition: 'all 0.2s'
                      }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {targetType === "DEPT" && isAdmin && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                  <label style={{ fontSize: 12, fontWeight: 800, color: '#94a3b8', display: 'block', marginBottom: 8, textTransform: 'uppercase' }}>Select Department</label>
                  <select 
                    value={selectedDept}
                    onChange={e => setSelectedDept(e.target.value)}
                    style={{ width: '100%', padding: '14px', borderRadius: 12, border: '1px solid #e2e8f0', outline: 'none', background: 'white' }}
                  >
                    <option value="">Choose a department...</option>
                    {Object.keys(departments).map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </motion.div>
              )}

              {targetType === "USERS" && selectedUsers.size > 0 && (
                <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: 12, border: '1px solid #f1f5f9' }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#475569' }}>{selectedUsers.size} users selected from tree</span>
                </div>
              )}

              <div>
                <label style={{ fontSize: 12, fontWeight: 800, color: '#94a3b8', display: 'block', marginBottom: 8, textTransform: 'uppercase' }}>Notice Title (Optional)</label>
                <input 
                  placeholder="e.g. Holiday Notice, System Update..."
                  value={notice.title}
                  onChange={e => setNotice({ ...notice, title: e.target.value })}
                  style={{ width: '100%', padding: '14px', borderRadius: 12, border: '1px solid #e2e8f0', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 800, color: '#94a3b8', display: 'block', marginBottom: 8, textTransform: 'uppercase' }}>Message Content</label>
                <textarea 
                  rows={6}
                  placeholder="Type your notice here..."
                  value={notice.message}
                  onChange={e => setNotice({ ...notice, message: e.target.value })}
                  style={{ width: '100%', padding: '14px', borderRadius: 12, border: '1px solid #e2e8f0', outline: 'none', resize: 'none' }}
                />
              </div>

              <div style={{ marginTop: 10 }}>
                <button 
                  onClick={handleSend}
                  disabled={sending || (targetType === "USERS" && selectedUsers.size === 0) || (targetType === "DEPT" && !selectedDept)}
                  style={{ 
                    width: '100%', padding: '16px', borderRadius: 16, background: '#3b82f6', color: 'white', 
                    border: 'none', fontWeight: 800, fontSize: 16, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12,
                    boxShadow: '0 10px 15px -3px rgba(59, 130, 246, 0.3)',
                    opacity: (sending || (targetType === "USERS" && selectedUsers.size === 0) || (targetType === "DEPT" && !selectedDept)) ? 0.6 : 1
                  }}
                >
                  {sending ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
                  Dispatch Notice
                </button>
              </div>

              <AnimatePresence>
                {success && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    style={{ padding: '14px', background: '#f0fdf4', color: '#16a34a', borderRadius: 12, border: '1px solid #bbf7d0', fontSize: 14, fontWeight: 700, textAlign: 'center' }}
                  >
                    {success}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* Right: User Tree Selection */}
        <section style={{ background: 'white', borderRadius: 24, border: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', maxHeight: '700px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
          <div style={{ padding: '24px 32px', borderBottom: '1px solid #f1f5f9' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, color: '#1e293b', margin: 0 }}>Target Tree</h2>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#3b82f6' }}>{selectedUsers.size} Users Selected</div>
            </div>
            <div style={{ position: 'relative' }}>
              <Search style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} size={16} />
              <input 
                placeholder="Search user by name..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ width: '100%', padding: '10px 10px 10px 36px', borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 13, outline: 'none' }}
              />
            </div>
          </div>
          
          <div className="custom-scrollbar" style={{ flex: 1, overflowY: 'auto', padding: '20px 32px' }}>
            {Object.entries(departments).map(([dept, users]) => (
              <div key={dept} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0' }}>
                  <button 
                    onClick={() => toggleDept(dept)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', display: 'flex' }}
                  >
                    {expandedDepts.has(dept) ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                  </button>
                  <div 
                    onClick={() => selectAllInDept(dept, users)}
                    style={{ 
                      width: 18, height: 18, borderRadius: 5, border: '2px solid', 
                      borderColor: users.every(u => selectedUsers.has(u.id)) ? '#3b82f6' : '#cbd5e1',
                      background: users.every(u => selectedUsers.has(u.id)) ? '#3b82f6' : 'transparent',
                      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}
                  >
                    {users.every(u => selectedUsers.has(u.id)) && <Check size={12} color="white" strokeWidth={3} />}
                  </div>
                  <span style={{ fontSize: 14, fontWeight: 800, color: '#1e293b', cursor: 'pointer' }} onClick={() => toggleDept(dept)}>
                    {dept} 
                  </span>
                  <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>({users.length})</span>
                </div>

                <AnimatePresence>
                  {expandedDepts.has(dept) && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      style={{ overflow: 'hidden', paddingLeft: 30, display: 'flex', flexDirection: 'column', gap: 4 }}
                    >
                      {users
                        .filter(u => u.name.toLowerCase().includes(searchQuery.toLowerCase()))
                        .map(u => (
                        <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0' }}>
                          <div 
                            onClick={() => toggleUser(u.id)}
                            style={{ 
                              width: 18, height: 18, borderRadius: 5, border: '2px solid', 
                              borderColor: selectedUsers.has(u.id) ? '#3b82f6' : '#e2e8f0',
                              background: selectedUsers.has(u.id) ? '#3b82f6' : 'white',
                              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
                            }}
                          >
                            {selectedUsers.has(u.id) && <Check size={12} color="white" strokeWidth={3} />}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ width: 32, height: 32, background: u.role === "HOD" ? '#fef3c7' : '#f1f5f9', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: u.role === "HOD" ? '#d97706' : '#64748b', fontSize: 10, fontWeight: 800, position: 'relative' }}>
                              {u.name[0]}
                              {u.role === "HOD" && (
                                <div style={{ position: 'absolute', top: -4, right: -4, background: '#fbbf24', borderRadius: '50%', width: 12, height: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid white' }}>
                                  <Crown size={7} color="white" />
                                </div>
                              )}
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>{u.name}</span>
                              <span style={{ fontSize: 10, color: '#94a3b8' }}>{u.role === "HOD" ? "Department Head" : "Team Member"}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
          
          <div style={{ padding: '24px 32px', borderTop: '1px solid #f1f5f9', background: '#f8fafc', borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }}>
            <button 
              onClick={() => setSelectedUsers(new Set())}
              style={{ background: 'none', border: 'none', color: '#64748b', fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <Trash2 size={14} /> Clear Selection
            </button>
          </div>
        </section>
      </div>

      <style jsx global>{`
        .animate-spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

function Globe({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
    </svg>
  );
}
