"use client";

import { useState, useEffect, useRef } from "react";
import { motion, useScroll, useTransform, useSpring, useInView, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, CheckSquare, FolderOpen, Bell, Smartphone,
  Calendar, Clock, Zap, Users, ChevronRight, ArrowRight,
  Circle, Play, Star, TrendingUp, Shield, Globe,
  FileText, Archive, Tag, AlertCircle, Check, X, 
  Lock, MessageSquare, Ticket, Send, Layers, 
  Activity, Briefcase, Share2, ClipboardList,
  Smile, Paperclip, MoreHorizontal, Maximize2, 
  Download, Filter, Search, EyeOff, Layout,
  CheckCircle, Activity as ActivityIcon, Home, BarChart3
} from "lucide-react";

// ─── THEME TOKENS ────────────────────────────────────────────────────────────
const THEME = {
  primary: "#3B82F6",    // Vibrant Cobalt
  secondary: "#10B981",  // Crisp Emerald
  indigo: "#6366f1",     // Deep Indigo
  slate: "#0f172a",      // Neutral Slate
  glass: "rgba(255, 255, 255, 0.7)",
  gradient: "linear-gradient(135deg, #3B82F6, #10B981)",
};

// ─── SMOOTH SCROLL (LENIS) ───────────────────────────────────────────────────
function useLenis() {
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/gh/studio-freight/lenis@1.0.19/bundled/lenis.min.js";
    script.async = true;
    script.onload = () => {
      const lenis = new (window as any).Lenis({
        duration: 1.2,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smooth: true,
      });
      function raf(time: number) {
        lenis.raf(time);
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);
    };
    document.head.appendChild(script);
  }, []);
}

// ─── TYPING TYPOGRAPHY COMPONENT ──────────────────────────────────────────
function TypingText({ text, delayCode = 0 }: { text: string; delayCode?: number }) {
  const words = text.split(" ");
  const container = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: delayCode } }
  };
  const child = {
    visible: { opacity: 1, y: 0, transition: { type: "spring" as const, damping: 12, stiffness: 100 } },
    hidden: { opacity: 1, y: 20 },
  };
  return (
    <motion.span variants={container} initial="hidden" animate="visible" style={{ display: "inline-block" }}>
      {words.map((word, index) => (
        <motion.span variants={child} key={index} style={{ display: "inline-block", marginRight: "0.25em" }}>
          {word}
        </motion.span>
      ))}
    </motion.span>
  );
}

// ─── REVEAL SECTION COMPONENT ───────────────────────────────────────────────
function RevealSection({ children, id, bg="#fff", gradient=false }: { children: any; id?: string; bg?: string; gradient?: boolean }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 0.45, 1], [0.98, 1, 0.98]);
  const opacity = useTransform(scrollYProgress, [0, 0.15, 0.85, 1], [0, 1, 1, 0]);

  return (
    <motion.section id={id} ref={ref} style={{ 
      minHeight: "100vh", padding: "120px 24px", display: "flex", flexDirection: "column", 
      alignItems: "center", justifyContent: "center", background: bg, scale, opacity,
      position: "relative", overflow: "hidden"
    }}>
      {gradient && (
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "radial-gradient(circle at 50% 50%, rgba(59,130,246,0.03) 0%, transparent 70%)", pointerEvents: "none" }} />
      )}
      {children}
    </motion.section>
  );
}

// ─── DATA CONSTANTS ─────────────────────────────────────────────────────────
const ACCESS_BLUEPRINT = [
  { dept: "Engineering", perms: [true, true, true, false] },
  { dept: "Marketing", perms: [true, false, false, false] },
  { dept: "Admin Ops", perms: [true, true, true, true] },
  { dept: "HR / Talent", perms: [true, false, true, false] },
];

const KANBAN_DATA = [
  { title: "To Do", tasks: ["Design System", "API Core", "Mobile UI"], color: THEME.primary },
  { title: "In Progress", tasks: ["Engine v3", "Auth Module"], color: THEME.indigo },
  { title: "Synced", tasks: ["DB Schema", "Landing Page"], color: THEME.secondary },
];

// ─── COMPONENTS ─────────────────────────────────────────────────────────────

function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 30 });
  return (
    <motion.div
      className="fixed top-0 left-0 right-0 h-[3px] z-[9999]"
      style={{
        scaleX, transformOrigin: "0%", background: THEME.gradient,
        backgroundSize: "200% 100%", animation: "shimmer 2s linear infinite",
        zIndex: 9999, position: "fixed", top: 0, left: 0, right: 0, height: "3px",
      }}
    />
  );
}

function Navbar() {
  return (
    <motion.nav initial={{ y: -80 }} animate={{ y: 0 }} style={{ position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)", zIndex: 1000, width: "calc(100% - 48px)", maxWidth: 1200, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 32px", background: "rgba(255,255,255,0.7)", backdropFilter: "blur(20px)", borderRadius: "24px", border: "1px solid rgba(0,0,0,0.05)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ width: 36, height: 36, background: THEME.gradient, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 800, fontSize: 11 }}>PX</div>
        <span style={{ fontWeight: 900, fontSize: 13, letterSpacing: "0.2em", color: THEME.slate }}>PROJEX</span>
      </div>
      <div style={{ display: "flex", gap: 32, fontSize: 13, fontWeight: 700, color: "#475569" }}>
        {["Home", "Tracker", "Access", "Chat"].map(i => <a key={i} href="#" style={{ textDecoration: "none", color: "inherit" }}>{i}</a>)}
      </div>
      <button style={{ padding: "10px 24px", background: THEME.slate, color: "#fff", border: "none", borderRadius: "14px", fontWeight: 800, fontSize: 12, cursor: "pointer" }}>Get Started</button>
    </motion.nav>
  );
}

// 1. Hero
function Hero() {
  const { scrollYProgress } = useScroll();
  const opacity = useTransform(scrollYProgress, [0, 0.15], [1, 0]);

  return (
    <section style={{ height: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#fff", overflow: "hidden" }}>
      <motion.div style={{ textAlign: "center", zIndex: 10, maxWidth: 1000, opacity }}>
        <div style={{ background: THEME.primary + "10", color: THEME.primary, padding: "8px 20px", borderRadius: 100, display: "inline-block", fontSize: 12, fontWeight: 800, marginBottom: 32, letterSpacing: "0.1em" }}>EDITION 2026.1</div>
        <h1 style={{ fontSize: "clamp(52px, 8.5vw, 130px)", fontFamily: "'Outfit', sans-serif", fontWeight: 900, color: THEME.slate, lineHeight: 0.85, letterSpacing: "-0.06em" }}>
          The <TypingText text="Command Center" delayCode={0.6} /><br />
          <span style={{ color: "rgba(15,23,42,0.1)" }}>High Velocity Data.</span>
        </h1>
        <p style={{ fontSize: 21, color: "#64748b", marginTop: 48, maxWidth: 640, margin: "48px auto", lineHeight: 1.6 }}>
          Pilot your entire team with clinical precision. A unified engine for the most ambitious projects on the planet.
        </p>
      </motion.div>
    </section>
  );
}

// 2. Daily Tracker (Restored)
function DailyTracker() {
  const stats = Array.from({ length: 31 }, (_, i) => ({ day: i + 1, status: i % 7 === 0 ? "red" : i % 5 === 0 ? "yellow" : "green" }));
  const colors: any = { green: THEME.secondary, yellow: "#f59e0b", red: "#ef4444" };

  return (
    <RevealSection id="tracker" bg="#fbfbfd" gradient>
      <div style={{ display: "flex", gap: 80, maxWidth: 1100, alignItems: "center", flexWrap: "wrap", perspective: 1000 }}>
        <div style={{ flex: "1 1 400px" }}>
          <div style={{ color: THEME.secondary, fontSize: 13, fontWeight: 800, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 16 }}>Operational Sync</div>
          <h2 style={{ fontSize: "clamp(36px, 5vw, 64px)", fontFamily: "'Outfit', sans-serif", fontWeight: 800, color: THEME.slate, marginBottom: 24 }}>Daily Fidelity.</h2>
          <p style={{ fontSize: 18, color: "#64748b", lineHeight: 1.7 }}>
            Track every second of productivity. The engine captures ground-level activity and broadcasts it to the dashboard instantly.
          </p>
        </div>
        <motion.div whileHover={{ rotateY: 10, rotateX: 5 }} style={{ flex: "1 1 450px", background: "#fff", borderRadius: 32, padding: "40px", border: "1px solid #f1f5f9", boxShadow: "0 40px 100px rgba(0,0,0,0.06)", transformStyle: "preserve-3d" }}>
           <div style={{ fontSize: 20, fontWeight: 900, marginBottom: 24 }}>March 2026</div>
           <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 10 }}>
              {stats.map(s => (
                <motion.div key={s.day} whileHover={{ scale: 1.2 }} style={{ aspectRatio: 1, background: colors[s.status] + "15", borderRadius: 10, border: `1px solid ${colors[s.status]}30`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                   <div style={{ width: 6, height: 6, borderRadius: "50%", background: colors[s.status] }} />
                </motion.div>
              ))}
           </div>
        </motion.div>
      </div>
    </RevealSection>
  );
}

// 3. Access Matrix
function AccessMatrix() {
  return (
    <RevealSection id="access" bg="#fff" gradient>
      <div style={{ display: "flex", gap: 80, maxWidth: 1100, alignItems: "center", flexWrap: "wrap-reverse", perspective: 1000 }}>
        <motion.div whileHover={{ rotateY: -10, rotateX: 5 }} style={{ flex: "1 1 450px", background: THEME.slate, borderRadius: 32, padding: "40px", color: "#fff", boxShadow: "0 40px 100px rgba(15,23,42,0.2)" }}>
           <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 32, display: "flex", alignItems: "center", gap: 12 }}><Shield size={20} color={THEME.primary} /> Blueprint Matrix</div>
           {ACCESS_BLUEPRINT.map((row, i) => (
             <div key={i} style={{ display: "flex", alignItems: "center", gap: 16, padding: "14px 0", borderBottom: i < 3 ? "1px solid rgba(255,255,255,0.05)" : "none" }}>
               <div style={{ width: 120, fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,0.7)" }}>{row.dept}</div>
               <div style={{ display: "flex", gap: 12, marginLeft: "auto" }}>
                 {row.perms.map((p, j) => (
                   <motion.div key={j} animate={p ? { scale: [1, 1.2, 1] } : {}} transition={{ repeat: p ? Infinity : 0, duration: 2, delay: j * 0.2 }} style={{ width: 12, height: 12, borderRadius: "50%", background: p ? THEME.secondary : "rgba(255,255,255,0.1)" }} />
                 ))}
               </div>
             </div>
           ))}
        </motion.div>
        <div style={{ flex: "1 1 400px" }}>
          <div style={{ color: THEME.primary, fontSize: 13, fontWeight: 800, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 16 }}>Permission Control</div>
          <h2 style={{ fontSize: "clamp(36px, 5vw, 64px)", fontFamily: "'Outfit', sans-serif", fontWeight: 800, color: THEME.slate, marginBottom: 24 }}>Surgical Access.</h2>
          <p style={{ fontSize: 18, color: "#64748b", lineHeight: 1.7 }}>
            Configure every department with surgical precision. The Matrix ensures data is only where it needs to be.
          </p>
        </div>
      </div>
    </RevealSection>
  );
}

// 4. Kanban Section
function KanbanSection() {
  return (
    <RevealSection id="kanban" bg="#fbfbfd" gradient>
      <div style={{ textAlign: "center", marginBottom: 72 }}>
        <div style={{ color: THEME.indigo, fontSize: 13, fontWeight: 800, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 16 }}>Project Velocity</div>
        <h2 style={{ fontSize: "clamp(36px, 5.5vw, 64px)", fontFamily: "'Outfit', sans-serif", fontWeight: 800, color: THEME.slate }}>Visual Kanban.</h2>
      </div>
      <div style={{ display: "flex", gap: 24, width: "100%", maxWidth: 1100, overflowX: "auto", paddingBottom: 40, scrollbarWidth: "none", perspective: 2000 }}>
        {KANBAN_DATA.map((col, i) => (
          <motion.div key={i} whileHover={{ rotateY: -3 }} style={{ flex: "0 0 340px", background: "#fff", borderRadius: 32, padding: 24, border: "1px solid #f1f5f9", boxShadow: "0 20px 60px rgba(0,0,0,0.03)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
               <div style={{ width: 8, height: 8, borderRadius: "50%", background: col.color }} />
               <div style={{ fontSize: 14, fontWeight: 900, color: THEME.slate, textTransform: "uppercase" }}>{col.title}</div>
            </div>
            {col.tasks.map((task, idx) => (
              <motion.div key={idx} whileHover={{ y: -8, boxShadow: "0 30px 60px rgba(0,0,0,0.06)" }} style={{ background: "#f8fafc", padding: 20, borderRadius: 20, marginBottom: 16, border: "1px solid #f1f5f9" }}>
                <div style={{ fontSize: 15, fontWeight: 800, color: THEME.slate, marginBottom: 4 }}>{task}</div>
                <div style={{ display: "flex", gap: 4, marginTop: 12 }}>
                   {[0, 1].map(u => <div key={u} style={{ width: 24, height: 24, borderRadius: "50%", background: THEME.primary + (u ? "40" : "80"), border: "2px solid #fff", marginLeft: u ? -8 : 0 }} />)}
                </div>
              </motion.div>
            ))}
          </motion.div>
        ))}
      </div>
    </RevealSection>
  );
}

// 5. Team Chat (The Video Demo)
function TeamChat() {
  const [val, setVal] = useState("");
  const script = "MISSION ALERT: Global Sync Complete.";
  const scrollRef = useRef(null);
  const isInView = useInView(scrollRef, { once: true, margin: "-100px" });

  useEffect(() => {
    if (!isInView) return;
    let charIdx = 0;
    const itv = setInterval(() => {
      setVal(script.substring(0, charIdx + 1));
      charIdx++;
      if (charIdx === script.length) {
        clearInterval(itv);
        setTimeout(() => setVal(""), 3000);
      }
    }, 60);
    return () => clearInterval(itv);
  }, [isInView, val === ""]);

  return (
    <RevealSection id="chat" bg="#fff" gradient>
      <div ref={scrollRef} style={{ display: "flex", gap: 80, maxWidth: 1100, alignItems: "center", flexWrap: "wrap", perspective: 1000 }}>
        <div style={{ flex: "1 1 400px" }}>
           <div style={{ color: THEME.primary, fontSize: 13, fontWeight: 800, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 16 }}>Broadcasting Engine</div>
           <h2 style={{ fontSize: "clamp(36px, 5vw, 64px)", fontFamily: "'Outfit', sans-serif", fontWeight: 800, color: THEME.slate, marginBottom: 24 }}>Notice Hub.</h2>
           <p style={{ fontSize: 18, color: "#64748b", lineHeight: 1.7 }}>
             Automated dispatches across the enterprise. Synchronize thousands of nodes with one command.
           </p>
        </div>
        <motion.div whileHover={{ rotateY: 10, rotateX: 5 }} style={{ flex: "1 1 420px", background: "#f8fafc", borderRadius: 32, padding: 32, border: "1px solid #f1f5f9", boxShadow: "0 40px 100px rgba(0,0,0,0.06)", transformStyle: "preserve-3d" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
               <div style={{ width: 10, height: 10, borderRadius: "50%", background: THEME.secondary }} />
               <span style={{ fontWeight: 900, fontSize: 14 }}>Global Comms Channel</span>
            </div>
            <div style={{ padding: 24, background: "#fff", borderRadius: 20, minHeight: 120, border: "1px solid #eef2f6", fontSize: 15, fontWeight: 700, boxShadow: "inset 0 2px 4px rgba(0,0,0,0.01)" }}>
               {val} <motion.span animate={{ opacity: [1, 0] }} transition={{ repeat: Infinity, duration: 0.8 }} style={{ borderLeft: "2px solid" + THEME.primary }} />
            </div>
            <motion.button animate={val === script ? { scale: [1, 1.05, 1], background: THEME.slate } : { background: THEME.primary }} style={{ width: "100%", marginTop: 24, padding: 18, borderRadius: 16, color: "#fff", border: "none", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
               <Send size={18} /> DISPATCH
            </motion.button>
        </motion.div>
      </div>
    </RevealSection>
  );
}

// 6. Master Archive
function MasterArchive() {
  const { scrollYProgress } = useScroll();
  const x = useTransform(scrollYProgress, [0.75, 0.95], [0, -600]);
  return (
    <RevealSection id="vault" bg="#fbfbfd" gradient>
      <div style={{ textAlign: "center", marginBottom: 60 }}>
        <div style={{ color: THEME.indigo, fontSize: 13, fontWeight: 700, letterSpacing: "0.2em", marginBottom: 16, textTransform: "uppercase" }}>The Archive Vault</div>
        <h2 style={{ fontSize: "clamp(32px, 5vw, 64px)", fontFamily: "'Outfit', sans-serif", fontWeight: 800, color: THEME.slate }}>Legacy Core.</h2>
      </div>
      <div style={{ overflow: "hidden", width: "100%" }}>
        <motion.div style={{ x, display: "flex", gap: 32 }}>
          {[2026, 2025, 2024, 2023, 2022, 2021].map((y, i) => (
            <motion.div key={y} whileHover={{ scale: 1.05 }} style={{ flexShrink: 0, width: 340, background: "#fff", borderRadius: 32, padding: 44, border: "1px solid #f1f5f9", boxShadow: `0 ${30 + i * 5}px ${60 + i * 10}px rgba(0,0,0,0.03)` }}>
              <div style={{ fontSize: 44, fontWeight: 900, fontFamily: "'Outfit'", color: THEME.slate }}>{y}</div>
              <div style={{ marginTop: 20, display: "flex", flexWrap: "wrap", gap: 8 }}>
                {["JAN", "FEB", "MAR"].map(m => (
                  <div key={m} style={{ padding: "6px 12px", background: THEME.primary + "10", color: THEME.primary, borderRadius: 8, fontSize: 10, fontWeight: 900 }}>{m} DATA</div>
                ))}
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </RevealSection>
  );
}

// ─── FINAL CTA ───────────────────────────────────────────────────────────────
function FinalCTA() {
  return (
    <section style={{ height: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", background: THEME.slate, color: "#fff" }}>
      <motion.h2 whileHover={{ scale: 1.05 }} style={{ fontSize: "clamp(48px, 7vw, 100px)", fontFamily: "'Outfit', sans-serif", fontWeight: 900, letterSpacing: "-0.05em", marginBottom: 32 }}>Build Your Empire.</motion.h2>
      <button style={{ padding: "24px 72px", background: THEME.primary, color: "#fff", border: "none", borderRadius: 24, fontSize: 20, fontWeight: 800, cursor: "pointer", boxShadow: `0 20px 60px ${THEME.primary}40` }}>Initialize Now</button>
    </section>
  );
}

// ─── ROOT APP ────────────────────────────────────────────────────────────────
export default function App() {
  useLenis(); 
  return (
    <main style={{ background: "#ffffff", color: THEME.slate, overflowX: "hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&family=Inter:wght@400;500;600&display=swap');
        * { margin: 0; padding: 0; box-sizing: border-box; }
        ::-webkit-scrollbar { width: 0; display: none; }
        html.lenis { height: auto; }
        .lenis.lenis-smooth { scroll-behavior: auto; }
        @keyframes shimmer { 0%{background-position:0% 50%} 100%{background-position:200% 50%} }
        section { scroll-margin-top: 80px; }
      `}</style>
      <ScrollProgressBar />
      <Navbar />
      <Hero />
      <DailyTracker />
      <AccessMatrix />
      <KanbanSection />
      <TeamChat />
      <MasterArchive />
      <FinalCTA />
    </main>
  );
}
