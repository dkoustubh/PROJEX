"use client";

import { useState, useEffect, useRef } from "react";
import { 
  Database, Table as TableIcon, Search, Plus, Trash2, 
  Edit3, Save, X, ChevronRight, Clock, Shield, Lock, 
  Unlock, RefreshCw, FileText, CheckCircle, AlertCircle,
  Code
} from "lucide-react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

interface ChangeLog {
  model: string;
  action: string;
  id: string;
  timestamp: string;
}

export default function BackendPage() {
  const [tables, setTables] = useState<{ name: string; count: number }[]>([]);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [records, setRecords] = useState<any[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);
  const [changes, setChanges] = useState<ChangeLog[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const [editPassword, setEditPassword] = useState("");
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'TABLES' | 'MAP'>('TABLES');

  const pendingAction = useRef<(() => void) | null>(null);

  // Initial load: Fetch tables and recent changes
  useEffect(() => {
    fetchTables();
    fetchChanges();
    const interval = setInterval(fetchChanges, 5000); // Poll for changes
    return () => clearInterval(interval);
  }, []);

  // When a table is selected, fetch its records
  useEffect(() => {
    if (selectedTable) {
      fetchRecords(selectedTable);
      setSelectedRecord(null);
      setIsEditing(false);
      setIsNew(false);
    }
  }, [selectedTable]);

  const fetchTables = async () => {
    try {
      const res = await fetch("/api/admin/backend");
      if (res.ok) {
        const data = await res.json();
        setTables(data);
      }
    } catch (e) {
      console.error("Failed to fetch tables", e);
    }
  };

  const fetchRecords = async (table: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/backend?model=${table}`);
      if (res.ok) {
        setRecords(await res.json());
      }
    } catch (e) {
      console.error("Failed to fetch records", e);
    } finally {
      setLoading(false);
    }
  };

  const fetchChanges = async () => {
    try {
      const res = await fetch("/api/admin/backend?changes=true");
      if (res.ok) {
        setChanges(await res.json());
      }
    } catch (e) {
      console.error("Failed to fetch changes", e);
    }
  };

  const handleActionWithAuth = (action: () => void) => {
    if (isUnlocked) {
      action();
    } else {
      pendingAction.current = action;
      setShowPasswordPrompt(true);
    }
  };

  const verifyPassword = () => {
    if (editPassword === "Ats12345*") {
      setIsUnlocked(true);
      setShowPasswordPrompt(false);
      setEditPassword("");
      if (pendingAction.current) {
        pendingAction.current();
        pendingAction.current = null;
      }
    } else {
      setError("Incorrect password");
      setTimeout(() => setError(null), 3000);
    }
  };

  const handleSave = async (recordData: any) => {
    setLoading(true);
    setError(null);
    try {
      const method = isNew ? "POST" : "PATCH";
      const body: any = {
        model: selectedTable,
        data: recordData,
        password: "Ats12345*" // This is verified server-side too
      };
      if (!isNew) body.id = selectedRecord.id;

      const res = await fetch("/api/admin/backend", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });

      if (res.ok) {
        setSuccess(`Record ${isNew ? 'created' : 'updated'} successfully`);
        setIsEditing(false);
        setIsNew(false);
        fetchRecords(selectedTable!);
        fetchChanges();
        fetchTables();
        setTimeout(() => setSuccess(null), 3000);
      } else {
        const errText = await res.text();
        setError(errText || "Failed to save record");
      }
    } catch (e) {
      setError("Network error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this record?")) return;
    
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/backend?model=${selectedTable}&id=${id}&password=Ats12345*`, {
        method: "DELETE"
      });

      if (res.ok) {
        setSuccess("Record deleted successfully");
        fetchRecords(selectedTable!);
        fetchChanges();
        fetchTables();
        setSelectedRecord(null);
        setTimeout(() => setSuccess(null), 3000);
      } else {
        setError("Failed to delete record");
      }
    } catch (e) {
      setError("Network error occurred");
    } finally {
      setLoading(false);
    }
  };

  const getRecentChangeForId = (id: string) => {
    return changes.find(c => c.id === id && c.model === selectedTable);
  };

  return (
    <div className="backend-container" style={{ 
      height: "100%", 
      display: "flex", 
      flexDirection: "column", 
      backgroundColor: "#f8fafc",
      overflow: "hidden"
    }}>
      {/* Header */}
      <div style={{ 
        padding: "16px 24px", 
        borderBottom: "1px solid #e2e8f0", 
        display: "flex", 
        justifyContent: "space-between", 
        alignItems: "center",
        backgroundColor: "white"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ padding: 8, background: "#3b82f6", borderRadius: 10, color: "white" }}>
            <Database size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 800 }}>Database Backend</h1>
            <p style={{ fontSize: 12, color: "#64748b" }}>Real-time Prisma Management</p>
          </div>
        </div>

          <div style={{ position: 'relative', width: 250 }}>
            <Search style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} size={14} />
            <input 
              placeholder="Global Search Data..." 
              style={{ width: '100%', padding: '6px 12px 6px 32px', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div style={{ width: 1, height: 24, background: '#e2e8f0' }} />
          <div style={{ display: 'flex', gap: 8 }}>
            <button 
              onClick={() => window.open('/api/admin/backend/schema')}
              title="Download Schema File"
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', background: '#e0f2fe', color: '#0369a1', border: '1px solid #bae6fd', borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
            >
              <Code size={14} /> Schema File
            </button>
            <button 
              onClick={() => window.open('/api/admin/backend/export')}
              title="Download Schema Excel"
              style={{ display: 'flex', alignItems: "center", gap: 6, padding: "6px 12px", background: "#f0fdf4", color: "#16a34a", border: "1px solid #bbf7d0", borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: "pointer" }}
            >
              <FileText size={14} /> Export Excel
            </button>
            <button 
              onClick={() => window.open('/api/admin/backend/backup')}
              title="Download Database Backup"
              style={{ display: 'flex', alignItems: "center", gap: 6, padding: "6px 12px", background: "#fff7ed", color: "#ea580c", border: "1px solid #ffedd5", borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: "pointer" }}
            >
              <Save size={14} /> DB Backup
            </button>
            <label style={{ display: 'flex', alignItems: "center", gap: 6, padding: "6px 12px", background: "#fef2f2", color: "#ef4444", border: "1px solid #fee2e2", borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: "pointer" }}>
              <RefreshCw size={14} /> Restore
              <input type="file" hidden accept=".db" onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (!confirm("Restoring will OVERWRITE the entire database. Continue?")) return;
                const formData = new FormData();
                formData.append("file", file);
                formData.append("password", "Ats12345*");
                setLoading(true);
                const res = await fetch("/api/admin/backend/restore", { method: "POST", body: formData });
                if (res.ok) alert("DB Restored Successfully. Refreshing...");
                else alert("Restore Failed: " + await res.text());
                setLoading(false);
              }} />
            </label>
          </div>
          <div style={{ width: 1, height: 24, background: '#e2e8f0' }} />
          <div style={{ display: 'flex', background: '#f1f5f9', borderRadius: 8, padding: 4 }}>
             <button onClick={() => setViewMode('TABLES')} style={{ padding: '4px 12px', borderRadius: 6, border: 'none', background: viewMode === 'TABLES' ? 'white' : 'transparent', color: viewMode === 'TABLES' ? '#3b82f6' : '#64748b', fontSize: 11, fontWeight: 700, cursor: 'pointer', boxShadow: viewMode === 'TABLES' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none' }}>Data View</button>
             <button onClick={() => setViewMode('MAP')} style={{ padding: '4px 12px', borderRadius: 6, border: 'none', background: viewMode === 'MAP' ? 'white' : 'transparent', color: viewMode === 'MAP' ? '#3b82f6' : '#64748b', fontSize: 11, fontWeight: 700, cursor: 'pointer', boxShadow: viewMode === 'MAP' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none' }}>Schema Map</button>
          </div>
          <div style={{ width: 1, height: 24, background: '#e2e8f0' }} />
          <button 
            onClick={() => { fetchTables(); if(selectedTable) fetchRecords(selectedTable); fetchChanges(); }}
            className="icon-btn" 
            style={{ padding: 8, borderRadius: 8, border: "1px solid #e2e8f0" }}
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
      </div>

      {/* Main Content Areas */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        
        {viewMode === 'MAP' ? (
          <SchemaMap tables={tables} />
        ) : (
          <>
            {/* Column 1: Models/Tables */}
        <div style={{ 
          width: 280, 
          borderRight: "1px solid #e2e8f0", 
          display: "flex", 
          flexDirection: "column",
          backgroundColor: "#fcfdfe"
        }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #f1f5f9" }}>
            <h3 style={{ fontSize: 12, fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px" }}>Database Tables</h3>
          </div>
          <div className="custom-scrollbar" style={{ flex: 1, overflowY: "auto", padding: "8px 12px" }}>
            {tables.map(table => (
              <button
                key={table.name}
                onClick={() => setSelectedTable(table.name)}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "none",
                  backgroundColor: selectedTable === table.name ? "#3b82f610" : "transparent",
                  color: selectedTable === table.name ? "#3b82f6" : "#475569",
                  cursor: "pointer",
                  marginBottom: 4,
                  transition: "all 0.2s"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <TableIcon size={16} style={{ opacity: 0.7 }} />
                  <span style={{ fontSize: 13, fontWeight: selectedTable === table.name ? 700 : 600 }}>{table.name}</span>
                </div>
                <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 6px", background: "#f1f5f9", borderRadius: 6, color: "#94a3b8" }}>{table.count}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Column 2: Records List */}
        <div style={{ 
          width: 380, 
          borderRight: "1px solid #e2e8f0", 
          display: "flex", 
          flexDirection: "column",
          backgroundColor: "white"
        }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #f1f5f9" }}>
            <div style={{ position: "relative" }}>
              <Search style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} size={14} />
              <input 
                type="text" 
                placeholder="Search records..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ 
                  width: "100%", 
                  padding: "8px 12px 8px 32px", 
                  borderRadius: 10, 
                  border: "1px solid #e2e8f0", 
                  fontSize: 13,
                  outline: "none"
                }} 
              />
            </div>
          </div>
          
          <div className="custom-scrollbar" style={{ flex: 1, overflowY: "auto" }}>
            {selectedTable ? (
              records.length > 0 ? (
                records
                  .filter(r => JSON.stringify(r).toLowerCase().includes(searchTerm.toLowerCase()))
                  .map(record => {
                    const change = getRecentChangeForId(record.id);
                    return (
                      <button
                        key={record.id}
                        onClick={() => { setSelectedRecord(record); setIsEditing(false); }}
                        style={{
                          width: "100%",
                          padding: "12px 20px",
                          border: "none",
                          borderBottom: "1px solid #f8fafc",
                          backgroundColor: selectedRecord?.id === record.id ? "#f1f5f9" : "transparent",
                          textAlign: "left",
                          cursor: "pointer",
                          display: "flex",
                          flexDirection: "column",
                          gap: 4,
                          position: "relative"
                        }}
                      >
                        {change && (
                          <div style={{ 
                            position: "absolute", 
                            top: 12, right: 12, 
                            fontSize: 10, fontWeight: 800, 
                            padding: "2px 6px", borderRadius: 4,
                            background: change.action === 'CREATE' ? '#ecfdf5' : change.action === 'UPDATE' ? '#eff6ff' : '#fef2f2',
                            color: change.action === 'CREATE' ? '#10b981' : change.action === 'UPDATE' ? '#3b82f6' : '#ef4444'
                          }}>
                            {change.action}
                          </div>
                        )}
                        <span style={{ fontSize: 13, fontWeight: 800, color: "#1e293b", maxWidth: "80%", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {record.name || record.title || record.email || record.id}
                        </span>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#94a3b8" }}>
                          <span>ID: {record.id.slice(0, 8)}...</span>
                          {record.createdAt && <span>{format(new Date(record.createdAt), "dd MMM, HH:mm")}</span>}
                        </div>
                      </button>
                    );
                  })
              ) : (
                <div style={{ padding: 40, textAlign: "center", color: "#94a3b8" }}>
                  <FileText size={48} style={{ margin: "0 auto 16px", opacity: 0.2 }} />
                  <p style={{ fontSize: 14 }}>No records found</p>
                </div>
              )
            ) : (
              <div style={{ padding: 40, textAlign: "center", color: "#94a3b8" }}>
                <TableIcon size={48} style={{ margin: "0 auto 16px", opacity: 0.2 }} />
                <p style={{ fontSize: 14 }}>Select a table to begin</p>
              </div>
            )}
          </div>

          {selectedTable && isUnlocked && (
            <div style={{ padding: 16, borderTop: "1px solid #f1f5f9" }}>
              <button 
                onClick={() => { setIsNew(true); setIsEditing(true); setSelectedRecord({}); }}
                style={{ 
                  width: "100%", 
                  padding: "10px", 
                  background: "#3b82f6", 
                  color: "white", 
                  border: "none", 
                  borderRadius: 10, 
                  fontWeight: 700, 
                  display: "flex", 
                  alignItems: "center", 
                  justifyContent: "center", 
                  gap: 8,
                  boxShadow: "0 4px 12px #3b82f640"
                }}
              >
                <Plus size={16} /> Add New Entry
              </button>
            </div>
          )}
        </div>

        {/* Column 3: Detail View & Editor */}
        <div style={{ flex: 1, backgroundColor: "white", display: "flex", flexDirection: "column" }}>
          <AnimatePresence mode="wait">
            {selectedRecord || isNew ? (
              <motion.div 
                key={selectedRecord?.id || 'new'}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                style={{ flex: 1, display: "flex", flexDirection: "column" }}
              >
                {/* Detail Header */}
                <div style={{ padding: "16px 24px", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <h2 style={{ fontSize: 16, fontWeight: 800 }}>{isNew ? `New ${selectedTable} Record` : "Record Details"}</h2>
                    {!isNew && <p style={{ fontSize: 12, color: "#94a3b8" }}>ID: {selectedRecord.id}</p>}
                  </div>
                  <div style={{ display: "flex", gap: 10 }}>
                    {!isEditing ? (
                      <>
                        <button 
                          onClick={() => handleActionWithAuth(() => setIsEditing(true))}
                          className="btn-secondary" 
                          style={{ padding: "6px 12px", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}
                        >
                          <Edit3 size={14} /> Edit
                        </button>
                        <button 
                          onClick={() => handleActionWithAuth(() => handleDelete(selectedRecord.id))}
                          className="btn-danger" 
                          style={{ padding: "6px 12px", borderRadius: 8, fontSize: 13, background: "#fef2f2", color: "#ef4444", border: "1px solid #fee2e2", display: "flex", alignItems: "center", gap: 6 }}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </>
                    ) : (
                      <button 
                        onClick={() => { setIsEditing(false); setIsNew(false); if(isNew) setSelectedRecord(null); }}
                        className="btn-secondary" 
                        style={{ padding: "6px 12px", borderRadius: 8 }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>

                {/* Detail Form / View */}
                <div className="custom-scrollbar" style={{ flex: 1, overflowY: "auto", padding: 32 }}>
                   {isEditing ? (
                     <RecordEditor 
                        data={selectedRecord} 
                        onSave={handleSave} 
                        loading={loading}
                     />
                   ) : (
                     <RecordViewer data={selectedRecord} />
                   )}
                </div>
              </motion.div>
            ) : (
              <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16, color: "#94a3b8" }}>
                <div style={{ width: 64, height: 64, borderRadius: 20, background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Database size={32} style={{ opacity: 0.3 }} />
                </div>
                <p style={{ fontWeight: 600 }}>Select a record to view details</p>
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* Changes Activity Feed (Floating or Sidebar) */}
        <div style={{ 
          width: 260, 
          borderLeft: "1px solid #e2e8f0", 
          display: "flex", 
          flexDirection: "column",
          backgroundColor: "#fcfdfe"
        }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #f1f5f9", display: "flex", alignItems: "center", gap: 10 }}>
            <Clock size={16} style={{ color: "#3b82f6" }} /> 
            <h3 style={{ fontSize: 12, fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>Global Activity</h3>
          </div>
          <div className="custom-scrollbar" style={{ flex: 1, overflowY: "auto", padding: "12px" }}>
            {changes.map((change, idx) => (
              <div key={idx} style={{ 
                padding: "10px", 
                borderRadius: 12, 
                backgroundColor: "white", 
                border: "1px solid #f1f5f9", 
                marginBottom: 10,
                fontSize: 11
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                   <span style={{ 
                      fontWeight: 800, 
                      color: change.action === 'CREATE' ? '#10b981' : change.action === 'UPDATE' ? '#3b82f6' : '#ef4444' 
                   }}>
                     {change.action}
                   </span>
                   <span style={{ color: "#94a3b8" }}>{format(new Date(change.timestamp), "HH:mm:ss")}</span>
                </div>
                <div style={{ fontWeight: 700, color: "#334155", marginBottom: 2 }}>{change.model}</div>
                <div style={{ color: "#64748b", fontSize: 10 }}>ID: {change.id.slice(0, 12)}...</div>
              </div>
            ))}
          </div>
        </div>
        </>
        )}
      </div>

      {/* Password Prompt Modal */}
      {showPasswordPrompt && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 2000 }}>
          <div style={{ background: "white", padding: 32, borderRadius: 24, width: 400, boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: "#fef2f2", color: "#ef4444", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Shield size={20} />
                </div>
                <h2 style={{ fontWeight: 800 }}>Admin Security</h2>
              </div>
              <button onClick={() => setShowPasswordPrompt(false)} className="icon-btn"><X size={20} /></button>
            </div>
            <p style={{ fontSize: 14, color: "#64748b", marginBottom: 24 }}>This area is protected. Please enter the master password to enable backend operations.</p>
            <input 
              type="password" 
              placeholder="Enter Admin Password" 
              value={editPassword}
              onChange={(e) => setEditPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && verifyPassword()}
              autoFocus
              style={{ width: "100%", padding: "12px 16px", borderRadius: 12, border: "2px solid #e2e8f0", marginBottom: 24, fontSize: 15, outline: "none" }}
            />
            <button 
              onClick={verifyPassword}
              style={{ width: "100%", padding: "12px", background: "#ef4444", color: "white", border: "none", borderRadius: 12, fontWeight: 800, fontSize: 14 }}
            >
              Verify Identity
            </button>
          </div>
        </div>
      )}

      {/* Notifications */}
      <AnimatePresence>
        {(error || success) && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            style={{ 
              position: "fixed", 
              bottom: 40, right: 40, 
              padding: "16px 24px", 
              borderRadius: 16, 
              background: error ? "#ef4444" : "#10b981", 
              color: "white",
              display: "flex", alignItems: "center", gap: 12,
              boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
              zIndex: 3000
            }}
          >
            {error ? <AlertCircle size={20} /> : <CheckCircle size={20} />}
            <span style={{ fontWeight: 600 }}>{error || success}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }
        .animate-spin { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

function SchemaMap({ tables }: { tables: any[] }) {
  const relations = [
    { from: "User", to: "DailyTracker", label: "fills" },
    { from: "User", to: "Task", label: "assigned to" },
    { from: "User", to: "Project", label: "owns" },
    { from: "Project", to: "Task", label: "contains" },
    { from: "ChatMessage", to: "User", label: "sent by" },
    { from: "Grievance", to: "User", label: "reported by" },
    { from: "Task", to: "TaskLog", label: "history" }
  ];

  return (
    <div style={{ flex: 1, padding: 40, background: '#f8fafc', overflowY: 'auto' }} className="custom-scrollbar">
      <div style={{ maxWidth: 1000, margin: '0 auto' }}>
        <h2 style={{ fontSize: 24, fontWeight: 900, marginBottom: 8 }}>Database Relation Map</h2>
        <p style={{ color: '#64748b', marginBottom: 40, fontSize: 14 }}>Visual ER Diagram of project entities and their connections</p>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 32, position: 'relative' }}>
          {tables.map(t => (
            <div key={t.name} style={{ background: 'white', padding: 20, borderRadius: 20, border: '2px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}>
               <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                 <TableIcon size={16} color="#3b82f6" />
                 <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>{t.name}</h4>
               </div>
               <div style={{ fontSize: 12, color: '#94a3b8', fontStyle: 'italic' }}>{t.count} records</div>
               
               <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {relations.filter(r => r.from === t.name || r.to === t.name).map((r, idx) => (
                    <div key={idx} style={{ fontSize: 11, padding: '4px 8px', background: '#f1f5f9', borderRadius: 6, color: '#475569', display: 'flex', justifyContent: 'space-between' }}>
                       <span>{r.from === t.name ? '→ ' + r.to : '← ' + r.from}</span>
                       <span style={{ opacity: 0.5, fontWeight: 700 }}>{r.label}</span>
                    </div>
                  ))}
               </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function RecordViewer({ data }: { data: any }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {Object.entries(data).map(([key, value]: [string, any]) => (
        <div key={key} style={{ borderBottom: "1px solid #f8fafc", paddingBottom: 12 }}>
          <label style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", marginBottom: 6, display: "block" }}>{key}</label>
          <div style={{ 
            fontSize: 14, 
            color: "#1e293b", 
            fontWeight: 500, 
            wordBreak: "break-all",
            fontFamily: typeof value === 'string' && value.length > 50 ? 'monospace' : 'inherit',
            whiteSpace: "pre-wrap",
            padding: value && typeof value === 'object' ? "12px" : "0",
            background: value && typeof value === 'object' ? "#f8fafc" : "transparent",
            borderRadius: "8px"
          }}>
            {value === null ? <span style={{ color: "#cbd5e1", fontStyle: "italic" }}>null</span> : 
              typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}
          </div>
        </div>
      ))}
    </div>
  );
}

function RecordEditor({ data, onSave, loading }: { data: any, onSave: (d: any) => void, loading: boolean }) {
  const [formData, setFormData] = useState({ ...data });

  const handleChange = (key: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [key]: value }));
  };

  const isMetadata = (key: string) => ["id", "createdAt", "updatedAt"].includes(key);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {Object.keys(formData).length === 0 ? (
        <div style={{ padding: 20, background: "#fffbeb", border: "1px solid #fef3c7", color: "#b45309", borderRadius: 12, fontSize: 13 }}>
          To add a new record, please refer to the Prisma schema for required fields. This generic editor currently works best for existing records.
        </div>
      ) : (
        Object.entries(formData).map(([key, value]: [string, any]) => (
          <div key={key}>
            <label style={{ fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase", marginBottom: 8, display: "block" }}>
              {key} {isMetadata(key) && <span style={{ color: "#94a3b8", fontWeight: 500 }}>(Read-Only)</span>}
            </label>
            {isMetadata(key) ? (
              <div style={{ padding: "12px 16px", background: "#f8fafc", borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 14, color: "#94a3b8" }}>
                {String(value)}
              </div>
            ) : typeof value === 'boolean' ? (
              <select 
                value={String(value)} 
                onChange={(e) => handleChange(key, e.target.value === "true")}
                style={{ width: "100%", padding: "12px 16px", background: "white", borderRadius: 12, border: "2px solid #e2e8f0", fontSize: 14, outline: "none" }}
              >
                <option value="true">True</option>
                <option value="false">False</option>
              </select>
            ) : (
              <textarea 
                value={value === null ? "" : String(value)} 
                onChange={(e) => handleChange(key, e.target.value)}
                rows={typeof value === 'string' && value.length > 100 ? 6 : 1}
                style={{ 
                  width: "100%", 
                  padding: "12px 16px", 
                  background: "white", 
                  borderRadius: 12, 
                  border: "2px solid #e2e8f0", 
                  fontSize: 14, 
                  outline: "none",
                  transition: "border-color 0.2s"
                }}
              />
            )}
          </div>
        ))
      )}
      <button 
        disabled={loading}
        onClick={() => onSave(formData)}
        style={{ 
          marginTop: 20, 
          padding: "16px", 
          background: "#3b82f6", 
          color: "white", 
          border: "none", 
          borderRadius: 16, 
          fontWeight: 800, 
          display: "flex", 
          alignItems: "center", 
          justifyContent: "center", 
          gap: 10,
          boxShadow: "0 10px 20px #3b82f630"
        }}
      >
        <Save size={18} /> {loading ? "Saving Changes..." : "Secure Save to Database"}
      </button>
    </div>
  );
}
