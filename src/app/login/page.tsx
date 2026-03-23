"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowLeft, Shield, User, Eye, EyeOff, KeyRound, CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import InstallPwaPrompt from "@/components/InstallPwaPrompt";
import Image from "next/image";

const DEPARTMENTS = ["IT", "Mechanical Design", "R&D", "Electrical Design", "HR Admin", "Purchase", "Sales", "Controls", "Mechanical Workshop", "Electrical Workshop", "Walter", "Installation & Commissioning", "Finance", "Projects"];

type Screen = "login" | "forgotStep1" | "forgotStep2" | "forgotDone";

export default function LoginPage() {
  const [mode, setMode] = useState<"employee" | "hod">("employee");
  const [screen, setScreen] = useState<Screen>("login");

  // --- Login state ---
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [department, setDepartment] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  // --- Forgot password state ---
  const [fpEmpId, setFpEmpId] = useState("");
  const [fpOtp, setFpOtp] = useState("");
  const [fpNewPw, setFpNewPw] = useState("");
  const [fpConfirmPw, setFpConfirmPw] = useState("");
  const [fpShowPw, setFpShowPw] = useState(false);
  const [fpMsg, setFpMsg] = useState("");
  const [fpError, setFpError] = useState("");
  const [fpLoading, setFpLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    try {
      const res = await signIn("credentials", { redirect: false, employeeId, password });
      if (res?.error) {
        setError(res.error === "CredentialsSignin" ? "Invalid Employee ID or password." : res.error);
      } else {
        router.push("/dashboard?filter=my-tasks");
        router.refresh();
      }
    } catch { setError("An unexpected error occurred."); }
    finally { setIsLoading(false); }
  };

  // Step 1: Request OTP
  const handleForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fpEmpId.trim()) { setFpError("Please enter your Employee ID"); return; }
    setFpLoading(true); setFpError(""); setFpMsg("");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId: fpEmpId.trim() }),
      });
      const data = await res.json();
      if (!res.ok) { setFpError(data || "Something went wrong"); }
      else { setFpMsg(data.message); setScreen("forgotStep2"); }
    } catch { setFpError("Network error. Please try again."); }
    finally { setFpLoading(false); }
  };

  // Step 2: Verify OTP + set new password
  const handleForgotReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fpOtp.trim()) { setFpError("Enter the OTP from your Admin/HOD"); return; }
    if (fpNewPw.length < 6) { setFpError("Password must be at least 6 characters"); return; }
    if (fpNewPw !== fpConfirmPw) { setFpError("Passwords do not match"); return; }
    setFpLoading(true); setFpError("");
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId: fpEmpId.trim(), otp: fpOtp.trim(), newPassword: fpNewPw }),
      });
      if (!res.ok) { setFpError(await res.text()); }
      else { setScreen("forgotDone"); }
    } catch { setFpError("Network error. Please try again."); }
    finally { setFpLoading(false); }
  };

  const resetForgotFlow = () => {
    setScreen("login"); setFpEmpId(""); setFpOtp("");
    setFpNewPw(""); setFpConfirmPw(""); setFpMsg(""); setFpError("");
  };

  return (
    <div className="login-page">
      <div className="login-topbar">
        <Link href="/" className="login-logo-link">
          <ArrowLeft size={16} /> Back to Home
        </Link>
        <ThemeToggle />
      </div>

      <div className="login-layout">
        {/* Left brand panel */}
        <div className="login-brand-panel">
          <div className="login-brand-inner">
            <img src="/projexxx-vertical.jpeg" alt="Projex" style={{ height: 64, width: "auto", borderRadius: 12, marginBottom: 8 }} />
            <h1>Welcome back</h1>
            <p>Sign in to access your projects, track daily activities, and collaborate with your team.</p>
            <div className="login-brand-stats">
              <div className="login-stat"><span className="login-stat-num">12</span><span className="login-stat-label">Departments</span></div>
              <div className="login-stat"><span className="login-stat-num">9</span><span className="login-stat-label">Active Projects</span></div>
              <div className="login-stat"><span className="login-stat-num">24/7</span><span className="login-stat-label">System Access</span></div>
            </div>
          </div>
        </div>

        {/* Right panel */}
        <div className="login-form-panel">
          <div className="login-card animate-fade-in">

            {/* ── LOGIN SCREEN ─────────────────────────────── */}
            {screen === "login" && (
              <>
                <div className="login-card-logo">
                  <Link href="/" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", color: "inherit", fontWeight: 800, fontSize: 24 }}>
                    <Image src="/projexxx-vertical.jpeg" alt="Projex" width={40} height={40} style={{ borderRadius: 6, objectFit: "contain" }} />
                    <span>PROJEX</span>
                  </Link>
                </div>

                <div className="login-mode-toggle">
                  <button className={`login-mode-btn ${mode === "employee" ? "active" : ""}`} onClick={() => { setMode("employee"); setError(""); }}>
                    <User size={15} /> Employee Sign In
                  </button>
                  <button className={`login-mode-btn ${mode === "hod" ? "active" : ""}`} onClick={() => { setMode("hod"); setError(""); }}>
                    <Shield size={15} /> HOD Sign In
                  </button>
                </div>

                <h2 className="login-title">{mode === "hod" ? "HOD Sign In" : "Sign in to your account"}</h2>
                <p className="login-subtitle">{mode === "hod" ? "Access your department dashboard and team overview" : "Enter your employee credentials"}</p>

                <form onSubmit={handleLogin} className="login-form-fields">
                  {error && <div className="login-error">{error}</div>}

                  {mode === "hod" && (
                    <div className="login-field">
                      <label>Department</label>
                      <select value={department} onChange={e => setDepartment(e.target.value)} required>
                        <option value="">Select your department</option>
                        {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                  )}

                  <div className="login-field">
                    <label>Employee ID</label>
                    <input type="text" placeholder="e.g. E562" value={employeeId} onChange={e => setEmployeeId(e.target.value)} required style={{ textTransform: "uppercase" }} />
                  </div>

                  <div className="login-field">
                    <label>Password</label>
                    <div style={{ position: "relative" }}>
                      <input type={showPw ? "text" : "password"} placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required style={{ width: "100%", paddingRight: 40 }} />
                      <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--muted)", padding: 0 }}>
                        {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className="login-options">
                    <label className="login-remember"><input type="checkbox" /> Remember for 30 days</label>
                    <button type="button" className="login-forgot" onClick={() => { setScreen("forgotStep1"); setFpError(""); setFpMsg(""); }}>
                      Forgot password?
                    </button>
                  </div>

                  <button type="submit" className="btn btn-primary login-submit-btn" disabled={isLoading}>
                    {isLoading ? <><Loader2 size={15} /> Signing in...</> : <>Sign in <ArrowRight size={16} /></>}
                  </button>
                  <InstallPwaPrompt />
                </form>

                <div className="login-footer-links">
                  <p>Don&apos;t have an account? <Link href="/signup">Sign Up</Link></p>
                </div>
              </>
            )}

            {/* ── FORGOT STEP 1: Enter Employee ID ─────────── */}
            {screen === "forgotStep1" && (
              <>
                <div style={{ textAlign: "center", marginBottom: 24 }}>
                  <div style={{ width: 56, height: 56, borderRadius: "50%", background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", color: "var(--primary)" }}>
                    <KeyRound size={26} />
                  </div>
                  <h2 className="login-title" style={{ marginBottom: 6 }}>Forgot Password?</h2>
                  <p className="login-subtitle">Enter your Employee ID. An OTP will be sent to your Admin and HOD.</p>
                </div>

                <form onSubmit={handleForgotRequest} className="login-form-fields">
                  {fpError && <div className="login-error">{fpError}</div>}
                  {fpMsg && <div style={{ padding: "10px 14px", background: "var(--success-light)", color: "var(--success-text)", borderRadius: 10, fontSize: 13, border: "1px solid rgba(25,201,123,0.2)" }}>{fpMsg}</div>}

                  <div className="login-field">
                    <label>Employee ID</label>
                    <input type="text" placeholder="e.g. E1001" value={fpEmpId} onChange={e => setFpEmpId(e.target.value)} autoFocus style={{ textTransform: "uppercase" }} />
                  </div>

                  <button type="submit" className="btn btn-primary login-submit-btn" disabled={fpLoading}>
                    {fpLoading ? <><Loader2 size={15} /> Sending OTP...</> : <>Send OTP Request <ArrowRight size={16} /></>}
                  </button>
                </form>

                <div style={{ textAlign: "center", marginTop: 20 }}>
                  <button onClick={resetForgotFlow} style={{ background: "none", border: "none", color: "var(--primary)", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>
                    ← Back to Sign In
                  </button>
                </div>
              </>
            )}

            {/* ── FORGOT STEP 2: Enter OTP + New Password ──── */}
            {screen === "forgotStep2" && (
              <>
                <div style={{ textAlign: "center", marginBottom: 24 }}>
                  <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#fef3c7", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", color: "#92400e" }}>
                    <KeyRound size={26} />
                  </div>
                  <h2 className="login-title" style={{ marginBottom: 6 }}>Enter OTP & New Password</h2>
                  <p className="login-subtitle">Ask your Admin or HOD for the OTP. It is valid for <strong>5 minutes</strong>.</p>
                </div>

                <form onSubmit={handleForgotReset} className="login-form-fields">
                  {fpError && <div className="login-error">{fpError}</div>}

                  <div className="login-field">
                    <label>OTP (from Admin / HOD)</label>
                    <input type="text" placeholder="6-digit OTP" value={fpOtp} onChange={e => setFpOtp(e.target.value)} maxLength={6} autoFocus style={{ letterSpacing: "0.3em", fontSize: 20, textAlign: "center", fontWeight: 700 }} />
                  </div>

                  <div className="login-field">
                    <label>New Password</label>
                    <div style={{ position: "relative" }}>
                      <input type={fpShowPw ? "text" : "password"} placeholder="At least 6 characters" value={fpNewPw} onChange={e => setFpNewPw(e.target.value)} style={{ width: "100%", paddingRight: 40 }} />
                      <button type="button" onClick={() => setFpShowPw(!fpShowPw)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--muted)", padding: 0 }}>
                        {fpShowPw ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className="login-field">
                    <label>Confirm New Password</label>
                    <input type="password" placeholder="Re-enter password" value={fpConfirmPw} onChange={e => setFpConfirmPw(e.target.value)} />
                  </div>

                  <button type="submit" className="btn btn-primary login-submit-btn" disabled={fpLoading}>
                    {fpLoading ? <><Loader2 size={15} /> Resetting...</> : <>Reset Password <ArrowRight size={16} /></>}
                  </button>
                </form>

                <div style={{ textAlign: "center", marginTop: 16, display: "flex", justifyContent: "center", gap: 20 }}>
                  <button onClick={() => setScreen("forgotStep1")} style={{ background: "none", border: "none", color: "var(--muted)", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
                    ← Resend OTP
                  </button>
                  <button onClick={resetForgotFlow} style={{ background: "none", border: "none", color: "var(--primary)", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
                    Back to Sign In
                  </button>
                </div>
              </>
            )}

            {/* ── FORGOT DONE ───────────────────────────────── */}
            {screen === "forgotDone" && (
              <div style={{ textAlign: "center", padding: "20px 0" }}>
                <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#f0fdf4", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px", color: "#16a34a" }}>
                  <CheckCircle2 size={32} />
                </div>
                <h2 className="login-title" style={{ marginBottom: 8 }}>Password Reset!</h2>
                <p className="login-subtitle">Your password has been updated. You can now sign in with your new credentials.</p>
                <button onClick={resetForgotFlow} className="btn btn-primary login-submit-btn" style={{ marginTop: 20 }}>
                  Back to Sign In <ArrowRight size={16} />
                </button>
              </div>
            )}

          </div>
        </div>
      </div>

      <style jsx>{`
        .login-page { min-height: 100vh; display: flex; flex-direction: column; background: var(--background); }
        .login-topbar { position: fixed; top: 0; left: 0; right: 0; z-index: 50; display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; }
        .login-logo-link { display: flex; align-items: center; gap: 8px; text-decoration: none; color: var(--muted); font-size: 14px; font-weight: 500; transition: color 0.2s; }
        .login-logo-link:hover { color: var(--foreground); }
        .login-layout { display: flex; flex: 1; min-height: 100vh; }
        .login-brand-panel {
          flex: 1; display: flex; align-items: center; justify-content: center;
          padding: 48px; position: relative; overflow: hidden;
          background: linear-gradient(135deg, #4f74fd 0%, #2948c4 60%, #1a2f8f 100%);
        }
        .login-brand-panel::before {
          content: ''; position: absolute; inset: 0;
          background: radial-gradient(circle at 30% 70%, rgba(255,255,255,0.06) 0%, transparent 50%),
                      radial-gradient(circle at 70% 30%, rgba(255,255,255,0.04) 0%, transparent 50%);
        }
        .login-brand-inner { position: relative; z-index: 1; color: #fff; max-width: 400px; }
        .login-brand-inner h1 { font-size: 34px; font-weight: 800; margin: 20px 0 12px; letter-spacing: -0.5px; }
        .login-brand-inner p { font-size: 15px; opacity: 0.85; line-height: 1.7; margin-bottom: 36px; }
        .login-brand-stats { display: flex; gap: 32px; }
        .login-stat { display: flex; flex-direction: column; gap: 4px; }
        .login-stat-num { font-size: 24px; font-weight: 800; }
        .login-stat-label { font-size: 12px; opacity: 0.7; text-transform: uppercase; letter-spacing: 0.5px; }
        .login-form-panel { flex: 1; display: flex; align-items: center; justify-content: center; padding: 48px; }
        .login-card { width: 100%; max-width: 440px; }
        .login-card-logo { text-align: center; margin-bottom: 28px; display: flex; justify-content: center; }
        .login-mode-toggle { display: flex; border: 1px solid var(--border); border-radius: var(--radius-md); overflow: hidden; margin-bottom: 24px; }
        .login-mode-btn { flex: 1; padding: 10px 16px; border: none; background: transparent; color: var(--muted); cursor: pointer; font-size: 13px; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 6px; transition: all 0.2s; font-family: inherit; }
        .login-mode-btn.active { background: var(--primary); color: #fff; }
        .login-mode-btn:not(.active):hover { background: var(--surface-hover); }
        .login-title { font-size: 22px; font-weight: 700; margin-bottom: 6px; }
        .login-subtitle { color: var(--muted); font-size: 14px; margin-bottom: 24px; }
        .login-form-fields { display: flex; flex-direction: column; gap: 16px; }
        .login-field { display: flex; flex-direction: column; gap: 6px; }
        .login-field label { font-size: 13px; font-weight: 600; color: var(--muted); }
        .login-field input, .login-field select {
          width: 100%; padding: 11px 14px; border-radius: var(--radius-md);
          border: 1px solid var(--border); background: var(--muted-bg);
          color: var(--foreground); font-size: 14px; font-family: inherit; outline: none;
          transition: border-color 0.2s, box-shadow 0.2s; box-sizing: border-box;
        }
        .login-field input:focus, .login-field select:focus { border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-light); }
        .login-options { display: flex; justify-content: space-between; align-items: center; }
        .login-remember { display: flex; align-items: center; gap: 8px; font-size: 13px; cursor: pointer; color: var(--foreground); }
        .login-remember input { width: 14px; height: 14px; accent-color: var(--primary); cursor: pointer; }
        .login-forgot { font-size: 13px; font-weight: 600; color: var(--primary); background: none; border: none; cursor: pointer; font-family: inherit; padding: 0; }
        .login-submit-btn { width: 100%; padding: 12px; font-size: 15px; justify-content: center; margin-top: 4px; display: flex; align-items: center; gap: 8px; }
        .login-error { padding: 10px 14px; background: var(--danger-light); color: var(--danger-text); border-radius: var(--radius-md); font-size: 13px; border: 1px solid rgba(255,91,91,0.2); }
        .login-footer-links { text-align: center; margin-top: 24px; font-size: 14px; color: var(--muted); }
        .login-footer-links a { color: var(--primary); font-weight: 600; }
        @media (max-width: 768px) { .login-layout { flex-direction: column; } .login-brand-panel { display: none; } }
      `}</style>
    </div>
  );
}
