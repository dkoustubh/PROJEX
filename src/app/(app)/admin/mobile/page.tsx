"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { getSocket } from "@/lib/socket";
import { 
  Smartphone, Play, Octagon, Terminal as TerminalIcon, 
  ExternalLink, CheckCircle, Wifi, Laptop, QrCode as QrIcon
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { QRCodeCanvas } from "qrcode.react";

export default function AdminMobilePage() {
  const { data: session } = useSession();
  const [output, setOutput] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [localIp, setLocalIp] = useState<string | null>(null);
  const terminalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!session?.user?.id) return;
    
    const socket = getSocket(session.user.id, session.user.name || undefined, (session as any).user.department);

    socket.on("admin:mobile-output", (data: string) => {
      // Logic for capturing IP from output if matched
      if (data.includes("Local IP detected: ")) {
        const ip = data.split("Local IP detected: ")[1].split("\n")[0].trim();
        setLocalIp(ip);
      }
      setOutput(prev => [...prev, data]);
      setIsRunning(true);
    });

    socket.on("admin:mobile-status", ({ running, ip }: { running: boolean, ip?: string }) => {
      setIsRunning(running);
      if (ip) setLocalIp(ip);
    });

    return () => {
      socket.off("admin:mobile-output");
      socket.off("admin:mobile-status");
    };
  }, [session?.user?.id]);

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [output]);

  const handleStart = () => {
    const socket = getSocket(session?.user?.id || "");
    setOutput(["🚀 Starting Mobile Dev Environment...\n"]);
    socket.emit("admin:run-mobile");
    setIsRunning(true);
  };

  const handleStop = () => {
    const socket = getSocket(session?.user?.id || "");
    socket.emit("admin:stop-mobile");
    setIsRunning(false);
  };

  const clearTerminal = () => setOutput([]);

  return (
    <div style={{ padding: 32, maxWidth: 1200, margin: "0 auto", color: "white" }}>
      <header style={{ marginBottom: 40 }}>
        <h1 style={{ fontSize: 32, fontWeight: 900, letterSpacing: -1, marginBottom: 8, background: "linear-gradient(to right, #3b82f6, #8b5cf6)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
          Mobile Workspace Controller
        </h1>
        <p style={{ color: "rgba(255,255,255,0.6)", fontSize: 16 }}>
          Manage your React Native development server and sync with mobile devices.
        </p>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: 32 }}>
        {/* Left: Control Panel */}
        <section>
          <motion.div 
            style={{ 
              background: "#1e293b", borderRadius: 28, padding: 32, 
              border: "1px solid rgba(255,255,255,0.1)",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 32 }}>
              <div style={{ padding: 12, background: "rgba(59,130,246,0.1)", borderRadius: 16 }}>
                <Smartphone size={28} color="#3b82f6" />
              </div>
              <div>
                <h3 style={{ fontSize: 20, fontWeight: 800 }}>Projex Mobile</h3>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: isRunning ? "#10b981" : "#64748b" }} />
                  <span style={{ fontSize: 12, fontWeight: 700, color: isRunning ? "#10b981" : "#64748b" }}>
                    {isRunning ? "SERVER RUNNING" : "STOPPED"}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {!isRunning ? (
                <button 
                  onClick={handleStart}
                  style={{ 
                    width: "100%", padding: 18, borderRadius: 18, 
                    background: "linear-gradient(135deg, #3b82f6, #8b5cf6)", 
                    color: "white", border: "none", fontWeight: 800, fontSize: 16, 
                    cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 12,
                    boxShadow: "0 10px 20px rgba(59,130,246,0.3)"
                  }}
                >
                  <Play size={20} fill="white" /> Run Mobile App
                </button>
              ) : (
                <button 
                  onClick={handleStop}
                  style={{ 
                    width: "100%", padding: 18, borderRadius: 18, 
                    background: "#ef4444", 
                    color: "white", border: "none", fontWeight: 800, fontSize: 16, 
                    cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 12,
                    boxShadow: "0 10px 20px rgba(239,68,68,0.3)"
                  }}
                >
                  <Octagon size={20} fill="white" /> Stop Server
                </button>
              )}

              <div style={{ height: 1, background: "rgba(255,255,255,0.05)", margin: "8px 0" }} />

              <div style={{ gap: 12, display: "flex", flexDirection: "column" }}>
                <FeatureItem icon={<Wifi size={18} color="#60a5fa" />} label="Network Access" value={localIp || "Not Detected"} />
                <FeatureItem icon={<Laptop size={18} color="#34d399" />} label="Environment" value="React Native / Expo" />
                <FeatureItem icon={<QrIcon size={18} color="#f472b6" />} label="Auto-Sync" value="Enabled" />
              </div>
            </div>

            <AnimatePresence>
              {localIp && isRunning && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }} 
                  animate={{ opacity: 1, scale: 1 }}
                  style={{ 
                    marginTop: 32, padding: 24, 
                    background: "white", borderRadius: 24, 
                    alignItems: "center", display: "flex", flexDirection: "column",
                    boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)"
                  }}
                >
                  <QRCodeCanvas 
                    value={`exp://${localIp}:8081`} 
                    size={200}
                    level={"H"}
                    includeMargin={true}
                  />
                  <div style={{ marginTop: 16, textAlign: "center" }}>
                    <div style={{ color: "#0f172a", fontSize: 13, fontWeight: 800 }}>Scan with Expo Go</div>
                    <div style={{ color: "#64748b", fontSize: 11, fontWeight: 600 }}>exp://{localIp}:8081</div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {localIp && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  style={{ marginTop: 32, padding: 20, background: "rgba(59,130,246,0.1)", borderRadius: 20, border: "1px solid rgba(59,130,246,0.2)" }}
                >
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#93c5fd", marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}>
                    <CheckCircle size={16} /> Connection Ready
                  </div>
                  <p style={{ fontSize: 12, color: "rgba(147,197,253,0.7)", lineHeight: 1.5 }}>
                    Your computer is accessible at <b>{localIp}</b>. All mobile devices on the same Wi-Fi can now sync automatically.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </section>

        {/* Right: Terminal Console */}
        <section style={{ height: "100%" }}>
          <div 
            style={{ 
              background: "#020617", borderRadius: 28, height: 600, 
              display: "flex", flexDirection: "column",
              border: "1px solid rgba(255,255,255,0.1)", overflow: "hidden"
            }}
          >
            <div style={{ padding: "16px 24px", background: "#0f172a", borderBottom: "1px solid rgba(255,255,255,0.1)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <TerminalIcon size={18} color="#94a3b8" />
                <span style={{ fontSize: 13, fontWeight: 700, color: "#94a3b8", letterSpacing: 0.5 }}>TERMINAL OUTPUT</span>
              </div>
              <button 
                onClick={clearTerminal}
                style={{ background: "transparent", border: "none", color: "#64748b", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
              >
                Clear
              </button>
            </div>
            
            <div 
              ref={terminalRef}
              style={{ 
                flex: 1, padding: 24, overflowY: "auto", 
                fontFamily: "'JetBrains Mono', 'Fira Code', 'Menlo', monospace",
                fontSize: 13, lineHeight: 1.6
              }}
            >
              {output.length === 0 ? (
                <div style={{ color: "#334155", fontStyle: "italic", textAlign: "center", marginTop: 100 }}>
                  Server output will appear here after clicking "Run Mobile App"
                </div>
              ) : (
                output.map((line, i) => (
                  <div key={i} style={{ color: line.includes("❌") || line.includes("Error") ? "#fca5a5" : line.includes("✅") || line.includes("Successfully") ? "#86efac" : "#e2e8f0", whiteSpace: "pre-wrap" }}>
                    {line}
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function FeatureItem({ icon, label, value }: { icon: any, label: string, value: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {icon}
        <span style={{ fontSize: 13, fontWeight: 600, color: "rgba(255,255,255,0.5)" }}>{label}</span>
      </div>
      <span style={{ fontSize: 13, fontWeight: 800, color: "white" }}>{value}</span>
    </div>
  );
}
