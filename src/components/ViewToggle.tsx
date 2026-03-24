"use client";

import { useState, useEffect, useRef } from "react";
import { Monitor, Smartphone, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function ViewToggle() {
  const [viewMode, setViewMode] = useState<"MOBILE" | "DESKTOP">("MOBILE");
  const [showDropdown, setShowDropdown] = useState(false);
  const [isMobileHardware, setIsMobileHardware] = useState(true);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Detect physical mobile/tablet devices securely. 
    setIsMobileHardware(/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent));

    // Check local storage for user preference
    const savedPrefs = localStorage.getItem("projex_view_mode") as "MOBILE" | "DESKTOP";
    if (savedPrefs) {
      applyViewMode(savedPrefs);
    } else {
      // Auto-detect based on screen width on initial load
      if (window.innerWidth > 850) {
        setViewMode("DESKTOP");
      } else {
         setViewMode("MOBILE");
      }
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const applyViewMode = (mode: "MOBILE" | "DESKTOP") => {
    setViewMode(mode);
    localStorage.setItem("projex_view_mode", mode);
    
    // Dynamically change the viewport meta tag to force "Request Desktop Site" on mobile
    const viewport = document.querySelector('meta[name="viewport"]');
    if (viewport) {
      if (mode === "DESKTOP") {
         // Force a wide viewport width so mobile browsers zoom out and render the desktop layout
         viewport.setAttribute("content", "width=1200, initial-scale=0.1, maximum-scale=10.0, user-scalable=yes");
      } else {
         // Standard responsive PWA viewport
         viewport.setAttribute("content", "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no");
      }
    }
    setShowDropdown(false);
  };

  if (!isMobileHardware) return null;

  return (
    <div ref={dropdownRef} style={{ position: "relative" }}>
      <button
        className="tooltip-wrap"
        onClick={() => setShowDropdown(!showDropdown)}
        style={{
          background: "rgba(255,255,255,0.1)", border: "none", borderRadius: 20,
          padding: "6px 12px", display: "flex", alignItems: "center", gap: 8,
          cursor: "pointer", color: "white", transition: "0.2s"
        }}
        onMouseEnter={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.2)"}
        onMouseLeave={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.1)"}
      >
        {viewMode === "MOBILE" ? <Smartphone size={16} /> : <Monitor size={16} />}
        <span style={{ fontSize: 12, fontWeight: 700 }}>{viewMode === "MOBILE" ? "App" : "PC"}</span>
        <ChevronDown size={14} style={{ opacity: 0.7 }} />
        <span className="tooltip-text">Switch Layout View</span>
      </button>

      <AnimatePresence>
        {showDropdown && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            style={{
              position: "absolute", top: "100%", right: 0, marginTop: 8,
              background: "#FFFFFF", border: "1px solid #E5E7EB",
              borderRadius: 12, boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
              width: 160, overflow: "hidden", zIndex: 9999, color: "#0F172A"
            }}
          >
            <button
              onClick={() => applyViewMode("DESKTOP")}
              style={{
                width: "100%", padding: "12px 16px", background: viewMode === "DESKTOP" ? "#F8FAFC" : "white",
                border: "none", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", gap: 12,
                cursor: "pointer", fontSize: 13, fontWeight: viewMode === "DESKTOP" ? 700 : 500, color: viewMode === "DESKTOP" ? "#3B82F6" : "#475569"
              }}
            >
              <Monitor size={16} /> Desktop Site
            </button>
            <button
              onClick={() => applyViewMode("MOBILE")}
              style={{
                width: "100%", padding: "12px 16px", background: viewMode === "MOBILE" ? "#F8FAFC" : "white",
                border: "none", display: "flex", alignItems: "center", gap: 12,
                cursor: "pointer", fontSize: 13, fontWeight: viewMode === "MOBILE" ? 700 : 500, color: viewMode === "MOBILE" ? "#3B82F6" : "#475569"
              }}
            >
              <Smartphone size={16} /> Mobile App
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
