import React, { useState } from 'react';
import AuthPage from './AuthPage';
import { Sparkles, Database, Shield, Terminal, ArrowRight, X, Check } from 'lucide-react';

const PREVIEW_TABS = [
  {
    id: 'vault',
    label: 'Aura Vault',
    status: 'Live',
    statusTone: 'ok',
    command: '/refactor authMiddleware.js',
    summary: 'Dual-tier Gemini reasoning with automatic failover, syntax-highlighted diffs, and signed session history.',
    lines: [
      { kind: 'meta', text: 'engine: gemini-3.7-flash · thinking: 2048 · session: hmac-sha256' },
      { kind: 'minus', text: '- if (!req.headers.cookie) return res.sendStatus(401);' },
      { kind: 'plus', text: '+ const token = req.cookies?.aura_session;' },
      { kind: 'plus', text: '+ if (!token) return res.status(401).json({ error: "Unauthorized" });' },
    ],
  },
  {
    id: 'data',
    label: 'Data Engine',
    status: 'Planned',
    statusTone: 'cool',
    command: 'NL -> SQL: "50 users with 70 marks"',
    summary: 'Plain-English queries execute through each project’s read-only MCP tool and render straight to the main grid.',
    lines: [
      { kind: 'meta', text: 'mode: read-only transaction · limit: 200 · timeout: 5000ms' },
      { kind: 'code', text: 'SELECT id, name, email, marks FROM users WHERE marks >= 70 LIMIT 50;' },
      { kind: 'plus', text: 'returned 50 rows in 14 ms (DB credentials kept inside project)' },
    ],
  },
  {
    id: 'sentinel',
    label: 'API Sentinel',
    status: 'Planned',
    statusTone: 'cool',
    command: 'project: store-api · quota watch',
    summary: 'Tracks per-project external API limits, 429 spikes, and WebSocket failover events without collecting keys.',
    lines: [
      { kind: 'meta', text: 'gemini: 180 / 250 calls (resets 6h) · smtp: 40 / 500 calls (healthy)' },
      { kind: 'code', text: 'GET /api/orders   p95: 118 ms   5xx: 0.0%' },
      { kind: 'plus', text: 'alert threshold: 80% quota · active uptime checks enabled' },
    ],
  },
];

const MODULE_ROWS = [
  {
    name: 'Aura Vault',
    role: 'AI Developer Copilot',
    state: 'Live',
    detail: 'Dual-tier Gemini failover, slash commands (/explain, /refactor, /optimize, /test), FTS search, and .md export.',
    icon: Sparkles,
  },
  {
    name: 'Project Inventory & MCP Host',
    role: 'Core Control Plane',
    state: 'In Progress',
    detail: 'Register deployed apps by URL, approve once via aura-connector, and store scoped tokens with AES-256-GCM.',
    icon: Terminal,
  },
  {
    name: 'Data Engine (Text-to-SQL)',
    role: 'Read-Only Grid',
    state: 'Planned',
    detail: 'Convert natural language into parameterized SQL executed through your project’s read-only MCP database tool.',
    icon: Database,
  },
  {
    name: 'API Sentinel & Quotas',
    role: 'Health & Limits',
    state: 'Planned',
    detail: 'Monitor per-project external API limits, p50/p95 latency, uptime checks, and real-time WebSocket alerts.',
    icon: Shield,
  },
];

export default function LandingDashboard({ onLoginSuccess }) {
  const [activePreview, setActivePreview] = useState('vault');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const currentTab = PREVIEW_TABS.find((t) => t.id === activePreview) || PREVIEW_TABS[0];

  const openAuth = () => setAuthModalOpen(true);

  return (
    <div className="min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)]">
      {/* Floating / Hairline Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--color-rule)] bg-[var(--color-paper)]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-display text-base font-medium tracking-tight text-[var(--color-ink)]">
              Aura Workspace
            </span>
            <span className="font-measured text-xs px-2 py-0.5 rounded bg-[var(--color-paper-2)] border border-[var(--color-rule)] text-[var(--color-muted)]">
              v1.0
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm text-[var(--color-muted)]">
            <a href="#preview" className="hover:text-[var(--color-ink)] transition-colors">
              Overview
            </a>
            <a href="#before-after" className="hover:text-[var(--color-ink)] transition-colors">
              Workflow
            </a>
            <a href="#modules" className="hover:text-[var(--color-ink)] transition-colors">
              Modules
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={openAuth}
              className="px-3.5 py-2 rounded-[var(--radius-pill)] border border-[var(--color-rule-2)] bg-[var(--color-paper-2)] text-sm font-medium text-[var(--color-ink)] hover:border-[var(--color-accent)] transition-colors cursor-pointer"
            >
              Sign in
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6">
        {/* Hero: Above the fold at 1280x800 */}
        <section id="preview" className="py-12 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-5 pt-2">
            <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-[-0.03em] leading-[1.04] text-[var(--color-ink)]">
              One control panel for every app you ship.
            </h1>

            <p className="text-base leading-relaxed text-[var(--color-ink-2)]">
              Connect your deployed projects once over MCP to inspect schemas, track API limits, and debug failures in one place.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={openAuth}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-pill)] bg-[var(--color-accent)] text-[var(--color-accent-ink)] text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
              >
                <span>Sign in to Workspace</span>
                <ArrowRight size={15} />
              </button>

              <a
                href="#auth-panel"
                className="px-4 py-2.5 rounded-[var(--radius-pill)] border border-[var(--color-rule-2)] bg-[var(--color-paper-2)] text-sm font-medium text-[var(--color-ink)] hover:border-[var(--color-ink-2)] transition-colors"
              >
                Create account
              </a>
            </div>

            <p className="text-xs text-[var(--color-muted)] pt-1">
              Self-hosted Node, Express 5, React 19, and PostgreSQL 16. Preview below shows sample instrument output.
            </p>
          </div>

          {/* Signature: Interactive Pre-Login Console Instrument Switcher */}
          <div className="lg:col-span-7 rounded-[var(--radius-card)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--color-rule)] bg-[var(--color-paper-3)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {PREVIEW_TABS.map((tab) => {
                  const isActive = tab.id === activePreview;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActivePreview(tab.id)}
                      className={`px-3 py-1.5 rounded-[var(--radius-pill)] text-xs font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[var(--color-cool-soft)] text-[var(--color-cool)] border border-[var(--color-rule-2)]'
                          : 'text-[var(--color-muted)] hover:text-[var(--color-ink)] border border-transparent'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <span
                className={`text-xs font-medium px-2 py-0.5 rounded border border-[var(--color-rule)] ${
                  currentTab.statusTone === 'ok'
                    ? 'bg-[var(--color-ok-soft)] text-[var(--color-ok)]'
                    : 'bg-[var(--color-cool-soft)] text-[var(--color-cool)]'
                }`}
              >
                {currentTab.status}
              </span>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-[var(--color-ink-2)]">{currentTab.summary}</p>
              </div>

              <div className="rounded-[var(--radius-pill)] border border-[var(--color-rule)] bg-[var(--color-paper-3)] overflow-hidden">
                <div className="px-3.5 py-2 border-b border-[var(--color-rule)] font-measured text-xs text-[var(--color-cool)]">
                  {currentTab.command}
                </div>
                <div className="py-2 font-measured text-xs leading-6">
                  {currentTab.lines.map((line, idx) => {
                    let rowStyle = 'text-[var(--color-ink-2)]';
                    if (line.kind === 'meta') rowStyle = 'text-[var(--color-muted)]';
                    if (line.kind === 'minus') rowStyle = 'bg-[var(--color-bad-soft)] text-[var(--color-bad)]';
                    if (line.kind === 'plus') rowStyle = 'bg-[var(--color-ok-soft)] text-[var(--color-ok)]';
                    return (
                      <div key={idx} className={`px-3.5 whitespace-pre-wrap ${rowStyle}`}>
                        {line.text}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Before & After Comparison */}
        <section id="before-after" className="py-10 border-t border-[var(--color-rule)]">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-medium tracking-[-0.02em] text-[var(--color-ink)]">
              Before and after connecting a project
            </h2>
            <p className="text-sm text-[var(--color-muted)] mt-1">
              Each deployed app keeps its own database and server—Aura reads only the scoped MCP tools you approve.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-[var(--color-rule)] border border-[var(--color-rule)] rounded-[var(--radius-card)] overflow-hidden">
            <div className="bg-[var(--color-paper-2)] p-6 space-y-3">
              <div className="text-sm font-medium text-[var(--color-bad)]">Without Aura Workspace</div>
              <ul className="space-y-2 text-sm text-[var(--color-muted)]">
                <li>Switch between separate admin logins, DB clients, and AI chat tabs.</li>
                <li>Spot upstream 429 quota failures only after users report errors.</li>
                <li>Copy stack traces and schemas manually into external prompts.</li>
              </ul>
            </div>

            <div className="bg-[var(--color-paper-2)] p-6 space-y-3">
              <div className="text-sm font-medium text-[var(--color-ok)]">With Aura Workspace</div>
              <ul className="space-y-2 text-sm text-[var(--color-ink-2)]">
                <li className="flex items-start gap-2">
                  <Check size={15} className="text-[var(--color-ok)] shrink-0 mt-0.5" />
                  <span>Select an active project once to sync AI, schemas, and alerts.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check size={15} className="text-[var(--color-ok)] shrink-0 mt-0.5" />
                  <span>Store scoped tokens encrypted with AES-256-GCM, never raw passwords.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check size={15} className="text-[var(--color-ok)] shrink-0 mt-0.5" />
                  <span>Run read-only queries and confirmed admin actions from one interface.</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Core Modules */}
        <section id="modules" className="py-10 border-t border-[var(--color-rule)]">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-medium tracking-[-0.02em] text-[var(--color-ink)]">
              Workspace modules
            </h2>
            <p className="text-sm text-[var(--color-muted)] mt-1">
              Sign in below to launch active tools immediately.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-[var(--color-rule)] border border-[var(--color-rule)] rounded-[var(--radius-card)] overflow-hidden">
            {MODULE_ROWS.map((mod) => {
              const Icon = mod.icon;
              const isLive = mod.state === 'Live';
              return (
                <div key={mod.name} className="bg-[var(--color-paper-2)] p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Icon size={16} className={isLive ? 'text-[var(--color-accent)]' : 'text-[var(--color-cool)]'} />
                        <h3 className="font-display text-lg font-medium text-[var(--color-ink)]">{mod.name}</h3>
                      </div>
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded border border-[var(--color-rule)] ${
                          isLive
                            ? 'bg-[var(--color-ok-soft)] text-[var(--color-ok)]'
                            : 'bg-[var(--color-cool-soft)] text-[var(--color-cool)]'
                        }`}
                      >
                        {mod.state}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[var(--color-muted)]">{mod.role}</p>
                    <p className="text-sm text-[var(--color-ink-2)] leading-relaxed">{mod.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Sign-in Band */}
        <section id="auth-panel" className="py-12 border-t border-[var(--color-rule)] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-3">
            <h2 className="font-display text-3xl font-medium tracking-[-0.02em] text-[var(--color-ink)]">
              Enter your workspace
            </h2>
            <p className="text-sm text-[var(--color-ink-2)] leading-relaxed max-w-md">
              Sign in with Google or your verified email to open Aura Vault, manage sessions, and connect your deployed projects.
            </p>
          </div>

          <div className="lg:col-span-6 flex justify-start lg:justify-end">
            <AuthPage onLoginSuccess={onLoginSuccess} />
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--color-rule)] mt-8">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[var(--color-muted)]">
          <span>Aura Workspace · Developer Mission Control</span>
          <span>PostgreSQL 16 · Express 5 · React 19</span>
        </div>
      </footer>

      {/* Quick Sign-In Modal */}
      {authModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Sign in to Aura Workspace"
        >
          <div className="relative w-full max-w-[400px]">
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              aria-label="Close sign in dialog"
              className="absolute -top-10 right-0 p-1.5 rounded-[var(--radius-pill)] bg-[var(--color-paper-2)] border border-[var(--color-rule-2)] text-[var(--color-ink)] hover:border-[var(--color-accent)] cursor-pointer"
            >
              <X size={16} />
            </button>
            <AuthPage onLoginSuccess={onLoginSuccess} />
          </div>
        </div>
      )}
    </div>
  );
}
