"use client";

import { useState, useEffect, useRef } from "react";
import { Bell, CheckCircle2, Trash2, X, Cake } from "lucide-react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { getSocket } from "@/lib/socket";
import BirthdayCelebration from "./BirthdayCelebration";
import { toast as hotToast } from "react-hot-toast";

interface Notification {
  id: string;
  type: string;
  message: string;
  read: boolean;
  link?: string | null;
  createdAt: string;
}

const TYPE_ICONS: Record<string, string> = {
  TASK_ASSIGNED: "📋",
  SIGNUP_REQUEST: "👤",
  REMINDER: "⏰",
  ANNOUNCEMENT: "📢",
};

function timeAgo(date: string) {
  const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return format(new Date(date), "MMM d");
}

export default function NotificationBell() {
  const { data: session } = useSession();
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [toast, setToast] = useState<Notification | null>(null);
  const [celebrateName, setCelebrateName] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLButtonElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        
        // Check for new notifications to show toast
        if (notifications.length > 0 && data.length > notifications.length) {
          const newFirst = data[0];
          if (!newFirst.read) {
            setToast(newFirst);
            const audio = new Audio("/notification.wav");
            audio.play().catch(e => console.log("Sound play prevented", e));
            
            // Auto hide toast after 10s
            setTimeout(() => {
              setToast(null);
            }, 10000);

            // Check for birthday
            if (newFirst.message.includes("[BIRTHDAY]")) {
                const nameMatch = newFirst.message.match(/is (.*?)'s Birthday/);
                if (nameMatch) setCelebrateName(nameMatch[1]);
            }
          }
        }
        setNotifications(data);
      }
    } catch (error) {
      console.error("Failed to fetch notifications", error);
    }
  };

  useEffect(() => {
    fetchNotifications();
    
    // Request Native Push Notification Permissions for PWA/Mobile
    if ("Notification" in window && Notification.permission !== "granted" && Notification.permission !== "denied") {
      Notification.requestPermission();
    }

    if (!session?.user?.id) return;
    const socket = getSocket(session.user.id, session.user.name || "", (session.user as any).department || "");

    socket.on("connect", () => console.log(`[SOCKET] Connected to signaling server as ${session.user?.id} (${socket.id})`));
    socket.on("disconnect", () => console.log(`[SOCKET] Disconnected from signaling server`));
    socket.on("connect_error", (err) => console.error(`[SOCKET] Connection Error:`, err));

    const handleNewNotification = (notification: Notification) => {
      setNotifications(prev => {
        if (prev.find(n => n.id === notification.id)) return prev;
        
        // Notify toast
        setToast(notification);
        const audio = new Audio("/notification.wav");
        audio.play().catch(e => console.log("Sound play prevented", e));
        
        // Native Mobile/Desktop Push Notification
        if ("Notification" in window && Notification.permission === "granted") {
          navigator.serviceWorker.ready.then(registration => {
            registration.showNotification("PROJEX Update", {
              body: notification.message.replace("[BIRTHDAY]", ""),
              icon: "/projexxx-vertical.jpeg",
              badge: "/projexxx-vertical.jpeg",
              data: notification.link || "/"
            });
          }).catch(() => {
             new Notification("PROJEX Update", {
               body: notification.message.replace("[BIRTHDAY]", ""),
               icon: "/projexxx-vertical.jpeg"
             });
          });
        }

        hotToast.success(notification.message.replace("[BIRTHDAY]", ""), {
           icon: notification.type === 'MESSAGE' ? '💬' : '🔔',
           duration: 6000,
           position: 'top-left'
        });

        // Auto hide toast after 10s
        setTimeout(() => {
          setToast(null);
        }, 10000);

        // Check for birthday
        if (notification.message.includes("[BIRTHDAY]")) {
            const nameMatch = notification.message.match(/is (.*?)'s Birthday/);
            if (nameMatch) setCelebrateName(nameMatch[1]);
        }
        
        return [notification, ...prev];
      });
    };

    socket.on("notification:new", handleNewNotification);
    return () => {
      socket.off("notification:new", handleNewNotification);
    };
  }, [session?.user?.id]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node) &&
          bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const markRead = async (id: string) => {
    try {
      await fetch(`/api/notifications/${id}`, { method: "PATCH", body: JSON.stringify({ read: true }) });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    } catch (e) { console.error(e); }
  };

  const markAllRead = async () => {
    try {
      await fetch(`/api/notifications/mark-all-read`, { method: "POST" });
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (e) { console.error(e); }
  };

  const deleteNotification = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await fetch(`/api/notifications/${id}`, { method: "DELETE" });
      setNotifications(prev => prev.filter(n => n.id !== id));
      if (toast?.id === id) setToast(null);
    } catch (e) { console.error(e); }
  };

  return (
    <div ref={dropdownRef} style={{ position: "relative" }}>
      <button
        ref={bellRef}
        onClick={() => setIsOpen(!isOpen)}
        className="icon-btn"
        style={{ 
            position: "relative", 
            color: isOpen ? "#1e293b" : "white", 
            background: isOpen ? "white" : 'none', 
            border: 'none', 
            borderRadius: isOpen ? "12px 12px 0 0" : "50%",
            cursor: 'pointer', 
            padding: 8,
            transition: "all 0.2s",
            zIndex: isOpen ? 1001 : 1
        }}
      >
        <Bell size={18} />
        <AnimatePresence>
          {unreadCount > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              style={{
                position: "absolute", top: 4, right: 4,
                background: "#EF4444", color: "white",
                fontSize: 10, fontWeight: 800,
                minWidth: 16, height: 16, borderRadius: 8,
                display: "flex", alignItems: "center", justifyContent: "center",
                padding: "0 4px", border: isOpen ? "2px solid white" : "2px solid #1E293B",
                boxShadow: "0 2px 4px rgba(0,0,0,0.2)"
              }}
            >
              {unreadCount}
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      {/* Genie Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5, y: 20, x: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, scale: 0.5, y: 20, x: 20 }}
            onClick={() => {
                if (toast.link) router.push(toast.link);
                markRead(toast.id);
                setToast(null);
            }}
            style={{
              position: "fixed", top: 24, left: 24,
              width: 320, background: "white", padding: "16px",
              borderRadius: "16px", boxShadow: "0 20px 40px rgba(0,0,0,0.2), 0 0 0 1px rgba(0,0,0,0.05)",
              zIndex: 9999, display: "flex", gap: 12, alignItems: "flex-start",
              cursor: "pointer", borderLeft: "4px solid #3B82F6"
            }}
          >
            <div style={{ padding: 8, background: "#EFF6FF", borderRadius: 10, color: "#3B82F6" }}>
              {toast.message.includes("[BIRTHDAY]") ? <Cake size={20} /> : <Bell size={20} />}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 800, fontSize: 13, color: "#0F172A", marginBottom: 2 }}>New Notification</div>
              <p style={{ margin: 0, fontSize: 13, color: "#475569", lineHeight: 1.4 }}>{toast.message.replace("[BIRTHDAY]", "")}</p>
            </div>
            <button onClick={(e) => { e.stopPropagation(); setToast(null); }} style={{ background: "none", border: "none", color: "#94A3B8", cursor: "pointer" }}>
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            style={{
              position: "absolute", top: "100%", right: -8,
              width: 380, maxHeight: 460,
              background: "#FFFFFF", border: "1px solid #E5E7EB",
              borderRadius: "0 0 16px 16px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
              zIndex: 1000, overflow: "hidden",
              display: "flex", flexDirection: "column",
              color: "#0F172A"
            }}
          >
            <div style={{
              padding: "16px 20px", borderBottom: "1px solid #E5E7EB", background: "#F8FAFC",
              display: "flex", justifyContent: "space-between", alignItems: "center"
            }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Notifications</h3>
              <div style={{ display: "flex", gap: 8 }}>
                {unreadCount > 0 && (
                  <button onClick={markAllRead} title="Mark all read" style={{ border: 'none', background: '#eff6ff', color: '#3b82f6', borderRadius: 8, padding: '4px 8px', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>
                    Mark all read
                  </button>
                )}
                <button onClick={() => setIsOpen(false)} style={{ background: "none", border: "none", color: "#94A3B8", cursor: "pointer" }}>
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="custom-scrollbar" style={{ overflow: "auto", flex: 1 }}>
              {notifications.length === 0 ? (
                <div style={{ padding: 40, textAlign: "center", color: "#64748B", fontSize: 14, fontWeight: 500 }}>
                  No notifications yet
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => {
                        if (n.message.includes("[BIRTHDAY]")) {
                           const nameMatch = n.message.match(/is (.*?)'s Birthday/);
                           if (nameMatch) setCelebrateName(nameMatch[1]);
                        }
                        if (n.link) router.push(n.link);
                        markRead(n.id);
                        setIsOpen(false);
                    }}
                    style={{
                      padding: "14px 20px",
                      borderBottom: "1px solid #F1F5F9",
                      background: n.read ? "#FFFFFF" : "#EFF6FF",
                      display: "flex", gap: 14, alignItems: "flex-start",
                      transition: "background 0.2s",
                      cursor: "pointer",
                      position: 'relative'
                    }}
                  >
                    <div style={{ padding: 8, background: n.read ? "#F1F5F9" : "#DBEAFE", borderRadius: 10, color: n.read ? "#64748B" : "#3B82F6" }}>
                      {n.message.includes("[BIRTHDAY]") ? <Cake size={16} /> : (TYPE_ICONS[n.type] || "🔔")}
                    </div>
                    <div style={{ flex: 1 }}>
                      <p style={{ fontSize: 13, lineHeight: 1.4, fontWeight: n.read ? 600 : 700, color: "#0F172A", margin: 0 }}>
                        {n.message.replace("[BIRTHDAY]", "")}
                      </p>
                      <span style={{ fontSize: 11, color: "#94A3B8", fontWeight: 600, marginTop: 4, display: "block" }}>
                        {timeAgo(n.createdAt)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <button onClick={(e) => { e.stopPropagation(); deleteNotification(n.id, e); }} style={{ background: '#fef2f2', border: 'none', color: '#ef4444', borderRadius: 4, padding: 4, cursor: 'pointer' }}>
                            <Trash2 size={12} />
                        </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {celebrateName && (
          <BirthdayCelebration name={celebrateName} onClose={() => setCelebrateName(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
