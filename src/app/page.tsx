"use client";

import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ArrowRight, Github, Code, CheckCircle, Shield } from "lucide-react";
import { motion } from "framer-motion";
import { useSession } from "next-auth/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function LandingPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") {
      router.push("/dashboard?filter=my-tasks");
    }
  }, [status, router]);

  return (
    <div className="landing-page">
      <header className="landing-header">
        <Link href="/" className="landing-logo">
          <Image src="/projexxx-horizontal.jpeg" alt="Projex Logo" width={120} height={36} style={{ borderRadius: '6px', objectFit: 'contain' }} />
        </Link>
        <div className="landing-nav">
          <a href="#features">Features</a>
          <a href="#enterprise">Enterprise</a>
          <a href="#pricing">Pricing</a>
        </div>
        <div className="landing-actions">
          <ThemeToggle />
          {session ? (
            <Link href="/dashboard" className="btn btn-primary">Go to Dashboard <ArrowRight size={16} /></Link>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost">Sign in</Link>
              <Link href="/login" className="btn btn-primary">Get Started</Link>
            </>
          )}
        </div>
      </header>

      <main>
        <section className="hero-section">
          <div className="hero-bg-glow"></div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="hero-content"
          >
            <div className="pill-badge">
              <span className="pulse-dot"></span>
              PROJEX v2.0 is now live
            </div>
            <h1 className="hero-title">
              Where the best software<br />
              <span className="text-gradient">gets built.</span>
            </h1>
            <p className="hero-subtitle">
              PROJEX is the complete developer platform to build, scale, and deliver secure software.
              Project management, team collaboration, and activity tracking in one seamless experience.
            </p>
            <div className="hero-btns">
              {session ? (
                <Link href="/dashboard" className="btn btn-primary btn-lg">
                  Back to Dashboard <ArrowRight size={18} />
                </Link>
              ) : (
                <Link href="/login" className="btn btn-primary btn-lg">
                  Start building for free <ArrowRight size={18} />
                </Link>
              )}
              <Link href="#features" className="btn btn-outline btn-lg">
                Explore Features
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="hero-dashboard-preview"
          >
            <div className="mac-window">
              <div className="mac-header">
                <i></i><i></i><i></i>
              </div>
              <img src="https://images.unsplash.com/photo-1618401471353-b98afee0b2eb?q=80&w=2688&auto=format&fit=crop" alt="Dashboard Preview" className="preview-img" />
              <div className="preview-overlay">
                <div className="preview-card">
                  <div className="flex items-center gap-3">
                    <div style={{ backgroundColor: 'var(--success)', width: 12, height: 12, borderRadius: '50%' }}></div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#fff' }}>Build Failed on PR #42</div>
                      <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)' }}>core-engine • 2 mins ago</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        <section id="features" className="features-section">
          <div className="section-header">
            <h2>Everything you need to ship faster</h2>
            <p>Built for modern development teams operating at scale.</p>
          </div>

          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon"><CheckCircle size={24} /></div>
              <h3>Team Workspace</h3>
              <p>Create private workspaces for your departments with granular RBAC controls and secure access.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon"><CheckCircle size={24} /></div>
              <h3>Project Boards</h3>
              <p>Plan and track progress using fully integrated Kanban boards, lists, and milestones.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon"><Code size={24} /></div>
              <h3>Real-time Chat</h3>
              <p>Communicate with your team in real-time, share files, and mention colleagues instantly.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon"><Shield size={24} /></div>
              <h3>Advanced Security</h3>
              <p>Automatic dependency scanning and secret tracking to keep your codebase secure 24/7.</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="footer-content">
          <div className="footer-brand">
            <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'inherit', textDecoration: 'none', fontWeight: 800, fontSize: 20 }}>
              <Image src="/Projex_Logo.jpeg" alt="Projex Logo" width={32} height={32} style={{ borderRadius: '6px' }} />
              <span>PROJEX</span>
            </Link>
            <p style={{ marginTop: '16px', color: 'var(--muted)', fontSize: '13px' }}>
              Built for experimental purpose.<br /><br />
              © 2026 Projex, Inc.<br />All rights reserved.
            </p>
          </div>
          <div className="footer-links">
            <div className="link-col">
              <h4>Product</h4>
              <a href="#">Features</a>
              <a href="#">Security</a>
              <a href="#">Enterprise</a>
            </div>
            <div className="link-col">
              <h4>Platform</h4>
              <a href="#">Developer API</a>
              <a href="#">Partners</a>
              <a href="#">Electron</a>
            </div>
            <div className="link-col">
              <h4>Company</h4>
              <a href="#">About</a>
              <a href="#">Blog</a>
              <a href="#">Careers</a>
            </div>
          </div>
        </div>
      </footer>

      <style dangerouslySetInnerHTML={{
        __html: `
        .landing-page {
          min-height: 100vh;
          background-color: var(--background);
          color: var(--foreground);
        }
        .landing-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px 48px;
          position: sticky;
          top: 0;
          z-index: 50;
          background: rgba(var(--background-rgb), 0.8);
          backdrop-filter: blur(12px);
          border-bottom: 1px solid var(--border);
        }
        .landing-logo {
          display: flex;
          align-items: center;
          gap: 12px;
          font-weight: 800;
          font-size: 20px;
          letter-spacing: -0.5px;
        }
        .landing-nav {
          display: none;
        }
        @media (min-width: 768px) {
          .landing-nav {
            display: flex;
            gap: 32px;
          }
        }
        .landing-nav a {
          font-size: 14px;
          font-weight: 500;
          color: var(--muted);
          transition: color 0.2s;
        }
        .landing-nav a:hover {
          color: var(--foreground);
          text-decoration: none;
        }
        .landing-actions {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        
        /* Hero Section */
        .hero-section {
          padding: 100px 24px;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          position: relative;
          overflow: hidden;
        }
        .hero-bg-glow {
          position: absolute;
          top: 0;
          left: 50%;
          transform: translateX(-50%);
          width: 800px;
          height: 600px;
          background: radial-gradient(circle, var(--primary-light) 0%, transparent 60%);
          opacity: 0.5;
          z-index: 0;
          pointer-events: none;
        }
        .hero-content {
          position: relative;
          z-index: 1;
          max-width: 800px;
          margin: 0 auto;
        }
        .pill-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 16px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-full);
          font-size: 13px;
          font-weight: 600;
          color: var(--foreground);
          margin-bottom: 32px;
          box-shadow: var(--shadow-sm);
        }
        .pulse-dot {
          width: 8px;
          height: 8px;
          background-color: var(--success);
          border-radius: 50%;
          box-shadow: 0 0 0 0 rgba(25, 201, 123, 0.7);
          animation: pulse 2s infinite;
        }
        @keyframes pulse {
          0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(25, 201, 123, 0.7); }
          70% { transform: scale(1); box-shadow: 0 0 0 10px rgba(25, 201, 123, 0); }
          100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(25, 201, 123, 0); }
        }
        
        .hero-title {
          font-size: clamp(48px, 8vw, 72px);
          font-weight: 800;
          letter-spacing: -2px;
          line-height: 1.1;
          margin-bottom: 24px;
        }
        .text-gradient {
          background: linear-gradient(135deg, var(--primary) 0%, #a855f7 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        [data-theme='dark'] .text-gradient {
          background: linear-gradient(135deg, #8b5cf6 0%, #3b82f6 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        
        .hero-subtitle {
          font-size: 18px;
          color: var(--muted);
          max-width: 600px;
          margin: 0 auto 40px;
          line-height: 1.6;
        }
        .hero-btns {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 16px;
        }
        .btn-lg {
          padding: 14px 28px;
          font-size: 16px;
        }
        
        .hero-dashboard-preview {
          margin-top: 80px;
          width: 100%;
          max-width: 1100px;
          position: relative;
          z-index: 10;
        }
        .mac-window {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
          overflow: hidden;
          position: relative;
        }
        .mac-header {
          padding: 16px;
          display: flex;
          gap: 8px;
          background: var(--surface-hover);
          border-bottom: 1px solid var(--border);
        }
        .mac-header i {
          width: 12px; height: 12px; border-radius: 50%;
        }
        .mac-header i:nth-child(1) { background: #ff5f56; }
        .mac-header i:nth-child(2) { background: #ffbd2e; }
        .mac-header i:nth-child(3) { background: #27c93f; }
        
        .preview-img {
          width: 100%;
          height: auto;
          display: block;
          filter: grayscale(20%);
        }
        .preview-overlay {
          position: absolute;
          bottom: 20px;
          right: 20px;
        }
        .preview-card {
          background: rgba(15, 17, 26, 0.85);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          padding: 16px;
          border-radius: var(--radius-md);
          box-shadow: 0 10px 25px rgba(0,0,0,0.5);
        }
        
        /* Features */
        .features-section {
          padding: 100px 24px;
          background: var(--surface);
          border-top: 1px solid var(--border);
        }
        .section-header {
          text-align: center;
          margin-bottom: 64px;
        }
        .section-header h2 {
          font-size: 36px;
          font-weight: 700;
          letter-spacing: -1px;
          margin-bottom: 16px;
        }
        .section-header p {
          font-size: 18px;
          color: var(--muted);
        }
        .features-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 32px;
          max-width: 1200px;
          margin: 0 auto;
        }
        .feature-card {
          padding: 32px;
          border-radius: var(--radius-lg);
          background: var(--background);
          border: 1px solid var(--border);
          transition: transform 0.3s;
        }
        .feature-card:hover {
          transform: translateY(-5px);
          border-color: var(--primary);
        }
        .feature-icon {
          width: 48px;
          height: 48px;
          border-radius: var(--radius-md);
          background: var(--primary-light);
          color: var(--primary);
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 24px;
        }
        .feature-card h3 {
          font-size: 20px;
          font-weight: 600;
          margin-bottom: 12px;
        }
        .feature-card p {
          color: var(--muted);
          line-height: 1.6;
        }

        /* Footer */
        .landing-footer {
          background: var(--background);
          border-top: 1px solid var(--border);
          padding: 80px 24px 40px;
        }
        .footer-content {
          max-width: 1200px;
          margin: 0 auto;
          display: flex;
          flex-wrap: wrap;
          gap: 64px;
          justify-content: space-between;
        }
        .footer-brand {
          display: flex;
          flex-direction: column;
        }
        .footer-links {
          display: flex;
          gap: 80px;
          flex-wrap: wrap;
        }
        .link-col h4 {
          font-size: 14px;
          font-weight: 600;
          margin-bottom: 24px;
        }
        .link-col a {
          display: block;
          color: var(--muted);
          margin-bottom: 12px;
          font-size: 14px;
        }
        .link-col a:hover {
          color: var(--primary);
        }
      `}} />
    </div>
  );
}
