"use client";

import { CheckCircle, ExternalLink, Info, Copy } from "lucide-react";
import { useState } from "react";
import Link from "next/link";

export default function GoogleSyncSuccess() {
    const [copied, setCopied] = useState(false);
    const apiUrl = typeof window !== 'undefined' ? `${window.location.protocol}//${window.location.host}/api/daily-tracker/export?format=csv` : '';

    const handleCopy = () => {
        navigator.clipboard.writeText(apiUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div style={{ padding: '0 24px 48px', flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
            <div style={{ background: 'var(--surface)', padding: 48, borderRadius: 32, border: '1px solid var(--border)', maxWidth: 650, width: '100%', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.1)', textAlign: 'center' }}>
                <div style={{ width: 80, height: 80, borderRadius: '50%', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', color: '#16a34a' }}>
                    <CheckCircle size={48} />
                </div>
                
                <h1 style={{ fontSize: 32, fontWeight: 900, marginBottom: 16 }}>Google Workspace Ready</h1>
                <p style={{ color: 'var(--muted)', fontSize: 16, lineHeight: 1.6, marginBottom: 32 }}>
                    Your department's PROJEX data layer is now prepared for Google Sync. 
                    You can now link all project logs and member tasks directly into a live Google Sheet.
                </p>

                <div style={{ background: 'var(--muted-bg)', padding: 24, borderRadius: 20, textAlign: 'left', marginBottom: 32, border: '1px solid var(--border)' }}>
                    <h3 style={{ fontSize: 13, fontWeight: 800, textTransform: 'uppercase', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6, color: 'var(--primary)' }}>
                        <ExternalLink size={16} /> Integration Endpoint
                    </h3>
                    <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16 }}>Use this live URL in your Google Sheet to maintain a real-time bi-directional sync:</p>
                    
                    <div style={{ display: 'flex', gap: 8 }}>
                        <div style={{ flex: 1, padding: '12px 16px', background: 'var(--surface)', borderRadius: 12, border: '1px solid var(--border)', fontSize: 13, fontFamily: 'monospace', overflowX: 'auto', whiteSpace: 'nowrap', color: 'var(--foreground)' }}>
                            {apiUrl}
                        </div>
                        <button 
                            onClick={handleCopy}
                            style={{ padding: '0 16px', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: 800, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}
                        >
                            {copied ? <><CheckCircle size={14}/> Copied</> : <><Copy size={14}/> Copy</>}
                        </button>
                    </div>
                </div>

                <div style={{ textAlign: 'left', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 32 }}>
                    <div style={{ border: '1px solid var(--border)', padding: 16, borderRadius: 16 }}>
                        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 6 }}>Step 1</div>
                        <p style={{ fontSize: 13, color: 'var(--muted)' }}>Open a new Google Sheet and click any cell.</p>
                    </div>
                    <div style={{ border: '1px solid var(--border)', padding: 16, borderRadius: 16 }}>
                        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 6 }}>Step 2</div>
                        <p style={{ fontSize: 13, color: 'var(--muted)' }}>Paste: <code style={{color: 'var(--primary)', background: 'var(--primary-light)', padding: '2px 4px', borderRadius: 4}}>=IMPORTDATA("{apiUrl}")</code></p>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: 12 }}>
                    <Link href="/team" style={{ flex: 1, padding: '14px', background: 'var(--muted-bg)', textDecoration: 'none', color: 'var(--foreground)', borderRadius: 16, fontWeight: 700, fontSize: 15, textAlign: 'center' }}>
                        Back to Team Dashboard
                    </Link>
                    <button 
                        onClick={() => window.open('https://sheets.new', '_blank')}
                        style={{ flex: 1, padding: '14px', background: 'var(--foreground)', color: 'white', border: 'none', borderRadius: 16, fontWeight: 700, fontSize: 15, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                    >
                        Create New Google Sheet <ExternalLink size={18} />
                    </button>
                </div>

                <div style={{ marginTop: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: 'var(--muted)', fontSize: 12 }}>
                    <Info size={14} /> Official Google API Bridge is currently in Developer Mode.
                </div>
            </div>
        </div>
    );
}
