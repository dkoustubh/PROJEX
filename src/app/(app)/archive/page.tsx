"use client";

import React, { useState, useEffect } from "react";
import { 
  Folder, 
  FileText, 
  ChevronRight, 
  Search, 
  Plus,
  Settings,
  MoreVertical,
  ExternalLink,
  Download,
  HardDrive,
  Calendar,
  LayoutGrid,
  List,
  X,
  RefreshCw,
  Zap,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface ArchiveEntry {
  name: string;
  isDirectory: boolean;
  size: number;
  updatedAt: string;
  path: string;
}

export default function ArchiveExplorer() {
  const [currentPath, setCurrentPath] = useState("");
  const [entries, setEntries] = useState<ArchiveEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "date" | "uid">("name");
  const [nasStatus, setNasStatus] = useState<"ONLINE" | "OFFLINE" | "LOADING">("LOADING");
  const [selectedEntry, setSelectedEntry] = useState<ArchiveEntry | null>(null);
  const [viewMode, setViewMode] = useState<"GRID" | "LIST">("GRID");
  
  const [userContext, setUserContext] = useState<{role: string, department: string} | null>(null);
  const [reconnecting, setReconnecting] = useState(false);
  const [reconnectStatus, setReconnectStatus] = useState<{type: 'success'|'error'|null, message: string}>({ type: null, message: "" });
  
  const DEPT_TREE = [
    "IT", "Mechanical Design", "R&D", "Electrical Design", "HR Admin", 
    "Purchase", "Sales", "Controlls", "Mechanical Workshop", 
    "Electrical Workshop", "Walter", "Installation & Commissioning", "Finance"
  ];

  const fetchArchive = async (path: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/archive/list?path=${encodeURIComponent(path)}`);
      if (res.ok) {
        const data = await res.json();
        setEntries(data.entries);
        setCurrentPath(data.currentPath);
      }
    } catch (e) {
      console.error("Failed to fetch archive", e);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserContext = async () => {
      try {
          const res = await fetch("/api/user/me");
          if (res.ok) setUserContext(await res.json());
      } catch (e) {}
  }

  useEffect(() => {
    fetchArchive("");
    fetchUserContext();
    checkNas();
    const interval = setInterval(checkNas, 30000);
    return () => clearInterval(interval);
  }, []);

  const checkNas = async () => {
    try {
      const res = await fetch("/api/admin/diagnostics?type=nas_check");
      if (res.ok) {
        const data = await res.json();
        setNasStatus(data.status);
      }
    } catch {
      setNasStatus("OFFLINE");
    }
  };
  
  const handleReconnect = async () => {
      setReconnecting(true);
      setReconnectStatus({ type: null, message: "" });
      try {
          const res = await fetch("/api/admin/diagnostics", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "reconnect_nas" })
          });
          const data = await res.json();
          if (data.success) {
            setReconnectStatus({ type: 'success', message: data.message });
            checkNas();
            fetchArchive(currentPath);
          } else {
            setReconnectStatus({ type: 'error', message: data.message || "Reconnection failed." });
          }
      } catch (e) {
          setReconnectStatus({ type: 'error', message: "Network error during reconnection." });
      } finally {
          setReconnecting(false);
          // Auto clear status after 5s
          setTimeout(() => setReconnectStatus({ type: null, message: "" }), 5000);
      }
  }

  const navigateTo = (path: string) => {
    fetchArchive(path);
  };

  const openFile = (entry: ArchiveEntry) => {
    setSelectedEntry(entry);
  };

  const downloadFile = (entry: ArchiveEntry) => {
     window.open(`/api/archive/view?path=${encodeURIComponent(entry.path)}&download=true`, "_blank");
  };

  // Filtered Dept Tree based on RBAC
  const visibleDepts = DEPT_TREE.filter(dept => {
      if (!userContext) return true;
      if (userContext.role === "ADMIN") return true;
      return dept === userContext.department;
  });

  const getBreadcrumbs = () => {
    const parts = currentPath.split("/").filter(Boolean);
    return [{ name: "Master Archive", path: "" }, ...parts.map((p, i) => ({
      name: p.replace(/=/g, ": ").replace(/_/g, " "),
      path: parts.slice(0, i + 1).join("/")
    }))];
  };

  const getFileStyle = (name: string) => {
    const ext = name.split(".").pop()?.toLowerCase();
    switch (ext) {
        case 'pdf': return { bg: '#FEF2F2', text: '#DC2626', fill: '#EF4444', label: 'PDF' };
        case 'xlsx': return { bg: '#ECFDF5', text: '#059669', fill: '#10B981', label: 'XLS' };
        case 'html': return { bg: '#EFF6FF', text: '#2563EB', fill: '#3B82F6', label: 'DOC' };
        case 'json': return { bg: '#FFFBEB', text: '#D97706', fill: '#F59E0B', label: 'JSON' };
        default: return { bg: '#F8FAFC', text: '#475569', fill: '#64748B', label: 'FILE' };
    }
  };

  const filteredEntries = entries
    .filter(e => e.name.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => {
        if (sortBy === "name") return a.name.localeCompare(b.name);
        if (sortBy === "date") return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        return 0;
    });

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 86px)', background: '#F8F9FA', overflow: 'hidden' }}>
      {/* SIDEBAR */}
      <aside style={{ width: 320, background: 'white', borderRight: '1px solid #E5E7EB', display: 'flex', flexDirection: 'column', zIndex: 10 }}>
        <div style={{ padding: 24, borderBottom: '1px solid #F3F4F6' }}>
            <h2 style={{ fontSize: 11, fontWeight: 800, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 16px' }}>
                <HardDrive size={16} style={{ color: '#4F46E5' }} /> Storage Nodes
            </h2>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderRadius: 12, border: `1px solid ${nasStatus === 'ONLINE' ? '#D1FAE5' : '#FEE2E2'}`, background: nasStatus === 'ONLINE' ? '#F0FDF4' : '#FEF2F2' }}>
                <div style={{ position: 'relative', display: 'flex', height: 10, width: 10 }}>
                    {nasStatus === 'ONLINE' && <span className="animate-ping" style={{ position: 'absolute', height: '100%', width: '100%', borderRadius: '50%', background: '#10B981', opacity: 0.8 }}></span>}
                    <span style={{ height: 10, width: 10, borderRadius: '50%', background: nasStatus === 'ONLINE' ? '#10B981' : '#EF4444' }}></span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: nasStatus === 'ONLINE' ? '#065F46' : '#991B1B' }}>
                        NAS {nasStatus === 'ONLINE' ? 'Connected' : 'Offline'}
                    </span>
                    <span style={{ fontSize: 10, fontWeight: 500, color: '#94A3B8' }}>192.168.11.153</span>
                </div>
            </div>
        </div>
        
        <div className="custom-scrollbar" style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
            <FolderItem name="Production NAS" active={currentPath === ""} onClick={() => navigateTo("")} />
            <div style={{ marginLeft: 8, marginTop: 4, borderLeft: '1px solid #F3F4F6', paddingLeft: 8 }}>
                {visibleDepts.map(dept => (
                    <FolderItem key={dept} name={dept} small onClick={() => navigateTo(dept)} />
                ))}
            </div>
            
            <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid #F3F4F6' }}>
                <span style={{ fontSize: 10, fontWeight: 800, color: '#94A3B8', textTransform: 'uppercase', padding: '0 12px', display: 'block', marginBottom: 12 }}>Current Subfolders</span>
                {entries.filter(e => e.isDirectory).map(e => (
                    <FolderItem key={e.path} name={e.name.split("=").pop() || e.name} onClick={() => navigateTo(e.path)} small />
                ))}
            </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#F8F9FA', position: 'relative' }}>
        <header style={{ height: 72, background: '#1E293B', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 32px', color: 'white' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {getBreadcrumbs().map((b, i) => (
                        <React.Fragment key={b.path}>
                            <button 
                                onClick={() => navigateTo(b.path)}
                                style={{ background: 'none', border: 'none', color: i === getBreadcrumbs().length - 1 ? 'white' : '#94A3B8', fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10 }}
                            >
                                {b.name}
                            </button>
                            {i < getBreadcrumbs().length - 1 && <ChevronRight size={14} color="#475569" />}
                        </React.Fragment>
                    ))}
                </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <AnimatePresence>
                    {reconnectStatus.type && (
                        <motion.div 
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            style={{ 
                                background: reconnectStatus.type === 'success' ? '#10B981' : '#EF4444',
                                color: 'white', padding: '8px 16px', borderRadius: 8, fontSize: 11, fontWeight: 800,
                                display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                            }}
                        >
                            {reconnectStatus.type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                            {reconnectStatus.message}
                        </motion.div>
                    )}
                </AnimatePresence>

                <button 
                   onClick={handleReconnect}
                   disabled={reconnecting}
                   style={{ 
                       background: 'rgba(255,255,255,0.1)', color: '#CBD5E1', border: '1px solid rgba(255,255,255,0.1)', 
                       borderRadius: 8, padding: '8px 16px', fontWeight: 600, cursor: 'pointer',
                       display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, pointerEvents: reconnecting ? 'none' : 'auto',
                       transition: 'all 0.2s'
                   }}
                   onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.2)'; e.currentTarget.style.color = 'white'; }}
                   onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.color = '#CBD5E1'; }}
                >
                   <RefreshCw size={14} className={reconnecting ? "animate-spin" : ""} />
                   {reconnecting ? "Reconnecting..." : "Reconnect NAS"}
                </button>

                <div style={{ position: 'relative' }}>
                    <Search style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} size={16} />
                    <input 
                        type="text" 
                        placeholder="Search..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{ background: '#334155', border: 'none', borderRadius: 8, padding: '8px 16px 8px 36px', fontSize: 14, color: 'white', width: 220 }}
                    />
                </div>
            </div>
        </header>

        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
            <div className="custom-scrollbar" style={{ flex: 1, overflowY: 'auto', padding: 40 }}>
                <div style={{ maxWidth: 1200, margin: '0 auto' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <h1 style={{ fontSize: 28, fontWeight: 800, color: '#111827', margin: 0 }}>
                                {currentPath.split("/").pop()?.replace(/=/g, ": ").replace(/_/g, " ") || "Master Archive"}
                            </h1>
                            <div style={{ background: '#E5E7EB', height: 24, width: 1 }}></div>
                            <span style={{ color: '#6B7280', fontSize: 14 }}>{entries.length} items</span>
                        </div>
                        <div style={{ display: 'flex', background: '#F1F5F9', padding: 4, borderRadius: 10 }}>
                            <button onClick={() => setViewMode("GRID")} style={{ padding: '6px 12px', borderRadius: 8, border: 'none', background: viewMode === 'GRID' ? 'white' : 'transparent', color: viewMode === 'GRID' ? '#1E293B' : '#94A3B8', cursor: 'pointer', fontSize: 11, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}><LayoutGrid size={13} /> Grid</button>
                            <button onClick={() => setViewMode("LIST")} style={{ padding: '6px 12px', borderRadius: 8, border: 'none', background: viewMode === 'LIST' ? 'white' : 'transparent', color: viewMode === 'LIST' ? '#1E293B' : '#94A3B8', cursor: 'pointer', fontSize: 11, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}><List size={13} /> List</button>
                        </div>
                    </div>

                    {loading ? (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 24 }}>
                            {[...Array(8)].map((_, i) => (
                                <div key={i} style={{ background: 'white', borderRadius: 24, height: 200, border: '1px solid #E5E7EB', animation: 'pulse 2s infinite' }} />
                            ))}
                        </div>
                    ) : filteredEntries.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '100px 0', background: 'white', borderRadius: 24, border: '1px solid #E5E7EB' }}>
                            <Folder size={48} style={{ color: '#E5E7EB', marginBottom: 16 }} />
                            <h3 style={{ margin: 0, color: '#374151' }}>No items found</h3>
                        </div>
                    ) : viewMode === "GRID" ? (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 24 }}>
                            {filteredEntries.map((entry) => (
                                <ArchiveCard 
                                    key={entry.path} 
                                    entry={entry} 
                                    active={selectedEntry?.path === entry.path}
                                    onOpen={entry.isDirectory ? () => navigateTo(entry.path) : () => openFile(entry)}
                                    style={getFileStyle(entry.name)}
                                />
                            ))}
                        </div>
                    ) : (
                        <div style={{ background: 'white', borderRadius: 24, border: '1px solid #E5E7EB', overflow: 'hidden' }}>
                           {filteredEntries.map((entry) => (
                               <div 
                                    key={entry.path} 
                                    onClick={entry.isDirectory ? () => navigateTo(entry.path) : () => openFile(entry)}
                                    style={{ padding: '16px 24px', borderBottom: '1px solid #F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', background: selectedEntry?.path === entry.path ? '#F8FAFC' : 'transparent' }}
                                    className="list-item-hover"
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                                        {entry.isDirectory ? <Folder size={18} color="#F59E0B" fill="#FDE68A" /> : <FileText size={18} color={getFileStyle(entry.name).text} />}
                                        <span style={{ fontSize: 13, fontWeight: 700, color: '#1E293B' }}>{entry.name.replace(/=/g, ": ").replace(/_/g, " ")}</span>
                                    </div>
                                    <span style={{ fontSize: 11, fontWeight: 600, color: '#94A3B8' }}>{new Date(entry.updatedAt).toLocaleDateString()}</span>
                               </div>
                           ))}
                        </div>
                    )}
                </div>
            </div>

            {/* PREVIEW PANEL */}
            <AnimatePresence>
                {selectedEntry && !selectedEntry.isDirectory && (
                    <motion.div 
                        initial={{ width: 0, opacity: 0 }}
                        animate={{ width: 600, opacity: 1 }}
                        exit={{ width: 0, opacity: 0 }}
                        style={{ background: 'white', borderLeft: '1px solid #E5E7EB', display: 'flex', flexDirection: 'column', position: 'relative' }}
                    >
                        <div style={{ padding: '24px 32px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <FileText size={20} color={getFileStyle(selectedEntry.name).text} />
                                <h3 style={{ fontSize: 14, fontWeight: 800, color: '#0F172A', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 400 }}>{selectedEntry.name}</h3>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <button 
                                    onClick={() => downloadFile(selectedEntry)}
                                    style={{ background: '#F1F5F9', border: 'none', borderRadius: 8, padding: '8px 12px', fontWeight: 800, fontSize: 11, color: '#1E293B', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}
                                >
                                    <Download size={14} /> Download
                                </button>
                                <button onClick={() => setSelectedEntry(null)} style={{ color: '#94A3B8', background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
                            </div>
                        </div>
                        <div style={{ flex: 1, position: 'relative' }}>
                            <iframe 
                                src={`/api/archive/view?path=${encodeURIComponent(selectedEntry.path)}`}
                                style={{ width: '100%', height: '100%', border: 'none' }}
                                title="Preview"
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
      </main>
      <style jsx global>{`
        @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
        }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #E5E7EB; border-radius: 10px; }
      `}</style>
    </div>
  );
}

function FolderItem({ name, active = false, small = false, onClick }: any) {
    return (
        <button 
            onClick={onClick}
            style={{ 
                width: '100%', textAlign: 'left', padding: '8px 12px', borderRadius: 8, border: 'none', 
                background: active ? '#EEF2FF' : 'transparent', color: active ? '#4F46E5' : '#4B5563', 
                fontWeight: active ? 700 : 500, fontSize: small ? 12 : 13, cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 10, marginBottom: 2
            }}
        >
            <Folder size={14} style={{ color: active ? '#4F46E5' : '#9CA3AF' }} fill={active ? "#4F46E5" : "none"} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
        </button>
    );
}

function ArchiveCard({ entry, onOpen, active, style }: { entry: ArchiveEntry, onOpen: () => void, active?: boolean, style: any }) {
    return (
        <motion.div
            whileHover={{ y: -4, boxShadow: '0 12px 20px -5px rgba(0,0,0,0.1)' }}
            onClick={onOpen}
            style={{ 
                background: active ? '#F8FAFC' : 'white', padding: 24, borderRadius: 24, border: '1px solid',
                borderColor: active ? '#4F46E5' : '#E5E7EB',
                cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', 
                textAlign: 'center', position: 'relative', transition: 'box-shadow 0.2s, border-color 0.2s'
            }}
        >
            <div style={{ width: 80, height: 80, borderRadius: 20, marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', background: style.bg }}>
                {entry.isDirectory ? (
                    <Folder size={32} style={{ color: '#F59E0B' }} fill="#FDE68A" />
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <FileText size={32} style={{ color: style.text }} />
                        <span style={{ marginTop: 4, fontWeight: 800, fontSize: 8, padding: '2px 6px', borderRadius: 4, background: style.fill, color: 'white' }}>
                            {style.label}
                        </span>
                    </div>
                )}
            </div>

            <h3 style={{ fontSize: 14, fontWeight: 700, color: '#111827', marginBottom: 4, width: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', margin: 0 }}>
                {entry.name.replace(/=/g, ": ").replace(/_/g, " ").replace(".html", "").replace(".xlsx", "").replace(".json", "")}
            </h3>
            <div style={{ fontSize: 10, color: '#9CA3AF', fontWeight: 600 }}>
                {new Date(entry.updatedAt).toLocaleDateString()}
            </div>
            
            <div style={{ position: 'absolute', top: 12, right: 12, color: '#9CA3AF' }}>
                <MoreVertical size={14} />
            </div>
        </motion.div>
    );
}
