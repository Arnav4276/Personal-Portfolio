import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Inbox,
  KeyRound,
  Layers,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AnalyticsSummary,
  ContactMessageRecord,
  PortfolioBundle,
} from '../types/portfolio';
import {
  adminLogin,
  adminMutate,
  fetchAdminOverview,
  fetchAdminStatus,
} from '../lib/api';

interface AdminStudioModalProps {
  open: boolean;
  onClose: () => void;
  onPortfolioUpdated: () => void;
}

type StudioTab = 'analytics' | 'inbox' | 'content';

export const AdminStudioModal: React.FC<AdminStudioModalProps> = ({
  open,
  onClose,
  onPortfolioUpdated,
}) => {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [token, setToken] = useState<string | null>(() =>
    sessionStorage.getItem('arnav_admin_token')
  );
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<StudioTab>('analytics');
  const [overview, setOverview] = useState<{
    portfolio: PortfolioBundle;
    messages: ContactMessageRecord[];
    analytics: AnalyticsSummary;
  } | null>(null);

  // Quick-add form states
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState('AI & Machine Learning');
  const [newProjName, setNewProjName] = useState('');
  const [newProjDesc, setNewProjDesc] = useState('');
  const [newProjRepo, setNewProjRepo] = useState('');
  const [newProjLiveUrl, setNewProjLiveUrl] = useState('');
  const [newProjDomain, setNewProjDomain] = useState('Machine Learning');

  const loadOverview = async (activeToken: string) => {
    try {
      const data = await fetchAdminOverview(activeToken);
      setOverview(data);
      setError(null);
    } catch {
      sessionStorage.removeItem('arnav_admin_token');
      setToken(null);
    }
  };

  useEffect(() => {
    if (!open) return;
    fetchAdminStatus()
      .then((res) => setConfigured(res.configured))
      .catch(() => setConfigured(false));
    if (token) {
      loadOverview(token);
    }
  }, [open, token]);

  if (!open) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await adminLogin(password);
      sessionStorage.setItem('arnav_admin_token', res.token);
      setToken(res.token);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    }
  };

  const runAction = async (
    path: string,
    method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    body?: unknown
  ) => {
    if (!token) return;
    try {
      await adminMutate(token, path, method, body);
      await loadOverview(token);
      onPortfolioUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#0b0b0b] border border-[#2c2c2c] rounded-2xl max-w-5xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#222] bg-[#111] flex items-center justify-between">
          <div>
            <span className="text-[10px] code-font text-[var(--accent)] uppercase tracking-widest">
              Owner Dynamic CMS &amp; Telemetry
            </span>
            <h3 className="text-lg font-bold text-white">Portfolio Admin Studio</h3>
          </div>
          <div className="flex items-center gap-3">
            {token && (
              <button
                type="button"
                onClick={() => {
                  sessionStorage.removeItem('arnav_admin_token');
                  setToken(null);
                  setOverview(null);
                }}
                className="text-xs code-font text-gray-400 hover:text-white"
              >
                Logout
              </button>
            )}
            <button type="button" onClick={onClose} className="text-gray-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {configured === false && (
            <div className="max-w-lg mx-auto my-8 p-6 rounded-2xl bg-[#121212] border border-[#2a2a2a] space-y-3">
              <div className="flex items-center gap-2 text-[var(--accent)] font-bold">
                <KeyRound className="w-5 h-5" />
                Admin Password Not Configured
              </div>
              <p className="text-sm text-gray-300 leading-relaxed">
                To unlock live CMS editing, contact inbox management, and private telemetry, add{' '}
                <code className="code-font text-white bg-black px-1.5 py-0.5 rounded">
                  ADMIN_PASSWORD=your_secure_password
                </code>{' '}
                to your <code className="code-font text-white">.env</code> file and restart the server.
              </p>
            </div>
          )}

          {configured && !token && (
            <form onSubmit={handleLogin} className="max-w-sm mx-auto my-10 space-y-4">
              <p className="text-sm text-gray-300">
                Sign in with your <span className="code-font text-white">ADMIN_PASSWORD</span> to manage dynamic portfolio records.
              </p>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password..."
                className="w-full bg-[#060606] border border-[#333] focus:border-[var(--accent)] rounded-xl px-4 py-3 text-white outline-none"
              />
              {error && <p className="text-xs text-red-400">{error}</p>}
              <button
                type="submit"
                className="w-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-bold py-3 rounded-xl text-sm transition"
              >
                Unlock Studio
              </button>
            </form>
          )}

          {token && overview && (
            <div className="space-y-6">
              {/* Studio Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222] pb-4">
                <div className="flex gap-2">
                  {(
                    [
                      ['analytics', 'Live Analytics', BarChart3],
                      ['inbox', `Inbox (${overview.messages.length})`, Inbox],
                      ['content', 'Dynamic Content', Layers],
                    ] as [StudioTab, string, React.FC<{ className?: string }>][]
                  ).map(([id, label, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTab(id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition ${
                        tab === id
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                          : 'bg-[#111] border-[#262626] text-gray-400 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => runAction('/api/admin/reset-seed', 'POST')}
                  className="px-3 py-1.5 rounded-lg border border-[#333] hover:border-[var(--accent)] text-xs text-gray-300 flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[var(--accent)]" />
                  Restore Verified Seed
                </button>
              </div>

              {error && <p className="text-xs text-red-400">{error}</p>}

              {tab === 'analytics' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[
                      ['Page Views', overview.analytics.page_views],
                      ['Unique Sessions', overview.analytics.unique_sessions],
                      ['Resume Downloads', overview.analytics.resume_downloads],
                      ['QUASAR Queries', overview.analytics.quasar_queries],
                    ].map(([label, val]) => (
                      <div
                        key={String(label)}
                        className="p-4 rounded-xl bg-[#111] border border-[#242424]"
                      >
                        <p className="text-[11px] code-font text-gray-500">{label}</p>
                        <p className="text-2xl font-black text-white mt-1">{val}</p>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 rounded-xl bg-[#111] border border-[#242424]">
                    <p className="text-xs font-bold code-font text-gray-400 mb-3">
                      TOP INTERACTED TARGETS
                    </p>
                    <div className="space-y-2">
                      {overview.analytics.top_targets.map((item) => (
                        <div
                          key={item.target}
                          className="flex items-center justify-between text-xs py-1 border-b border-[#1d1d1d] last:border-0"
                        >
                          <span className="text-gray-200">{item.target}</span>
                          <span className="code-font text-[var(--accent)]">{item.count}</span>
                        </div>
                      ))}
                      {overview.analytics.top_targets.length === 0 && (
                        <p className="text-xs text-gray-500">No interactions recorded yet.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'inbox' && (
                <div className="space-y-3">
                  {overview.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className="p-4 rounded-xl bg-[#111] border border-[#262626] space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-xs code-font text-[var(--accent)] mr-2">
                            {msg.reference_id}
                          </span>
                          <span className="font-bold text-white text-sm">{msg.name}</span>{' '}
                          <span className="text-xs text-gray-400">&lt;{msg.email}&gt;</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={msg.status}
                            onChange={(e) =>
                              runAction(`/api/admin/messages/${msg.id}`, 'PATCH', {
                                status: e.target.value,
                              })
                            }
                            className="bg-[#080808] border border-[#333] rounded px-2 py-1 text-xs text-gray-200"
                          >
                            <option value="unread">unread</option>
                            <option value="read">read</option>
                            <option value="archived">archived</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => runAction(`/api/admin/messages/${msg.id}`, 'DELETE')}
                            className="p-1 text-gray-500 hover:text-red-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs font-semibold text-gray-300">{msg.subject}</p>
                      <p className="text-sm text-gray-300">{msg.message}</p>
                    </div>
                  ))}
                  {overview.messages.length === 0 && (
                    <p className="text-sm text-gray-500 text-center py-8">
                      No contact messages received yet.
                    </p>
                  )}
                </div>
              )}

              {tab === 'content' && (
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Add Skill */}
                  <div className="p-4 rounded-xl bg-[#111] border border-[#252525] space-y-3">
                    <h4 className="text-sm font-bold text-white">Skills ({overview.portfolio.skills.length})</h4>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={newSkillName}
                        onChange={(e) => setNewSkillName(e.target.value)}
                        placeholder="Skill name"
                        className="flex-1 bg-[#070707] border border-[#333] rounded-lg px-3 py-1.5 text-xs text-white"
                      />
                      <select
                        value={newSkillCategory}
                        onChange={(e) => setNewSkillCategory(e.target.value)}
                        className="w-full sm:w-auto bg-[#070707] border border-[#333] rounded-lg px-2 py-1.5 text-xs text-white"
                      >
                        <option>AI &amp; Machine Learning</option>
                        <option>Data &amp; Analytics</option>
                        <option>Cloud &amp; Security</option>
                        <option>Engineering &amp; Core</option>
                        <option>Leadership &amp; Strategy</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          if (!newSkillName.trim()) return;
                          runAction('/api/admin/skills', 'POST', {
                            name: newSkillName,
                            category: newSkillCategory,
                          });
                          setNewSkillName('');
                        }}
                        className="px-3 py-1.5 bg-[var(--accent)] text-white rounded-lg text-xs font-bold flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="max-h-52 overflow-y-auto space-y-1.5">
                      {overview.portfolio.skills.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded bg-[#0a0a0a] border border-[#222]"
                        >
                          <span className="text-gray-200">
                            {s.name} <span className="text-gray-500">({s.category})</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => runAction(`/api/admin/skills/${s.id}`, 'DELETE')}
                            className="text-gray-500 hover:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Add Project */}
                  <div className="p-4 rounded-xl bg-[#111] border border-[#252525] space-y-3">
                    <h4 className="text-sm font-bold text-white">
                      Projects ({overview.portfolio.projects.length})
                    </h4>
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={newProjName}
                        onChange={(e) => setNewProjName(e.target.value)}
                        placeholder="Project name"
                        className="w-full bg-[#070707] border border-[#333] rounded-lg px-3 py-1.5 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={newProjDesc}
                        onChange={(e) => setNewProjDesc(e.target.value)}
                        placeholder="Short description"
                        className="w-full bg-[#070707] border border-[#333] rounded-lg px-3 py-1.5 text-xs text-white"
                      />
                      <input
                        type="url"
                        value={newProjLiveUrl}
                        onChange={(e) => setNewProjLiveUrl(e.target.value)}
                        placeholder="Live URL (optional)"
                        className="w-full bg-[#070707] border border-[#333] rounded-lg px-3 py-1.5 text-xs text-white"
                      />
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="url"
                          value={newProjRepo}
                          onChange={(e) => setNewProjRepo(e.target.value)}
                          placeholder="https://github.com/Arnav4276/..."
                          className="flex-1 bg-[#070707] border border-[#333] rounded-lg px-3 py-1.5 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={newProjDomain}
                          onChange={(e) => setNewProjDomain(e.target.value)}
                          placeholder="Domain"
                          className="w-full sm:w-32 bg-[#070707] border border-[#333] rounded-lg px-3 py-1.5 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newProjName.trim() || !newProjRepo.trim()) return;
                            const slug = newProjName
                              .toLowerCase()
                              .replace(/[^a-z0-9]+/g, '-')
                              .replace(/(^-|-$)/g, '');
                            runAction('/api/admin/projects', 'POST', {
                              slug: slug || `proj-${Date.now()}`,
                              name: newProjName,
                              desc: newProjDesc || 'Dynamic portfolio project',
                              repo: newProjRepo,
                              live_url: newProjLiveUrl || null,
                              domain: newProjDomain,
                              tags: [newProjDomain],
                            });
                            setNewProjName('');
                            setNewProjDesc('');
                            setNewProjRepo('');
                            setNewProjLiveUrl('');
                          }}
                          className="px-3 py-1.5 bg-[var(--accent)] text-white rounded-lg text-xs font-bold"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="max-h-40 overflow-y-auto space-y-1.5">
                      {overview.portfolio.projects.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded bg-[#0a0a0a] border border-[#222]"
                        >
                          <span className="text-gray-200 truncate">{p.name}</span>
                          <button
                            type="button"
                            onClick={() => runAction(`/api/admin/projects/${p.id}`, 'DELETE')}
                            className="text-gray-500 hover:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
