"use client";

import { useState, useEffect } from "react";
import { Users, Mail, Phone, Edit2, Check, X, Send, Monitor, MessageCircle, LayoutGrid, List, UserPlus, Link as LinkIcon, Copy, Eye } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import { useSession } from "next-auth/react";

export default function CommunicationAdminPage() {
  const { data: session } = useSession();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [activeTab, setActiveTab ] = useState<"contacts" | "logs">("contacts");
  
  const [editForm, setEditForm] = useState({ email: "", companyEmail: "", phone: "" });
  
  // Compose Email Modal State
  const [composeModal, setComposeModal] = useState<{ open: boolean, user: any }>({ open: false, user: null });
  const [emailTarget, setEmailTarget] = useState<"personal" | "company" | "custom">("personal");
  const [customTargetEmail, setCustomTargetEmail] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);
  
  // Invite Modal State
  const [inviteModal, setInviteModal] = useState(false);
  const [inviteType, setInviteType] = useState<"single" | "bulk">("single");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [bulkEmails, setBulkEmails] = useState("");
  const [inviteSubject, setInviteSubject] = useState("You're Invited to Join Projex PMS");
  const [inviteAddress, setInviteAddress] = useState("192.168.10.229");
  const [sendingInvite, setSendingInvite] = useState(false);
  const [inviteProgress, setInviteProgress] = useState({ current: 0, total: 0, results: [] as any[] });
  
  // Custom Email Modal (Independent Search)
  const [customEmailModal, setCustomEmailModal] = useState(false);
  const [customSearchQuery, setCustomSearchQuery] = useState("");
  
  // Email Logs State
  const [emailLogs, setEmailLogs] = useState<any[]>([]);
  const [logFilters, setLogFilters] = useState({ search: "", startDate: "", endDate: "", department: "" });
  const [viewingLog, setViewingLog] = useState<any>(null);
  
  // Alert Card State
  const [alertCard, setAlertCard] = useState<{ open: boolean, message: string }>({ open: false, message: "" });

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (activeTab === 'logs') fetchEmailLogs();
  }, [activeTab, logFilters]);

  const fetchEmailLogs = async () => {
    try {
      const qs = new URLSearchParams(logFilters as any).toString();
      const res = await fetch(`/api/admin/email-logs?${qs}`);
      if (res.ok) {
        const data = await res.json();
        setEmailLogs(data);
      }
    } catch(e) { console.error(e); }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch("/api/admin/communication/users");
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch(e) { console.error(e); } finally { setLoading(false); }
  };

  const startEdit = (user: any) => {
    setEditingId(user.id);
    setEditForm({ email: user.email || "", companyEmail: user.companyEmail || "", phone: user.phone || "" });
  };

  const saveEdit = async () => {
    if (!editingId) return;
    try {
      const res = await fetch("/api/admin/communication/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId,
          email: editForm.email,
          companyEmail: editForm.companyEmail,
          phone: editForm.phone
        })
      });
      if (res.ok) {
        await fetchUsers();
        setEditingId(null);
      } else { alert("Failed to save changes."); }
    } catch(e) { console.error(e); }
  };

  const openCompose = (user: any) => {
    setComposeModal({ open: true, user });
    if (user.companyEmail) setEmailTarget("company");
    else if (user.email) setEmailTarget("personal");
    else setEmailTarget("custom");
  };

  const sendCustomEmail = async () => {
    if (!composeModal.user) return;
    setSendingEmail(true);
    try {
      let targetEmail = "";
      if (emailTarget === "company") targetEmail = composeModal.user.companyEmail;
      else if (emailTarget === "personal") targetEmail = composeModal.user.email;
      else targetEmail = customTargetEmail;

      if (!targetEmail) { alert("Please specify a target email."); return; }

      // Check if custom email should be registered
      let updateUserEmail = false;
      if (emailTarget === "custom" && targetEmail !== composeModal.user.email && targetEmail !== composeModal.user.companyEmail) {
        if (window.confirm(`Register this new email address (${targetEmail}) for ${composeModal.user.name}?`)) {
          updateUserEmail = true;
        }
      }

      const htmlContent = `
        <div style="font-family: Arial, sans-serif; color: #0F172A; white-space: pre-wrap;">${emailBody}
        
<br/><br/>
Regards,<br/>
<b>${(session?.user as any)?.name || 'ADMIN'}</b><br/>
Projex PMS<br/>
<span style="font-size: 11px; color: #94a3b8;">Sent on ${new Date().toLocaleString()}</span>
</div>
      `;
      
      const res = await fetch("/api/integration/send-custom", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "email",
          toUserId: composeModal.user.id,
          subject: emailSubject,
          htmlBody: htmlContent,
          targetEmail,
          updateUserEmail
        })
      });
      
      const data = await res.json();
      
      if (res.ok && data.success) {
        setComposeModal({ open: false, user: null });
        setEmailSubject(""); setEmailBody(""); setCustomTargetEmail("");
        const timestamp = new Date().toLocaleString();
        setAlertCard({ open: true, message: `Email delivered to ${composeModal.user.name} (${targetEmail}) successfully.` });
        setTimeout(() => setAlertCard({ open: false, message: "" }), 5000);
        if (updateUserEmail) fetchUsers(); // Refresh to show new email
      } else {
        alert("Failed to send email. " + (data.message || ""));
      }
    } catch(e) {
      alert("Network Error during email dispatch.");
    } finally {
      setSendingEmail(false);
    }
  };

  const openWhatsApp = (phone?: string) => {
    if (!phone) { alert("Phone number not available."); return; }
    const cleanPhone = phone.replace(/\D/g, "");
    if (!cleanPhone) { alert("Invalid phone format."); return; }
    // Ensure it starts with country code if missing (assuming India +91 as requested in user prompt earlier)
    const finalPhone = cleanPhone.length === 10 ? "91" + cleanPhone : cleanPhone;
    window.open(`https://wa.me/${finalPhone}`, "_blank");
  };

  const openTeams = (email?: string) => {
    if (!email) { alert("Email address not available."); return; }
    window.open(`msteams:/l/chat/0/0?users=${email}`, "_blank");
  };

  const handleBulkInvite = async () => {
    const emails = bulkEmails.split(/[,;\n]/).map(e => e.trim()).filter(e => e.includes('@'));
    if (emails.length === 0) return;
    
    setSendingInvite(true);
    setInviteProgress({ current: 0, total: emails.length, results: [] });

    for (let i = 0; i < emails.length; i++) {
      const email = emails[i];
      try {
        const inviteLink = `http://${inviteAddress}:3000/signup`;
        const htmlContent = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8fafc; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0;">
            <div style="background: #0f172a; padding: 32px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 900;">Invitation to PROJEX</h1>
            </div>
            <div style="padding: 32px;">
              <p style="font-size: 16px; color: #1e293b; line-height: 1.6;">Hello,</p>
              <p style="font-size: 16px; color: #1e293b; line-height: 1.6;">You have been invited to join <b>Projex PMS</b> — our enterprise project management platform.</p>
              <div style="text-align: center; margin: 32px 0;">
                <a href="${inviteLink}" style="background: #3b82f6; color: white; padding: 14px 40px; border-radius: 12px; text-decoration: none; font-weight: 800; display: inline-block;">Get Started →</a>
              </div>
              <p style="font-size: 13px; color: #94a3b8; margin-top: 32px; border-top: 1px solid #e2e8f0; padding-top: 16px;">
                If you're in the office network, use: <a href="http://192.168.10.229:3000/signup" style="color: #3b82f6;">192.168.10.229</a><br/>
                Regards,<br/>
                <b>${(session?.user as any)?.name || 'ADMIN'}</b><br/>
                Projex Team
              </p>
            </div>
          </div>
        `;

        const res = await fetch("/api/integration/send-custom", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            provider: "email",
            subject: inviteSubject,
            htmlBody: htmlContent,
            directEmail: email,
            category: "INVITE"
          })
        });
        
        const resData = await res.json();
        setInviteProgress(prev => ({
          ...prev,
          current: i + 1,
          results: [...prev.results, { email, success: res.ok && resData.success }]
        }));
      } catch (e) {
        setInviteProgress(prev => ({
          ...prev,
          current: i + 1,
          results: [...prev.results, { email, success: false }]
        }));
      }
    }
    setSendingInvite(false);
    setAlertCard({ open: true, message: `Bulk invite completed. ${emails.length} processed.` });
    setTimeout(() => setAlertCard({ open: false, message: "" }), 5000);
  };

  return (
    <div style={{ padding: "32px 40px", maxWidth: 1400, margin: "0 auto", width: "100%", display: "flex", flexDirection: "column" }}>
      
      <AnimatePresence>
        {alertCard.open && (
           <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
             style={{ position: 'fixed', top: 32, right: 32, background: '#10B981', color: 'white', padding: '16px 24px', borderRadius: 12, boxShadow: '0 10px 25px rgba(16,185,129,0.3)', zIndex: 9999, display: 'flex', alignItems: 'center', gap: 12 }}>
             <Check size={20} />
             <span style={{ fontSize: 14, fontWeight: 700 }}>{alertCard.message}</span>
           </motion.div>
        )}
      </AnimatePresence>

      {/* Header with View Mode Toggle & Invite Button */}
      <div style={{ marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 900, color: "#0F172A", margin: "0 0 8px", letterSpacing: '-0.025em' }}>Communication Integrations Node</h1>
          <p style={{ fontSize: 14, color: "#64748B", margin: 0, fontWeight: 500 }}>Map employee contact details and dispatch multi-modal custom communications.</p>
          
          <div style={{ display: 'flex', gap: 24, marginTop: 20 }}>
            <button 
              onClick={() => setActiveTab('contacts')}
              style={{ padding: '8px 4px', border: 'none', background: 'none', fontSize: 14, fontWeight: 800, color: activeTab === 'contacts' ? '#3b82f6' : '#94a3b8', cursor: 'pointer', borderBottom: activeTab === 'contacts' ? '2px solid #3b82f6' : '2px solid transparent', transition: '0.2s' }}>
              User Contacts
            </button>
            <button 
              onClick={() => setActiveTab('logs')}
              style={{ padding: '8px 4px', border: 'none', background: 'none', fontSize: 13, fontWeight: 800, color: activeTab === 'logs' ? '#3b82f6' : '#94a3b8', cursor: 'pointer', borderBottom: activeTab === 'logs' ? '2px solid #3b82f6' : '2px solid transparent', transition: '0.2s' }}>
              Email Logs & History
            </button>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {activeTab === 'contacts' && (
            <>
              <button onClick={() => setCustomEmailModal(true)} style={{ padding: "10px 18px", background: "#f8fafc", color: "#1e293b", border: "1px solid #e2e8f0", borderRadius: 12, fontSize: 13, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                <Mail size={16} /> Custom Email
              </button>
              <button onClick={() => setInviteModal(true)} style={{ padding: "10px 18px", background: "#3b82f6", color: "white", border: "none", borderRadius: 12, fontSize: 13, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, boxShadow: '0 4px 12px rgba(59, 130, 246, 0.2)' }}>
                <UserPlus size={16} /> Send Invite
              </button>
              <div style={{ padding: 6, display: "flex", background: "#f1f5f9", borderRadius: 10, border: "1px solid #e2e8f0", gap: 4 }}>
                <button
                  onClick={() => setViewMode("list")}
                  style={{ padding: "6px 10px", border: "none", background: viewMode === "list" ? "#FFFFFF" : "transparent", color: viewMode === "list" ? "#1e293b" : "#64748b", borderRadius: 6, cursor: "pointer", display: "flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 700, boxShadow: viewMode === "list" ? '0 2px 4px rgba(0,0,0,0.05)' : 'none' }}
                ><List size={14} /></button>
                <button
                  onClick={() => setViewMode("grid")}
                  style={{ padding: "6px 10px", border: "none", background: viewMode === "grid" ? "#FFFFFF" : "transparent", color: viewMode === "grid" ? "#1e293b" : "#64748b", borderRadius: 6, cursor: "pointer", display: "flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 700, boxShadow: viewMode === "grid" ? '0 2px 4px rgba(0,0,0,0.05)' : 'none' }}
                ><LayoutGrid size={14} /></button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      {activeTab === 'contacts' ? (
        <>
          {/* LIST VIEW */}
          {viewMode === "list" && (
            <div style={{ background: "#FFFFFF", borderRadius: 16, border: "1px solid #E2E8F0", overflow: "hidden", boxShadow: "0 10px 20px rgba(0,0,0,0.05)" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                <thead>
                  <tr style={{ background: "#F8FAFC", borderBottom: "1px solid #E2E8F0" }}>
                    <th style={{ padding: "16px 20px", fontSize: 12, fontWeight: 800, color: "#64748B", textTransform: "uppercase" }}>Employee</th>
                    <th style={{ padding: "16px 20px", fontSize: 12, fontWeight: 800, color: "#64748B", textTransform: "uppercase" }}>Role / Dept</th>
                    <th style={{ padding: "16px 20px", fontSize: 12, fontWeight: 800, color: "#64748B", textTransform: "uppercase" }}><Mail size={14} style={{ display: "inline", verticalAlign: "bottom" }}/> Personal Email</th>
                    <th style={{ padding: "16px 20px", fontSize: 12, fontWeight: 800, color: "#64748B", textTransform: "uppercase" }}><Monitor size={14} style={{ display: "inline", verticalAlign: "bottom" }}/> Company Email</th>
                    <th style={{ padding: "16px 20px", fontSize: 12, fontWeight: 800, color: "#64748B", textTransform: "uppercase" }}><Phone size={14} style={{ display: "inline", verticalAlign: "bottom" }}/> WhatsApp</th>
                    <th style={{ padding: "16px 20px", fontSize: 12, fontWeight: 800, color: "#64748B", textTransform: "uppercase", textAlign: "right", minWidth: 260 }}>Actions Hub</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={6} style={{ padding: 30, textAlign: "center", fontStyle: "italic", color: "#94A3B8" }}>Loading secure endpoints...</td></tr>
                  ) : users.map(u => (
                    <tr key={u.id} style={{ borderBottom: "1px solid #F1F5F9", background: editingId === u.id ? "#F8FAFC" : "transparent" }}>
                      <td style={{ padding: "16px 20px" }}>
                        <div style={{ fontSize: 14, fontWeight: 800, color: "#0F172A" }}>{u.name}</div>
                        <div style={{ fontSize: 12, color: "#64748B", fontWeight: 700, fontFamily: "monospace" }}>[{u.employeeId}]</div>
                      </td>
                      <td style={{ padding: "16px 20px" }}>
                        <div style={{ display: "inline-flex", background: u.role === "ADMIN" ? "#FEF2F2" : "#F1F5F9", color: u.role === "ADMIN" ? "#EF4444" : "#475569", padding: "2px 8px", borderRadius: 12, fontSize: 11, fontWeight: 800 }}>{u.role}</div>
                        <div style={{ fontSize: 12, color: "#64748B", marginTop: 4 }}>{u.department}</div>
                      </td>
                      
                      {editingId === u.id ? (
                        <>
                          <td style={{ padding: "16px 20px" }}>
                             <input 
                               value={editForm.email} 
                               onChange={e => setEditForm(prev => ({...prev, email: e.target.value}))} 
                               placeholder="e.g. vedang@gmail.com"
                               style={{ width: "100%", padding: "8px 12px", border: "1px solid #CBD5E1", borderRadius: 8, fontSize: 13, outline: "none" }}
                             />
                          </td>
                          <td style={{ padding: "16px 20px" }}>
                             <input 
                               value={editForm.companyEmail} 
                               onChange={e => setEditForm(prev => ({...prev, companyEmail: e.target.value}))} 
                               placeholder="e.g. vedang@ats-group.com"
                               style={{ width: "100%", padding: "8px 12px", border: "1px solid #CBD5E1", borderRadius: 8, fontSize: 13, outline: "none" }}
                             />
                          </td>
                          <td style={{ padding: "16px 20px" }}>
                             <input 
                               value={editForm.phone} 
                               onChange={e => setEditForm(prev => ({...prev, phone: e.target.value}))} 
                               placeholder="+918788661046"
                               style={{ width: "100%", padding: "8px 12px", border: "1px solid #CBD5E1", borderRadius: 8, fontSize: 13, outline: "none" }}
                             />
                          </td>
                          <td style={{ padding: "16px 20px", textAlign: "right", display: "flex", gap: 8, justifyContent: "flex-end" }}>
                             <button onClick={saveEdit} style={{ background: "#10B981", color: "white", border: "none", padding: "8px", borderRadius: 8, cursor: "pointer" }}><Check size={16}/></button>
                             <button onClick={() => setEditingId(null)} style={{ background: "#EF4444", color: "white", border: "none", padding: "8px", borderRadius: 8, cursor: "pointer" }}><X size={16}/></button>
                          </td>
                        </>
                      ) : (
                        <>
                          <td style={{ padding: "16px 20px", fontSize: 13, color: u.email ? "#0F172A" : "#94A3B8", fontWeight: u.email ? 500 : 400, fontStyle: u.email ? "normal" : "italic" }}>
                            {u.email || "Unbound"}
                          </td>
                          <td style={{ padding: "16px 20px", fontSize: 13, color: u.companyEmail ? "#0F172A" : "#94A3B8", fontWeight: u.companyEmail ? 500 : 400, fontStyle: u.companyEmail ? "normal" : "italic" }}>
                            {u.companyEmail || "Unbound"}
                          </td>
                          <td style={{ padding: "16px 20px", fontSize: 13, color: u.phone ? "#0F172A" : "#94A3B8", fontWeight: u.phone ? 700 : 400, fontStyle: u.phone ? "normal" : "italic" }}>
                            {u.phone || "Unbound"}
                          </td>
                          <td style={{ padding: "16px 20px", textAlign: "right", display: "flex", gap: 6, justifyContent: "flex-end", alignItems: "center" }}>
                             <button onClick={() => openCompose(u)} title="Compose Email" style={{ background: "#EFF6FF", border: "none", color: "#3B82F6", padding: "6px", borderRadius: 8, cursor: "pointer" }}>
                               <Mail size={16}/>
                             </button>
                             <button onClick={() => openWhatsApp(u.phone)} title="WhatsApp" style={{ background: "#ECFDF5", border: "none", color: "#10B981", padding: "6px", borderRadius: 8, cursor: "pointer" }}>
                               <MessageCircle size={16}/>
                             </button>
                             <button onClick={() => openTeams(u.companyEmail || u.email)} title="Microsoft Teams" style={{ background: "#EEF2FF", border: "none", color: "#4F46E5", padding: "6px", borderRadius: 8, cursor: "pointer" }}>
                               <Monitor size={16}/>
                             </button>
                             <div style={{ width: 1, height: 20, background: "#E2E8F0", margin: "0 4px" }}></div>
                             <button onClick={() => startEdit(u)} style={{ background: "transparent", border: "1px solid #E2E8F0", color: "#64748B", padding: "6px 10px", borderRadius: 8, cursor: "pointer", fontSize: 12, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 6 }}>
                               <Edit2 size={14}/> Maps
                             </button>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* GRID VIEW */}
          {viewMode === "grid" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
              {loading ? (
                <div style={{ gridColumn: "1 / -1", padding: 40, textAlign: "center", color: "#94a3b8" }}>Loading...</div>
              ) : users.map(u => (
                <div key={u.id} style={{ background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 20, padding: 24, position: "relative" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
                    <div style={{ width: 48, height: 48, borderRadius: 16, background: "#1e293b10", color: "#1e293b", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 900 }}>
                      {u.name?.[0] || "?"}
                    </div>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a" }}>{u.name}</div>
                      <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>{u.employeeId} · {u.department}</div>
                    </div>
                    <span style={{ marginLeft: "auto", padding: "3px 8px", borderRadius: 8, fontSize: 10, fontWeight: 800, background: u.role === "ADMIN" ? "#fef2f2" : "#f1f5f9", color: u.role === "ADMIN" ? "#ef4444" : "#475569" }}>{u.role}</span>
                  </div>
                  
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
                      <Mail size={12} color="#3b82f6" />
                      <span style={{ color: u.email ? "#1e293b" : "#94a3b8", fontWeight: 600 }}>{u.email || "—"}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
                      <Monitor size={12} color="#8b5cf6" />
                      <span style={{ color: u.companyEmail ? "#1e293b" : "#94a3b8", fontWeight: 600 }}>{u.companyEmail || "—"}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
                      <Phone size={12} color="#22c55e" />
                      <span style={{ color: u.phone ? "#1e293b" : "#94a3b8", fontWeight: 600 }}>{u.phone || "—"}</span>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 6 }}>
                    <button onClick={() => openCompose(u)} title="Email" style={{ flex: 1, padding: "8px", background: "#eff6ff", color: "#3b82f6", border: "none", borderRadius: 10, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <Mail size={14} />
                    </button>
                    <button onClick={() => openWhatsApp(u.phone)} title="WhatsApp" style={{ flex: 1, padding: "8px", background: "#f0fdf4", color: "#10b981", border: "none", borderRadius: 10, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <MessageCircle size={14} />
                    </button>
                    <button onClick={() => openTeams(u.companyEmail || u.email)} title="Teams" style={{ flex: 1, padding: "8px", background: "#f5f3ff", color: "#8b5cf6", border: "none", borderRadius: 10, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <Monitor size={14} />
                    </button>
                    <button onClick={() => startEdit(u)} title="Edit" style={{ flex: 1, padding: "8px", background: "#f8fafc", color: "#64748b", border: "1px solid #e2e8f0", borderRadius: 10, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <Edit2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* EMAIL LOGS TAB */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Filters Bar */}
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', background: '#FFFFFF', padding: 20, borderRadius: 16, border: '1px solid #E2E8F0', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 11, fontWeight: 800, color: '#64748B' }}>SEARCH LOGS</label>
              <input 
                placeholder="Recipient or Subject..."
                value={logFilters.search}
                onChange={e => setLogFilters({...logFilters, search: e.target.value})}
                style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 13, outline: 'none', width: 220 }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 11, fontWeight: 800, color: '#64748B' }}>FROM DATE</label>
              <input type="date" value={logFilters.startDate} onChange={e => setLogFilters({...logFilters, startDate: e.target.value})} style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 13, outline: 'none' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 11, fontWeight: 800, color: '#64748B' }}>TO DATE</label>
              <input type="date" value={logFilters.endDate} onChange={e => setLogFilters({...logFilters, endDate: e.target.value})} style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 13, outline: 'none' }} />
            </div>
            <button 
              onClick={() => {
                const csv = [
                  ['Date', 'Sender Dept', 'Recipient', 'Email', 'Subject', 'Status'],
                  ...emailLogs.map(l => [
                    new Date(l.createdAt).toLocaleString(),
                    l.department,
                    l.toUserName,
                    l.toEmail,
                    l.subject,
                    l.status
                  ])
                ].map(row => row.join(',')).join('\n');
                const blob = new Blob([csv], { type: 'text/csv' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `Projex_Email_Logs_${new Date().toISOString().split('T')[0]}.csv`;
                a.click();
              }}
              style={{ marginLeft: 'auto', padding: '10px 18px', background: '#10b981', color: 'white', border: 'none', borderRadius: 10, fontSize: 12, fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
              Export Excel
            </button>
          </div>

          <div style={{ background: "#FFFFFF", borderRadius: 16, border: "1px solid #E2E8F0", overflow: "hidden", boxShadow: "0 10px 20px rgba(0,0,0,0.05)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid #E2E8F0" }}>
                  <th style={{ padding: "16px 20px", fontSize: 12, fontWeight: 800, color: "#64748B", textTransform: "uppercase" }}>Timestamp</th>
                  <th style={{ padding: "16px 20px", fontSize: 12, fontWeight: 800, color: "#64748B", textTransform: "uppercase" }}>Sender Dept</th>
                  <th style={{ padding: "16px 20px", fontSize: 12, fontWeight: 800, color: "#64748B", textTransform: "uppercase" }}>Recipient</th>
                  <th style={{ padding: "16px 20px", fontSize: 12, fontWeight: 800, color: "#64748B", textTransform: "uppercase" }}>Subject</th>
                  <th style={{ padding: "16px 20px", fontSize: 12, fontWeight: 800, color: "#64748B", textTransform: "uppercase" }}>Status</th>
                  <th style={{ padding: "16px 20px", fontSize: 12, fontWeight: 800, color: "#64748B", textTransform: "uppercase", textAlign: "right" }}>View</th>
                </tr>
              </thead>
              <tbody>
                {emailLogs.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: 40, textAlign: 'center', color: '#94a3b8', fontStyle: 'italic' }}>No logs matching current filters.</td></tr>
                ) : emailLogs.map(log => (
                  <tr key={log.id} style={{ borderBottom: "1px solid #F1F5F9" }}>
                    <td style={{ padding: "16px 20px", fontSize: 13, color: '#475569' }}>{new Date(log.createdAt).toLocaleString()}</td>
                    <td style={{ padding: "16px 20px" }}>
                       <span style={{ fontSize: 10, fontWeight: 800, color: '#64748b', background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>{log.department}</span>
                    </td>
                    <td style={{ padding: "16px 20px" }}>
                       <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>{log.toUserName}</div>
                       <div style={{ fontSize: 11, color: '#94a3b8' }}>{log.toEmail}</div>
                    </td>
                    <td style={{ padding: "16px 20px", fontSize: 13, fontWeight: 500, color: '#1e293b' }}>{log.subject}</td>
                    <td style={{ padding: "16px 20px" }}>
                       <span style={{ fontSize: 10, fontWeight: 800, color: '#16a34a', background: '#f0fdf4', padding: '2px 6px', borderRadius: 4 }}>{log.status}</span>
                    </td>
                    <td style={{ padding: "16px 20px", textAlign: 'right' }}>
                       <button onClick={() => setViewingLog(log)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#3b82f6' }}><Eye size={16}/></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Compose Email Modal — with email target dropdown */}
      {composeModal.open && composeModal.user && (
         <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
               style={{ background: "#FFFFFF", width: "100%", maxWidth: 600, borderRadius: 24, overflow: "hidden", boxShadow: "0 25px 50px rgba(0,0,0,0.2)" }}>
               
               <div style={{ padding: "20px 24px", borderBottom: "1px solid #E2E8F0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#F8FAFC" }}>
                 <h2 style={{ fontSize: 16, fontWeight: 800, color: "#0F172A", margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
                   <Mail size={18} color="#3B82F6"/> Compose Mail to {composeModal.user.name}
                 </h2>
                 <button onClick={() => setComposeModal({open: false, user: null})} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748B" }}><X size={20}/></button>
               </div>

               <div style={{ padding: "24px" }}>
                 {/* Email Target Dropdown */}
                 <div style={{ marginBottom: 16 }}>
                   <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#64748B", marginBottom: 6 }}>SELECT RECIPIENT EMAIL</label>
                   <select
                     value={emailTarget}
                     onChange={e => setEmailTarget(e.target.value as any)}
                     style={{ width: "100%", padding: "10px 14px", border: "1px solid #CBD5E1", borderRadius: 8, fontSize: 14, outline: "none", fontFamily: "inherit", cursor: "pointer" }}
                   >
                     <option value="personal">Personal: {composeModal.user.email || "(Not Set)"}</option>
                     <option value="company">Company: {composeModal.user.companyEmail || "(Not Set)"}</option>
                     <option value="custom">Custom Address (Manual Entry)</option>
                   </select>
                 </div>

                 {emailTarget === "custom" && (
                   <div style={{ marginBottom: 16 }}>
                     <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#64748B", marginBottom: 6 }}>MANUAL EMAIL ADDRESS</label>
                     <input 
                       value={customTargetEmail} 
                       onChange={e => setCustomTargetEmail(e.target.value)} 
                       placeholder="e.g. koustubh.deodhar@ats-group.com"
                       style={{ width: "100%", padding: "10px 14px", border: "1px solid #CBD5E1", borderRadius: 8, fontSize: 14, outline: "none" }}
                     />
                   </div>
                 )}

                 <div style={{ marginBottom: 16 }}>
                   <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#64748B", marginBottom: 6 }}>SUBJECT</label>
                   <input 
                     value={emailSubject} onChange={e => setEmailSubject(e.target.value)}
                     placeholder="Urgent: Submit Daily Tracker"
                     style={{ width: "100%", padding: "10px 14px", border: "1px solid #CBD5E1", borderRadius: 8, fontSize: 14, outline: "none", fontFamily: "inherit" }}
                   />
                 </div>
                 
                 <div style={{ marginBottom: 16 }}>
                   <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#64748B", marginBottom: 6 }}>BODY MESSAGE</label>
                   <textarea 
                     value={emailBody} onChange={e => setEmailBody(e.target.value)}
                     placeholder="Type your message here..."
                     rows={6}
                     style={{ width: "100%", padding: "12px 14px", border: "1px solid #CBD5E1", borderRadius: 8, fontSize: 14, outline: "none", fontFamily: "inherit", resize: "vertical" }}
                   />
                 </div>

                 <div style={{ background: "#F1F5F9", padding: "16px", borderRadius: 8, fontSize: 13, color: "#475569", borderLeft: "3px solid #CBD5E1" }}>
                   <i>Auto-appended Signature:</i><br/><br/>
                   Regards,<br/>
                   <b>{(session?.user as any)?.name || 'ADMIN'}</b><br/>
                   Projex PMS
                 </div>
               </div>

               <div style={{ padding: "16px 24px", borderTop: "1px solid #E2E8F0", display: "flex", justifyContent: "flex-end", gap: 12, background: "#F8FAFC" }}>
                 <button onClick={() => setComposeModal({open: false, user: null})} style={{ background: "white", border: "1px solid #CBD5E1", color: "#475569", padding: "10px 20px", borderRadius: 8, fontWeight: 700, cursor: "pointer" }}>Cancel</button>
                 <button onClick={sendCustomEmail} disabled={sendingEmail || !emailSubject || !emailBody} style={{ background: "#3B82F6", color: "white", border: "none", padding: "10px 20px", borderRadius: 8, fontWeight: 700, cursor: (sendingEmail || !emailSubject || !emailBody) ? "not-allowed" : "pointer", opacity: (sendingEmail || !emailSubject || !emailBody) ? 0.6 : 1, display: "flex", alignItems: "center", gap: 8 }}>
                   {sendingEmail ? "Transmitting..." : <><Send size={16} /> Send Email</>}
                 </button>
               </div>
            </motion.div>
         </div>
      )}
      {/* Invite Modal */}
      {inviteModal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: 'blur(4px)' }}>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
             style={{ background: "#fff", width: "100%", maxWidth: 540, borderRadius: 24, overflow: "hidden", boxShadow: "0 25px 50px rgba(0,0,0,0.2)" }}>
            <div style={{ padding: "20px 24px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
              <h2 style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
                <UserPlus size={18} color="#3b82f6" /> {inviteType === 'single' ? 'Single User Invite' : 'Bulk User Invitation'}
              </h2>
              <button onClick={() => setInviteModal(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}><X size={20} /></button>
            </div>

            <div style={{ display: 'flex', background: '#f1f5f9', margin: '16px 24px 0', borderRadius: 12, padding: 4 }}>
              <button onClick={() => setInviteType('single')} style={{ flex: 1, padding: '8px', border: 'none', background: inviteType === 'single' ? 'white' : 'transparent', borderRadius: 8, fontSize: 13, fontWeight: 700, color: inviteType === 'single' ? '#3b82f6' : '#64748b', cursor: 'pointer', boxShadow: inviteType === 'single' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none' }}>Single Invite</button>
              <button onClick={() => setInviteType('bulk')} style={{ flex: 1, padding: '8px', border: 'none', background: inviteType === 'bulk' ? 'white' : 'transparent', borderRadius: 8, fontSize: 13, fontWeight: 700, color: inviteType === 'bulk' ? '#3b82f6' : '#64748b', cursor: 'pointer', boxShadow: inviteType === 'bulk' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none' }}>Bulk Invite</button>
            </div>

            <div style={{ padding: 24 }}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>EMAIL SUBJECT</label>
                <input value={inviteSubject} onChange={e => setInviteSubject(e.target.value)} placeholder="You're Invited to Join Projex PMS" style={{ width: "100%", padding: "10px 14px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 14, outline: "none" }} />
              </div>

              {inviteType === 'single' ? (
                <>
                  <div style={{ marginBottom: 16 }}>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>RECIPIENT NAME (optional)</label>
                    <input value={inviteName} onChange={e => setInviteName(e.target.value)} placeholder="Rahul Sharma" style={{ width: "100%", padding: "10px 14px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 14, outline: "none" }} />
                  </div>
                  <div style={{ marginBottom: 16 }}>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>RECIPIENT EMAIL</label>
                    <input value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="rahul@example.com" type="email" style={{ width: "100%", padding: "10px 14px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 14, outline: "none" }} />
                  </div>
                </>
              ) : (
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>BULK EMAIL ADDRESSES (Comma Separated)</label>
                  <textarea 
                    value={bulkEmails} 
                    onChange={e => setBulkEmails(e.target.value)} 
                    placeholder="email1@ats-group.com, email2@gmail.com..." 
                    style={{ width: "100%", padding: "12px 14px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 14, outline: "none", minHeight: 120, resize: 'vertical' }} 
                  />
                  <p style={{ fontSize: 11, color: "#94a3b8", marginTop: 6 }}>Separate multiple IDs with commas, semicolons or new lines.</p>
                </div>
              )}

              <div style={{ marginBottom: 20 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>LOCAL NETWORK ADDRESS</label>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span style={{ fontSize: 14, color: "#64748b", fontWeight: 600 }}>http://</span>
                  <input value={inviteAddress} onChange={e => setInviteAddress(e.target.value)} style={{ flex: 1, padding: "10px 14px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 14, outline: "none", fontFamily: "monospace" }} />
                  <span style={{ fontSize: 14, color: "#64748b", fontWeight: 600 }}>:3000/signup</span>
                </div>
              </div>

              {sendingInvite && inviteProgress.total > 0 && (
                <div style={{ background: '#f8fafc', padding: 16, borderRadius: 12, border: '1px solid #e2e8f0', marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800, color: '#3b82f6', marginBottom: 8 }}>
                    <span>Processing Batch...</span>
                    <span>{inviteProgress.current} / {inviteProgress.total}</span>
                  </div>
                  <div style={{ height: 6, background: '#e2e8f0', borderRadius: 10, overflow: 'hidden' }}>
                    <div style={{ height: '100%', background: '#3b82f6', width: `${(inviteProgress.current / inviteProgress.total) * 100}%`, transition: 'width 0.3s ease' }} />
                  </div>
                </div>
              )}

              {inviteProgress.results.length > 0 && !sendingInvite && (
                <div style={{ maxHeight: 150, overflowY: 'auto', background: '#f8fafc', padding: 12, borderRadius: 12, border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b', marginBottom: 8, textTransform: 'uppercase' }}>Summary:</div>
                  {inviteProgress.results.map((r, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '4px 0' }}>
                      <span style={{ color: '#475569' }}>{r.email}</span>
                      {r.success ? <span style={{ color: '#22c55e', fontWeight: 700 }}>Sent</span> : <span style={{ color: '#ef4444', fontWeight: 700 }}>Failed</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ padding: "16px 24px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end", gap: 12, background: "#f8fafc" }}>
              <button onClick={() => setInviteModal(false)} style={{ background: "white", border: "1px solid #cbd5e1", color: "#475569", padding: "10px 20px", borderRadius: 12, fontWeight: 700, cursor: "pointer" }}>Cancel</button>
              <button 
                onClick={inviteType === 'single' ? () => {
                   setBulkEmails(inviteEmail);
                   handleBulkInvite();
                } : handleBulkInvite} 
                disabled={sendingInvite || (inviteType === 'single' ? !inviteEmail : !bulkEmails)} 
                style={{ background: "#3b82f6", color: "white", border: "none", padding: "10px 24px", borderRadius: 12, fontWeight: 800, cursor: (sendingInvite || (inviteType === 'single' ? !inviteEmail : !bulkEmails)) ? "not-allowed" : "pointer", opacity: (sendingInvite || (inviteType === 'single' ? !inviteEmail : !bulkEmails)) ? 0.6 : 1, display: "flex", alignItems: "center", gap: 8 }}>
                {sendingInvite ? "Transmitting..." : <><Send size={16} /> {inviteType === 'single' ? 'Send Invitation' : 'Launch Batch Dispatch'}</>}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Viewing Log detail modal */}
      {viewingLog && (
        <div style={{ position: "fixed", inset: 0, zIndex: 10000, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: 'blur(8px)' }}>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            style={{ background: "#fff", width: "100%", maxWidth: 700, borderRadius: 24, overflow: "hidden", boxShadow: "0 25px 50px rgba(0,0,0,0.3)" }}>
            <div style={{ padding: "20px 24px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
              <div>
                 <h2 style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", margin: 0 }}>Communication Transcript</h2>
                 <p style={{ fontSize: 11, color: '#64748b', margin: 0 }}>GUID: {viewingLog.id}</p>
              </div>
              <button onClick={() => setViewingLog(null)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}><X size={20} /></button>
            </div>
            
            <div style={{ padding: 24, maxHeight: '70vh', overflowY: 'auto' }}>
               <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24, background: '#f1f5f9', padding: 16, borderRadius: 12 }}>
                  <div>
                    <label style={{ fontSize: 10, fontWeight: 800, color: '#94a3b8' }}>RECIPIENT</label>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{viewingLog.toUserName}</div>
                    <div style={{ fontSize: 12, color: '#475569' }}>{viewingLog.toEmail}</div>
                  </div>
                  <div>
                    <label style={{ fontSize: 10, fontWeight: 800, color: '#94a3b8' }}>DISPATCHED AT</label>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{new Date(viewingLog.createdAt).toLocaleString()}</div>
                    <div style={{ fontSize: 12, color: '#475569' }}>Status: {viewingLog.status}</div>
                  </div>
               </div>

               <div style={{ marginBottom: 16 }}>
                 <label style={{ fontSize: 10, fontWeight: 800, color: '#94a3b8' }}>SUBJECT</label>
                 <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>{viewingLog.subject}</div>
               </div>

               <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, background: '#fff', fontSize: 14, color: '#334155' }}>
                  <div dangerouslySetInnerHTML={{ __html: viewingLog.body }} />
               </div>
            </div>

            <div style={{ padding: "16px 24px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end", background: "#f8fafc" }}>
              <button onClick={() => setViewingLog(null)} style={{ background: "#3b82f6", color: "white", border: "none", padding: "10px 24px", borderRadius: 12, fontWeight: 800, cursor: "pointer" }}>Close Transcript</button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Custom Email Search Modal (Triggered by Header Button) */}
      {customEmailModal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 9998, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
             style={{ background: "#fff", width: "100%", maxWidth: 460, borderRadius: 20, overflow: "hidden" }}>
             <div style={{ padding: "20px 24px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", margin: 0 }}>Find User to Message</h2>
                <button onClick={() => setCustomEmailModal(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}><X size={20}/></button>
             </div>
             <div style={{ padding: 24 }}>
                <input 
                  autoFocus
                  placeholder="Type name or Emp ID..."
                  value={customSearchQuery}
                  onChange={e => setCustomSearchQuery(e.target.value)}
                  style={{ width: "100%", padding: "12px 16px", borderRadius: 12, border: "1.5px solid #e2e8f0", fontSize: 14, outline: "none" }}
                />
                <div style={{ marginTop: 16, maxHeight: 300, overflowY: "auto", display: 'flex', flexDirection: 'column', gap: 8 }}>
                   {users.filter(u => u.name.toLowerCase().includes(customSearchQuery.toLowerCase()) || u.employeeId.includes(customSearchQuery)).slice(0, 10).map(u => (
                      <button key={u.id} onClick={() => { setCustomEmailModal(false); openCompose(u); }} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, borderRadius: 10, border: '1px solid #f1f5f9', background: '#fff', cursor: 'pointer', textAlign: 'left', width: '100%' }}>
                         <div style={{ width: 32, height: 32, borderRadius: 8, background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 12 }}>{u.name[0]}</div>
                         <div>
                            <div style={{ fontSize: 13, fontWeight: 700 }}>{u.name}</div>
                            <div style={{ fontSize: 11, color: '#64748b' }}>{u.department} · {u.employeeId}</div>
                         </div>
                      </button>
                   ))}
                   {customSearchQuery && users.filter(u => u.name.toLowerCase().includes(customSearchQuery.toLowerCase())).length === 0 && (
                      <div style={{ padding: 20, textAlign: 'center', fontSize: 12, color: '#94a3b8' }}>No results. Try manual entry?</div>
                   )}
                </div>
             </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
