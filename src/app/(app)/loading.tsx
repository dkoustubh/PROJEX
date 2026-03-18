export default function Loading() {
  return (
    <div style={{
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      minHeight: "60vh", padding: 40, fontFamily: "'Inter', system-ui, sans-serif"
    }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
        {/* Animated spinner */}
        <div style={{ position: "relative", width: 56, height: 56 }}>
          <div style={{
            position: "absolute", inset: 0, borderRadius: "50%",
            border: "3px solid rgba(99,102,241,0.15)",
          }} />
          <div style={{
            position: "absolute", inset: 0, borderRadius: "50%",
            border: "3px solid transparent", borderTopColor: "#6366f1",
            animation: "spin 0.8s linear infinite"
          }} />
        </div>

        {/* Skeleton cards */}
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center", maxWidth: 600 }}>
          {[1, 2, 3].map(i => (
            <div key={i} style={{
              width: 180, height: 100, borderRadius: 16,
              background: "linear-gradient(90deg, var(--surface, #f1f5f9) 25%, rgba(99,102,241,0.08) 50%, var(--surface, #f1f5f9) 75%)",
              backgroundSize: "200% 100%",
              animation: `shimmer 1.5s ease-in-out infinite`,
              animationDelay: `${i * 0.15}s`,
              border: "1px solid var(--border, #e2e8f0)"
            }} />
          ))}
        </div>

        <p style={{ fontSize: 14, color: "var(--muted, #64748b)", fontWeight: 600, letterSpacing: "0.5px" }}>
          Loading...
        </p>
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
    </div>
  );
}
