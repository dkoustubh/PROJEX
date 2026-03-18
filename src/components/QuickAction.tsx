"use client";

import { useState, useRef, useEffect } from "react";
import { Plus, FolderPlus, CheckSquare, Github, ChevronDown } from "lucide-react";

export default function QuickAction() {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={dropdownRef} style={{ position: "relative" }}>
      <button 
        className="btn btn-primary" 
        onClick={() => setIsOpen(!isOpen)}
        style={{ gap: 4, padding: '8px 16px' }}
      >
        <Plus size={18} />
        <span>Create New</span>
        <ChevronDown size={14} style={{ opacity: 0.7, marginLeft: 4 }} />
      </button>

      {isOpen && (
        <div style={{
          position: "absolute", top: "calc(100% + 8px)", right: 0,
          width: 220, background: "var(--surface)", border: "1px solid var(--border)",
          borderRadius: "var(--radius-lg)", boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
          overflow: "hidden", zIndex: 1000, padding: 8,
          animation: "slideDown 0.2s ease-out"
        }}>
          <button className="dropdown-item" onClick={() => { alert("New Project functionality coming soon!"); setIsOpen(false); }}>
            <FolderPlus size={16} />
            <span>New Project</span>
          </button>
          <button className="dropdown-item" onClick={() => { alert("New Task functionality coming soon!"); setIsOpen(false); }}>
            <CheckSquare size={16} />
            <span>New Task</span>
          </button>
        </div>
      )}

      <style jsx>{`
        .dropdown-item {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          padding: 10px 12px;
          border: none;
          background: transparent;
          color: var(--foreground);
          font-size: 14px;
          font-weight: 500;
          border-radius: var(--radius-md);
          cursor: pointer;
          transition: background 0.2s;
          text-align: left;
        }
        .dropdown-item:hover {
          background: var(--muted-bg);
          color: var(--primary);
        }
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
