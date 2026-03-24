"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CheckCircle, User, IdCard, Lock, Building2, Cake, Mail } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

const DEPARTMENTS = [
  "After Sales Service", "Business Development", "Controls", "Controls - I & C", 
  "Cost Analyst & Controller", "Design - Controls", "Design - Electrical", 
  "Design - Mechanical", "Electrical Panel Wiring", "Finance", "HR & ADMIN", 
  "I & C - Electrical", "I & C - Mechanical", "IT", "IT - Software", 
  "Manufacturing", "Production Planning", "PROJECTS", "Purchase", 
  "Quality Control", "R & D - Controls", "R & D - Design - Mechanical", 
  "Stores", "Vendor Development", "Walter - Sales & Projects"
];


export default function SignupPage() {
  const [name, setName] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [email, setEmail] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");
  const [phone, setPhone] = useState("+91 ");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [department, setDepartment] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const handleNameChange = async (val: string) => {
    setName(val);
    if (val.length >= 2) {
      try {
        const res = await fetch(`/api/users/search-employees?q=${encodeURIComponent(val)}`);
        if (res.ok) {
          const data = await res.json();
          setSuggestions(data);
          setShowSuggestions(data.length > 0);
        }
      } catch (e) {}
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const selectEmployee = (emp: any) => {
    setName(emp.name);
    setEmployeeId(emp.employeeId);
    setDepartment(emp.department);
    setSuggestions([]);
    setShowSuggestions(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name || !employeeId || !companyEmail || !phone || !password || !department) {
      setError("Name, ID, Company Email, Phone, Password, and Department are required");
      return;
    }
    if (password !== confirmPassword) { setError("Passwords do not match"); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters"); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, employeeId: employeeId.toUpperCase(), email, companyEmail, phone, password, department, dateOfBirth }),
      });
      if (!res.ok) { setError(await res.text()); return; }
      setSuccess(true);
    } catch { setError("Network error."); } finally { setLoading(false); }
  };

  if (success) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'var(--background)', padding: 24 }}>
        <div className="signup-card animate-fade-in" style={{ 
          textAlign: 'center', maxWidth: 480, background: 'var(--surface)', 
          padding: 48, borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.1)'
        }}>
          <div style={{ 
            width: 80, height: 80, background: 'var(--success-light)', 
            borderRadius: '50%', display: 'flex', alignItems: 'center', 
            justifyContent: 'center', margin: '0 auto 24px', color: 'var(--success)'
          }}>
            <CheckCircle size={40} />
          </div>
          <h2 style={{ fontSize: 26, fontWeight: 800, marginBottom: 12 }}>Registration Submitted!</h2>
          <p style={{ color: 'var(--muted)', fontSize: 15, lineHeight: 1.6, marginBottom: 32 }}>
            Thank you for registering. Your request has been sent to the <strong>Admin</strong> and <strong>IT HOD</strong> for review. You will be able to log in once your account is approved.
          </p>
          
          <div style={{ 
            background: 'var(--muted-bg)', borderRadius: 'var(--radius-md)', 
            padding: 20, marginBottom: 32, textAlign: 'left', border: '1px solid var(--border)' 
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ color: 'var(--muted)', fontSize: 13 }}>Name</span>
              <span style={{ fontWeight: 600, fontSize: 14 }}>{name}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ color: 'var(--muted)', fontSize: 13 }}>Employee ID</span>
              <span style={{ fontWeight: 600, fontSize: 14, textTransform: 'uppercase' }}>{employeeId}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ color: 'var(--muted)', fontSize: 13 }}>Department</span>
              <span style={{ fontWeight: 600, fontSize: 14 }}>{department}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--muted)', fontSize: 13 }}>Date of Birth</span>
              <span style={{ fontWeight: 600, fontSize: 14 }}>{dateOfBirth || "—"}</span>
            </div>
          </div>
          
          <Link href="/login" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px 24px' }}>
            Back to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="signup-page">
      {/* Floating controls */}
      <div className="signup-topbar">
        <Link href="/" className="signup-logo-link">
          <Image src="/projexxx-horizontal.jpeg" alt="Projex" width={100} height={30} style={{ borderRadius: 6, objectFit: 'contain' }} />
        </Link>
        <ThemeToggle />
      </div>

      <div className="signup-layout">
        {/* Left branding panel */}
        <div className="signup-brand-panel">
          <div className="signup-brand-inner">
            <Image src="/projexxx-horizontal.jpeg" alt="Projex" width={150} height={45} style={{ borderRadius: 12, objectFit: 'contain', background: 'white', padding: '4px' }} />
            <h1>Join PROJEX</h1>
            <p>Enterprise project management platform. Request access to collaborate with your team.</p>
            <div className="signup-brand-features">
              <div className="signup-feature"><CheckCircle size={18} /> <span>Team-based project tracking</span></div>
              <div className="signup-feature"><CheckCircle size={18} /> <span>Real-time collaboration</span></div>
              <div className="signup-feature"><CheckCircle size={18} /> <span>Daily activity tracker</span></div>
              <div className="signup-feature"><CheckCircle size={18} /> <span>Department dashboards</span></div>
            </div>
          </div>
        </div>

        {/* Right form */}
        <div className="signup-form-panel">
          <div className="signup-card animate-fade-in">
            <h2 className="signup-title">Create your account</h2>
            <p className="signup-muted">Enter your details to request access</p>

            <form onSubmit={handleSubmit} className="signup-form">
              {error && <div className="signup-error">{error}</div>}

              <div className="signup-field" style={{ position: 'relative' }}>
                <label><User size={14} /> Full Name</label>
                <input 
                  type="text" 
                  placeholder="Start typing your name..." 
                  value={name} 
                  onChange={(e) => handleNameChange(e.target.value)} 
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  autoComplete="off"
                  required 
                />
                {showSuggestions && (
                  <div className="suggestions-dropdown">
                    {suggestions.map((s) => (
                      <div key={s.id} className="suggestion-item" onClick={() => selectEmployee(s)}>
                        <div style={{ fontWeight: 700 }}>{s.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--muted)' }}>{s.employeeId} • {s.department}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="signup-row">
                <div className="signup-field">
                  <label><IdCard size={14} /> Employee ID</label>
                  <input type="text" placeholder="E562" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} style={{ textTransform: 'uppercase' }} required />
                </div>
                <div className="signup-field">
                  <label><Building2 size={14} /> Department</label>
                  <select value={department} onChange={(e) => setDepartment(e.target.value)} required>
                    <option value="">Select Department</option>
                    {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>

              <div className="signup-field">
                <label><Mail size={14} /> Company Email (Compulsory)</label>
                <input type="email" placeholder="name@ats-group.com" value={companyEmail} onChange={(e) => setCompanyEmail(e.target.value)} required />
              </div>

              <div className="signup-row">
                <div className="signup-field">
                  <label><Mail size={14} /> Personal Email (Optional)</label>
                  <input type="email" placeholder="koustubh@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="signup-field">
                  <label><Building2 size={14} /> Phone (Compulsory)</label>
                  <input 
                    type="text" 
                    placeholder="10 digit number" 
                    value={phone} 
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val.startsWith("+91 ")) setPhone("+91 " + val.trim().replace("+91", ""));
                      else if (val.length <= 14) setPhone(val);
                    }} 
                    required 
                  />
                </div>
              </div>

              <div className="signup-field">
                <label><Cake size={14} /> Date of Birth</label>
                <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} required />
              </div>

              <div className="signup-row">
                <div className="signup-field">
                  <label><Lock size={14} /> Password</label>
                  <input type="password" placeholder="Min 6 chars" value={password} onChange={(e) => setPassword(e.target.value)} required />
                </div>
                <div className="signup-field">
                  <label><Lock size={14} /> Confirm</label>
                  <input type="password" placeholder="Re-enter" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
                </div>
              </div>

              <button type="submit" className="btn btn-primary signup-btn" disabled={loading}>
                {loading ? "Submitting..." : <>Request Access <ArrowRight size={16} /></>}
              </button>
            </form>


            <p className="signup-footer-text">
              Already have an account? <Link href="/login">Sign In</Link>
            </p>
          </div>
        </div>
      </div>

      <style jsx>{`
        .signup-page {
          min-height: 100vh;
          background: var(--background);
          display: flex;
          flex-direction: column;
        }
        .signup-topbar {
          position: fixed; top: 0; left: 0; right: 0; z-index: 50;
          display: flex; justify-content: space-between; align-items: center;
          padding: 16px 24px;
          background: transparent;
        }
        .signup-logo-link {
          display: flex; align-items: center; gap: 10px;
          text-decoration: none; color: var(--foreground);
          font-weight: 800; font-size: 18;
        }
        .signup-layout {
          display: flex; flex: 1; min-height: 100vh;
        }
        .signup-brand-panel {
          flex: 1;
          background: linear-gradient(135deg, #4f74fd 0%, #2948c4 60%, #1a2f8f 100%);
          display: flex; align-items: center; justify-content: center;
          padding: 48px;
          position: relative;
          overflow: hidden;
        }
        .signup-brand-panel::before {
          content: '';
          position: absolute; inset: 0;
          background: radial-gradient(circle at 20% 80%, rgba(255,255,255,0.08) 0%, transparent 50%),
                      radial-gradient(circle at 80% 20%, rgba(255,255,255,0.05) 0%, transparent 50%);
        }
        .signup-brand-inner {
          position: relative; z-index: 1;
          color: #fff; max-width: 420px;
        }
        .signup-brand-inner h1 {
          font-size: 36px; font-weight: 800; margin: 24px 0 12px;
          letter-spacing: -0.5px;
        }
        .signup-brand-inner p {
          font-size: 15px; opacity: 0.85; line-height: 1.7;
          margin-bottom: 32px;
        }
        .signup-brand-features {
          display: flex; flex-direction: column; gap: 14px;
        }
        .signup-feature {
          display: flex; align-items: center; gap: 12px;
          font-size: 14px; opacity: 0.9;
        }
        .signup-form-panel {
          flex: 1;
          display: flex; align-items: center; justify-content: center;
          padding: 48px;
        }
        .signup-card {
          width: 100%; max-width: 460px;
        }
        .signup-title {
          font-size: 26px; font-weight: 700; margin-bottom: 8px;
        }
        .signup-muted {
          color: var(--muted); font-size: 14px; margin-bottom: 28px;
        }
        .signup-form {
          display: flex; flex-direction: column; gap: 18px;
        }
        .signup-field {
          display: flex; flex-direction: column; gap: 6px; flex: 1;
        }
        .signup-field label {
          font-size: 13px; font-weight: 600; color: var(--muted);
          display: flex; align-items: center; gap: 6px;
        }
        .signup-field input,
        .signup-field select {
          width: 100%; padding: 11px 14px;
          border-radius: var(--radius-md);
          border: 1px solid var(--border);
          background: var(--muted-bg);
          color: var(--foreground);
          font-size: 14px; font-family: inherit;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .signup-field input:focus,
        .signup-field select:focus {
          border-color: var(--primary);
          box-shadow: 0 0 0 3px var(--primary-light);
        }
        .signup-row {
          display: flex; gap: 14px;
        }
        .signup-btn {
          width: 100%; padding: 12px; font-size: 15px;
          margin-top: 4px; justify-content: center;
          text-decoration: none;
        }
        .signup-footer-text {
          text-align: center; font-size: 14px; color: var(--muted);
          margin-top: 24px;
        }
        .signup-footer-text a { color: var(--primary); font-weight: 600; }
        .signup-error {
          padding: 10px 14px; background: var(--danger-light);
          color: var(--danger-text); border-radius: var(--radius-md);
          font-size: 13px;
        }
        .suggestions-dropdown {
          position: absolute; top: 100%; left: 0; right: 0; z-index: 100;
          background: var(--surface); border: 1px solid var(--border);
          border-radius: var(--radius-md); margin-top: 4px;
          box-shadow: var(--shadow-lg); overflow: hidden;
        }
        .suggestion-item {
          padding: 10px 16px; cursor: pointer; border-bottom: 1px solid var(--border);
          transition: background 0.2s;
        }
        .suggestion-item:last-child { border-bottom: none; }
        .suggestion-item:hover { background: var(--muted-bg); }
        .signup-success-icon {
          color: var(--success); margin-bottom: 20px;
        }
        .signup-summary {
          background: var(--muted-bg); border-radius: var(--radius-md);
          padding: 16px 20px; margin-bottom: 24px;
          display: flex; flex-direction: column; gap: 10px;
          text-align: left; font-size: 14px;
        }
        .signup-summary div {
          display: flex; justify-content: space-between;
        }
        .signup-summary span { color: var(--muted); }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: fadeIn 0.4s ease-out; }
        @media (max-width: 768px) {
          .signup-layout { flex-direction: column; }
          .signup-brand-panel { display: none; }
        }
      `}</style>
    </div>
  );
}
