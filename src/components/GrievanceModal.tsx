"use client";

import { useState, useEffect } from "react";
import { X, Send, Paperclip, Check, Clock, MessageSquare, AlertCircle, Image as ImageIcon, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Avatar from "./Avatar";

interface Grievance {
  id: string;
  userId: string;
  user: {
    name: string;
    employeeId: string;
    department: string;
    image?: string;
  };
  query: string;
  imageUrl?: string;
  status: string;
  adminReply?: string;
  readAt?: string;
  createdAt: string;
}

interface GrievanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin: boolean;
  currentUserId: string;
}

export default function GrievanceModal({ isOpen, onClose, isAdmin, currentUserId }: GrievanceModalProps) {
  const [grievances, setGrievances] = useState<Grievance[]>([]);
  const [query, setQuery] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      fetchGrievances();
    }
  }, [isOpen]);

  const fetchGrievances = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/grievances");
      if (res.ok) {
        const data = await res.json();
        setGrievances(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    try {
      const res = await fetch("/api/grievances", {
        method: "POST",
        body: JSON.stringify({ query, imageUrl })
      });
      if (res.ok) {
        setQuery("");
        setImageUrl(null);
        fetchGrievances();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    setIsUploading(true);
    const formData = new FormData();
    formData.append("files", e.target.files[0]);

    try {
      const res = await fetch("/api/chat/upload", {
        method: "POST",
        body: formData
      });
      if (res.ok) {
        const data = await res.json();
        setImageUrl(data[0].url);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsUploading(false);
    }
  };

  const handleReply = async (id: string) => {
    const text = replyText[id];
    if (!text?.trim()) return;

    try {
      const res = await fetch("/api/grievances", {
        method: "PATCH",
        body: JSON.stringify({ id, adminReply: text })
      });
      if (res.ok) {
        setReplyText(prev => ({ ...prev, [id]: "" }));
        fetchGrievances();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      const res = await fetch("/api/grievances", {
        method: "PATCH",
        body: JSON.stringify({ id, markRead: true })
      });
      if (res.ok) {
        fetchGrievances();
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        style={{ background: 'var(--background)', width: '100%', maxWidth: 700, borderRadius: 24, padding: 32, boxShadow: '0 25px 50px rgba(0,0,0,0.3)', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 12 }}>
              <MessageSquare size={26} color="var(--primary)" />
              {isAdmin ? "Grievance Management" : "Support & Grievance"}
            </h2>
            <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
              {isAdmin ? "Respond to user queries and resolve issues across departments" : "Need help? Submit your query or report an issue directly to Admin"}
            </p>
          </div>
          <button onClick={onClose} style={{ background: 'var(--muted-bg)', border: 'none', borderRadius: '50%', width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: '0.2s' }} onMouseEnter={e => e.currentTarget.style.scale = '1.1'} onMouseLeave={e => e.currentTarget.style.scale = '1'}>
            <X size={20} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', paddingRight: 8, marginBottom: 20 }} className="custom-scrollbar">
          {isLoading ? (
            <div style={{ padding: 40, textAlign: 'center' }}><Loader2 className="animate-spin" size={32} color="var(--primary)" style={{ margin: '0 auto' }} /></div>
          ) : grievances.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 0', opacity: 0.5 }}>
              <AlertCircle size={48} style={{ margin: '0 auto 16px' }} />
              <p>No {isAdmin ? "grievances found." : "queries submitted yet."}</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {grievances.map(g => (
                <div key={g.id} style={{ background: 'var(--surface)', padding: 20, borderRadius: 16, border: '1px solid var(--border)', position: 'relative' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                    <Avatar name={g.user.name} size={32} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 800, fontSize: 13 }}>{g.user.name} <span style={{ color: 'var(--primary)', fontStyle: 'normal', fontSize: 11, fontWeight: 600 }}>[{g.user.employeeId}] - {g.user.department}</span></div>
                      <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>{new Date(g.createdAt).toLocaleString()}</div>
                    </div>
                    {g.status === "OPEN" ? (
                      <span style={{ fontSize: 10, fontWeight: 800, background: 'rgba(239,68,68,0.1)', color: '#ef4444', padding: '4px 10px', borderRadius: 10 }}>URGENT</span>
                    ) : (
                      <span style={{ fontSize: 10, fontWeight: 800, background: 'rgba(34,197,94,0.1)', color: '#22c55e', padding: '4px 10px', borderRadius: 10 }}>RESOLVED</span>
                    )}
                  </div>
                  
                  <div style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--foreground)', marginBottom: 12 }}>{g.query}</div>
                  
                  {g.imageUrl && (
                    <div style={{ marginBottom: 12, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)' }}>
                      <img src={g.imageUrl} alt="Attachment" style={{ maxWidth: '100%', height: 'auto', display: 'block' }} />
                    </div>
                  )}

                  {g.readAt && (
                    <div style={{ fontSize: 11, color: 'var(--primary)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5, marginTop: 8 }}>
                      <Check size={14} /> Seen at {new Date(g.readAt).toLocaleString()} by Admin
                    </div>
                  )}

                  {g.adminReply && (
                    <div style={{ marginTop: 16, padding: '12px 16px', background: 'var(--primary-light)', borderRadius: 12, border: '1px solid var(--primary)', position: 'relative' }}>
                      <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--primary)', textTransform: 'uppercase', marginBottom: 4 }}>Admin Response</div>
                      <div style={{ fontSize: 13, color: 'var(--foreground)', lineHeight: 1.5 }}>{g.adminReply}</div>
                    </div>
                  )}

                  {isAdmin && g.status === "OPEN" && (
                    <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <textarea 
                        placeholder="Write your response here..."
                        value={replyText[g.id] || ""}
                        onChange={e => setReplyText(prev => ({ ...prev, [g.id]: e.target.value }))}
                        style={{ width: '100%', padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--background)', fontSize: 13, resize: 'none', minHeight: 60 }}
                      />
                      <div style={{ display: 'flex', gap: 10 }}>
                        {!g.readAt && (
                          <button onClick={() => markAsRead(g.id)} style={{ padding: '8px 16px', borderRadius: 10, border: '1px solid var(--primary)', color: 'var(--primary)', background: 'transparent', fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                            <Check size={14} /> Mark as Read
                          </button>
                        )}
                        <button onClick={() => handleReply(g.id)} style={{ flex: 1, padding: '8px 16px', borderRadius: 10, border: 'none', background: 'var(--primary)', color: 'white', fontSize: 12, fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                          <Send size={14} /> Send Reply & Resolve
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {!isAdmin && (
          <form onSubmit={handleSubmit} style={{ background: 'var(--surface)', padding: 16, borderRadius: 20, border: '1px solid var(--border)' }}>
            <div style={{ position: 'relative', marginBottom: 12 }}>
              <textarea 
                placeholder="Describe your issue or query..."
                value={query}
                onChange={e => setQuery(e.target.value)}
                style={{ width: '100%', padding: '12px 12px 40px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--background)', fontSize: 14, resize: 'none', minHeight: 100, outline: 'none' }}
              />
              <div style={{ position: 'absolute', bottom: 10, left: 10, display: 'flex', gap: 10 }}>
                <input type="file" id="g-upload" style={{ display: 'none' }} onChange={handleFileUpload} />
                <button type="button" onClick={() => document.getElementById('g-upload')?.click()} style={{ background: 'var(--muted-bg)', border: 'none', borderRadius: 8, padding: '6px 10px', display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: 'var(--foreground)', cursor: 'pointer' }}>
                  <Paperclip size={14} /> {imageUrl ? "Photo Attached" : "Attach Photo"}
                </button>
              </div>
            </div>
            {imageUrl && (
               <div style={{ position: 'relative', width: 60, height: 60, marginBottom: 12, borderRadius: 8, overflow: 'hidden' }}>
                 <img src={imageUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                 <button onClick={() => setImageUrl(null)} style={{ position: 'absolute', top: 2, right: 2, background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: '50%', padding: 2, cursor: 'pointer', color: 'white' }}><X size={10} /></button>
               </div>
            )}
            <button 
              type="submit" 
              disabled={!query.trim() || isUploading}
              style={{ width: '100%', padding: 14, borderRadius: 12, background: 'var(--primary)', color: 'white', border: 'none', fontWeight: 800, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: (!query.trim() || isUploading) ? 0.5 : 1 }}
            >
              {isUploading ? <><Loader2 className="animate-spin" size={18} /> Uploading Attachment...</> : <><Send size={18} /> Submit Query to Admin</>}
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
}
