"use client";

import { Activity, TrendingUp, Users, Clock, CheckCircle, BarChart2 } from "lucide-react";

export default function AnalysisPage() {
  return (
    <div style={{ padding: 32, flex: 1, overflow: 'auto' }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>Project Analytics</h1>
        <p style={{ color: "var(--muted)" }}>Real-time performance metrics and department health overview</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auth-fill, minmax(300px, 1fr))', gap: 24, marginBottom: 32 }}>
        {[
          { label: "Active Projects", value: "12", icon: <Activity />, color: "var(--primary)" },
          { label: "Team Velocity", value: "84%", icon: <TrendingUp />, color: "var(--success)" },
          { label: "Resource Utilization", value: "92%", icon: <Users />, color: "var(--purple)" },
          { label: "Avg. Completion Time", value: "4.2 days", icon: <Clock />, color: "var(--warning)" },
        ].map((stat, i) => (
          <div key={i} style={{ 
            background: 'var(--surface)', padding: 24, borderRadius: 'var(--radius-lg)', 
            border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}>
            <div>
              <p style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 600, marginBottom: 4 }}>{stat.label}</p>
              <h3 style={{ fontSize: 28, fontWeight: 800 }}>{stat.value}</h3>
            </div>
            <div style={{ 
              width: 48, height: 48, borderRadius: '12px', background: `${stat.color}15`, 
              color: stat.color, display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              {stat.icon}
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        <div style={{ background: 'var(--surface)', padding: 32, borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', minHeight: 400 }}>
          <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 10 }}>
            <BarChart2 size={20} className="text-primary" /> Task Status Distribution
          </h3>
          {/* Mock Chart Area */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {[
              { label: 'Completed', length: '75%', color: 'var(--success)' },
              { label: 'In Progress', length: '45%', color: 'var(--primary)' },
              { label: 'Under Review', length: '20%', color: 'var(--purple)' },
              { label: 'Backlog', length: '30%', color: 'var(--muted)' },
            ].map((item, idx) => (
              <div key={idx}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 14 }}>
                  <span style={{ fontWeight: 500 }}>{item.label}</span>
                  <span style={{ color: 'var(--muted)' }}>{item.length}</span>
                </div>
                <div style={{ height: 8, background: 'var(--muted-bg)', borderRadius: 10, overflow: 'hidden' }}>
                  <div style={{ width: item.length, height: '100%', background: item.color, borderRadius: 10 }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ background: 'var(--surface)', padding: 32, borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', minHeight: 400 }}>
          <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Activity size={20} className="text-primary" /> Productivity Index
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 280, flexDirection: 'column' }}>
            <div style={{ 
              width: 180, height: 180, borderRadius: '50%', border: '10px solid var(--muted-bg)', 
              display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative'
            }}>
               <div style={{ 
                position: 'absolute', top: -10, left: -10, right: -10, bottom: -10, 
                borderRadius: '50%', border: '10px solid var(--primary)', borderBottomColor: 'transparent',
                transform: 'rotate(25deg)'
              }}></div>
              <div style={{ textAlign: 'center' }}>
                <span style={{ fontSize: 36, fontWeight: 800, color: 'var(--primary)' }}>8.4</span>
                <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>+12% this week</p>
              </div>
            </div>
            <div style={{ marginTop: 24, padding: '12px 24px', background: 'var(--primary-light)', color: 'var(--primary)', borderRadius: 'var(--radius-md)', fontSize: 14, fontWeight: 600 }}>
              Peak Performance Detected
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
