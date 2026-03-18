"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";

export default function CreateRepoButton() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPrivate, setIsPrivate] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleCreate = async () => {
    if (!name.trim()) { setError("Repository name is required"); return; }
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/repositories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description, isPrivate })
      });

      if (!res.ok) {
        const msg = await res.text();
        setError(msg || "Failed to create repository");
        return;
      }

      const repo = await res.json();
      setOpen(false);
      setName("");
      setDescription("");
      router.push(`/repos/${repo.ownerId}/${repo.name}`);
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button className="btn btn-primary" onClick={() => setOpen(true)}>
        <Plus size={16} /> New Repository
      </button>

      {open && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)'
        }}>
          <div style={{
            background: 'var(--surface)', borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border)', padding: 32, width: 480,
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
          }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h3 style={{ fontSize: 20, fontWeight: 700 }}>Create New Repository</h3>
              <button onClick={() => setOpen(false)} className="icon-btn">
                <X size={18} />
              </button>
            </div>

            {/* Repo Name */}
            <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)', display: 'block', marginBottom: 8 }}>
              Repository Name
            </label>
            <input
              type="text"
              placeholder="my-awesome-project"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{
                width: '100%', padding: '10px 14px', marginBottom: 16,
                borderRadius: 'var(--radius-md)', border: '1px solid var(--border)',
                background: 'var(--muted-bg)', color: 'var(--foreground)', fontSize: 14,
                outline: 'none', fontFamily: 'inherit'
              }}
            />

            {/* Description */}
            <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)', display: 'block', marginBottom: 8 }}>
              Description <span style={{ fontWeight: 400 }}>(optional)</span>
            </label>
            <textarea
              placeholder="Short description of the repository..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              style={{
                width: '100%', padding: '10px 14px', marginBottom: 20,
                borderRadius: 'var(--radius-md)', border: '1px solid var(--border)',
                background: 'var(--muted-bg)', color: 'var(--foreground)', fontSize: 14,
                resize: 'vertical', outline: 'none', fontFamily: 'inherit'
              }}
            />

            {/* Visibility */}
            <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)', display: 'block', marginBottom: 12 }}>
              Visibility
            </label>
            <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
              <button
                className={`btn ${isPrivate ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setIsPrivate(true)}
                style={{ flex: 1 }}
              >
                🔒 Private
              </button>
              <button
                className={`btn ${!isPrivate ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setIsPrivate(false)}
                style={{ flex: 1 }}
              >
                🌐 Public
              </button>
            </div>

            {/* Error */}
            {error && (
              <div style={{
                padding: '10px 14px', marginBottom: 16,
                background: 'var(--danger-light)', color: 'var(--danger-text)',
                borderRadius: 'var(--radius-md)', fontSize: 13
              }}>
                {error}
              </div>
            )}

            {/* Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <button className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={loading}>
                {loading ? "Creating..." : "Create Repository"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
