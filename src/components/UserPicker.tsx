"use client";

import { useState, useRef, useEffect } from "react";
import { X, Loader2 } from "lucide-react";
import { getInitials } from "@/lib/utils";

type User = { id: string; name: string | null; image: string | null; email: string | null; department?: string | null };

export default function UserPicker({
  label, onSelect, selectedUsers, onRemove, single = false, placeholder = "Search members..."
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
    <div style={{ position: "relative" }} ref={pickerRef} className="user-picker-container">
      {label && <label style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", display: "block", marginBottom: 6, textTransform: "uppercase" }}>{label}</label>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: (query || selectedUsers.length > 0) ? 8 : 0 }}>
        {selectedUsers.map(u => (
          <div key={u.id} style={{ display: "flex", alignItems: "center", gap: 6, background: "var(--muted-bg)", padding: "4px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600, border: "1px solid var(--border)" }}>
            {u.name || u.email}
            <button onClick={() => onRemove(u.id)} style={{ padding: 0, background: "none", border: "none", cursor: "pointer", color: "#ef4444", display: "flex" }}><X size={12} /></button>
          </div>
        ))}
      </div>
      {(!single || selectedUsers.length === 0) && (
        <input 
          value={query} 
          onChange={e => { setQuery(e.target.value); setOpen(true); }} 
          placeholder={placeholder} 
          style={{ width: "100%", padding: "10px 14px", border: "1px solid var(--border)", background: "var(--surface)", color: "var(--foreground)", borderRadius: 10, fontSize: 13, outline: "none", boxSizing: "border-box" }} 
        />
      )}
      {open && (query || loading) && (
        <div style={{ position: "absolute", top: "100%", left: 0, right: 0, background: "var(--surface)", borderRadius: 10, border: "1px solid var(--border)", boxShadow: "0 10px 30px rgba(0,0,0,0.1)", zIndex: 1100, marginTop: 4, overflow: "hidden" }}>
          {loading ? <div style={{ padding: 12, textAlign: "center", color: "var(--muted)", fontSize: 12 }}><Loader2 size={14} className="animate-spin" /></div> :
           results.length === 0 ? <div style={{ padding: 12, textAlign: "center", color: "var(--muted)", fontSize: 12 }}>No members found</div> :
           results.map(u => (
            <button key={u.id} onClick={() => { onSelect(u); setQuery(""); setOpen(false); }} disabled={selectedUsers.some(s => s.id === u.id)} style={{ width: "100%", padding: "10px 14px", textAlign: "left", background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 10, borderBottom: "1px solid var(--border)", color: "var(--foreground)" }}>
               <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--primary)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700 }}>{getInitials(u.name)}</div>
               <div><div style={{ fontSize: 13, fontWeight: 600 }}>{u.name}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{u.department}</div></div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
