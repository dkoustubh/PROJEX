"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, BellRing, Mic, X } from "lucide-react";

export default function MobilePermissions() {
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    // Only show on actual initial mobile/PWA load if permissions aren't fully granted
    if (typeof window !== "undefined") {
      const isMobile = window.matchMedia("(max-width: 850px)").matches;
      if (isMobile) {
        // If not dismissed before and we either need notification or mic
        const hasDismissed = localStorage.getItem("projex_permissions_dismissed");
        if (!hasDismissed && "Notification" in window && Notification.permission === "default") {
          setShowPrompt(true);
        }
      }
    }
  }, []);

  const requestAccess = async () => {
    try {
      if ("Notification" in window && Notification.permission !== "granted") {
        await Notification.requestPermission();
      }
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        // Just request audio access once so the browser remembers it for future calls
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(track => track.stop()); // Immediately stop it so it doesn't show red recording dot constantly
      }
    } catch (err) {
      console.warn("Permissions declined or failed:", err);
    } finally {
      closePrompt();
    }
  };

  const closePrompt = () => {
    localStorage.setItem("projex_permissions_dismissed", "true");
    setShowPrompt(false);
  };

  return (
    <AnimatePresence>
      {showPrompt && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -20 }}
          className="mobile-permissions-modal"
          style={{
            position: "fixed", bottom: 20, left: 20, right: 20, zIndex: 10000,
            background: "#ffffff", borderRadius: 24, padding: 24,
            boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)", color: "#0F172A"
          }}
        >
          <button onClick={closePrompt} style={{ position: "absolute", top: 16, right: 16, background: "none", border: "none", cursor: "pointer", color: "#94A3B8" }}>
            <X size={20} />
          </button>
          <div style={{ padding: 12, background: "rgba(59,130,246,0.1)", borderRadius: 16, width: 48, height: 48, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16, color: "#3B82F6" }}>
            <ShieldCheck size={28} />
          </div>
          <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8, letterSpacing: -0.5 }}>Enable App Features</h3>
          <p style={{ fontSize: 13, color: "#64748B", lineHeight: 1.5, marginBottom: 20, fontWeight: 500 }}>
            To use PROJEX on your phone efficiently, please allow access to Background Notifications and Microphone for WebRTC calls.
          </p>
          
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24 }}>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <BellRing size={16} color="#3B82F6" />
              <div style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>Receive live alerts & tasks</div>
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <Mic size={16} color="#10B981" />
              <div style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>Audio calls over intranet</div>
            </div>
          </div>

          <button 
            onClick={requestAccess}
            style={{ 
              width: "100%", padding: 16, borderRadius: 16, 
              background: "linear-gradient(135deg, #3B82F6, #6366F1)", color: "white",
              border: "none", fontWeight: 800, fontSize: 14, cursor: "pointer",
              boxShadow: "0 10px 15px -3px rgba(59,130,246,0.3)"
            }}
          >
            Grant Permissions
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
