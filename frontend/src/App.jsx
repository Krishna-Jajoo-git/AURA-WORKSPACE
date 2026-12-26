import React, { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import API from './api/axios';
import LandingDashboard from './pages/LandingDashboard';
import UserProfile from './components/UserProfile';
import AuraVault from './components/vault/AuraVault';
import ProjectInventory from './components/ProjectInventory';
import { Sparkles, Database, Terminal, Shield, ArrowUpRight } from 'lucide-react';
import { SocketProvider } from './context/SocketContext';

function Dashboard({ user, onLogout }) {
  const workspaceApps = [
    {
      id: 'vault',
      title: 'Aura Vault',
      subtitle: 'AI Developer Assistant',
      desc: 'Multimodal code reasoning, slash commands, and workspace assistant powered by Gemini.',
      icon: Sparkles,
      active: true,
      onClick: () => window.open('/vault', '_blank', 'noopener,noreferrer'),
    },
    {
      id: 'db',
      title: 'Data Engine',
      subtitle: 'Text-to-SQL & Schema Studio',
      desc: 'Read-only PostgreSQL and MCP query grid driven by natural language.',
      icon: Database,
      active: false,
    },
    {
      id: 'terminal',
      title: 'Cloud Shell',
      subtitle: 'Container CLI',
      desc: 'Isolated execution environment for fast prototyping.',
      icon: Terminal,
      active: false,
    },
    {
      id: 'sentinel',
      title: 'API Sentinel',
      subtitle: 'Quotas, Health & Security',
      desc: 'Per-project external API limits, latency tracking, and alert history.',
      icon: Shield,
      active: false,
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)] flex flex-col antialiased">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 h-14 border-b border-[var(--color-rule)] bg-[var(--color-paper)]/90 backdrop-blur-sm px-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="font-display font-medium text-sm tracking-tight text-[var(--color-ink)]">
            Aura Workspace
          </span>
          <span className="font-measured text-[11px] px-1.5 py-0.5 rounded bg-[var(--color-paper-2)] text-[var(--color-muted)] border border-[var(--color-rule)]">
            v1.0
          </span>
        </div>

        <UserProfile user={user} onLogout={onLogout} />
      </header>

      {/* Workspace Hub */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-12 flex flex-col justify-center">
        <div className="mb-8 space-y-1.5">
          <h2 className="font-display text-3xl font-medium tracking-[-0.02em] text-[var(--color-ink)]">
            Workspace Dashboard
          </h2>
          <p className="text-sm text-[var(--color-muted)]">
            Launch an active tool or inspect upcoming modules.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-[var(--color-rule)] border border-[var(--color-rule)] rounded-[var(--radius-card)] overflow-hidden">
          {workspaceApps.map((app) => {
            const Icon = app.icon;
            return (
              <div
                key={app.id}
                onClick={app.active ? app.onClick : undefined}
                className={`group p-6 bg-[var(--color-paper-2)] transition-colors duration-150 flex flex-col justify-between ${
                  app.active
                    ? 'hover:bg-[var(--color-paper-3)] cursor-pointer'
                    : 'opacity-60 cursor-not-allowed'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className={`p-2.5 rounded-[var(--radius-pill)] border ${
                        app.active
                          ? 'bg-[var(--color-accent-soft)] border-[var(--color-accent)]/40 text-[var(--color-accent)]'
                          : 'bg-[var(--color-paper-3)] border-[var(--color-rule)] text-[var(--color-cool)]'
                      }`}
                    >
                      <Icon size={18} />
                    </div>
                    {app.active ? (
                      <div className="w-7 h-7 rounded-[var(--radius-pill)] bg-[var(--color-paper-3)] border border-[var(--color-rule-2)] flex items-center justify-center text-[var(--color-ink-2)] group-hover:border-[var(--color-accent)] group-hover:text-[var(--color-accent)] transition-colors">
                        <ArrowUpRight size={14} />
                      </div>
                    ) : (
                      <span className="text-xs font-medium px-2 py-0.5 rounded bg-[var(--color-cool-soft)] border border-[var(--color-rule)] text-[var(--color-cool)]">
                        Planned
                      </span>
                    )}
                  </div>

                  <h3 className="font-display font-medium text-lg text-[var(--color-ink)] mb-0.5">
                    {app.title}
                  </h3>
                  <p className="text-xs font-medium text-[var(--color-muted)] mb-2">{app.subtitle}</p>
                  <p className="text-sm text-[var(--color-ink-2)] leading-relaxed">{app.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <ProjectInventory />
      </main>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUserSession = async () => {
      try {
        const res = await API.get('/users/me');
        if (res.data?.success) {
          setUser(res.data.user);
        }
      } catch (err) {
        if (err.response?.status !== 401) {
          console.error('Session Check Error:', err);
        }
      } finally {
        setLoading(false);
      }
    };
    checkUserSession();
  }, []);

  const handleLogout = async () => {
    try {
      const res = await API.post('/users/logout');
      if (res.data?.success) {
        setUser(null);
      }
    } catch (err) {
      console.error('Logout Error:', err);
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[var(--color-paper)]">
        <div className="w-5 h-5 rounded-full border-2 border-[var(--color-accent)] border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <SocketProvider user={user}>
      <Routes>
        <Route
          path="/"
          element={
            !user ? (
              <LandingDashboard onLoginSuccess={(userData) => setUser(userData)} />
            ) : (
              <Dashboard user={user} onLogout={handleLogout} />
            )
          }
        />
        <Route path="/vault" element={<AuraVault />} />
      </Routes>
    </SocketProvider>
  );
}
