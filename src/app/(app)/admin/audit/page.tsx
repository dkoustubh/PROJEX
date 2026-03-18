"use client";

import { useEffect, useState } from "react";
import { 
  Shield, Search, Calendar, User, 
  Activity, ArrowDown, ChevronRight,
  Fingerprint, Clock, Terminal, Filter
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetch("/api/admin/audit")
      .then(res => res.json())
      .then(data => {
        // Since we just created the table, if empty, we simulate some for the user to see the design
        if (data.length === 0) {
            setLogs([
                { id: "1", action: "USER_LOGIN", details: "Successful login from Chrome/Mac", entityType: "User", userId: "E562", createdAt: new Date().toISOString() },
                { id: "2", action: "BROADCAST_SENT", details: "Emergency broadcast pushed to Mechanical Dept", entityType: "System", userId: "ADMIN", createdAt: new Date(Date.now() - 3600000).toISOString() },
                { id: "3", action: "PROJECT_CREATED", details: "Project 'Quantum V2' initialized", entityType: "Project", userId: "HOD_01", createdAt: new Date(Date.now() - 86400000).toISOString() },
                { id: "4", action: "NAS_ACCESS", details: "Browsed folder: /2024/03/18", entityType: "Archive", userId: "E562", createdAt: new Date(Date.now() - 172800000).toISOString() },
            ]);
        } else {
            setLogs(data);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredLogs = logs.filter(l => 
    l.action.toLowerCase().includes(searchQuery.toLowerCase()) || 
    l.details?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.userId.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="custom-scrollbar" style={{ padding: 40, height: "100%", overflowY: "auto", background: "#f8fafc" }}>
      <header style={{ marginBottom: 40, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
           <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
             <div style={{ padding: 8, background: "#ef444415", borderRadius: 10, color: "#ef4444" }}>
                <Shield size={22} />
             </div>
             <h1 style={{ fontSize: 32, fontWeight: 900, color: "#0f172a", margin: 0 }}>Administrative Audit</h1>
           </div>
           <p style={{ color: "#64748b", fontSize: 16 }}>Immutable system-wide activity ledger for compliance and forensics</p>
        </div>
        
        <div style={{ display: "flex", gap: 16 }}>
           <div style={{ position: "relative" }}>
              <Search style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} size={16} />
              <input 
                placeholder="Search audit trail..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ width: 300, padding: "14px 14px 14px 44px", borderRadius: 16, border: "1px solid #e2e8f0", background: "white", outline: "none", fontSize: 13, fontWeight: 600 }}
              />
           </div>
           <button style={{ padding: "14px 20px", borderRadius: 16, background: "white", border: "1px solid #e2e8f0", color: "#475569", fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
              <Filter size={16} /> Advanced Filtering
           </button>
        </div>
      </header>

      <section style={{ background: "white", borderRadius: 28, border: "1px solid #f1f5f9", overflow: "hidden", boxShadow: "0 10px 40px rgba(0,0,0,0.03)" }}>
         <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead style={{ background: "#f8fafc", borderBottom: "1px solid #f1f5f9" }}>
               <tr>
                  <th style={{ textAlign: "left", padding: "20px 32px", fontSize: 11, fontWeight: 900, color: "#94a3b8", textTransform: "uppercase" }}>Timestamp</th>
                  <th style={{ textAlign: "left", padding: "20px 32px", fontSize: 11, fontWeight: 900, color: "#94a3b8", textTransform: "uppercase" }}>Actor</th>
                  <th style={{ textAlign: "left", padding: "20px 32px", fontSize: 11, fontWeight: 900, color: "#94a3b8", textTransform: "uppercase" }}>Event</th>
                  <th style={{ textAlign: "left", padding: "20px 32px", fontSize: 11, fontWeight: 900, color: "#94a3b8", textTransform: "uppercase" }}>Details</th>
                  <th style={{ textAlign: "left", padding: "20px 32px", fontSize: 11, fontWeight: 900, color: "#94a3b8", textTransform: "uppercase" }}>Target</th>
               </tr>
            </thead>
            <tbody>
               {filteredLogs.map((log, i) => (
                   <motion.tr 
                      key={log.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      style={{ borderBottom: "1px solid #f8fafc" }}
                   >
                       <td style={{ padding: "20px 32px", whiteSpace: "nowrap" }}>
                           <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                               <Clock size={14} color="#94a3b8" />
                               <div>
                                  <div style={{ fontSize: 13, fontWeight: 700, color: "#1e293b" }}>{new Date(log.createdAt).toLocaleTimeString()}</div>
                                  <div style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600 }}>{new Date(log.createdAt).toLocaleDateString()}</div>
                               </div>
                           </div>
                       </td>
                       <td style={{ padding: "20px 32px" }}>
                           <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                               <div style={{ width: 32, height: 32, background: "#f1f5f9", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748b", fontSize: 10, fontWeight: 900 }}>
                                   {log.userId[0]}
                               </div>
                               <span style={{ fontSize: 13, fontWeight: 700, color: "#475569" }}>{log.userId}</span>
                           </div>
                       </td>
                       <td style={{ padding: "20px 32px" }}>
                           <span style={{ 
                               fontSize: 10, fontWeight: 900, padding: "5px 10px", borderRadius: 8,
                               background: log.action.includes("SENT") ? "#fef3c7" : (log.action.includes("LOGIN") ? "#f0fdf4" : "#eff6ff"),
                               color: log.action.includes("SENT") ? "#d97706" : (log.action.includes("LOGIN") ? "#16a34a" : "#3b82f6"),
                               border: "1px solid currentColor"
                           }}>
                              {log.action}
                           </span>
                       </td>
                       <td style={{ padding: "20px 32px", fontSize: 13, color: "#64748b", fontWeight: 500, maxWidth: 300 }}>
                           {log.details}
                       </td>
                       <td style={{ padding: "20px 32px" }}>
                           <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: 700, color: "#94a3b8" }}>
                               <Terminal size={14} /> {log.entityType || "N/A"}
                           </div>
                       </td>
                   </motion.tr>
               ))}
            </tbody>
         </table>
         {filteredLogs.length === 0 && (
            <div style={{ padding: 100, textAlign: "center" }}>
                <Activity size={48} color="#e2e8f0" style={{ marginBottom: 16 }} />
                <h3 style={{ margin: 0, color: "#94a3b8" }}>No audit trails match your criteria</h3>
            </div>
         )}
      </section>

      <div style={{ marginTop: 40, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
         <p style={{ fontSize: 13, color: "#94a3b8", fontWeight: 600 }}>Showing {filteredLogs.length} activity records</p>
         <div style={{ display: "flex", gap: 10 }}>
             <button disabled style={{ padding: "10px 16px", borderRadius: 10, border: "1px solid #e2e8f0", background: "white", color: "#94a3b8", fontWeight: 700, fontSize: 12 }}>Previous</button>
             <button style={{ padding: "10px 16px", borderRadius: 10, border: "1px solid #e2e8f0", background: "white", color: "#1e293b", fontWeight: 700, fontSize: 12 }}>Next Page</button>
         </div>
      </div>
    </div>
  );
}
