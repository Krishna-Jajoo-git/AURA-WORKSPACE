import React, { useState, useEffect, useCallback } from 'react';
import { fetchProjects, createProject, deleteProject, connectProject } from '../api/projectApi';
import { Plus, Trash2, ExternalLink, RefreshCw, AlertCircle, FolderGit2, X, Link2 } from 'lucide-react';

/**
 * Project Inventory panel for registering, listing, and removing deployed apps
 * inside the authenticated Workspace Dashboard.
 */
export default function ProjectInventory() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [mcpUrl, setMcpUrl] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [connectingId, setConnectingId] = useState(null);
  const [connectCode, setConnectCode] = useState('');
  const [connectMcpUrl, setConnectMcpUrl] = useState('');
  const [connectSubmitting, setConnectSubmitting] = useState(false);
  const [connectError, setConnectError] = useState(null);

  const loadProjects = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchProjects();
      if (data.success) {
        setProjects(data.projects || []);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load your project inventory.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const initLoad = async () => {
      try {
        const data = await fetchProjects();
        if (!cancelled && data.success) {
          setProjects(data.projects || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.error || 'Could not load your project inventory.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    initLoad();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    setSubmitting(true);

    try {
      const data = await createProject({ name, description, baseUrl, mcpUrl });
      if (data.success && data.project) {
        setProjects((prev) => [data.project, ...prev]);
        setName('');
        setBaseUrl('');
        setMcpUrl('');
        setDescription('');
        setShowForm(false);
      }
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to register project.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (projectId) => {
    if (deletingId) return;
    setDeletingId(projectId);
    try {
      const data = await deleteProject(projectId);
      if (data.success) {
        setProjects((prev) => prev.filter((p) => p.id !== projectId));
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete project.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleConnect = async (e, projectId) => {
    e.preventDefault();
    if (connectSubmitting) return;
    setConnectError(null);
    setConnectSubmitting(true);

    try {
      const data = await connectProject(projectId, {
        code: connectCode,
        mcpUrl: connectMcpUrl,
      });
      if (data.success && data.project) {
        setProjects((prev) => prev.map((p) => (p.id === projectId ? data.project : p)));
        setConnectingId(null);
        setConnectCode('');
        setConnectMcpUrl('');
      }
    } catch (err) {
      setConnectError(err.response?.data?.error || 'Failed to connect project.');
    } finally {
      setConnectSubmitting(false);
    }
  };

  return (
    <section className="mt-10 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-medium text-[var(--color-ink)]">
            Project Inventory
          </h3>
          <p className="text-xs text-[var(--color-muted)] mt-0.5">
            Register deployed apps to connect over MCP, monitor limits, and query data.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setShowForm((prev) => !prev);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[var(--radius-pill)] bg-[var(--color-accent)] text-[var(--color-accent-ink)] text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
        >
          {showForm ? <X size={14} /> : <Plus size={14} />}
          <span>{showForm ? 'Cancel' : 'Add project'}</span>
        </button>
      </div>

      {/* Add Project Form */}
      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-[var(--radius-card)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-5 space-y-3"
        >
          {formError && (
            <div className="p-2.5 rounded-[var(--radius-pill)] bg-[var(--color-bad-soft)] border border-[var(--color-bad)]/40 text-[var(--color-bad)] text-xs flex items-center gap-2">
              <AlertCircle size={14} className="shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--color-muted)] mb-1">
                Project Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Store API"
                className="w-full px-3 py-2 rounded-[var(--radius-pill)] bg-[var(--color-paper-3)] border border-[var(--color-rule-2)] text-sm text-[var(--color-ink)] placeholder-[var(--color-muted)] focus:outline-none focus:border-[var(--color-accent)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--color-muted)] mb-1">
                App URL *
              </label>
              <input
                type="url"
                required
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="https://store.example.com"
                className="w-full px-3 py-2 rounded-[var(--radius-pill)] bg-[var(--color-paper-3)] border border-[var(--color-rule-2)] text-sm text-[var(--color-ink)] placeholder-[var(--color-muted)] focus:outline-none focus:border-[var(--color-accent)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--color-muted)] mb-1">
                MCP Endpoint (optional)
              </label>
              <input
                type="url"
                value={mcpUrl}
                onChange={(e) => setMcpUrl(e.target.value)}
                placeholder="https://store.example.com/aura-mcp"
                className="w-full px-3 py-2 rounded-[var(--radius-pill)] bg-[var(--color-paper-3)] border border-[var(--color-rule-2)] text-sm text-[var(--color-ink)] placeholder-[var(--color-muted)] focus:outline-none focus:border-[var(--color-accent)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--color-muted)] mb-1">
                Description (optional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Orders & inventory backend"
                className="w-full px-3 py-2 rounded-[var(--radius-pill)] bg-[var(--color-paper-3)] border border-[var(--color-rule-2)] text-sm text-[var(--color-ink)] placeholder-[var(--color-muted)] focus:outline-none focus:border-[var(--color-accent)]"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-[var(--radius-pill)] bg-[var(--color-accent)] text-[var(--color-accent-ink)] text-xs font-medium hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save project'}
            </button>
          </div>
        </form>
      )}

      {/* Loading State */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-[var(--color-rule)] border border-[var(--color-rule)] rounded-[var(--radius-card)] overflow-hidden">
          {[1, 2].map((n) => (
            <div key={n} className="p-5 bg-[var(--color-paper-2)] space-y-3 animate-pulse">
              <div className="h-4 w-1/3 rounded bg-[var(--color-paper-3)]" />
              <div className="h-3 w-2/3 rounded bg-[var(--color-paper-3)]" />
              <div className="h-3 w-1/2 rounded bg-[var(--color-paper-3)]" />
            </div>
          ))}
        </div>
      )}

      {/* Error State with Retry */}
      {!loading && error && (
        <div className="rounded-[var(--radius-card)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-6 text-center space-y-3">
          <div className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-bad)]">
            <AlertCircle size={16} />
            <span>Couldn&apos;t load projects</span>
          </div>
          <p className="text-xs text-[var(--color-muted)]">{error}</p>
          <button
            type="button"
            onClick={loadProjects}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[var(--radius-pill)] border border-[var(--color-rule-2)] bg-[var(--color-paper-3)] text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-accent)] cursor-pointer"
          >
            <RefreshCw size={13} />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && projects.length === 0 && (
        <div className="rounded-[var(--radius-card)] border border-dashed border-[var(--color-rule-2)] bg-[var(--color-paper-2)] p-8 text-center space-y-3">
          <div className="w-9 h-9 mx-auto rounded-[var(--radius-pill)] bg-[var(--color-paper-3)] border border-[var(--color-rule)] flex items-center justify-center text-[var(--color-cool)]">
            <FolderGit2 size={18} />
          </div>
          <div>
            <h4 className="font-display text-base font-medium text-[var(--color-ink)]">No projects yet</h4>
            <p className="text-xs text-[var(--color-muted)] mt-1">
              Add your first deployed app URL to start tracking it from Aura Workspace.
            </p>
          </div>
          {!showForm && (
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[var(--radius-pill)] bg-[var(--color-accent)] text-[var(--color-accent-ink)] text-xs font-medium hover:opacity-90 cursor-pointer"
            >
              <Plus size={14} />
              <span>Register first project</span>
            </button>
          )}
        </div>
      )}

      {/* Loaded Projects Grid */}
      {!loading && !error && projects.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-[var(--color-rule)] border border-[var(--color-rule)] rounded-[var(--radius-card)] overflow-hidden">
          {projects.map((project) => (
            <div
              key={project.id}
              className="p-5 bg-[var(--color-paper-2)] flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-base font-medium text-[var(--color-ink)] truncate">
                    {project.name}
                  </h4>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded border border-[var(--color-rule)] ${
                        project.status === 'connected'
                          ? 'bg-[var(--color-ok-soft)] text-[var(--color-ok)]'
                          : 'bg-[var(--color-cool-soft)] text-[var(--color-cool)]'
                      }`}
                    >
                      {project.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(project.id)}
                      disabled={deletingId === project.id}
                      aria-label={`Delete ${project.name}`}
                      className="p-1 rounded text-[var(--color-muted)] hover:text-[var(--color-bad)] disabled:opacity-40 cursor-pointer"
                      title="Delete project"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {project.description && (
                  <p className="text-xs text-[var(--color-ink-2)]">{project.description}</p>
                )}

                <div className="space-y-1 pt-1 font-measured text-xs">
                  <a
                    href={project.base_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--color-cool)] hover:underline break-all"
                  >
                    <span>{project.base_url}</span>
                    <ExternalLink size={11} />
                  </a>
                  {project.mcp_url && (
                    <div className="text-[var(--color-muted)] break-all">
                      MCP: {project.mcp_url}
                    </div>
                  )}
                </div>

                {Array.isArray(project.capabilities) && project.capabilities.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {project.capabilities.map((cap) => (
                      <span
                        key={cap.name}
                        title={cap.description || cap.name}
                        className={`font-measured text-[11px] px-2 py-0.5 rounded border border-[var(--color-rule)] ${
                          cap.classification === 'admin'
                            ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                            : 'bg-[var(--color-cool-soft)] text-[var(--color-cool)]'
                        }`}
                      >
                        {cap.name}
                      </span>
                    ))}
                  </div>
                )}

                {connectingId === project.id && (
                  <form
                    onSubmit={(e) => handleConnect(e, project.id)}
                    className="mt-3 p-3 rounded-[var(--radius-pill)] border border-[var(--color-rule)] bg-[var(--color-paper-3)] space-y-2"
                  >
                    {connectError && (
                      <p className="text-[11px] text-[var(--color-bad)]">{connectError}</p>
                    )}
                    <input
                      type="text"
                      required
                      value={connectCode}
                      onChange={(e) => setConnectCode(e.target.value)}
                      placeholder="Paste one-time approval code"
                      className="w-full px-2.5 py-1.5 rounded bg-[var(--color-paper-2)] border border-[var(--color-rule-2)] text-xs font-measured text-[var(--color-ink)] placeholder-[var(--color-muted)] focus:outline-none focus:border-[var(--color-accent)]"
                    />
                    {!project.mcp_url && (
                      <input
                        type="url"
                        value={connectMcpUrl}
                        onChange={(e) => setConnectMcpUrl(e.target.value)}
                        placeholder="MCP URL (optional, defaults to /aura-mcp)"
                        className="w-full px-2.5 py-1.5 rounded bg-[var(--color-paper-2)] border border-[var(--color-rule-2)] text-xs text-[var(--color-ink)] placeholder-[var(--color-muted)] focus:outline-none focus:border-[var(--color-accent)]"
                      />
                    )}
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setConnectingId(null);
                          setConnectError(null);
                        }}
                        className="px-2.5 py-1 text-[11px] text-[var(--color-muted)] hover:text-[var(--color-ink)] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={connectSubmitting}
                        className="px-3 py-1 rounded bg-[var(--color-accent)] text-[var(--color-accent-ink)] text-[11px] font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer"
                      >
                        {connectSubmitting ? 'Connecting...' : 'Verify & Connect'}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              <div className="flex items-center justify-between text-[11px] text-[var(--color-muted)] pt-2 border-t border-[var(--color-rule)]">
                <span>{project.hasToken ? 'Scoped token stored' : 'URL only'}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConnectError(null);
                      setConnectCode('');
                      setConnectMcpUrl(project.mcp_url || '');
                      setConnectingId(connectingId === project.id ? null : project.id);
                    }}
                    className="inline-flex items-center gap-1 text-[var(--color-accent)] hover:underline cursor-pointer"
                  >
                    <Link2 size={11} />
                    <span>{project.status === 'connected' ? 'Reconnect' : 'Connect MCP'}</span>
                  </button>
                  <span className="font-measured">{project.transport || 'streamable-http'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
