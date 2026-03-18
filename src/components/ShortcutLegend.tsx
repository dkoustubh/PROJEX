"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Keyboard, Command, ArrowBigUp as Shift, Zap, History, ClipboardPaste } from "lucide-react";
import { usePathname } from "next/navigation";

export default function ShortcutLegend() {
  const [isVisible, setIsVisible] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Shift" && !e.repeat) setIsVisible(true);
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Shift") setIsVisible(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  const getShortcuts = () => {
    if (pathname?.includes("/tracker")) {
      return [
        { key: "V", label: "Paste Last WIP", icon: <ClipboardPaste size={14} /> },
        { key: "H", label: "View WIP History", icon: <History size={14} /> },
        { key: "ccc", label: "Magic Paste", icon: <Zap size={14} /> },
      ];
    }
    if (pathname?.includes("/chat")) {
        return [
          { key: "Enter", label: "Send Message", icon: <Zap size={14} /> },
          { key: "↑", label: "Edit Last Message", icon: <Keyboard size={14} /> },
        ];
      }
    return [
      { key: "G", label: "Go to Dashboard", icon: <Command size={14} /> },
      { key: "T", label: "Open Tracker", icon: <Keyboard size={14} /> },
    ];
  };

  const shortcuts = getShortcuts();

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          style={{
            position: "fixed",
            bottom: 32,
            right: 32,
            zIndex: 9999,
            background: "rgba(15, 23, 42, 0.9)",
            backdropFilter: "blur(12px)",
            padding: "20px 24px",
            borderRadius: 24,
            border: "1px solid rgba(255, 255, 255, 0.1)",
            boxShadow: "0 20px 40px rgba(0, 0, 0, 0.4)",
            minWidth: 260,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <div style={{ 
                background: "linear-gradient(135deg, #4f46e5, #3b82f6)", 
                width: 32, height: 32, borderRadius: 10, 
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "white" 
            }}>
                <Keyboard size={18} />
            </div>
            <div>
                <h4 style={{ fontSize: 13, fontWeight: 800, color: "white", margin: 0, letterSpacing: "0.5px" }}>SHORTCUTS</h4>
                <p style={{ fontSize: 10, color: "rgba(255,255,255,0.5)", fontWeight: 600, margin: 0 }}>Release SHIFT to hide</p>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {shortcuts.map((s, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "rgba(255,255,255,0.03)", borderRadius: 12, border: "1px solid rgba(255,255,255,0.05)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                   <span style={{ color: "rgba(255,255,255,0.6)" }}>{s.icon}</span>
                   <span style={{ fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,0.9)" }}>{s.label}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                   <span style={{ fontSize: 9, fontWeight: 900, color: "rgba(255,255,255,0.4)", background: "rgba(255,255,255,0.1)", padding: "2px 6px", borderRadius: 4 }}>SHIFT</span>
                   <span style={{ fontSize: 10, fontWeight: 900, color: "#fff", background: "#4f46e5", padding: "2px 8px", borderRadius: 4 }}>{s.key}</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
