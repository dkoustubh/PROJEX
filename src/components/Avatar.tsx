"use client";

import React from "react";

interface AvatarProps {
  name?: string | null;
  size?: number;
  style?: React.CSSProperties;
  className?: string;
  showStatus?: boolean;
  status?: "ONLINE" | "OFFLINE" | "IDLE";
}

const COLORS = [
  "#4f74fd", "#19c97b", "#f89d33", "#ff5b5b", "#9d71ff", 
  "#50d2f0", "#ec4899", "#8b5cf6", "#f59e0b", "#10b981"
];

function getInitials(name: string) {
  if (!name) return "?";
  if (name === "ADMIN") return "ADMIN";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
}

function getColor(name: string) {
  if (!name) return COLORS[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return COLORS[Math.abs(hash) % COLORS.length];
}

export default function Avatar({ 
  name, 
  size = 36, 
  style, 
  className = "", 
  showStatus = false,
  status = "OFFLINE"
}: AvatarProps) {
  const initials = getInitials(name || "User");
  const bg = getColor(name || "User");

  return (
    <div 
      className={`avatar-container ${className}`}
      style={{ 
        position: "relative", 
        width: size, 
        height: size, 
        flexShrink: 0,
        ...style 
      }}
    >
      <div style={{
        width: "100%",
        height: "100%",
        borderRadius: "50%",
        background: bg,
        color: "white",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: name === "ADMIN" ? 8 : Math.max(size * 0.4, 12),
        fontWeight: 800,
        letterSpacing: name === "ADMIN" ? "0.5px" : "normal",
        boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
        userSelect: "none",
        border: name === "ADMIN" ? "2px solid rgba(255,255,255,0.3)" : "none"
      }}>
        {initials}
      </div>
      
      {showStatus && (
        <div style={{
          position: "absolute",
          bottom: 0,
          right: 0,
          width: Math.max(size * 0.25, 8),
          height: Math.max(size * 0.25, 8),
          borderRadius: "50%",
          background: status === "ONLINE" ? "#10b981" : status === "IDLE" ? "#f59e0b" : "#94a3b8",
          border: "2px solid white",
          boxShadow: "0 1px 2px rgba(0,0,0,0.2)"
        }} />
      )}
    </div>
  );
}
