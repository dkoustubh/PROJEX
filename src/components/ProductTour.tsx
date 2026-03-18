"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronRight, ChevronLeft, X, CheckCircle, Rocket,
  ClipboardList, MessageSquare, Layout, BarChart3,
  Bell, Users, Shield, HelpCircle, Zap, FileText, Calendar
} from "lucide-react";

interface Step {
  id: string;
  targetId?: string;
  title: string;
  text: string;
  position?: "top" | "bottom" | "left" | "right" | "center";
  icon?: React.ReactNode;
  interactive?: "tracker-demo" | "chat-tip" | "task-tip";
}

const TOUR_STEPS: Step[] = [
  {
    id: "welcome",
    title: "Welcome to PROJEX! 🚀",
    text: "PROJEX is your all-in-one enterprise project management suite — from daily work tracking to team chat, task boards, and NAS file archiving. This guided tour will walk you through every feature so you can hit the ground running.",
    position: "center",
    icon: <Rocket size={28} />
  },
  {
    id: "sidebar-nav",
    targetId: "tour-tracker",
    title: "📋 Sidebar Navigation",
    text: "This is your main navigation panel. It contains links to all key sections — Daily Tracker, Dashboard, Team Chat, Archives, Admin tools, and more. HODs and Admins see additional menu items for team management and diagnostics.",
    position: "right",
    icon: <Layout size={22} />
  },
  {
    id: "tracker-overview",
    targetId: "tour-tracker",
    title: "📝 Daily Tracker — Overview",
    text: "The Daily Tracker is where every employee logs their work hours each day. You'll record which project you worked on, how many hours you spent, a summary of the work completed, and whether it was finished ('COMPLETED') or still in progress ('WIP'). HODs and Admins can view all employee trackers for their department.",
    position: "right",
    icon: <ClipboardList size={22} />
  },
  {
    id: "tracker-demo",
    targetId: "tour-tracker",
    title: "🧪 Try It — Sample Tracker Entry",
    text: "Here's how you would fill a tracker entry. Try the demo below! Each day you add one or more entries for different projects.",
    position: "center",
    icon: <FileText size={22} />,
    interactive: "tracker-demo"
  },
  {
    id: "my-tasks",
    targetId: "tour-my-tasks",
    title: "✅ My Tasks Board",
    text: "Your personal task board shows every task assigned to you. Tasks move through columns: 'To Do' → 'In Progress' → 'Testing' → 'Completed'. You can drag-and-drop cards between columns, add comments, set milestones, and update task details. Click the three-dot menu (⋮) on any card for edit options.",
    position: "right",
    icon: <CheckCircle size={22} />,
    interactive: "task-tip"
  },
  {
    id: "dashboard",
    targetId: "tour-dashboard",
    title: "📊 Dashboard & Kanban",
    text: "The Dashboard is your command center. For regular users, it shows your personal tasks. For Admins, it displays a Global Overview with department cards showing team size, open support tickets, and last activity time. Click any department card to drill into that team's data.",
    position: "right",
    icon: <BarChart3 size={22} />
  },
  {
    id: "chat",
    targetId: "tour-chat",
    title: "💬 Team Chat",
    text: "Real-time messaging with your team! You can send messages in group channels, create private chats, share files (images, documents, spreadsheets), @mention colleagues, and even make audio/video calls. The chat uses WebSocket technology so messages appear instantly without page refresh.",
    position: "right",
    icon: <MessageSquare size={22} />,
    interactive: "chat-tip"
  },
  {
    id: "team",
    targetId: "tour-team",
    title: "📅 Team & Calendar Analytics",
    text: "HODs and Admins can access the team calendar to see attendance heatmaps, daily compliance percentages, and identify who submitted trackers and who missed them. Click any date to see detailed day-by-day breakdowns. Green = submitted, Red = absent.",
    position: "right",
    icon: <Calendar size={22} />
  },
  {
    id: "archive",
    targetId: "tour-archive",
    title: "📁 Master Archive (NAS)",
    text: "The Archive page connects to your Network Attached Storage (NAS). Browse department folders, view past tracker exports (HTML and Excel), and access shared documents. The archive is organized by Department → Employee → Year → Month → Day.",
    position: "right",
    icon: <FileText size={22} />
  },
  {
    id: "notifications",
    targetId: "tour-notifications",
    title: "🔔 Notifications",
    text: "The bell icon in the top bar shows your pending notifications — task assignments, deadline reminders, chat mentions, and admin announcements. Click the bell to open the dropdown; click any notification to jump to the relevant page. Unread items have a blue dot.",
    position: "bottom",
    icon: <Bell size={22} />
  },
  {
    id: "search",
    targetId: "tour-search",
    title: "🔍 Global Search (Cmd+K)",
    text: "Press Cmd+K (or Ctrl+K on Windows) to open the search overlay. Search for projects, tasks, users, or messages across the entire platform. Results appear instantly as you type. Click any result to navigate directly.",
    position: "bottom",
    icon: <Zap size={22} />
  },
  {
    id: "grievance",
    targetId: "tour-grievance",
    title: "📨 Support & Grievance",
    text: "Click the chat bubble icon (💬) next to the help button to submit a support ticket or grievance. You can describe your issue, attach a screenshot, and track the status as Admin reviews and replies. Admins see all open tickets.",
    position: "bottom",
    icon: <HelpCircle size={22} />
  },
  {
    id: "help-restart",
    targetId: "tour-help-btn",
    title: "❓ Need Help Again?",
    text: "You can restart this tour anytime by clicking the '?' button next to the Support & Grievance button in the header. It will walk you through everything one more time!",
    position: "bottom",
    icon: <HelpCircle size={22} />
  },
  {
    id: "admin-section",
    title: "🛡️ Admin & HOD Features",
    text: "If you're an Admin or HOD, you'll see additional sidebar items:\n\n• User Management — approve new signups, assign roles\n• Diagnostics — check NAS, Redis, DB health\n• Notice Board — send company-wide broadcasts\n• Analytics — heatmaps and team performance\n• Audit Logs — track all actions in the system",
    position: "center",
    icon: <Shield size={22} />
  },
  {
    id: "finish",
    title: "🎉 You're All Set!",
    text: "You now know your way around PROJEX! Remember:\n\n• Fill your Daily Tracker every day before end of shift\n• Use My Tasks to track your assigned work\n• Use Team Chat for real-time coordination\n• Check Notifications regularly for updates\n\nClick 'Finish' to start using PROJEX. Have a productive day!",
    position: "center",
    icon: <CheckCircle size={28} />
  }
];

/* ── Tracker Demo Component ── */
function TrackerDemo() {
  const [project, setProject] = useState("VECV");
  const [hours, setHours] = useState("8");
  const [summary, setSummary] = useState("");
  const [status, setStatus] = useState("COMPLETED");
  const [submitted, setSubmitted] = useState(false);

  if (submitted) {
    return (
      <div style={{ background: "#ecfdf5", border: "1px solid #bbf7d0", borderRadius: 14, padding: 16, marginTop: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#16a34a", fontWeight: 700, fontSize: 14, marginBottom: 6 }}>
          <CheckCircle size={18} /> Entry Saved Successfully! (Demo)
        </div>
        <div style={{ fontSize: 12, color: "#4b5563" }}>
          Project: <b>{project}</b> · Hours: <b>{hours}h</b> · Status: <b>{status}</b>
        </div>
        <button onClick={() => setSubmitted(false)} style={{ marginTop: 10, background: "none", border: "1px solid #a7f3d0", borderRadius: 8, padding: "4px 14px", fontSize: 12, color: "#16a34a", cursor: "pointer", fontWeight: 600 }}>Try Again</button>
      </div>
    );
  }

  return (
    <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 14, padding: 16, marginTop: 16 }}>
      <div style={{ fontSize: 11, color: "#64748b", fontWeight: 700, textTransform: "uppercase", marginBottom: 10, letterSpacing: 1 }}>📋 Sample Tracker Entry</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
        <div>
          <label style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>Project Code</label>
          <select value={project} onChange={e => setProject(e.target.value)} style={{ width: "100%", padding: "7px 10px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 13, marginTop: 4 }}>
            <option>VECV</option><option>LUMAX</option><option>IT Logs</option><option>R&D</option><option>TML</option>
          </select>
        </div>
        <div>
          <label style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>Hours</label>
          <input type="number" value={hours} onChange={e => setHours(e.target.value)} min="0.5" max="12" step="0.5" style={{ width: "100%", padding: "7px 10px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 13, marginTop: 4 }} />
        </div>
      </div>
      <div style={{ marginBottom: 10 }}>
        <label style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>Work Summary</label>
        <textarea value={summary} onChange={e => setSummary(e.target.value)} placeholder="Describe what you worked on today..." rows={2} style={{ width: "100%", padding: "7px 10px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 13, resize: "none", marginTop: 4, fontFamily: "inherit" }} />
      </div>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <select value={status} onChange={e => setStatus(e.target.value)} style={{ padding: "7px 10px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 13 }}>
          <option value="COMPLETED">Completed</option><option value="WIP">Work In Progress</option>
        </select>
        <button onClick={() => { if (summary.trim()) setSubmitted(true); }} style={{ flex: 1, padding: "8px 16px", background: "#3b82f6", color: "white", border: "none", borderRadius: 8, fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
          Save Entry (Demo)
        </button>
      </div>
    </div>
  );
}

/* ── Tips for specific steps ── */
function ChatTip() {
  return (
    <div style={{ background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: 14, padding: 16, marginTop: 16 }}>
      <div style={{ fontSize: 11, color: "#0284c7", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>💡 Chat Quick Tips</div>
      <ul style={{ margin: 0, paddingLeft: 16, fontSize: 13, color: "#334155", lineHeight: 2 }}>
        <li><b>@mention</b> — type @ followed by a name to tag someone</li>
        <li><b>File sharing</b> — click the 📎 icon to upload images or documents</li>
        <li><b>Audio call</b> — click the 📞 icon to start a peer-to-peer call</li>
        <li><b>Group meeting</b> — click the 👥 icon for a team-wide voice meeting</li>
      </ul>
    </div>
  );
}

function TaskTip() {
  return (
    <div style={{ background: "#fefce8", border: "1px solid #fde68a", borderRadius: 14, padding: 16, marginTop: 16 }}>
      <div style={{ fontSize: 11, color: "#b45309", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>📌 Task Board Tips</div>
      <ul style={{ margin: 0, paddingLeft: 16, fontSize: 13, color: "#334155", lineHeight: 2 }}>
        <li><b>Drag & Drop</b> — move task cards between columns to update status</li>
        <li><b>⋮ Menu</b> — click the three dots to edit, reassign, or add milestones</li>
        <li><b>Milestones</b> — break tasks into sub-tasks with checkboxes</li>
        <li><b>Comments</b> — add comments to discuss tasks with your team</li>
        <li><b>Filters</b> — use column filters to see tasks by project or deadline</li>
      </ul>
    </div>
  );
}

/* ── Main Tour Component ── */
interface ProductTourProps {
  forceStart?: boolean;
  onClose?: () => void;
}

export default function ProductTour({ forceStart, onClose }: ProductTourProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(-1);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (forceStart) {
      setCurrentStepIndex(0);
      setIsVisible(true);
      return;
    }
    const hasSeenTour = localStorage.getItem("projex_tour_v2_completed");
    if (!hasSeenTour) {
      const timer = setTimeout(() => {
        setCurrentStepIndex(0);
        setIsVisible(true);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [forceStart]);

  const updateTargetRect = useCallback(() => {
    const step = TOUR_STEPS[currentStepIndex];
    if (step?.targetId) {
      const el = document.getElementById(step.targetId);
      if (el) {
        setTargetRect(el.getBoundingClientRect());
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      } else {
        setTargetRect(null);
      }
    } else {
      setTargetRect(null);
    }
  }, [currentStepIndex]);

  useEffect(() => {
    if (currentStepIndex >= 0) {
      updateTargetRect();
      window.addEventListener("resize", updateTargetRect);
      window.addEventListener("scroll", updateTargetRect);
      return () => {
        window.removeEventListener("resize", updateTargetRect);
        window.removeEventListener("scroll", updateTargetRect);
      };
    }
  }, [currentStepIndex, updateTargetRect]);

  const handleNext = () => {
    if (currentStepIndex < TOUR_STEPS.length - 1) {
      setCurrentStepIndex(currentStepIndex + 1);
    } else {
      handleFinish();
    }
  };

  const handleBack = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
    }
  };

  const handleSkip = () => {
    handleFinish();
  };

  const handleFinish = () => {
    setIsVisible(false);
    localStorage.setItem("projex_tour_v2_completed", "true");
    setCurrentStepIndex(-1);
    onClose?.();
  };

  if (!isVisible || currentStepIndex === -1) return null;

  const currentStep = TOUR_STEPS[currentStepIndex];
  const isCenter = !currentStep.targetId;
  const progress = ((currentStepIndex + 1) / TOUR_STEPS.length) * 100;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 99999, pointerEvents: "none" }}>
      {/* Dim Overlay with Spotlight */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(0,0,0,0.65)",
          clipPath: targetRect
            ? `polygon(0% 0%, 0% 100%, ${targetRect.left - 6}px 100%, ${targetRect.left - 6}px ${targetRect.top - 6}px, ${targetRect.right + 6}px ${targetRect.top - 6}px, ${targetRect.right + 6}px ${targetRect.bottom + 6}px, ${targetRect.left - 6}px ${targetRect.bottom + 6}px, ${targetRect.left - 6}px 100%, 100% 100%, 100% 0%)`
            : "none",
          pointerEvents: "auto"
        }}
        onClick={handleSkip}
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={currentStepIndex}
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ duration: 0.25 }}
          style={{
            position: "absolute",
            pointerEvents: "auto",
            ...(targetRect ? getTooltipPosition(targetRect, currentStep.position) : {
              top: "50%", left: "50%", transform: "translate(-50%, -50%)"
            }),
            width: currentStep.interactive ? 440 : 380,
            maxHeight: "85vh",
            overflowY: "auto",
            background: "white",
            borderRadius: 24,
            padding: 28,
            boxShadow: "0 25px 60px -12px rgba(0,0,0,0.3), 0 0 0 1px rgba(0,0,0,0.05)",
            zIndex: 100000
          }}
        >
          {/* Progress Bar */}
          <div style={{ height: 4, background: "#e2e8f0", borderRadius: 4, marginBottom: 20, overflow: "hidden" }}>
            <motion.div
              animate={{ width: `${progress}%` }}
              style={{ height: "100%", background: "linear-gradient(90deg, #3b82f6, #8b5cf6)", borderRadius: 4 }}
            />
          </div>

          {/* Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {currentStep.icon && (
                <div style={{ padding: 8, background: "#eff6ff", borderRadius: 12, color: "#3b82f6", display: "flex" }}>
                  {currentStep.icon}
                </div>
              )}
              <div style={{ fontSize: 12, fontWeight: 800, color: "#3b82f6", background: "#eff6ff", padding: "4px 12px", borderRadius: 20 }}>
                {currentStepIndex + 1} / {TOUR_STEPS.length}
              </div>
            </div>
            <button onClick={handleSkip} style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8", padding: 4 }}>
              <X size={18} />
            </button>
          </div>

          {/* Content */}
          <h3 style={{ fontSize: 20, fontWeight: 800, color: "#0f172a", marginBottom: 12 }}>{currentStep.title}</h3>
          <p style={{ fontSize: 14, color: "#475569", lineHeight: 1.7, marginBottom: 8, whiteSpace: "pre-line" }}>{currentStep.text}</p>

          {/* Interactive elements */}
          {currentStep.interactive === "tracker-demo" && <TrackerDemo />}
          {currentStep.interactive === "chat-tip" && <ChatTip />}
          {currentStep.interactive === "task-tip" && <TaskTip />}

          {/* Navigation */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 24, paddingTop: 16, borderTop: "1px solid #f1f5f9" }}>
            <button
              onClick={handleSkip}
              style={{ background: "none", border: "none", color: "#94a3b8", fontSize: 13, fontWeight: 600, cursor: "pointer" }}
            >
              Skip Tour
            </button>

            <div style={{ display: "flex", gap: 10 }}>
              {currentStepIndex > 0 && (
                <button
                  onClick={handleBack}
                  style={{
                    padding: "10px 16px", borderRadius: 12, background: "#f1f5f9",
                    color: "#475569", border: "none", fontWeight: 700, fontSize: 13,
                    cursor: "pointer", display: "flex", alignItems: "center", gap: 6
                  }}
                >
                  <ChevronLeft size={16} /> Back
                </button>
              )}
              <button
                onClick={handleNext}
                style={{
                  padding: "10px 24px", borderRadius: 12, background: "linear-gradient(135deg, #3b82f6, #8b5cf6)",
                  color: "white", border: "none", fontWeight: 700, fontSize: 13,
                  cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
                  boxShadow: "0 10px 15px -3px rgba(59, 130, 246, 0.4)"
                }}
              >
                {currentStepIndex === TOUR_STEPS.length - 1 ? "Finish" : "Next"} <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function getTooltipPosition(rect: DOMRect, position?: string): React.CSSProperties {
  const gap = 20;
  switch (position) {
    case "bottom":
      return { top: Math.min(rect.bottom + gap, window.innerHeight - 500), left: Math.max(10, Math.min(rect.left + (rect.width / 2) - 190, window.innerWidth - 400)) };
    case "top":
      return { top: Math.max(10, rect.top - 400 - gap), left: Math.max(10, Math.min(rect.left + (rect.width / 2) - 190, window.innerWidth - 400)) };
    case "left":
      return { top: Math.max(10, rect.top + (rect.height / 2) - 150), left: Math.max(10, rect.left - 400 - gap) };
    case "right":
      return { top: Math.max(10, rect.top + (rect.height / 2) - 150), left: Math.min(rect.right + gap, window.innerWidth - 420) };
    default:
      return { top: "50%", left: "50%", transform: "translate(-50%, -50%)" };
  }
}
