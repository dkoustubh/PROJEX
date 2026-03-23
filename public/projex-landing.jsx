
import { useState, useEffect, useRef } from "react";
import { motion, useScroll, useTransform, useSpring, useInView, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, CheckSquare, FolderOpen, Bell, Smartphone,
  Calendar, Clock, Zap, Users, ChevronRight, ArrowRight,
  Circle, Play, Star, TrendingUp, Shield, Globe,
  FileText, Archive, Tag, AlertCircle, Check, X
} from "lucide-react";

// ─── SCROLL PROGRESS BAR ────────────────────────────────────────────────────
function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 30 });
  return (
    <motion.div
      style={{ scaleX, transformOrigin: "0%" }}
      className="fixed top-0 left-0 right-0 h-[3px] z-[9999]"
      style={{
        scaleX,
        transformOrigin: "0%",
        background: "linear-gradient(90deg, #3B82F6, #10B981, #3B82F6)",
        backgroundSize: "200% 100%",
        animation: "shimmer 2s linear infinite",
        zIndex: 9999,
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: "3px",
      }}
    />
  );
}

// ─── STICKY NAVBAR ──────────────────────────────────────────────────────────
function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);
  return (
    <motion.nav
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      style={{
        position: "fixed", top: 12, left: "50%", transform: "translateX(-50%)",
        zIndex: 1000, width: "calc(100% - 48px)", maxWidth: 1200,
        backdropFilter: scrolled ? "blur(20px) saturate(180%)" : "blur(10px)",
        background: scrolled
          ? "rgba(15,23,42,0.85)"
          : "rgba(15,23,42,0.5)",
        border: "1px solid rgba(59,130,246,0.15)",
        borderRadius: 16,
        padding: "12px 24px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        transition: "all 0.4s ease",
        boxShadow: scrolled ? "0 8px 40px rgba(0,0,0,0.4)" : "none",
      }}
    >
      {/* Logo */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{
          width: 36, height: 36, borderRadius: "50%",
          background: "linear-gradient(135deg, #3B82F6, #10B981)",
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: "0 0 16px rgba(59,130,246,0.4)",
          fontFamily: "'Syncopate', sans-serif",
          fontSize: 11, fontWeight: 700, color: "#fff", letterSpacing: "0.05em"
        }}>PX</div>
        <span style={{
          fontFamily: "'Syncopate', sans-serif", fontSize: 13, fontWeight: 700,
          color: "#e2e8f0", letterSpacing: "0.2em"
        }}>PROJEX</span>
      </div>

      {/* Links */}
      <div style={{ display: "flex", gap: 32, alignItems: "center" }}>
        {["Features", "Tracker", "Archive", "Team"].map(l => (
          <a key={l} href={`#${l.toLowerCase()}`} style={{
            color: "rgba(148,163,184,0.8)", fontSize: 13, fontWeight: 400,
            textDecoration: "none", letterSpacing: "0.05em",
            transition: "color 0.2s",
          }}
            onMouseEnter={e => e.target.style.color = "#3B82F6"}
            onMouseLeave={e => e.target.style.color = "rgba(148,163,184,0.8)"}
          >{l}</a>
        ))}
      </div>

      {/* CTA */}
      <motion.button
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.97 }}
        style={{
          padding: "10px 22px",
          background: "linear-gradient(135deg, #3B82F6, #1d4ed8)",
          border: "none", borderRadius: 10, cursor: "pointer",
          color: "#fff", fontSize: 13, fontWeight: 600, letterSpacing: "0.04em",
          boxShadow: "0 0 20px rgba(59,130,246,0.35)",
        }}
      >Book a Demo</motion.button>
    </motion.nav>
  );
}

// ─── HERO ───────────────────────────────────────────────────────────────────
function Hero() {
  const ref = useRef(null);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const fn = e => {
      setMouse({
        x: (e.clientX / window.innerWidth - 0.5) * 2,
        y: (e.clientY / window.innerHeight - 0.5) * 2,
      });
    };
    window.addEventListener("mousemove", fn);
    return () => window.removeEventListener("mousemove", fn);
  }, []);

  const tiltX = mouse.y * -8;
  const tiltY = mouse.x * 8;

  return (
    <section ref={ref} style={{
      minHeight: "100vh", position: "relative",
      display: "flex", alignItems: "center", justifyContent: "center",
      flexDirection: "column", padding: "120px 24px 80px",
      overflow: "hidden",
    }}>
      {/* Animated bg mesh */}
      <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
        <div style={{
          position: "absolute", width: 700, height: 700,
          borderRadius: "50%", top: "-15%", left: "-10%",
          background: "radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%)",
          animation: "pulse1 8s ease-in-out infinite",
        }} />
        <div style={{
          position: "absolute", width: 500, height: 500,
          borderRadius: "50%", bottom: "-10%", right: "5%",
          background: "radial-gradient(circle, rgba(16,185,129,0.1) 0%, transparent 70%)",
          animation: "pulse2 6s ease-in-out infinite",
        }} />
        {/* Grid lines */}
        <div style={{
          position: "absolute", inset: 0,
          backgroundImage: `
            linear-gradient(rgba(59,130,246,0.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(59,130,246,0.04) 1px, transparent 1px)
          `,
          backgroundSize: "60px 60px",
        }} />
      </div>

      {/* Headline */}
      <motion.div
        initial={{ opacity: 0, y: 60 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        style={{ textAlign: "center", position: "relative", zIndex: 2, maxWidth: 800 }}
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            padding: "6px 16px",
            background: "rgba(59,130,246,0.1)",
            border: "1px solid rgba(59,130,246,0.25)",
            borderRadius: 100, marginBottom: 32,
            color: "#3B82F6", fontSize: 12, fontWeight: 500, letterSpacing: "0.1em"
          }}
        >
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#10B981", display: "inline-block", animation: "blink 1.5s ease infinite" }} />
          Enterprise Workspace Platform — v2.0
        </motion.div>

        <h1 style={{
          fontSize: "clamp(42px, 7vw, 88px)",
          fontFamily: "'Syne', sans-serif",
          fontWeight: 800, lineHeight: 1.0,
          color: "#f1f5f9", marginBottom: 8,
          letterSpacing: "-0.03em",
        }}>
          The{" "}
          <span style={{
            background: "linear-gradient(135deg, #3B82F6 0%, #10B981 100%)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          }}>Command Center</span>
          <br />for Your Team.
        </h1>

        <p style={{
          fontSize: 18, color: "rgba(148,163,184,0.9)", marginTop: 24, marginBottom: 48,
          lineHeight: 1.7, maxWidth: 560, margin: "24px auto 48px",
          fontFamily: "'DM Sans', sans-serif", fontWeight: 300,
        }}>
          Unify your tasks, track your day, and lead with clarity.{" "}
          <span style={{ color: "#94a3b8" }}>Everything in one place.</span>
        </p>

        <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
          <motion.button
            whileHover={{ scale: 1.05, boxShadow: "0 0 40px rgba(59,130,246,0.5)" }}
            whileTap={{ scale: 0.97 }}
            style={{
              padding: "16px 36px",
              background: "linear-gradient(135deg, #3B82F6, #1d4ed8)",
              border: "none", borderRadius: 14, cursor: "pointer",
              color: "#fff", fontSize: 15, fontWeight: 600,
              display: "flex", alignItems: "center", gap: 10,
              boxShadow: "0 0 30px rgba(59,130,246,0.35)",
            }}
          >
            Get Started <ArrowRight size={16} />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.04, background: "rgba(255,255,255,0.08)" }}
            whileTap={{ scale: 0.97 }}
            style={{
              padding: "16px 36px",
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 14, cursor: "pointer",
              color: "#e2e8f0", fontSize: 15, fontWeight: 500,
              backdropFilter: "blur(12px)",
              display: "flex", alignItems: "center", gap: 10,
            }}
          >
            <Play size={14} fill="currentColor" /> Take a Quick Tour
          </motion.button>
        </div>
      </motion.div>

      {/* 3D Dashboard Mockup */}
      <motion.div
        initial={{ opacity: 0, y: 80 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.2, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
        style={{
          marginTop: 72,
          perspective: 1200,
          position: "relative", zIndex: 2,
          width: "100%", maxWidth: 860,
        }}
      >
        <motion.div
          animate={{ rotateX: tiltX, rotateY: tiltY }}
          transition={{ type: "spring", stiffness: 60, damping: 20 }}
          style={{
            background: "rgba(15,23,42,0.8)",
            border: "1px solid rgba(59,130,246,0.2)",
            borderRadius: 20,
            backdropFilter: "blur(20px)",
            boxShadow: "0 40px 100px rgba(0,0,0,0.6), 0 0 0 1px rgba(59,130,246,0.1), inset 0 1px 0 rgba(255,255,255,0.05)",
            overflow: "hidden",
            transformStyle: "preserve-3d",
          }}
        >
          {/* Mock browser bar */}
          <div style={{
            padding: "12px 20px",
            background: "rgba(30,41,59,0.9)",
            borderBottom: "1px solid rgba(59,130,246,0.1)",
            display: "flex", alignItems: "center", gap: 8
          }}>
            {["#ef4444","#f59e0b","#10b981"].map((c,i) => (
              <div key={i} style={{ width: 10, height: 10, borderRadius: "50%", background: c }} />
            ))}
            <div style={{
              marginLeft: 12, flex: 1, background: "rgba(15,23,42,0.6)",
              borderRadius: 6, padding: "4px 12px", fontSize: 11,
              color: "rgba(148,163,184,0.5)", fontFamily: "monospace",
            }}>app.projex.io/dashboard</div>
          </div>

          {/* Dashboard content */}
          <div style={{ padding: 24, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
            {[
              { label: "Active Tasks", val: "24", delta: "+3", icon: <CheckSquare size={16} />, color: "#3B82F6" },
              { label: "Hours Logged", val: "6.5h", delta: "Today", icon: <Clock size={16} />, color: "#10B981" },
              { label: "Team Online", val: "8/12", delta: "Live", icon: <Users size={16} />, color: "#f59e0b" },
            ].map((s, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 + i * 0.1 }}
                style={{
                  background: "rgba(30,41,59,0.6)",
                  border: `1px solid ${s.color}22`,
                  borderRadius: 12, padding: "16px 20px",
                  backdropFilter: "blur(8px)",
                }}
              >
                <div style={{ color: s.color, marginBottom: 8 }}>{s.icon}</div>
                <div style={{ fontSize: 26, fontWeight: 700, color: "#f1f5f9", fontFamily: "'Syne', sans-serif" }}>{s.val}</div>
                <div style={{ fontSize: 11, color: "rgba(148,163,184,0.6)", marginTop: 4 }}>{s.label}</div>
                <div style={{ fontSize: 11, color: s.color, marginTop: 4 }}>{s.delta}</div>
              </motion.div>
            ))}
            {/* Mini kanban preview */}
            <div style={{ gridColumn: "1 / -1", display: "flex", gap: 12, marginTop: 4 }}>
              {[
                { col: "In Progress", color: "#3B82F6", tasks: ["Engine Design", "API Integration"] },
                { col: "Review", color: "#f59e0b", tasks: ["UI Overhaul"] },
                { col: "Done", color: "#10B981", tasks: ["Auth Module", "DB Schema"] },
              ].map((col, i) => (
                <div key={i} style={{ flex: 1, background: "rgba(15,23,42,0.5)", borderRadius: 10, padding: 12 }}>
                  <div style={{ fontSize: 10, color: col.color, fontWeight: 600, letterSpacing: "0.1em", marginBottom: 8, textTransform: "uppercase" }}>{col.col}</div>
                  {col.tasks.map((t, j) => (
                    <div key={j} style={{
                      background: "rgba(30,41,59,0.8)", borderRadius: 6, padding: "8px 10px",
                      marginBottom: 6, fontSize: 11, color: "#94a3b8",
                      border: "1px solid rgba(255,255,255,0.04)"
                    }}>{t}</div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Glow beneath */}
        <div style={{
          position: "absolute", bottom: -40, left: "10%", right: "10%", height: 80,
          background: "linear-gradient(90deg, rgba(59,130,246,0.3), rgba(16,185,129,0.3))",
          filter: "blur(40px)", borderRadius: "50%",
        }} />
      </motion.div>
    </section>
  );
}

// ─── DAILY TRACKER ──────────────────────────────────────────────────────────
function DailyTracker() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  const days = ["Mo","Tu","We","Th","Fr","Sa","Su"];
  const statuses = [
    "green","green","yellow","green","green","red","green",
    "green","yellow","green","green","green","red","green",
    "green","green","green","yellow","green","green","red",
    "green","green","green","green","red","green","green",
  ];
  const statusColor = { green: "#10B981", yellow: "#f59e0b", red: "#ef4444" };

  return (
    <section id="tracker" ref={ref} style={{
      minHeight: "100vh", padding: "120px 24px",
      display: "flex", alignItems: "center", justifyContent: "center",
      flexDirection: "column", position: "relative", overflow: "hidden",
    }}>
      <div style={{
        position: "absolute", inset: 0,
        background: "linear-gradient(180deg, transparent 0%, rgba(16,185,129,0.04) 50%, transparent 100%)",
      }} />

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.8 }}
        style={{ textAlign: "center", marginBottom: 64, position: "relative", zIndex: 2 }}
      >
        <div style={{ color: "#10B981", fontSize: 12, fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 16 }}>Daily Tracker</div>
        <h2 style={{ fontSize: "clamp(36px,5vw,64px)", fontFamily: "'Syne',sans-serif", fontWeight: 800, color: "#f1f5f9", lineHeight: 1.1, letterSpacing: "-0.02em" }}>
          Log your day in seconds.<br />
          <span style={{ color: "rgba(148,163,184,0.5)" }}>Focus on work, not paperwork.</span>
        </h2>
      </motion.div>

      <div style={{ display: "flex", gap: 24, width: "100%", maxWidth: 1100, alignItems: "flex-start", position: "relative", zIndex: 2, flexWrap: "wrap" }}>
        {/* Calendar */}
        <motion.div
          initial={{ opacity: 0, x: -80 }}
          animate={isInView ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.9, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          style={{
            flex: "1 1 340px",
            background: "rgba(15,23,42,0.8)",
            border: "1px solid rgba(16,185,129,0.15)",
            borderRadius: 20, padding: 28,
            backdropFilter: "blur(20px)",
            boxShadow: "0 20px 60px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <span style={{ color: "#f1f5f9", fontWeight: 700, fontSize: 16, fontFamily: "'Syne',sans-serif" }}>March 2026</span>
            <div style={{ display: "flex", gap: 8 }}>
              {["<",">"].map((a,i) => (
                <button key={i} style={{ width: 28, height: 28, borderRadius: 8, background: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.2)", color: "#3B82F6", cursor: "pointer", fontSize: 12 }}>{a}</button>
              ))}
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 6, marginBottom: 8 }}>
            {days.map(d => <div key={d} style={{ textAlign: "center", fontSize: 10, color: "rgba(148,163,184,0.4)", fontWeight: 600, paddingBottom: 8 }}>{d}</div>)}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 6 }}>
            {statuses.map((s, i) => (
              <motion.div
                key={i}
                whileHover={{ scale: 1.2 }}
                style={{
                  aspectRatio: "1", borderRadius: 8,
                  background: `${statusColor[s]}18`,
                  border: `1px solid ${statusColor[s]}30`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: statusColor[s] }} />
              </motion.div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 16, marginTop: 20 }}>
            {[["#10B981","Present"],["#f59e0b","Half Day"],["#ef4444","Absent"]].map(([c,l]) => (
              <div key={l} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, color: "rgba(148,163,184,0.6)" }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: c }} />{l}
              </div>
            ))}
          </div>
        </motion.div>

        {/* Work Entry Form */}
        <motion.div
          initial={{ opacity: 0, x: 80 }}
          animate={isInView ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.9, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
          style={{
            flex: "1 1 340px",
            background: "rgba(15,23,42,0.8)",
            border: "1px solid rgba(59,130,246,0.15)",
            borderRadius: 20, padding: 28,
            backdropFilter: "blur(20px)",
            boxShadow: "0 20px 60px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)",
          }}
        >
          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 16, color: "#f1f5f9", marginBottom: 24 }}>Work Entry — Today</div>
          {[
            { label: "Project", val: "Engine Design v3", icon: <FolderOpen size={14} /> },
            { label: "Activity", val: "UI Development", icon: <Zap size={14} /> },
            { label: "Hours", val: "6.5 hrs", icon: <Clock size={14} /> },
          ].map((f, i) => (
            <div key={i} style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 11, color: "rgba(148,163,184,0.5)", marginBottom: 6, fontWeight: 500, letterSpacing: "0.05em" }}>{f.label}</div>
              <div style={{
                display: "flex", alignItems: "center", gap: 10,
                background: "rgba(30,41,59,0.6)",
                border: "1px solid rgba(59,130,246,0.12)",
                borderRadius: 10, padding: "12px 14px",
                color: "#94a3b8", fontSize: 13,
              }}>
                <span style={{ color: "#3B82F6" }}>{f.icon}</span>
                {f.val}
              </div>
            </div>
          ))}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, color: "rgba(148,163,184,0.5)", marginBottom: 6, fontWeight: 500, letterSpacing: "0.05em" }}>Quick Fill</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {["Yesterday's Entry","Last Week Avg","Template: Dev"].map(s => (
                <motion.div key={s} whileHover={{ scale: 1.04 }} style={{
                  padding: "6px 12px", background: "rgba(59,130,246,0.08)",
                  border: "1px solid rgba(59,130,246,0.2)", borderRadius: 100,
                  fontSize: 11, color: "#3B82F6", cursor: "pointer",
                }}>{s}</motion.div>
              ))}
            </div>
          </div>
          <motion.button
            whileHover={{ scale: 1.03, boxShadow: "0 0 30px rgba(16,185,129,0.3)" }}
            whileTap={{ scale: 0.97 }}
            style={{
              width: "100%", padding: "14px",
              background: "linear-gradient(135deg, #10B981, #059669)",
              border: "none", borderRadius: 12, cursor: "pointer",
              color: "#fff", fontSize: 14, fontWeight: 600,
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            }}
          >
            <Check size={16} /> Submit Entry
          </motion.button>
        </motion.div>
      </div>
    </section>
  );
}

// ─── KANBAN / TASKS ─────────────────────────────────────────────────────────
const TASKS = {
  todo: [
    { title: "Design System Audit", tag: "High", assignee: "AK" },
    { title: "API Rate Limiting", tag: "Medium", assignee: "RS" },
    { title: "Mobile PWA Testing", tag: "Low", assignee: "MV" },
  ],
  inProgress: [
    { title: "Engine Design v3", tag: "High", assignee: "AK" },
    { title: "Auth Module Refactor", tag: "High", assignee: "RS" },
  ],
  done: [
    { title: "DB Schema Migration", tag: "Medium", assignee: "MV" },
    { title: "Onboarding Flow", tag: "Low", assignee: "AK" },
    { title: "Email Templates", tag: "Low", assignee: "RS" },
  ],
};
const tagColor = { High: "#ef4444", Medium: "#f59e0b", Low: "#10B981" };

function TaskCard({ title, tag, assignee }) {
  return (
    <motion.div
      whileHover={{ y: -6, boxShadow: "0 20px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(59,130,246,0.15)" }}
      style={{
        background: "rgba(30,41,59,0.7)",
        border: "1px solid rgba(255,255,255,0.06)",
        borderRadius: 12, padding: "16px",
        backdropFilter: "blur(12px)",
        cursor: "pointer", marginBottom: 10,
        boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
        transition: "box-shadow 0.3s",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
        <span style={{
          fontSize: 10, fontWeight: 600, color: tagColor[tag],
          background: `${tagColor[tag]}18`,
          padding: "3px 8px", borderRadius: 100,
          border: `1px solid ${tagColor[tag]}30`,
        }}>{tag}</span>
        <div style={{
          width: 24, height: 24, borderRadius: "50%",
          background: "linear-gradient(135deg, #3B82F6, #10B981)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 9, fontWeight: 700, color: "#fff",
        }}>{assignee}</div>
      </div>
      <div style={{ fontSize: 13, color: "#e2e8f0", fontWeight: 500, lineHeight: 1.4 }}>{title}</div>
    </motion.div>
  );
}

function TasksSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id="features" ref={ref} style={{ padding: "120px 24px", overflow: "hidden" }}>
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        style={{ textAlign: "center", marginBottom: 64 }}
      >
        <div style={{ color: "#3B82F6", fontSize: 12, fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 16 }}>My Tasks & Boards</div>
        <h2 style={{ fontSize: "clamp(36px,5vw,64px)", fontFamily: "'Syne',sans-serif", fontWeight: 800, color: "#f1f5f9", lineHeight: 1.1, letterSpacing: "-0.02em" }}>
          Visualize Your Workload.<br />
          <span style={{ color: "rgba(148,163,184,0.5)" }}>Never miss a deadline again.</span>
        </h2>
      </motion.div>

      <div style={{ display: "flex", gap: 20, maxWidth: 1100, margin: "0 auto", flexWrap: "wrap" }}>
        {[
          { key: "todo", label: "To Do", color: "#94a3b8", delay: 0.1 },
          { key: "inProgress", label: "In Progress", color: "#3B82F6", delay: 0.2 },
          { key: "done", label: "Done", color: "#10B981", delay: 0.3 },
        ].map(col => (
          <motion.div
            key={col.key}
            initial={{ opacity: 0, y: 50 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8, delay: col.delay, ease: [0.16, 1, 0.3, 1] }}
            style={{
              flex: "1 1 280px",
              background: "rgba(15,23,42,0.6)",
              border: `1px solid ${col.color}20`,
              borderRadius: 16, padding: 20,
              backdropFilter: "blur(16px)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: col.color }} />
              <span style={{ color: col.color, fontSize: 13, fontWeight: 600, letterSpacing: "0.05em" }}>{col.label}</span>
              <span style={{
                marginLeft: "auto", fontSize: 11, color: "rgba(148,163,184,0.4)",
                background: "rgba(255,255,255,0.04)", padding: "2px 8px", borderRadius: 100,
              }}>{TASKS[col.key].length}</span>
            </div>
            {TASKS[col.key].map((t, i) => <TaskCard key={i} {...t} />)}
          </motion.div>
        ))}
      </div>
    </section>
  );
}

// ─── MASTER ARCHIVE ──────────────────────────────────────────────────────────
function MasterArchive() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const [expanded, setExpanded] = useState(null);

  const years = [
    { year: 2024, months: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"] },
    { year: 2025, months: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"] },
    { year: 2026, months: ["Jan","Feb","Mar"] },
  ];

  return (
    <section id="archive" ref={ref} style={{ padding: "120px 24px", overflow: "hidden", position: "relative" }}>
      <div style={{
        position: "absolute", inset: 0,
        background: "linear-gradient(180deg, transparent 0%, rgba(59,130,246,0.03) 50%, transparent 100%)",
      }} />
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        style={{ textAlign: "center", marginBottom: 64, position: "relative", zIndex: 2 }}
      >
        <div style={{ color: "#f59e0b", fontSize: 12, fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 16 }}>Master Archive</div>
        <h2 style={{ fontSize: "clamp(36px,5vw,64px)", fontFamily: "'Syne',sans-serif", fontWeight: 800, color: "#f1f5f9", lineHeight: 1.1, letterSpacing: "-0.02em" }}>
          Every file, exactly where<br />
          <span style={{ color: "rgba(148,163,184,0.5)" }}>it belongs.</span>
        </h2>
        <p style={{ color: "rgba(148,163,184,0.6)", marginTop: 16, fontSize: 16 }}>
          Access years of project history in just two clicks.
        </p>
      </motion.div>

      {/* 3D Folder Stack */}
      <div style={{ maxWidth: 900, margin: "0 auto", position: "relative", zIndex: 2 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {years.map((y, yi) => (
            <motion.div
              key={y.year}
              initial={{ opacity: 0, x: -60, rotateY: -15 }}
              animate={isInView ? { opacity: 1, x: 0, rotateY: 0 } : {}}
              transition={{ duration: 0.8, delay: yi * 0.15, ease: [0.16, 1, 0.3, 1] }}
              style={{ perspective: 800 }}
            >
              <motion.div
                whileHover={{ scale: 1.01 }}
                onClick={() => setExpanded(expanded === y.year ? null : y.year)}
                style={{
                  background: expanded === y.year
                    ? "rgba(30,41,59,0.9)"
                    : "rgba(20,30,50,0.7)",
                  border: `1px solid ${expanded === y.year ? "rgba(59,130,246,0.3)" : "rgba(255,255,255,0.07)"}`,
                  borderRadius: 16,
                  overflow: "hidden",
                  backdropFilter: "blur(16px)",
                  boxShadow: expanded === y.year
                    ? "0 20px 60px rgba(59,130,246,0.15), inset 0 1px 0 rgba(255,255,255,0.05)"
                    : "0 8px 30px rgba(0,0,0,0.3)",
                  cursor: "pointer",
                  transition: "all 0.4s ease",
                }}
              >
                {/* Folder header */}
                <div style={{
                  padding: "20px 28px",
                  display: "flex", alignItems: "center", gap: 16,
                  background: expanded === y.year ? "rgba(59,130,246,0.06)" : "transparent",
                  borderBottom: expanded === y.year ? "1px solid rgba(59,130,246,0.1)" : "none",
                }}>
                  <Archive size={20} color={expanded === y.year ? "#3B82F6" : "#64748b"} />
                  <span style={{
                    fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 20,
                    color: expanded === y.year ? "#f1f5f9" : "#94a3b8",
                  }}>{y.year}</span>
                  <span style={{ fontSize: 12, color: "rgba(148,163,184,0.4)", marginLeft: 8 }}>
                    {y.months.length} months · {y.months.length * 12} entries
                  </span>
                  <motion.div
                    animate={{ rotate: expanded === y.year ? 90 : 0 }}
                    style={{ marginLeft: "auto", color: "#3B82F6" }}
                  >
                    <ChevronRight size={18} />
                  </motion.div>
                </div>

                {/* Month sub-folders */}
                <AnimatePresence>
                  {expanded === y.year && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                      style={{ overflow: "hidden" }}
                    >
                      <div style={{
                        padding: "20px 28px",
                        display: "flex", flexWrap: "wrap", gap: 10,
                      }}>
                        {y.months.map((m, mi) => (
                          <motion.div
                            key={m}
                            initial={{ opacity: 0, scale: 0.85 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: mi * 0.04 }}
                            whileHover={{ scale: 1.08, background: "rgba(59,130,246,0.15)" }}
                            style={{
                              padding: "8px 16px",
                              background: "rgba(30,41,59,0.6)",
                              border: "1px solid rgba(59,130,246,0.1)",
                              borderRadius: 10, fontSize: 12,
                              color: "#94a3b8", cursor: "pointer",
                              display: "flex", alignItems: "center", gap: 6,
                            }}
                          >
                            <FolderOpen size={12} color="#3B82F6" />
                            {m} {y.year}
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── PULSE / NOTIFICATIONS ──────────────────────────────────────────────────
const NOTIFS = [
  { icon: <Check size={14} />, color: "#10B981", msg: "Task 'Engine Design' Approved", time: "just now" },
  { icon: <Clock size={14} />, color: "#f59e0b", msg: "Reminder: Tracker due in 1 hour", time: "2m ago" },
  { icon: <Circle size={14} fill="#10B981" />, color: "#10B981", msg: "Ajinkya is online", time: "3m ago" },
  { icon: <Bell size={14} />, color: "#3B82F6", msg: "New comment on 'API Module'", time: "5m ago" },
  { icon: <Star size={14} />, color: "#f59e0b", msg: "Sprint goal achieved — 100%!", time: "10m ago" },
  { icon: <AlertCircle size={14} />, color: "#ef4444", msg: "Deadline in 2 days: Deployment", time: "15m ago" },
];

function PulseSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const [notifs, setNotifs] = useState(NOTIFS.slice(0, 4));
  const [newNotif, setNewNotif] = useState(null);

  useEffect(() => {
    const interval = setInterval(() => {
      const random = NOTIFS[Math.floor(Math.random() * NOTIFS.length)];
      setNewNotif({ ...random, id: Date.now() });
      setNotifs(prev => [{ ...random, time: "just now" }, ...prev.slice(0, 3)]);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  return (
    <section id="team" ref={ref} style={{ padding: "120px 24px", overflow: "hidden" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", gap: 60, alignItems: "center", flexWrap: "wrap" }}>
        <motion.div
          initial={{ opacity: 0, x: -60 }}
          animate={isInView ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.9 }}
          style={{ flex: "1 1 360px" }}
        >
          <div style={{ color: "#ef4444", fontSize: 12, fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#ef4444", display: "inline-block", animation: "blink 1s ease infinite" }} />
            Live Pulse
          </div>
          <h2 style={{ fontSize: "clamp(32px,4.5vw,60px)", fontFamily: "'Syne',sans-serif", fontWeight: 800, color: "#f1f5f9", lineHeight: 1.1, letterSpacing: "-0.02em", marginBottom: 20 }}>
            The Pulse of Your<br />
            <span style={{ color: "rgba(148,163,184,0.5)" }}>Department.</span>
          </h2>
          <p style={{ color: "rgba(148,163,184,0.6)", fontSize: 16, lineHeight: 1.7 }}>
            Real-time updates from your teammates and HODs. Stay in the loop without the noise.
          </p>

          {/* Team avatars */}
          <div style={{ display: "flex", marginTop: 36, gap: 12, alignItems: "center" }}>
            {["AK","RS","MV","PN","JD"].map((a, i) => (
              <motion.div
                key={a}
                initial={{ scale: 0 }}
                animate={isInView ? { scale: 1 } : {}}
                transition={{ delay: 0.3 + i * 0.08, type: "spring" }}
                style={{
                  width: 40, height: 40, borderRadius: "50%",
                  background: `hsl(${i * 60 + 200}, 70%, 50%)`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 11, fontWeight: 700, color: "#fff",
                  border: "2px solid rgba(15,23,42,0.8)",
                  position: "relative",
                }}
              >
                {a}
                {i < 3 && <div style={{
                  position: "absolute", bottom: 0, right: 0,
                  width: 10, height: 10, borderRadius: "50%",
                  background: "#10B981", border: "2px solid rgba(15,23,42,0.8)",
                }} />}
              </motion.div>
            ))}
            <span style={{ color: "rgba(148,163,184,0.4)", fontSize: 13 }}>+8 online</span>
          </div>
        </motion.div>

        {/* Notification feed */}
        <motion.div
          initial={{ opacity: 0, x: 60 }}
          animate={isInView ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.9, delay: 0.2 }}
          style={{
            flex: "1 1 340px",
            background: "rgba(15,23,42,0.8)",
            border: "1px solid rgba(59,130,246,0.12)",
            borderRadius: 20, padding: 24,
            backdropFilter: "blur(20px)",
            boxShadow: "0 20px 60px rgba(0,0,0,0.4)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, color: "#f1f5f9", fontSize: 15 }}>Live Updates</span>
            <span style={{ fontSize: 10, color: "#10B981", fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#10B981", display: "inline-block" }} />
              LIVE
            </span>
          </div>
          <AnimatePresence mode="popLayout">
            {notifs.map((n, i) => (
              <motion.div
                key={`${n.msg}-${i}`}
                initial={{ opacity: 0, y: -20, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.35 }}
                style={{
                  display: "flex", gap: 12, alignItems: "flex-start",
                  padding: "12px 14px", marginBottom: 8,
                  background: "rgba(30,41,59,0.5)",
                  border: `1px solid ${n.color}15`,
                  borderRadius: 12,
                  borderLeft: `3px solid ${n.color}`,
                }}
              >
                <div style={{ color: n.color, marginTop: 1, flexShrink: 0 }}>{n.icon}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, color: "#e2e8f0", lineHeight: 1.4 }}>{n.msg}</div>
                  <div style={{ fontSize: 10, color: "rgba(148,163,184,0.4)", marginTop: 3 }}>{n.time}</div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}

// ─── MOBILE SECTION ──────────────────────────────────────────────────────────
function MobileSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });

  return (
    <section ref={ref} style={{ padding: "120px 24px", overflow: "hidden", position: "relative" }}>
      <div style={{
        position: "absolute", inset: 0,
        background: "linear-gradient(180deg, transparent 0%, rgba(16,185,129,0.05) 50%, transparent 100%)",
      }} />
      <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", gap: 60, alignItems: "center", flexWrap: "wrap" }}>
        {/* Phone Mockup */}
        <motion.div
          initial={{ opacity: 0, rotateY: -30, x: -60 }}
          animate={isInView ? { opacity: 1, rotateY: 0, x: 0 } : {}}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          style={{ flex: "0 0 auto", perspective: 1000 }}
        >
          <motion.div
            animate={{ rotateY: [0, 8, -8, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            style={{
              width: 220,
              background: "rgba(15,23,42,0.9)",
              border: "2px solid rgba(59,130,246,0.2)",
              borderRadius: 36, padding: "12px",
              boxShadow: "0 40px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.04), inset 0 1px 0 rgba(255,255,255,0.06)",
              backdropFilter: "blur(20px)",
            }}
          >
            {/* Phone notch */}
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
              <div style={{ width: 60, height: 6, borderRadius: 100, background: "rgba(255,255,255,0.1)" }} />
            </div>
            {/* Status bar */}
            <div style={{ display: "flex", justifyContent: "space-between", padding: "0 4px", marginBottom: 12, fontSize: 9, color: "rgba(148,163,184,0.5)" }}>
              <span>9:41</span><span>●●●</span>
            </div>
            {/* App content */}
            <div style={{ background: "rgba(20,30,50,0.8)", borderRadius: 20, padding: 14 }}>
              <div style={{ fontSize: 10, color: "#3B82F6", fontWeight: 700, marginBottom: 10, letterSpacing: "0.1em" }}>PROJEX</div>
              {[
                { label: "Today's Tasks", val: "8", color: "#3B82F6" },
                { label: "Hours", val: "6.5h", color: "#10B981" },
              ].map((s, i) => (
                <div key={i} style={{
                  background: "rgba(30,41,59,0.7)", borderRadius: 10, padding: "10px 12px", marginBottom: 8,
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                }}>
                  <span style={{ fontSize: 9, color: "rgba(148,163,184,0.6)" }}>{s.label}</span>
                  <span style={{ fontSize: 14, fontWeight: 700, color: s.color }}>{s.val}</span>
                </div>
              ))}
              <div style={{ marginTop: 12 }}>
                {["Engine Design","API Review","Team Sync"].map((t, i) => (
                  <div key={i} style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "7px 0", borderBottom: "1px solid rgba(255,255,255,0.04)",
                  }}>
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: ["#3B82F6","#f59e0b","#10B981"][i] }} />
                    <span style={{ fontSize: 9, color: "#94a3b8" }}>{t}</span>
                  </div>
                ))}
              </div>
            </div>
            {/* Bottom nav */}
            <div style={{ display: "flex", justifyContent: "space-around", marginTop: 14, paddingBottom: 4 }}>
              {[<LayoutDashboard size={14}/>,<CheckSquare size={14}/>,<Bell size={14}/>,<Users size={14}/>].map((ic, i) => (
                <div key={i} style={{ color: i === 0 ? "#3B82F6" : "rgba(148,163,184,0.3)" }}>{ic}</div>
              ))}
            </div>
          </motion.div>
        </motion.div>

        {/* Text */}
        <motion.div
          initial={{ opacity: 0, x: 60 }}
          animate={isInView ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.9, delay: 0.2 }}
          style={{ flex: "1 1 320px" }}
        >
          <div style={{ color: "#10B981", fontSize: 12, fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 16 }}>Responsive Freedom</div>
          <h2 style={{ fontSize: "clamp(32px,4.5vw,60px)", fontFamily: "'Syne',sans-serif", fontWeight: 800, color: "#f1f5f9", lineHeight: 1.1, letterSpacing: "-0.02em", marginBottom: 20 }}>
            Desktop Power.<br />
            <span style={{ color: "rgba(148,163,184,0.5)" }}>Mobile Freedom.</span>
          </h2>
          <p style={{ color: "rgba(148,163,184,0.6)", fontSize: 16, lineHeight: 1.7, marginBottom: 36 }}>
            Take PROJEX anywhere as a home-screen app. Full PWA support — works offline, loads instantly, feels native.
          </p>
          {[
            { icon: <Globe size={18} />, label: "Works offline with service workers" },
            { icon: <Smartphone size={18} />, label: "Install as home screen PWA" },
            { icon: <Zap size={18} />, label: "60fps smooth on all devices" },
          ].map((f, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: 20 }}
              animate={isInView ? { opacity: 1, x: 0 } : {}}
              transition={{ delay: 0.4 + i * 0.1 }}
              style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 16 }}
            >
              <div style={{
                width: 40, height: 40, borderRadius: 12,
                background: "rgba(16,185,129,0.1)",
                border: "1px solid rgba(16,185,129,0.2)",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#10B981", flexShrink: 0,
              }}>{f.icon}</div>
              <span style={{ color: "#94a3b8", fontSize: 14 }}>{f.label}</span>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

// ─── FINAL CTA ───────────────────────────────────────────────────────────────
function FinalCTA() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <section ref={ref} style={{ padding: "120px 24px 160px", textAlign: "center", position: "relative", overflow: "hidden" }}>
      <div style={{
        position: "absolute", inset: 0,
        background: "radial-gradient(ellipse 60% 50% at 50% 50%, rgba(59,130,246,0.08) 0%, transparent 70%)",
      }} />
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 1 }}
        style={{ position: "relative", zIndex: 2 }}
      >
        <h2 style={{ fontSize: "clamp(40px,6vw,80px)", fontFamily: "'Syne',sans-serif", fontWeight: 800, color: "#f1f5f9", lineHeight: 1.05, letterSpacing: "-0.03em", marginBottom: 24 }}>
          Ready to enter the<br />
          <span style={{ background: "linear-gradient(135deg,#3B82F6,#10B981)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Command Center?</span>
        </h2>
        <p style={{ color: "rgba(148,163,184,0.6)", fontSize: 17, marginBottom: 48 }}>
          Join 2,000+ teams already leading with clarity.
        </p>
        <motion.button
          whileHover={{ scale: 1.06, boxShadow: "0 0 60px rgba(59,130,246,0.5)" }}
          whileTap={{ scale: 0.97 }}
          style={{
            padding: "18px 48px", fontSize: 16, fontWeight: 700,
            background: "linear-gradient(135deg, #3B82F6, #1d4ed8)",
            border: "none", borderRadius: 16, cursor: "pointer",
            color: "#fff", display: "inline-flex", alignItems: "center", gap: 12,
            boxShadow: "0 0 40px rgba(59,130,246,0.3)",
          }}
        >
          Get Started Free <ArrowRight size={18} />
        </motion.button>
      </motion.div>
    </section>
  );
}

// ─── ROOT APP ────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <div style={{
      background: "#0F172A",
      minHeight: "100vh",
      fontFamily: "'DM Sans', sans-serif",
      color: "#f1f5f9",
      overflowX: "hidden",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:wght@300;400;500;600&family=Syncopate:wght@400;700&display=swap');
        * { margin: 0; padding: 0; box-sizing: border-box; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #0F172A; }
        ::-webkit-scrollbar-thumb { background: rgba(59,130,246,0.3); border-radius: 100px; }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }
        @keyframes pulse1 { 0%,100%{transform:scale(1) translate(0,0)} 50%{transform:scale(1.1) translate(20px,-20px)} }
        @keyframes pulse2 { 0%,100%{transform:scale(1) translate(0,0)} 50%{transform:scale(1.15) translate(-15px,15px)} }
        @keyframes shimmer { 0%{background-position:0% 50%} 100%{background-position:200% 50%} }
      `}</style>

      <ScrollProgressBar />
      <Navbar />
      <Hero />
      <DailyTracker />
      <TasksSection />
      <MasterArchive />
      <PulseSection />
      <MobileSection />
      <FinalCTA />
    </div>
  );
}
