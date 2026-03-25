"use client";

export const dynamic = 'force-dynamic';

import { useState, useRef } from "react";
import { UploadCloud, Image as ImageIcon, Phone, Monitor, Settings } from "lucide-react";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";

export default function CustomizeAdminPage() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [success, setSuccess] = useState<string | null>(null);

  if (session?.user?.role !== "ADMIN") return null;

  const handleUpload = async (file: File | null, type: string) => {
    if (!file) return;

    setLoading(prev => ({ ...prev, [type]: true }));
    setSuccess(null);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", type);

    try {
      const res = await fetch("/api/admin/upload-logo", { method: "POST", body: formData });
      if (res.ok) {
        setSuccess(`Successfully updated the ${type} branding art! (Hard refresh CMD+R to see changes globally)`);
      } else {
        alert("Upload failed. Ensure valid image file.");
      }
    } catch (e) {
      alert("Error connecting to server. Is the Intranet active?");
    } finally {
      setLoading(prev => ({ ...prev, [type]: false }));
    }
  };

  const LogoUploader = ({ type, title, desc, icon: Icon, aspect, bgGuide }: any) => {
    const [dragActive, setDragActive] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleDrag = (e: any) => {
      e.preventDefault(); e.stopPropagation();
      setDragActive(e.type === "dragenter" || e.type === "dragover");
    };

    const handleDrop = (e: any) => {
      e.preventDefault(); e.stopPropagation();
      setDragActive(false);
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleUpload(e.dataTransfer.files[0], type);
      }
    };

    return (
      <div 
        style={{ 
          background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 16, 
          padding: 24, flex: 1, display: "flex", flexDirection: "column"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
          <div style={{ padding: 10, borderRadius: 12, background: "var(--primary-light)", color: "var(--primary)" }}>
            <Icon size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#0F172A" }}>{title}</h3>
            <p style={{ margin: 0, fontSize: 12, color: "#64748B", fontWeight: 500 }}>{desc}</p>
          </div>
        </div>

        <div
          onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          style={{
            marginTop: 20, border: `2px dashed ${dragActive ? "#3B82F6" : "#CBD5E1"}`, borderRadius: 12,
            background: dragActive ? "#EFF6FF" : "#F8FAFC", cursor: "pointer", display: "flex",
            flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 180,
            transition: "all 0.2s",
            aspectRatio: aspect
          }}
        >
          {loading[type] ? (
            <div style={{ color: "#3B82F6", fontWeight: 700 }}>Uploading...</div>
          ) : (
            <>
              <UploadCloud size={32} color={dragActive ? "#3B82F6" : "#94A3B8"} style={{ marginBottom: 12 }} />
              <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: dragActive ? "#3B82F6" : "#475569" }}>
                Drag & Drop or <span style={{ color: "#3B82F6" }}>Browse Media</span>
              </p>
              <p style={{ margin: "4px 0 0", fontSize: 11, color: "#94A3B8" }}>Must match ratio {bgGuide}</p>
            </>
          )}
          <input 
            ref={inputRef} type="file" style={{ display: "none" }} accept="image/jpeg, image/png, image/x-icon" 
            onChange={(e) => handleUpload(e.target.files?.[0] || null, type)}
          />
        </div>
      </div>
    );
  };

  return (
    <div style={{ padding: "32px 40px", maxWidth: 1200, margin: "0 auto", width: "100%" }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, color: "#0F172A", margin: "0 0 8px" }}>App Branding</h1>
        <p style={{ fontSize: 14, color: "#475569", margin: 0 }}>Instantly customize the Mobile Web, PWA icons, and Desktop Navbars globally.</p>
      </div>

      {success && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          style={{ padding: 16, background: "#D1FAE5", color: "#065F46", borderRadius: 12, marginBottom: 24, fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Settings size={16}/> {success}
        </motion.div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 24 }}>
        <LogoUploader 
          type="mobile" title="PWA & Mobile App Icon" 
          desc="Square ratio (.jpeg) installed on phones" icon={Phone} 
          aspect="1/1" bgGuide="1:1" 
        />
        <LogoUploader 
          type="desktop" title="Desktop Navbar Logo" 
          desc="Horizontal ratio (.jpeg) for top PC navigation" icon={Monitor} 
          aspect="16/9" bgGuide="Wide/Horizontal" 
        />
        <LogoUploader 
          type="favicon" title="Browser Tab Favicon" 
          desc="Tiny square indicator (.ico) on PC browser tabs" icon={ImageIcon} 
          aspect="1/1" bgGuide="1:1 (.ico only)" 
        />
      </div>
      
      <div style={{ marginTop: 24, padding: "20px", background: "#EFF6FF", borderRadius: 12, border: "1px dashed #93C5FD", color: "#1E3A8A", fontSize: 13, lineHeight: 1.5 }}>
        <strong>Note for Network Admins:</strong> Projex utilizes aggressive client-side caching to maintain extreme performance profiles. Whenever you upload a new logo (like during a festival update), instruct users to simply close the app and reopen it, or perform a Hard Reload to clear browser asset cache paths. The next load will instantly fetch the new branding.
      </div>
    </div>
  );
}
