"use client";

import { useState, useEffect, useCallback } from "react";
import { 
  Layout, Plus, Search, MoreVertical, Edit2, Trash2, 
  ExternalLink, Calendar, Users, CheckCircle2, Clock,
  ChevronRight, Filter, Download, Briefcase, RefreshCw, X
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";

interface Project {
  id: string;
  name: string;
  description: string | null;
  department: string | null;
  createdAt: string;
  owner: {
    name: string | null;
    employeeId: string | null;
  };
  _count: {
    tasks: number;
  };
}

export default function AdminProjectsPage() {
  const { data: session } = useSession();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState<Project | null>(null);
  const [formData, setFormData] = useState({ name: "", description: "", department: "" });
  const [submitting, setSubmitting] = useState(false);
  const searchParams = useSearchParams();

  const role = session?.user?.role || "USER";
  const userDept = session?.user?.department || "";
  const isAdmin = role === "ADMIN";

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/projects");
      if (res.ok) {
        const data = await res.json();
        setProjects(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
    if (searchParams.get("create") === "true") {
      setShowModal(true);
      setFormData(prev => ({ ...prev, department: isAdmin ? "" : userDept }));
    }
  }, [fetchProjects, searchParams, isAdmin, userDept]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const method = isEditing ? "PATCH" : "POST";
      const body = isEditing ? { id: isEditing.id, ...formData } : formData;
      
      const res = await fetch("/api/projects", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });

      if (res.ok) {
        fetchProjects();
        handleCloseModal();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this project? All associated tasks will be removed.")) return;
    try {
      const res = await fetch(`/api/projects?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setProjects(prev => prev.filter(p => p.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleEdit = (project: Project) => {
    setIsEditing(project);
    setFormData({
      name: project.name,
      description: project.description || "",
      department: project.department || userDept
    });
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setIsEditing(null);
    setFormData({ name: "", description: "", department: isAdmin ? "" : userDept });
  };

  const filteredProjects = projects.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.description?.toLowerCase().includes(search.toLowerCase()) ||
    p.department?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ padding: "0 24px 24px", flex: 1, display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Header Section */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16 }}>
        <div style={{ marginTop: 20 }}>
          <h1 style={{ fontSize: 28, fontWeight: 900, letterSpacing: "-0.5px", margin: 0 }}>Project Management</h1>
          <p style={{ color: "var(--muted)", fontSize: 14, margin: "4px 0 0" }}>Create and oversee department workspaces</p>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <button 
            onClick={fetchProjects}
            className="icon-btn" 
            style={{ background: "var(--surface)", border: "1px solid var(--border)", padding: "10px 14px", borderRadius: 12 }}
          >
            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
          </button>
          <button 
            onClick={() => {
              setFormData({ name: "", description: "", department: isAdmin ? "" : userDept });
              setShowModal(true);
            }}
            style={{ 
              background: "var(--primary)", color: "white", border: "none", 
              padding: "10px 20px", borderRadius: 12, fontWeight: 700, fontSize: 14,
              display: "flex", alignItems: "center", gap: 8, cursor: "pointer",
              boxShadow: "0 10px 20px rgba(0,0,0,0.1)"
            }}
          >
            <Plus size={18} /> New Project
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 20 }}>
        {[
          { label: "Active Projects", value: projects.length, icon: <Briefcase size={22} />, color: "#4f46e5", bg: "rgba(79, 70, 229, 0.1)" },
          { label: "Total Tasks", value: projects.reduce((acc, p) => acc + p._count.tasks, 0), icon: <CheckCircle2 size={22} />, color: "#16a34a", bg: "rgba(22, 163, 74, 0.1)" },
          { label: "Dept Workspaces", value: new Set(projects.map(p => p.department)).size, icon: <Layout size={22} />, color: "#ca8a04", bg: "rgba(202, 138, 4, 0.1)" },
        ].map(stat => (
          <div key={stat.label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, padding: "24px", display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: "0 4px 12px rgba(0,0,0,0.03)" }}>
            <div>
              <div style={{ fontSize: 13, color: "var(--muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 8 }}>{stat.label}</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: "var(--foreground)" }}>{stat.value}</div>
            </div>
            <div style={{ width: 50, height: 50, borderRadius: 12, background: stat.bg, display: "flex", alignItems: "center", justifyContent: "center", color: stat.color }}>
              {stat.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Filter & Search Bar */}
      <div style={{ display: "flex", gap: 16, alignItems: "center", background: "var(--surface)", padding: 12, borderRadius: 16, border: "1px solid var(--border)" }}>
        <div style={{ position: "relative", flex: 1 }}>
          <Search size={18} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
          <input 
            placeholder="Search projects by name, description or department..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ 
              width: "100%", padding: "12px 16px 12px 42px", border: "1px solid var(--border)", 
              borderRadius: 12, background: "var(--background)", color: "var(--foreground)",
              fontSize: 14, outline: "none", boxSizing: "border-box"
            }}
          />
        </div>
        <button style={{ background: "var(--background)", border: "1px solid var(--border)", padding: "12px 20px", borderRadius: 12, fontWeight: 600, fontSize: 14, color: "var(--foreground)", display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
          <Filter size={16} /> Filters
        </button>
      </div>

      {/* Projects Grid */}
      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: 200, color: "var(--muted)" }}>
          <RefreshCw size={24} className="animate-spin" />
        </div>
      ) : filteredProjects.length === 0 ? (
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", height: 300, background: "var(--muted-bg)", borderRadius: 24, border: "2px dashed var(--border)" }}>
          <Briefcase size={48} style={{ color: "var(--muted)", opacity: 0.5, marginBottom: 16 }} />
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>No Projects Found</h3>
          <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 8 }}>Start by creating a new project workspace</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))", gap: 24 }}>
          {filteredProjects.map(project => (
            <div 
              key={project.id} 
              className="project-card"
              style={{ 
                background: "var(--surface)", borderRadius: 24, border: "1px solid var(--border)", 
                padding: 24, display: "flex", flexDirection: "column", gap: 20,
                position: "relative", transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                boxShadow: "0 4px 12px rgba(0,0,0,0.03)"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                  <div style={{ 
                    width: 44, height: 44, borderRadius: 12, background: "var(--primary-light)", 
                    color: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center"
                  }}>
                    <Layout size={22} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, letterSpacing: "-0.2px" }}>{project.name}</h3>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                      <span style={{ background: "#e0e7ff", color: "#3730a3", padding: "2px 8px", borderRadius: 6, fontWeight: 700 }}>
                        {project.department || "No Department"}
                      </span>
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 4 }}>
                  <button onClick={() => handleEdit(project)} className="icon-btn-hover" style={{ background: "transparent", border: "none", padding: 6, cursor: "pointer", color: "var(--muted)" }}>
                    <Edit2 size={16} />
                  </button>
                  <button onClick={() => handleDelete(project.id)} className="icon-btn-hover" style={{ background: "transparent", border: "none", padding: 6, cursor: "pointer", color: "var(--danger)" }}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <p style={{ margin: 0, fontSize: 14, color: "var(--muted)", lineHeight: 1.6, height: 44, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                {project.description || "No description provided for this workspace."}
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div style={{ background: "var(--muted-bg)", padding: "12px 16px", borderRadius: 12 }}>
                  <div style={{ fontSize: 20, fontWeight: 800 }}>{project._count.tasks}</div>
                  <div style={{ fontSize: 11, color: "var(--muted)", fontWeight: 700, textTransform: "uppercase" }}>Total Tasks</div>
                </div>
                <div style={{ background: "var(--muted-bg)", padding: "12px 16px", borderRadius: 12 }}>
                  <div style={{ fontSize: 20, fontWeight: 800 }}>{new Date(project.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</div>
                  <div style={{ fontSize: 11, color: "var(--muted)", fontWeight: 700, textTransform: "uppercase" }}>Created Date</div>
                </div>
              </div>

              <div style={{ borderTop: "1px solid var(--border)", paddingTop: 20, marginTop: 4, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--primary)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800 }}>
                    {project.owner?.name?.[0] || "U"}
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 600 }}>{project.owner?.name || "Unknown"}</span>
                </div>
                <a href="/dashboard" style={{ textDecoration: "none", color: "var(--primary)", fontSize: 13, fontWeight: 800, display: "flex", alignItems: "center", gap: 4 }}>
                  Open Workspace <ExternalLink size={14} />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      {showModal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 5000, background: "rgba(0,0,0,0.5)", backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div className="animate-scale-in" style={{ background: "var(--surface)", borderRadius: 28, width: "100%", maxWidth: 500, boxShadow: "0 30px 60px rgba(0,0,0,0.3)", overflow: "hidden" }}>
            <div style={{ padding: "24px 32px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>{isEditing ? "Edit Project" : "New Project"}</h2>
              <button onClick={handleCloseModal} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted)" }}><X size={24} /></button>
            </div>
            <form onSubmit={handleSubmit} style={{ padding: 32 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <label style={{ fontSize: 12, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Project Name</label>
                  <input 
                    required
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., TML Design 2024"
                    style={{ padding: 14, borderRadius: 14, border: "1px solid var(--border)", background: "var(--background)", color: "var(--foreground)", fontSize: 15, outline: "none" }}
                  />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <label style={{ fontSize: 12, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Department</label>
                  {isAdmin ? (
                    <select 
                      required
                      value={formData.department}
                      onChange={e => setFormData({ ...formData, department: e.target.value })}
                      style={{ padding: 14, borderRadius: 14, border: "1px solid var(--border)", background: "var(--background)", color: "var(--foreground)", fontSize: 15, outline: "none" }}
                    >
                      <option value="">Select Department</option>
                      {["IT", "Mechanical Design", "R&D", "Electrical Design", "HR Admin", "Purchase", "Sales", "Controls", "Mechanical Workshop", "Electrical Workshop", "Walter", "Installation & Commissioning", "Finance"].map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  ) : (
                    <input 
                      readOnly 
                      value={userDept}
                      style={{ padding: 14, borderRadius: 14, border: "1px solid var(--border)", background: "var(--muted-bg)", color: "var(--muted)", fontSize: 15, outline: "none", cursor: "not-allowed" }}
                    />
                  )}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <label style={{ fontSize: 12, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Description</label>
                  <textarea 
                    rows={4}
                    value={formData.description}
                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Describe the scope and objectives of this project..."
                    style={{ padding: 14, borderRadius: 14, border: "1px solid var(--border)", background: "var(--background)", color: "var(--foreground)", fontSize: 15, outline: "none", resize: "none" }}
                  />
                </div>
              </div>
              <div style={{ display: "flex", gap: 12, marginTop: 32 }}>
                <button type="button" onClick={handleCloseModal} style={{ flex: 1, padding: 14, borderRadius: 14, border: "1px solid var(--border)", background: "var(--background)", fontWeight: 700, cursor: "pointer" }}>Cancel</button>
                <button 
                  type="submit" 
                  disabled={submitting}
                  style={{ 
                    flex: 2, padding: 14, borderRadius: 14, border: "none", 
                    background: "var(--primary)", color: "white", fontWeight: 700, 
                    cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 
                  }}
                >
                  {submitting ? <RefreshCw size={18} className="animate-spin" /> : (isEditing ? "Save Changes" : "Create Project")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style jsx>{`
        .project-card:hover {
          transform: translateY(-8px);
          box-shadow: 0 20px 40px rgba(0,0,0,0.08) !important;
          border-color: var(--primary) !important;
        }
        .icon-btn-hover:hover {
          transform: scale(1.1);
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-scale-in {
          animation: scaleIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
      `}</style>
    </div>
  );
}
