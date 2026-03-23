"use client";

import { useSession, signOut } from "next-auth/react";
import { useEffect, useState, useRef } from "react";
import { redirect } from "next/navigation";
import { LogOut, Monitor, Settings, Zap, BarChart, Crown, Users, Phone, Mail, Globe, Check, X } from "lucide-react";
import Avatar from "./Avatar";

const DEPT_ICONS: Record<string, any> = {
  "IT": Monitor,
  "R&D": Monitor,
  "Mechanical Design": Settings,
  "Electrical Design": Zap,
  "HR Admin": Users,
  "Purchase": BarChart,
  "Sales": BarChart,
  "Controls": Zap,
  "Mechanical Workshop": Settings,
  "Electrical Workshop": Zap,
  "Walter": Monitor,
  "Installation & Commissioning": Zap,
  "Finance": BarChart
};

export function UserProfileHeader() {
  const { data: session, status } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const [showIntegrationsModal, setShowIntegrationsModal] = useState(false);
  const [phoneState, setPhoneState] = useState("");
  const [emailState, setEmailState] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
     if (showIntegrationsModal) {
       fetch("/api/admin/communication/users")
         .then(res => res.json())
         .then(users => {
            const me = users.find((u:any) => u.id === session?.user?.id);
            if(me) { setPhoneState(me.phone || ""); setEmailState(me.email || ""); }
         })
         .catch(() => {});
     }
  }, [showIntegrationsModal, session?.user?.id]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Heartbeat to keep status ONLINE and track activity
  useEffect(() => {
    if (status !== "authenticated") return;

    let lastActive = Date.now();
    const updateActivity = () => { lastActive = Date.now(); };

    window.addEventListener("mousemove", updateActivity);
    window.addEventListener("keydown", updateActivity);
    window.addEventListener("click", updateActivity);

    const heartbeat = async () => {
      const isIdle = (Date.now() - lastActive) > 10 * 60 * 1000; // 10 mins idle
      try {
        await fetch("/api/user/heartbeat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            status: isIdle ? "IDLE" : "ONLINE",
            isActivity: (Date.now() - lastActive) < 60000 // Was active in last min
          })
        });
      } catch (e) { console.error("Heartbeat failed", e); }
    };

    heartbeat();
    const interval = setInterval(heartbeat, 60000); // 1 min heartbeat
    
    return () => {
      window.removeEventListener("mousemove", updateActivity);
      window.removeEventListener("keydown", updateActivity);
      window.removeEventListener("click", updateActivity);
      clearInterval(interval);
    };
  }, [status]);

  if (status === "loading") {
    return <div className="avatar-wrapper"><div className="avatar">...</div></div>;
  }

  if (status === "unauthenticated") {
    return <div onClick={() => redirect("/login")} className="btn">Sign In</div>;
  }

  const isAdmin = session?.user?.role === "ADMIN";
  const isHOD = session?.user?.role === "HOD";
  const dept = session?.user?.department || "";
  const DeptIcon = DEPT_ICONS[dept];

  const displayName = isAdmin ? "ADMIN" : (session?.user?.name || "User");
  const displayEmail = session?.user?.email || "user@proact.com";

  return (
    <div ref={dropdownRef} style={{ position: 'relative' }}>
      <div 
        className="avatar-link" 
        onClick={() => setIsOpen(!isOpen)} 
        title={isHOD ? "Department Head – Full Team Management Access" : "View Profile Actions"}
        style={{ 
          cursor: 'pointer',
          background: '#FFFFFF', 
          color: '#18191C', 
          borderRadius: '50px', 
          padding: '6px 20px 6px 6px',
          display: 'flex', 
          alignItems: 'center', 
          gap: 12,
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          transition: 'background 0.2s',
          border: isHOD ? '1.5px solid #FDCB6E' : '1.5px solid transparent'
        }}
        onMouseEnter={e => e.currentTarget.style.background = '#F8F9FA'}
        onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}
      >
        <div style={{ position: 'relative' }}>
          <Avatar 
            name={displayName} 
            size={34} 
            showStatus 
            status="ONLINE" 
          />
          {isHOD && (
            <div style={{ position: 'absolute', top: -8, right: -8, background: '#FDCB6E', borderRadius: '50%', width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid white', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
              <Crown size={10} color="white" />
            </div>
          )}
        </div>
        <div className="profile-details-mobile-hidden" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '-0.2px', lineHeight: 1.2 }}>
                {displayName}
            </span>
            {isHOD && DeptIcon && (
                <DeptIcon size={12} color="#64748b" />
            )}
          </div>
          {isHOD && (
            <span style={{ fontSize: 10, fontWeight: 800, color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.2px' }}>
                HOD
            </span>
          )}
        </div>
      </div>

      {/* Adding a global style to hide the user details on mobile tightly */}
      <style jsx global>{`
        @media screen and (max-width: 850px) {
          .profile-details-mobile-hidden {
            display: none !important;
          }
          .avatar-link {
            padding: 4px !important;
            min-width: unset !important;
            border-radius: 50% !important;
          }
        }
      `}</style>

      {isOpen && (
        <div 
          style={{
            position: 'absolute',
            top: 'calc(100% + 12px)',
            right: 0,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: '16px',
            padding: '8px',
            width: 220,
            boxShadow: '0 12px 30px rgba(0,0,0,0.15)',
            zIndex: 2000,
            animation: 'slideDownProfile 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards'
          }}
        >
          <div style={{ padding: '12px 12px', borderBottom: '1px solid var(--border)', marginBottom: '8px' }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--foreground)' }}>
              {displayName}
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
              {displayEmail}
            </div>
          <button 
            onClick={() => { setIsOpen(false); setShowIntegrationsModal(true); }}
            style={{
              width: '100%', padding: '10px 12px', border: 'none', background: 'transparent',
              color: 'var(--foreground)', borderRadius: '10px', fontSize: 13, fontWeight: 700,
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, transition: 'all 0.2s', marginBottom: 8
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--muted-bg)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            <Globe size={16} color="var(--primary)" /> Link Contact Hooks
          </button>
          </div>
          <button 
            onClick={async () => {
              try {
                if (typeof window !== "undefined" && "BroadcastChannel" in window) {
                  const channel = new BroadcastChannel("projex_auth_channel");
                  channel.postMessage({ type: "SIGN_OUT" });
                }
              } catch (e) { console.warn("BroadcastChannel error:", e); }
              
              await signOut({ callbackUrl: "/login", redirect: false });
              window.location.href = "/login";
            }}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: 'none',
              background: '#fef2f2',
              color: '#dc2626',
              borderRadius: '10px',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              transition: 'all 0.2s'
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#fee2e2'}
            onMouseLeave={e => e.currentTarget.style.background = '#fef2f2'}
          >
            <LogOut size={16} /> Logout out of App
          </button>
        </div>
      )}

      {/* SELF-SERVICE INTEGRATION MODAL */}
      {showIntegrationsModal && (
         <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ background: "var(--surface)", width: 400, borderRadius: 24, padding: 32, boxShadow: "0 25px 50px rgba(0,0,0,0.2)" }}>
               <h3 style={{ margin: "0 0 8px", fontSize: 20, fontWeight: 800, color: "var(--foreground)" }}>Contact Integrations</h3>
               <p style={{ margin: "0 0 24px", fontSize: 13, color: "var(--muted)" }}>Bind your phone number and email to receive absolute real-time pushed alerts directly to WhatsApp and Microsoft Teams.</p>
               
               <div style={{ marginBottom: 16 }}>
                 <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: 800, color: "var(--muted)", marginBottom: 8 }}><Mail size={14}/> Microsoft Accounts Identity</label>
                 <input 
                   placeholder="e.g. vedang@proact.com" 
                   value={emailState}
                   onChange={e => setEmailState(e.target.value)}
                   style={{ width: "100%", padding: "12px 16px", borderRadius: 12, border: "1px solid var(--border)", background: "var(--background)", color: "var(--foreground)", fontSize: 14, outline: "none" }}
                 />
               </div>

               <div style={{ marginBottom: 24 }}>
                 <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: 800, color: "var(--muted)", marginBottom: 8 }}><Phone size={14}/> OpenClaw WhatsApp Target</label>
                 <input 
                   placeholder="+1234567890" 
                   value={phoneState}
                   onChange={e => setPhoneState(e.target.value)}
                   style={{ width: "100%", padding: "12px 16px", borderRadius: 12, border: "1px solid var(--border)", background: "var(--background)", color: "var(--foreground)", fontSize: 14, outline: "none" }}
                 />
               </div>

               <div style={{ display: "flex", gap: 12 }}>
                 <button onClick={() => setShowIntegrationsModal(false)} style={{ flex: 1, padding: "12px", background: "var(--muted-bg)", color: "var(--foreground)", border: "none", borderRadius: 12, fontWeight: 700, cursor: "pointer" }}>Cancel</button>
                 <button 
                    onClick={async () => {
                       await fetch("/api/users/profile", {
                          method: "PATCH", headers: {"Content-Type": "application/json"},
                          body: JSON.stringify({ email: emailState, phone: phoneState })
                       });
                       setShowIntegrationsModal(false);
                    }} 
                    style={{ flex: 1, padding: "12px", background: "var(--primary)", color: "white", border: "none", borderRadius: 12, fontWeight: 700, cursor: "pointer" }}
                 >Save Bindings</button>
               </div>
            </div>
         </div>
      )}

      <style jsx>{`
        @keyframes slideDownProfile {
          from { opacity: 0; transform: translateY(-10px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
}
