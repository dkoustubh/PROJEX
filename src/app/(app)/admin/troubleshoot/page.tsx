"use client";

export const dynamic = 'force-dynamic';

import { useState, useEffect } from "react";
import { Server, Database, Globe, Layers, AlertCircle, CheckCircle2, RefreshCw, XCircle, Terminal } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type NodeStatus = "HEALTHY" | "DEGRADED" | "OFFLINE";

interface SystemNode {
  id: string;
  name: string;
  type: "frontend" | "backend" | "microservice" | "database" | "storage";
  status: NodeStatus;
  details?: {
    error: string;
    logs: string[];
    solutions: string[];
  };
}

export default function TroubleshootPage({ isAdmin }: { isAdmin?: boolean }) {
  // We mock a realistic architecture graph
  const [nodes, setNodes] = useState<SystemNode[]>([
    { id: "fe-app", name: "Next.js Frontend", type: "frontend", status: "HEALTHY" },
    { id: "fe-pwa", name: "PWA Service Worker", type: "frontend", status: "HEALTHY" },
    { id: "be-api", name: "Next.js API Routes", type: "backend", status: "HEALTHY" },
    { id: "db-primary", name: "PostgreSQL Prisma", type: "database", status: "HEALTHY" },
    { id: "db-redis", name: "Redis Cache Layer", type: "database", status: "DEGRADED", details: {
      error: "Connection Reset by Peer (ECONNRESET)",
      logs: ["[REDIS] Socket closed unexpectedly", "Reconnecting... failed (attempt 3)"],
      solutions: ["Restart Redis Container", "Check Network Gateway", "Flush Cache DB"]
    }},
    { id: "ms-cron", name: "CRON Scheduler", type: "microservice", status: "HEALTHY" },
    { id: "ms-socket", name: "Socket.io Aggregator", type: "microservice", status: "HEALTHY" },
    { id: "ms-rtc", name: "WebRTC Auth Node", type: "microservice", status: "OFFLINE", details: {
      error: "STUN/TURN Server Unreachable",
      logs: ["ICE Gathering Failed", "Failed to resolve turn.company.local"],
      solutions: ["Restart WebRTC Node", "Check Intranet DNS", "Verify UDP Ports (3478)"]
    }},
    { id: "storage-nas", name: "Synology NAS Bridge", type: "storage", status: "HEALTHY" }
  ]);

  const [selectedNode, setSelectedNode] = useState<SystemNode | null>(null);

  // Auto-refresh simulation
  useEffect(() => {
    const int = setInterval(() => {
      // Simulate things occasionally fixing themselves or dropping
      setNodes(prev => [...prev]);
    }, 15000);
    return () => clearInterval(int);
  }, []);

  const getIcon = (type: string) => {
    switch(type) {
      case "frontend": return <Globe size={20} />;
      case "backend": return <Server size={20} />;
      case "microservice": return <Layers size={20} />;
      case "database": return <Database size={20} />;
      case "storage": return <Server size={20} />;
      default: return <Server size={20} />;
    }
  };

  const getStatusColor = (status: NodeStatus) => {
    switch(status) {
      case "HEALTHY": return "#10B981";
      case "DEGRADED": return "#F59E0B";
      case "OFFLINE": return "#EF4444";
    }
  };

  return (
    <div style={{ padding: "32px 40px", maxWidth: 1400, margin: "0 auto", width: "100%", height: "calc(100vh - 70px)", display: "flex", flexDirection: "column" }}>
      <div style={{ marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: "#0F172A", margin: "0 0 8px" }}>System Architecture Map</h1>
          <p style={{ fontSize: 14, color: "#475569", margin: 0 }}>Interactive live topology of all microservices and infrastructure gateways.</p>
        </div>
      </div>

      <div style={{ display: "flex", gap: 24, flex: 1, minHeight: 0 }}>
        
        {/* LEFT: TOPOLOGY GRAPH */}
        <div style={{ flex: 1, background: "#FFFFFF", borderRadius: 16, border: "1px solid #E2E8F0", padding: 24, overflowY: "auto" }} className="custom-scrollbar">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 16 }}>
            {nodes.map(node => (
              <motion.div
                key={node.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedNode(node)}
                style={{
                  padding: 16, borderRadius: 12, cursor: "pointer",
                  background: selectedNode?.id === node.id ? "#F8FAFC" : "#FFFFFF",
                  border: `2px solid ${selectedNode?.id === node.id ? "#3B82F6" : "#E2E8F0"}`,
                  boxShadow: selectedNode?.id === node.id ? "0 10px 15px -3px rgba(59,130,246,0.1)" : "none",
                  display: "flex", alignItems: "center", gap: 12, position: "relative"
                }}
              >
                <div style={{ 
                  width: 40, height: 40, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center",
                  background: `${getStatusColor(node.status)}15`, color: getStatusColor(node.status)
                }}>
                  {getIcon(node.type)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#0F172A", marginBottom: 2 }}>{node.name}</div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: "#64748B", textTransform: "uppercase" }}>{node.type}</div>
                </div>
                
                {node.status !== "HEALTHY" && (
                  <div style={{ position: "absolute", top: -8, right: -8, width: 20, height: 20, borderRadius: "50%", background: getStatusColor(node.status), display: "flex", alignItems: "center", justifyContent: "center", color: "white", boxShadow: "0 2px 4px rgba(0,0,0,0.2)" }}>
                    <AlertCircle size={12} strokeWidth={3} />
                  </div>
                )}
                {node.status === "HEALTHY" && (
                  <div style={{ color: "#10B981" }}><CheckCircle2 size={18} /></div>
                )}
              </motion.div>
            ))}
          </div>
        </div>

        {/* RIGHT: PROBLEM DETAILS CARD */}
        <div style={{ width: 440, display: "flex", flexDirection: "column", gap: 16 }}>
          <AnimatePresence mode="wait">
            {!selectedNode ? (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                style={{ flex: 1, background: "#F8FAFC", borderRadius: 16, border: "1px dashed #CBD5E1", display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8" }}
              >
                Select a node in the graph to view diagnostics.
              </motion.div>
            ) : (
              <motion.div
                key={selectedNode.id}
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                style={{ flex: 1, background: "#FFFFFF", borderRadius: 16, border: "1px solid #E2E8F0", display: "flex", flexDirection: "column", overflow: "hidden" }}
              >
                <div style={{ padding: 24, background: selectedNode.status === "HEALTHY" ? "#ECFDF5" : selectedNode.status === "OFFLINE" ? "#FEF2F2" : "#FFFBEB", borderBottom: "1px solid #E2E8F0" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                    <div style={{ color: getStatusColor(selectedNode.status) }}>{getIcon(selectedNode.type)}</div>
                    <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0F172A" }}>{selectedNode.name}</h2>
                  </div>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 10px", background: "white", borderRadius: 20, fontSize: 12, fontWeight: 700, color: getStatusColor(selectedNode.status), border: `1px solid ${getStatusColor(selectedNode.status)}40` }}>
                    <span style={{ width: 6, height: 6, borderRadius: "50%", background: getStatusColor(selectedNode.status) }} />
                    {selectedNode.status}
                  </div>
                </div>

                <div style={{ padding: 24, flex: 1, overflowY: "auto" }} className="custom-scrollbar">
                  {selectedNode.status === "HEALTHY" ? (
                    <div style={{ textAlign: "center", color: "#10B981", marginTop: 40 }}>
                      <CheckCircle2 size={48} style={{ margin: "0 auto 16px", opacity: 0.5 }} />
                      <h3 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 700 }}>Systems Operational</h3>
                      <p style={{ margin: 0, fontSize: 13, color: "#64748B" }}>No latency or fault anomalies detected in this sector.</p>
                    </div>
                  ) : (
                    <div>
                      <h4 style={{ margin: "0 0 12px", fontSize: 13, textTransform: "uppercase", fontWeight: 800, color: "#EF4444", display: "flex", alignItems: "center", gap: 6 }}>
                        <XCircle size={14} /> Fault Detected
                      </h4>
                      <div style={{ fontSize: 14, fontWeight: 600, color: "#0F172A", marginBottom: 24, padding: 12, background: "#FEF2F2", borderRadius: 8, border: "1px solid #FCA5A5" }}>
                        {selectedNode.details?.error}
                      </div>

                      <h4 style={{ margin: "0 0 12px", fontSize: 12, textTransform: "uppercase", fontWeight: 800, color: "#64748B", display: "flex", alignItems: "center", gap: 6 }}>
                        <Terminal size={14} /> System Logs Trace
                      </h4>
                      <div style={{ background: "#0F172A", color: "#38BDF8", padding: 16, borderRadius: 8, fontFamily: "monospace", fontSize: 12, marginBottom: 24, lineHeight: 1.6 }}>
                        {selectedNode.details?.logs.map((log, i) => (
                          <div key={i}>{"> "} {log}</div>
                        ))}
                      </div>

                      <h4 style={{ margin: "0 0 12px", fontSize: 12, textTransform: "uppercase", fontWeight: 800, color: "#64748B" }}>Suggested Auto-Mitigations</h4>
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {selectedNode.details?.solutions.map((sol, i) => (
                          <button key={i} style={{ padding: 12, background: "white", border: "1px solid #E2E8F0", borderRadius: 8, display: "flex", alignItems: "center", gap: 10, cursor: "pointer", fontSize: 13, fontWeight: 600, color: "#3B82F6", transition: "0.2s" }} onMouseEnter={e => e.currentTarget.style.background = "#EFF6FF"} onMouseLeave={e => e.currentTarget.style.background = "white"}>
                            <RefreshCw size={14} /> {sol}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
