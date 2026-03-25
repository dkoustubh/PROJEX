"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html>
      <body>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", background: "#0f172a", color: "#fff", fontFamily: "system-ui" }}>
          <div style={{ textAlign: "center", maxWidth: 480, padding: 40 }}>
            <div style={{ fontSize: 64, marginBottom: 16 }}>⚠️</div>
            <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 12 }}>Something went wrong</h2>
            <p style={{ color: "#94a3b8", fontSize: 14, marginBottom: 32 }}>{error.message || "An unexpected error occurred."}</p>
            <button
              onClick={() => reset()}
              style={{ padding: "12px 32px", background: "#22c55e", color: "#fff", border: "none", borderRadius: 12, fontSize: 14, fontWeight: 700, cursor: "pointer" }}
            >
              Try Again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
