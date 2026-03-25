"use client";

import { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Icons using SVGs from the user's code to be "exact"
const SvgIcons = {
  Back: () => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>
  ),
  Search: () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
  ),
  User: () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>
  ),
  Calendar: () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
  ),
  Mail: () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
  ),
  Phone: () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2A19.8 19.8 0 0 1 3.08 5.18 2 2 0 0 1 5.09 3h3a2 2 0 0 1 2 1.72 12.5 12.5 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11l-1.27 1.27a16 16 0 0 0 6.29 6.29l1.27-1.27a2 2 0 0 1 2.11-.45 12.5 12.5 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
  ),
  MapPin: () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
  ),
  ArrowUp: () => (
    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="18 15 12 9 6 15"/></svg>
  ),
  Clock: () => (
    <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="var(--brand)" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
  ),
  Briefcase: () => (
    <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="var(--brand)" strokeWidth="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-4 0v2M8 7V5a2 2 0 0 0-4 0v2"/></svg>
  )
};

// ═══════════════════════════════════════════════════
// MOCK DATA
// ═══════════════════════════════════════════════════

const MOCK_EMPLOYEES = [
  { id: "1", employeeId: "E-562", name: "Koustubh Deodhar", role: "Software Engineer", department: "IT", status: "active", initials: "KD" },
  { id: "2", employeeId: "E-563", name: "Ajinkya Rathod", role: "HOD IT", department: "IT", status: "active", initials: "AR" },
  { id: "3", employeeId: "E-548", name: "Snehal Patil", role: "UI Engineer", department: "R&D", status: "idle", initials: "SP" }
];

// ═══════════════════════════════════════════════════
// STRICT DETAIL VIEW COMPONENT
// ═══════════════════════════════════════════════════

const EmployeeDetailOverlay = ({ employee, onBack }: { employee: any, onBack: () => void }) => {
    const barsRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // Animate rings
        const C = 2 * Math.PI * 26;
        const rings = [
            { id: 'r0', v: 14, m: 20 },
            { id: 'r1', v: 10, m: 15 },
            { id: 'r2', v: 8, m: 24 },
            { id: 'r3', v: 3, m: 4 }
        ];

        rings.forEach(({ id, v, m }, i) => {
            const el = document.getElementById(id);
            if (!el) return;
            setTimeout(() => {
                el.style.transition = `stroke-dashoffset 1.2s ${i * .12 + .3}s cubic-bezier(.22,1,.36,1)`;
                el.style.strokeDashoffset = (C * (1 - v / m)).toString();
            }, 100);
        });

        // Bar chart
        const barData = [
            { d: 'M', h: 8, dark: true },
            { d: 'T', h: 7.3, dark: false },
            { d: 'W', h: 4, dark: false },
            { d: 'T', h: 8, dark: true },
            { d: 'F', h: 9, dark: false },
            { d: 'S', h: 0, dark: false },
            { d: 'S', h: 0, dark: false }
        ];
        const maxH = Math.max(...barData.map(b => b.h), 1);
        const wrap = barsRef.current;
        if (wrap) {
            wrap.innerHTML = '';
            barData.forEach(({ d, h, dark }, i) => {
                const px = Math.max(Math.round((h / maxH) * 62), 4);
                const col = document.createElement('div');
                col.className = 'bar-col';
                col.innerHTML = `
                  <div class="bar-inner" style="height:${px}px;background:${dark ? 'linear-gradient(180deg,#34d399,#059669)' : 'linear-gradient(180deg,#a7f3d0,#6ee7b7)'};animation-delay:${i * .08 + .5}s"></div>
                  <span class="bar-lbl">${d}</span>`;
                wrap.appendChild(col);
            });
        }
    }, [employee]);

    return (
        <div className="strict-view-root">
            <style dangerouslySetInnerHTML={{ __html: `
                @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,700;1,9..144,400&display=swap');

                .strict-view-root {
                    --brand:      #10b981;
                    --brand-2:    #059669;
                    --brand-dim:  rgba(16,185,129,.10);
                    --brand-glow: rgba(16,185,129,.32);
                    --surface:    #ffffff;
                    --bg:         #f3faf7;
                    --text:       #0f172a;
                    --text-2:     #64748b;
                    --text-3:     #94a3b8;
                    --border:     #e2e8f0;
                    --radius:     14px;
                    --radius-sm:  9px;
                    --shadow:     0 1px 3px rgba(0,0,0,.06), 0 4px 16px rgba(0,0,0,.04);
                    --shadow-glow:0 0 0 2px var(--brand), 0 8px 32px var(--brand-glow);
                    
                    font-family: 'Plus Jakarta Sans', sans-serif;
                    background: var(--bg);
                    color: var(--text);
                    position: fixed;
                    inset: 0;
                    z-index: 1000;
                    overflow-x: hidden;
                    overflow-y: auto;
                    display: flex;
                    flex-direction: column;
                }

                .strict-view-root * { box-sizing: border-box; margin: 0; padding: 0; }

                /* CONTAINER FOR BIG SCREENS */
                .page-container {
                    width: 100%;
                    max-width: 1440px;
                    margin: 0 auto;
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                }

                .topbar {
                    background: var(--surface); border-bottom: 1px solid var(--border);
                    display: flex; align-items: center; gap: 14px; padding: 14px 28px;
                    position: sticky; top: 0; z-index: 10;
                    animation: dropIn .45s .1s cubic-bezier(.22,1,.36,1) both;
                }
                @keyframes dropIn { from { transform: translateY(-100%); opacity: 0; } }

                .topbar-content { width: 100%; max-width: 1440px; margin: 0 auto; display: flex; align-items: center; gap: 14px; }

                .topbar-back { display: flex; align-items: center; gap: 6px; font-size: 15px; font-weight: 700; cursor: pointer; }
                .breadcrumb { font-size: 11px; color: var(--text-3); display: flex; align-items: center; gap: 4px; margin-top: 2px; padding-left: 24px; }
                .breadcrumb b { color: var(--brand); }

                .search-bar {
                    margin-left: auto; display: flex; align-items: center; gap: 8px;
                    background: var(--bg); border: 1px solid var(--border);
                    border-radius: 99px; padding: 7px 16px;
                    font-size: 12px; color: var(--text-3); cursor: text;
                    transition: all .2s;
                }
                .search-bar:hover { border-color: var(--brand); box-shadow: 0 0 0 3px var(--brand-dim); }

                .topbar-actions { display: flex; align-items: center; gap: 10px; }
                .icon-btn {
                    width: 36px; height: 36px; border-radius: 50%;
                    background: var(--bg); border: 1px solid var(--border);
                    display: flex; align-items: center; justify-content: center;
                    cursor: pointer; color: var(--text-2); transition: all .2s;
                }
                .icon-btn:hover { border-color: var(--brand); box-shadow: 0 0 0 3px var(--brand-dim); }

                .user-chip {
                    display: flex; align-items: center; gap: 10px;
                    background: var(--bg); border: 1px solid var(--border);
                    border-radius: 99px; padding: 5px 14px 5px 5px; cursor: pointer;
                }
                .user-avatar {
                    width: 28px; height: 28px; border-radius: 50%;
                    background: linear-gradient(135deg, var(--brand), var(--brand-2));
                    color: #fff; font-size: 11px; font-weight: 800;
                    display: flex; align-items: center; justify-content: center;
                }
                .user-name { font-size: 12px; font-weight: 600; }
                .user-role { font-size: 10px; color: var(--text-3); }

                .body-grid {
                    display: grid;
                    grid-template-columns: 260px 1fr 280px;
                    gap: 20px; padding: 22px 28px;
                    align-items: start;
                }

                .card {
                    background: var(--surface); border: 1px solid var(--border);
                    border-radius: var(--radius); box-shadow: var(--shadow);
                    padding: 18px; position: relative; overflow: hidden;
                    transition: box-shadow .3s, transform .3s;
                    animation: riseUp .5s cubic-bezier(.22,1,.36,1) both;
                }
                .card::after {
                  content: ''; position: absolute; inset: 0; border-radius: var(--radius);
                  box-shadow: inset 0 0 0 1.5px transparent; transition: box-shadow .3s;
                  pointer-events: none;
                }
                .card:hover { transform: translateY(-2px); box-shadow: var(--shadow-glow); }
                .card:hover::after { box-shadow: inset 0 0 0 1.5px var(--brand); }
                @keyframes riseUp { from { transform: translateY(28px); opacity: 0; } }

                .card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
                .card-title { font-family: 'Fraunces', serif; font-size: 14px; font-weight: 700; }

                .left-col, .right-col, .mid-col { display: flex; flex-direction: column; gap: 18px; }

                .profile-card { text-align: center; padding-top: 8px; }
                .emp-avatar-wrap { position: relative; width: 84px; height: 84px; margin: 0 auto 14px; }
                .emp-avatar {
                    width: 84px; height: 84px; border-radius: 20px;
                    background: linear-gradient(135deg, #34d399 0%, #059669 100%);
                    display: flex; align-items: center; justify-content: center;
                    font-family: 'Fraunces', serif; font-size: 30px; font-weight: 700; color: #fff;
                    animation: avatarPulse 3s ease-in-out infinite;
                }
                @keyframes avatarPulse {
                  0%,100%{ box-shadow:0 0 0 4px #d1fae5,0 0 20px rgba(16,185,129,.3); }
                  50%    { box-shadow:0 0 0 8px #a7f3d0,0 0 40px rgba(16,185,129,.5); }
                }
                .online-dot {
                    position: absolute; bottom: 4px; right: 4px;
                    width: 14px; height: 14px; border-radius: 50%;
                    background: var(--brand); border: 2px solid #fff;
                    animation: blink 2.5s ease-in-out infinite;
                }
                @keyframes blink { 0%,100%{opacity:1;} 50%{opacity:.3;} }

                .emp-name { font-family:'Fraunces',serif; font-size:18px; font-weight:700; }
                .emp-role { font-size:12px; color:var(--text-3); margin-top:3px; }
                .badge-row { display:flex; align-items:center; justify-content:center; gap:7px; margin:12px 0; }
                .badge { border-radius:99px; padding:4px 11px; font-size:11px; font-weight:600; background:var(--bg); border:1px solid var(--border); color:var(--text-2); }
                .badge.active-badge { background:#ecfdf5; border-color:#6ee7b7; color:#059669; }
                .info-row { display:flex; justify-content:space-between; align-items:center; padding:9px 0; border-bottom:1px solid var(--border); font-size:12px; }
                .info-label { color:var(--text-3); }
                .info-val { font-weight:600; }

                .pi-item { display:flex; align-items:flex-start; gap:10px; padding:9px 0; border-bottom:1px solid var(--border); }
                .pi-icon { width:30px; height:30px; border-radius:8px; background:var(--bg); border:1px solid var(--border); display:flex; align-items:center; justify-content:center; flex-shrink:0; color:var(--brand); }
                .pi-label { font-size:10px; color:var(--text-3); }
                .pi-val { font-size:12px; font-weight:500; margin-top:1px; }

                .leave-row { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; }
                .leave-card {
                    background:var(--surface); border:1px solid var(--border); border-radius:var(--radius-sm); padding:14px 10px; text-align:center; transition:all .3s; animation:riseUp .5s cubic-bezier(.22,1,.36,1) both;
                }
                .leave-card:hover { transform:translateY(-3px); box-shadow:var(--shadow-glow); }
                .leave-type { font-size:9px; font-weight:700; color:var(--text-3); margin-bottom:10px; letter-spacing:.4px; text-transform:uppercase; }
                .ring-wrap { position:relative; width:62px; height:62px; margin:0 auto 8px; }
                .ring-wrap svg { transform:rotate(-90deg); overflow:visible; }
                .ring-track { fill:none; stroke:var(--border); stroke-width:5; }
                .ring-fill  { fill:none; stroke-width:5; stroke-linecap:round; }
                .ring-center { position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); text-align:center; }
                .ring-num  { font-family:'Fraunces',serif; font-size:17px; font-weight:700; line-height:1; }
                .ring-denom{ font-size:9px; color:var(--text-3); }
                .leave-unit { font-size:10px; color:var(--text-3); font-weight:500; }

                .perf-top { display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:8px; }
                .perf-value { font-family:'Fraunces',serif; font-size:34px; font-weight:700; color:var(--brand); line-height:1; }
                .perf-delta { display:flex; align-items:center; gap:4px; font-size:12px; color:var(--brand); font-weight:600; margin-top:4px; }
                .chart-canvas { width:100%; height:90px; display:block; }
                .pill-select { background:var(--bg); border:1px solid var(--border); border-radius:99px; padding:5px 12px; font-size:11px; font-weight:600; color:var(--text-2); cursor:pointer; }

                .mid-half { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
                .hours-big { font-family:'Fraunces',serif; font-size:28px; font-weight:700; }
                .hours-big sub { font-size:14px; font-weight:500; color:var(--text-3); vertical-align:sub; }
                .bars-wrap { display:flex; align-items:flex-end; gap:5px; height:72px; margin-top:14px; }
                .bar-col { display:flex; flex-direction:column; align-items:center; gap:5px; flex:1; }
                .bar-inner { width:100%; border-radius:5px 5px 0 0; transform-origin:bottom; animation:growUp 1s cubic-bezier(.22,1,.36,1) both; }
                @keyframes growUp { from { transform:scaleY(0); } }
                .bar-lbl { font-size:9px; color:var(--text-3); font-weight:500; }

                .doc-item { display:flex; align-items:center; gap:10px; padding:8px 10px; border-bottom:1px solid var(--border); cursor:pointer; border-radius:6px; transition:all .2s; }
                .doc-item:hover { background:var(--brand-dim); }
                .doc-icon { width:32px; height:38px; border-radius:6px; background:#f0fdf4; border:1px solid #bbf7d0; display:flex; align-items:center; justify-content:center; font-size:10px; font-weight:800; color:var(--brand); }
                .doc-name { font-size:11px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }

                .cal-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:14px; }
                .cal-grid { display:grid; grid-template-columns:repeat(7,1fr); gap:2px; text-align:center; }
                .cal-dow { font-size:9px; font-weight:700; color:var(--text-3); padding:4px 0 6px; }
                .cal-day { aspect-ratio:1; display:flex; align-items:center; justify-content:center; font-size:11px; border-radius:50%; cursor:pointer; transition:all .2s; }
                .cal-day.active { background:var(--brand-dim); color:var(--brand); font-weight:600; }
                .cal-day.today { background:var(--brand); color:#fff; font-weight:800; }

                .att-row { display:grid; grid-template-columns:repeat(4,1fr); gap:6px; margin-top:14px; }
                .att-chip { border-radius:var(--radius-sm); border:1px solid var(--border); background:var(--bg); padding:7px 4px; text-align:center; }
                .att-num { font-family:'Fraunces',serif; font-size:16px; font-weight:700; }
                .att-lbl { font-size:9px; color:var(--text-3); }

                .proj-item { padding:12px 0; border-bottom:1px solid var(--border); animation:riseUp .5s cubic-bezier(.22,1,.36,1) both; transition:all .2s; }
                .proj-item:hover { background:var(--brand-dim); padding-left:8px; padding-right:8px; margin:0 -8px; border-radius:var(--radius-sm); }
                .proj-top { display:flex; align-items:center; gap:9px; margin-bottom:7px; }
                .proj-logo { width:32px; height:32px; border-radius:9px; display:flex; align-items:center; justify-content:center; font-size:16px; border:1px solid var(--border); }
                .status-pill { font-size:9px; font-weight:700; padding:2px 8px; border-radius:99px; }
                .status-pill.done { background:#ecfdf5; color:#059669; }
                .status-pill.ongoing { background:#eff6ff; color:#2563eb; }
                .status-pill.review { background:#fffbeb; color:#d97706; }
                .proj-bar-wrap { height:4px; background:var(--border); border-radius:99px; overflow:hidden; }
                .proj-bar { height:100%; border-radius:99px; }

                footer { border-top:1px solid var(--border); padding:20px 28px; display:flex; align-items:center; gap:16px; font-size:11px; color:var(--text-3); background: white; margin-top: auto; }
                footer a { color:var(--text-3); text-decoration:none; margin-left:14px; }

                @keyframes drawLine { to{ stroke-dashoffset:0; } }
                
                /* STAGGERED DELAYS (EXACT) */
                .left-col .card:nth-child(1)  { animation-delay:.08s; }
                .left-col .card:nth-child(2)  { animation-delay:.16s; }
                .mid-col > *:nth-child(1)     { animation-delay:.10s; }
                .mid-col > *:nth-child(2)     { animation-delay:.18s; }
                .mid-col > *:nth-child(3)     { animation-delay:.26s; }
                .mid-col > *:nth-child(4)     { animation-delay:.34s; }
                .right-col > *:nth-child(1)   { animation-delay:.14s; }
                .right-col > *:nth-child(2)   { animation-delay:.22s; }
            `}} />

            <header className="topbar">
                <div className="topbar-content">
                  <div>
                      <div className="topbar-back" onClick={onBack}>
                          <SvgIcons.Back />
                          Employee Details
                      </div>
                      <div className="breadcrumb">Dashboard <span>›</span> Employees <span>›</span> <b>Employee Details</b></div>
                  </div>
                  <div className="search-bar">
                      <SvgIcons.Search />
                      Search anything…
                  </div>
                  <div className="topbar-actions">
                      <div className="icon-btn">☼</div>
                      <div className="icon-btn">🔔</div>
                      <div className="user-chip">
                          <div className="user-avatar">{employee.initials}</div>
                          <div><div className="user-name">{employee.name} Admin</div><div className="user-role">User</div></div>
                      </div>
                  </div>
                </div>
            </header>

            <div className="page-container">
                <div className="body-grid">
                    {/* LEFT COL */}
                    <div className="left-col">
                        <div className="card profile-card">
                            <div className="emp-avatar-wrap">
                                <div className="emp-avatar">{employee.initials}</div>
                                <div className="online-dot" />
                            </div>
                            <div className="emp-name">{employee.name}</div>
                            <div className="emp-role">{employee.role} &nbsp;·&nbsp; {employee.department}</div>
                            <div className="badge-row">
                                <div className="badge">{employee.employeeId}</div>
                                <div className="badge active-badge">● Active</div>
                            </div>
                            <div className="info-row"><span className="info-label">Employment Type</span><span className="info-val">Full-Time</span></div>
                            <div className="info-row"><span className="info-label">Work Model</span><span className="info-val">Hybrid</span></div>
                            <div className="info-row"><span className="info-label">Join Date</span><span className="info-val">14 Feb 2033</span></div>
                            <div className="info-row">
                                <span className="info-label">Social Media</span>
                                <div style={{display:'flex',gap:6}}>
                                    <div className="badge">f</div><div className="badge">𝕏</div><div className="badge">◎</div>
                                </div>
                            </div>
                        </div>

                        <div className="card">
                            <div className="card-header"><span className="card-title">Personal Info</span><span style={{color:'var(--text-3)'}}>···</span></div>
                            <div className="pi-item">
                                <div className="pi-icon"><SvgIcons.User /></div>
                                <div><div className="pi-label">Gender</div><div className="pi-val">Male</div></div>
                            </div>
                            <div className="pi-item">
                                <div className="pi-icon"><SvgIcons.Calendar /></div>
                                <div><div className="pi-label">Date of Birth</div><div className="pi-val">14 May 2001</div></div>
                            </div>
                            <div className="pi-item">
                                <div className="pi-icon"><SvgIcons.Mail /></div>
                                <div><div className="pi-label">Email</div><div className="pi-val">{employee.employeeId.toLowerCase()}@company.com</div></div>
                            </div>
                            <div className="pi-item">
                                <div className="pi-icon"><SvgIcons.Phone /></div>
                                <div><div className="pi-label">Phone</div><div className="pi-val">+62 812-3456-7890</div></div>
                            </div>
                            <div className="pi-item">
                                <div className="pi-icon"><SvgIcons.MapPin /></div>
                                <div><div className="pi-label">Address</div><div className="pi-val">Pune, Maharashtra,<br/>INDIA</div></div>
                            </div>
                        </div>
                    </div>

                    {/* MID COL */}
                    <div className="mid-col">
                        <div className="leave-row">
                            <div className="leave-card">
                                <div className="leave-type">All Leaves</div>
                                <div className="ring-wrap">
                                    <svg width="62" height="62" viewBox="0 0 62 62"><circle className="ring-track" cx="31" cy="31" r="26"/><circle className="ring-fill" id="r0" cx="31" cy="31" r="26" stroke="#10b981" strokeDasharray="163.4" strokeDashoffset="163.4"/></svg>
                                    <div className="ring-center"><div className="ring-num" style={{color:'#10b981'}}>14</div><div className="ring-denom">/20</div></div>
                                </div>
                                <div className="leave-unit">Days</div>
                            </div>
                            <div className="leave-card">
                                <div className="leave-type">Annual</div>
                                <div className="ring-wrap">
                                    <svg width="62" height="62" viewBox="0 0 62 62"><circle className="ring-track" cx="31" cy="31" r="26"/><circle className="ring-fill" id="r1" cx="31" cy="31" r="26" stroke="#6366f1" strokeDasharray="163.4" strokeDashoffset="163.4"/></svg>
                                    <div className="ring-center"><div className="ring-num" style={{color:'#6366f1'}}>10</div><div className="ring-denom">/15</div></div>
                                </div>
                                <div className="leave-unit">Days</div>
                            </div>
                            <div className="leave-card">
                                <div className="leave-type">Casual</div>
                                <div className="ring-wrap">
                                    <svg width="62" height="62" viewBox="0 0 62 62"><circle className="ring-track" cx="31" cy="31" r="26"/><circle className="ring-fill" id="r2" cx="31" cy="31" r="26" stroke="#f59e0b" strokeDasharray="163.4" strokeDashoffset="163.4"/></svg>
                                    <div className="ring-center"><div className="ring-num" style={{color:'#f59e0b'}}>8</div><div className="ring-denom">/24</div></div>
                                </div>
                                <div className="leave-unit">Hours</div>
                            </div>
                            <div className="leave-card">
                                <div className="leave-type">Sick</div>
                                <div className="ring-wrap">
                                    <svg width="62" height="62" viewBox="0 0 62 62"><circle className="ring-track" cx="31" cy="31" r="26"/><circle className="ring-fill" id="r3" cx="31" cy="31" r="26" stroke="#ef4444" strokeDasharray="163.4" strokeDashoffset="163.4"/></svg>
                                    <div className="ring-center"><div className="ring-num" style={{color:'#ef4444'}}>3</div><div className="ring-denom">/4</div></div>
                                </div>
                                <div className="leave-unit">Days</div>
                            </div>
                        </div>

                        <div className="card">
                            <div className="perf-top">
                                <div>
                                    <div className="card-title">Performance Overview</div>
                                    <div className="perf-value">86.75%</div>
                                    <div className="perf-delta"><SvgIcons.ArrowUp />+2.05% &nbsp;<span style={{color:'var(--text-3)',fontWeight:400}}>Increased by last year</span></div>
                                </div>
                                <div className="pill-select">Last Year ▾</div>
                            </div>
                            <svg className="chart-canvas" viewBox="0 0 500 80" preserveAspectRatio="none">
                                <defs><linearGradient id="aG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity=".2"/><stop offset="100%" stopColor="#10b981" stopOpacity="0"/></linearGradient></defs>
                                <line x1="0" y1="16" x2="500" y2="16" stroke="#e2e8f0" strokeWidth="1"/>
                                <line x1="0" y1="32" x2="500" y2="32" stroke="#e2e8f0" strokeWidth="1"/>
                                <line x1="0" y1="48" x2="500" y2="48" stroke="#e2e8f0" strokeWidth="1"/>
                                <line x1="0" y1="64" x2="500" y2="64" stroke="#e2e8f0" strokeWidth="1"/>
                                <path d="M0,64 L41,52 L83,58 L124,42 L166,47 L207,36 L249,40 L290,24 L332,32 L374,18 L415,28 L457,12 L500,20 V80 H0 Z" fill="url(#aG)"/>
                                <motion.path d="M0,64 L41,52 L83,58 L124,42 L166,47 L207,36 L249,40 L290,24 L332,32 L374,18 L415,28 L457,12 L500,20" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="800" initial={{strokeDashoffset:800}} animate={{strokeDashoffset:0}} transition={{duration:2, delay:0.4}} />
                                <circle cx="290" cy="24" r="5" fill="#fff" stroke="#10b981" strokeWidth="2.5"/>
                                <text x="290" y="17" textAnchor="middle" fontSize="9" fill="#94a3b8" fontFamily="Plus Jakarta Sans">80.5%</text>
                            </svg>
                        </div>

                        <div className="mid-half">
                            <div className="card">
                                <div className="card-header"><span className="card-title">Hours Logged</span><div className="pill-select">This Week ▾</div></div>
                                <div className="hours-big">34<sub>h</sub> 30<sub>m</sub></div>
                                <div className="bars-wrap" ref={barsRef}></div>
                            </div>
                            <div className="card">
                                <div className="card-header"><span className="card-title">Documents</span><span>···</span></div>
                                {['Performance Evaluation', 'Contract Agreement', 'Curriculum Vitae', 'Portfolio'].map((doc, idx) => (
                                    <div key={idx} className="doc-item">
                                        <div className="doc-icon">PDF</div>
                                        <div><div className="doc-name">{doc}</div><div style={{fontSize:9,color:'var(--text-3)'}}>PDF · 1.2 MB</div></div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* RIGHT COL */}
                    <div className="right-col">
                        <div className="card">
                            <div className="cal-header"><span className="cal-month">June 2035 ▾</span></div>
                            <div className="cal-grid">
                                {['S','M','T','W','T','F','S'].map(d => <div key={d} className="cal-dow">{d}</div>)}
                                {[...Array(30)].map((_, i) => (
                                    <div key={i} className={`cal-day ${[4,5,6,14,18].includes(i+1) ? 'active' : ''} ${i+1===1?'today':''}`}>{i+1}</div>
                                ))}
                            </div>
                            <div className="att-row">
                                <div className="att-chip"><div className="att-num" style={{color:'#059669'}}>13</div><div className="att-lbl">Present</div></div>
                                <div className="att-chip"><div className="att-num" style={{color:'#d97706'}}>5</div><div className="att-lbl">Late</div></div>
                                <div className="att-chip"><div className="att-num" style={{color:'#7c3aed'}}>2</div><div className="att-lbl">Leave</div></div>
                                <div className="att-chip"><div className="att-num" style={{color:'#dc2626'}}>1</div><div className="att-lbl">Absent</div></div>
                            </div>
                        </div>

                        <div className="card">
                            <div className="card-header"><span className="card-title">Projects Involved</span><span>···</span></div>
                            {[
                                {name:'Mercedes-Benz', logo:'MB', s:'done', w: 100, c: 'green'},
                                {name:'Mahindra', logo:'MM', s:'ongoing', w: 62, c: 'blue'},
                                {name:'Asian Paints', logo:'AP', s:'done', w: 100, c: 'green'},
                                {name:'Tata Motors', logo:'TM', s:'review', w: 40, c: 'amber'}
                            ].map((p, idx) => (
                                <div key={idx} className="proj-item">
                                    <div className="proj-top">
                                        <div className="proj-logo">{p.logo}</div>
                                        <div style={{flex:1,fontSize:12,fontWeight:700}}>{p.name}</div>
                                        <div className={`status-pill ${p.s}`}>{p.s === 'done' ? 'Done' : p.s === 'ongoing' ? 'Active' : 'Review'}</div>
                                    </div>
                                    <div style={{display:'flex',gap:10,marginBottom:6,fontSize:9,color:'var(--text-3)'}}>
                                        <div style={{display:'flex',alignItems:'center',gap:4}}><SvgIcons.Clock />5 Months</div>
                                        <div style={{display:'flex',alignItems:'center',gap:4}}><SvgIcons.Briefcase />125 hrs</div>
                                    </div>
                                    <div className="proj-bar-wrap">
                                        <div className={`proj-bar ${p.c}`} style={{width: `${p.w}%`, background: p.c === 'green' ? 'linear-gradient(90deg,#6ee7b7,#10b981)' : p.c === 'blue' ? 'linear-gradient(90deg,#93c5fd,#2563eb)' : 'linear-gradient(90deg,#fcd34d,#d97706)', height:'100%'}}></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <footer>
                    <span>Copyright © 2025 Peterdraw</span>
                    <div style={{marginLeft:'auto'}}>
                        <a href="#">Privacy Policy</a>
                        <a href="#">Terms</a>
                        <a href="#">Contact</a>
                    </div>
                </footer>
            </div>
        </div>
    );
};

// ═══════════════════════════════════════════════════
// MAIN EMPLOYEE PAGE
// ═══════════════════════════════════════════════════

export default function AdminEmployeesPage() {
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedEmployee, setSelectedEmployee] = useState<any>(null);

    const filteredEmployees = useMemo(() => {
        return MOCK_EMPLOYEES.filter((emp: any) => 
            emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            emp.employeeId.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [searchTerm]);


    return (
        <div className="admin-emp-page">
            <style jsx>{`
                .admin-emp-page { background: #f8fafc; min-height: 100vh; padding: 30px; }
                .list-header { margin-bottom: 30px; display: flex; justify-content: space-between; align-items: center; }
                .search-box { position: relative; width: 400px; }
                .search-box input { width: 100%; padding: 12px 12px 12px 45px; border-radius: 12px; border: 1px solid #e2e8f0; background: white; }
                .search-ico { position: absolute; left: 15px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
                
                .dept-section { margin-bottom: 40px; }
                .dept-title { font-size: 18px; font-weight: 800; color: #475569; margin-bottom: 20px; display: flex; align-items: center; gap: 10px; }
                .dept-title::after { content: ''; flex: 1; height: 1px; background: #e2e8f0; }
                
                .employee-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px; }
                .employee-card { background: white; border: 1px solid #e2e8f0; border-radius: 20px; padding: 20px; cursor: pointer; transition: 0.3s; position: relative; }
                .employee-card:hover { border-color: #10b981; transform: translateY(-3px); box-shadow: 0 10px 30px rgba(16,185,129,0.1); }
                
                .status-mark { position: absolute; top: 18px; right: 18px; width: 10px; height: 10px; border-radius: 50%; }
                .status-mark.active { background: #10b981; box-shadow: 0 0 12px #10b981; }
                .status-mark.idle { background: #f59e0b; box-shadow: 0 0 12px #f59e0b; }
                
                .card-header-flex { display: flex; align-items: center; gap: 15px; }
                .avatar-box { width: 55px; height: 55px; border-radius: 15px; background: linear-gradient(135deg, #10b981, #059669); color: white; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 20px; }
            `}</style>

            <AnimatePresence>
                {selectedEmployee ? (
                    <EmployeeDetailOverlay 
                        employee={selectedEmployee} 
                        onBack={() => setSelectedEmployee(null)} 
                    />
                ) : (
                    <div className="list-view">
                        <div className="list-header">
                            <div>
                                <h1 style={{fontSize: 28, fontWeight: 900}}>Employees</h1>
                                <p style={{color:'#64748b'}}>Department-wise staff status and monitoring</p>
                            </div>
                            <div className="search-box">
                                <span className="search-ico">🔍</span>
                                <input type="text" placeholder="Search employee..." value={searchTerm} onChange={(e)=>setSearchTerm(e.target.value)} />
                            </div>
                        </div>

                        {["IT", "R&D"].map(dept => (
                            <div key={dept} className="dept-section">
                                <h2 className="dept-title">{dept}</h2>
                                <div className="employee-grid">
                                    {filteredEmployees.filter((e: any) => e.department === dept).map(emp => (
                                        <div key={emp.id} className="employee-card" onClick={()=>setSelectedEmployee(emp)}>
                                            <div className={`status-mark ${emp.status}`} />
                                            <div className="card-header-flex">
                                                <div className="avatar-box">{emp.initials}</div>
                                                <div>
                                                    <div style={{fontWeight:800,fontSize:16}}>{emp.name}</div>
                                                    <div style={{color:'#94a3b8',fontSize:12}}>{emp.role}</div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
