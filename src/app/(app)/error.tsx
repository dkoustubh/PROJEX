"use client";

import { useEffect } from "react";

export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[PROJEX ERROR]", error);
  }, [error]);

  return (
    <div style={{
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      minHeight: "60vh", padding: 40, fontFamily: "'Inter', system-ui, sans-serif"
    }}>
      <div style={{
        background: "linear-gradient(135deg, #1e1b4b, #312e81)", borderRadius: 28, padding: 48,
        maxWidth: 480, width: "100%", textAlign: "center",
        boxShadow: "0 25px 60px rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.1)"
      }}>
        <div style={{ fontSize: 56, marginBottom: 16 }}>⚠️</div>
        <h2 style={{ fontSize: 24, fontWeight: 800, color: "#fff", marginBottom: 12 }}>
          Something went wrong
        </h2>
        <p style={{
          fontSize: 14, color: "rgba(255,255,255,0.6)", lineHeight: 1.7, marginBottom: 30
        }}>
          An unexpected error occurred. Don&apos;t worry — your data is safe.
          Try refreshing the page or click the button below.
        </p>
        {error?.message && (
          <div style={{
            background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)",
            borderRadius: 12, padding: "10px 16px", marginBottom: 24,
            fontSize: 12, color: "#fca5a5", textAlign: "left", wordBreak: "break-word"
          }}>
            <strong>Error:</strong> {error.message}
          </div>
        )}
        <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
          <button
            onClick={reset}
            style={{
              padding: "12px 28px", borderRadius: 14,
              background: "linear-gradient(135deg, #3b82f6, #8b5cf6)",
              color: "white", border: "none", fontWeight: 700, fontSize: 14,
              cursor: "pointer", boxShadow: "0 10px 25px rgba(59,130,246,0.4)",
              transition: "transform 0.2s"
            }}
            onMouseEnter={e => (e.currentTarget.style.transform = "scale(1.05)")}
            onMouseLeave={e => (e.currentTarget.style.transform = "scale(1)")}
          >
            Try Again
          </button>
          <button
            onClick={() => window.location.href = "/dashboard"}
            style={{
              padding: "12px 28px", borderRadius: 14,
              background: "rgba(255,255,255,0.1)",
              color: "white", border: "1px solid rgba(255,255,255,0.2)", fontWeight: 700, fontSize: 14,
              cursor: "pointer", transition: "background 0.2s"
            }}
            onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.2)")}
            onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,0.1)")}
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
