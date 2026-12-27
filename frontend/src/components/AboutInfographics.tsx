import React, { useState } from 'react';
import {
  Code2,
  ExternalLink,
  GitBranch,
  Github,
  GitFork,
  RefreshCw,
  Star,
} from 'lucide-react';
import type {
  AnalyticsSummary,
  BreakdownEntry,
  InfographicsData,
  PersonalInfo,
  StatsData,
} from '../types/portfolio';

interface AboutInfographicsProps {
  personal: PersonalInfo;
  stats: StatsData | null;
  infographics: InfographicsData;
  internshipsSummary: string;
  analytics: AnalyticsSummary | null;
  refreshingStats: boolean;
  onRefreshStats: () => void;
  onSelectSkillCategory: (category: string) => void;
  onSelectCertIssuer: (issuer: string) => void;
  onSelectTimelineType: (type: 'all' | 'edu' | 'work') => void;
}

type InfographicTab = 'skills' | 'certs' | 'journey' | 'github';

const PALETTE = ['#cc0000', '#ef4444', '#f97316', '#38bdf8', '#10b981', '#a855f7'];

function InteractiveDonutChart({
  entries,
  centerLabel,
  onPick,
}: {
  entries: BreakdownEntry[];
  centerLabel: string;
  onPick: (label: string) => void;
}) {
  const [hovered, setHovered] = useState<BreakdownEntry | null>(null);
  const total = entries.reduce((acc, item) => acc + item.count, 0) || 1;
  const radius = 64;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div className="grid md:grid-cols-[200px_1fr] gap-6 items-center">
      <div className="relative flex items-center justify-center mx-auto">
        <svg viewBox="0 0 180 180" className="w-44 h-44 -rotate-90">
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke="#181818"
            strokeWidth="22"
          />
          {entries.map((entry, idx) => {
            const fraction = entry.count / total;
            const dash = fraction * circumference;
            const offset = -cumulativeOffset;
            cumulativeOffset += dash;
            const color = PALETTE[idx % PALETTE.length];
            const isHovered = hovered?.label === entry.label;
            return (
              <circle
                key={entry.label}
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke={color}
                strokeWidth={isHovered ? 26 : 22}
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
                className="cursor-pointer transition-all duration-200"
                onMouseEnter={() => setHovered(entry)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onPick(entry.label)}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          <span className="text-2xl font-black text-white">
            {hovered ? hovered.count : total}
          </span>
          <span className="text-[10px] code-font text-gray-400 uppercase tracking-wider line-clamp-2">
            {hovered ? hovered.label : centerLabel}
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        {entries.map((entry, idx) => {
          const pct = Math.round((entry.count / total) * 100);
          const color = PALETTE[idx % PALETTE.length];
          return (
            <button
              key={entry.label}
              type="button"
              onMouseEnter={() => setHovered(entry)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onPick(entry.label)}
              className="w-full text-left p-2.5 rounded-xl bg-[#0e0e0e] border border-[#222] hover:border-[var(--accent)] transition group"
            >
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-gray-200 group-hover:text-white flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: color }}
                  />
                  {entry.label}
                </span>
                <span className="code-font text-gray-400">
                  {entry.count} ({pct}%)
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#1a1a1a] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, backgroundColor: color }}
                />
              </div>
              {entry.items.length > 0 && (
                <p className="text-[11px] text-gray-500 mt-1.5 truncate">
                  {entry.items.join(' · ')}
                </p>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export const AboutInfographics: React.FC<AboutInfographicsProps> = ({
  personal,
  stats,
  infographics,
  internshipsSummary,
  analytics,
  refreshingStats,
  onRefreshStats,
  onSelectSkillCategory,
  onSelectCertIssuer,
  onSelectTimelineType,
}) => {
  const [activeTab, setActiveTab] = useState<InfographicTab>('skills');
  const recentRepos = stats?.github_recent_repos ?? [];
  const syncedAt = stats?.synced_at ? new Date(stats.synced_at) : null;
  const syncedAtLabel =
    syncedAt && Number.isFinite(syncedAt.getTime()) ? syncedAt.toLocaleString() : null;

  return (
    <section id="about" className="py-24">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="text-3xl font-black tracking-widest">
              <span className="text-[var(--accent)]">/</span> ABOUT_DATA
            </h2>
            <p className="text-xs code-font text-gray-500 mt-1">
              Verified portfolio telemetry &amp; live GitHub metrics
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#111] border border-[#262626] text-xs code-font text-gray-300">
              <span
                className={`w-2 h-2 rounded-full ${
                  stats?.github_live ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                }`}
              />
              {stats?.github_live ? 'GitHub Live Synced' : 'Verified Baseline Telemetry'}
            </span>
            <button
              type="button"
              onClick={onRefreshStats}
              disabled={refreshingStats}
              className="px-3 py-1.5 rounded-lg bg-[#111] border border-[#2a2a2a] hover:border-[var(--accent)] text-xs code-font text-gray-300 hover:text-white flex items-center gap-1.5 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingStats ? 'animate-spin' : ''}`} />
              Sync Live
            </button>
          </div>
        </div>

        <p className="text-gray-400 text-sm mt-5">{internshipsSummary}</p>

        {/* Interactive Data-Driven Infographics Explorer */}
        <div className="mt-12 bg-[#070707] border border-[#222] rounded-2xl p-6 md:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1d1d1d] pb-5 mb-6">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Code2 className="w-5 h-5 text-[var(--accent)]" />
                Interactive Portfolio Infographics
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Every breakdown below is computed dynamically from verified portfolio database records — click any group to filter.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              {(
                [
                  ['skills', 'Skill Domains'],
                  ['certs', 'Certifications'],
                  ['journey', 'Journey Split'],
                  ['github', 'GitHub Live'],
                ] as [InfographicTab, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`px-3 py-1.5 rounded-lg border font-medium transition ${
                    activeTab === id
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                      : 'bg-[#101010] border-[#262626] text-gray-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {activeTab === 'skills' && (
            <InteractiveDonutChart
              entries={infographics.skill_domains}
              centerLabel="Verified Skills"
              onPick={(label) => {
                onSelectSkillCategory(label);
                document.getElementById('skills')?.scrollIntoView({ behavior: 'smooth' });
              }}
            />
          )}

          {activeTab === 'certs' && (
            <InteractiveDonutChart
              entries={infographics.certification_issuers}
              centerLabel="Credentials"
              onPick={(issuer) => {
                onSelectCertIssuer(issuer);
                document.getElementById('work')?.scrollIntoView({ behavior: 'smooth' });
              }}
            />
          )}

          {activeTab === 'journey' && (
            <InteractiveDonutChart
              entries={infographics.timeline_breakdown}
              centerLabel="Milestones"
              onPick={(label) => {
                const map: Record<string, 'edu' | 'work'> = {
                  Education: 'edu',
                  Internships: 'work',
                };
                onSelectTimelineType(map[label] || 'all');
                document.getElementById('journey')?.scrollIntoView({ behavior: 'smooth' });
              }}
            />
          )}

          {activeTab === 'github' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#0e0e0e] border border-[#222]">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 shrink-0 rounded-xl bg-[#151515] border border-[#292929] flex items-center justify-center">
                    <Github className="w-5 h-5 text-[var(--accent)]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] code-font text-gray-500 tracking-widest">
                      PUBLIC PROFILE
                    </p>
                    <p className="text-white font-semibold truncate">
                      @{personal.github_username}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                  <span className="inline-flex items-center gap-2 text-[10px] code-font text-gray-400">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        stats?.github_live ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                    />
                    {stats?.github_live ? 'LIVE SYNC' : 'VERIFIED BASELINE'}
                  </span>
                  {syncedAtLabel && stats?.synced_at && (
                    <time
                      dateTime={stats.synced_at}
                      className="text-[10px] code-font text-gray-500"
                    >
                      Synced {syncedAtLabel}
                    </time>
                  )}
                  <a
                    href={personal.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:text-white transition"
                  >
                    Open GitHub
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
                <div className="p-4 rounded-xl bg-[#0e0e0e] border border-[#222]">
                  <p className="text-[11px] code-font text-gray-500">GITHUB FOLLOWING</p>
                  <p className="text-2xl font-black text-white mt-1">
                    {stats?.github_profile?.following ?? 'Live when online'}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#0e0e0e] border border-[#222]">
                  <p className="text-[11px] code-font text-gray-500">PUBLIC REPOS</p>
                  <p className="text-2xl font-black text-white mt-1">{stats?.repos ?? 15}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#0e0e0e] border border-[#222]">
                  <p className="text-[11px] code-font text-gray-500">GITHUB FOLLOWERS</p>
                  <p className="text-2xl font-black text-white mt-1">
                    {stats?.github_followers ?? 'Live when online'}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#0e0e0e] border border-[#222]">
                  <p className="text-[11px] code-font text-gray-500">TOTAL STARS</p>
                  <p className="text-2xl font-black text-white mt-1 flex items-center gap-1.5">
                    <Star className="w-4 h-4 text-amber-400" />
                    {stats?.github_stars_total ?? 'Live when online'}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#0e0e0e] border border-[#222]">
                  <p className="text-[11px] code-font text-gray-500">VISITOR INTERACTIONS</p>
                  <p className="text-2xl font-black text-white mt-1">
                    {analytics?.total_events ?? 0}
                  </p>
                </div>
              </div>

              {stats?.github_languages && stats.github_languages.length > 0 ? (
                <div>
                  <p className="text-xs code-font text-gray-400 mb-3">
                    LIVE GITHUB LANGUAGE DISTRIBUTION ({stats.github_recent_repos.length} recent repos sampled)
                  </p>
                  <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3">
                    {stats.github_languages.map((lang) => (
                      <div
                        key={lang.label}
                        className="p-3 rounded-xl bg-[#0e0e0e] border border-[#222] flex items-center justify-between"
                      >
                        <span className="text-sm font-medium text-gray-200">{lang.label}</span>
                        <span className="code-font text-xs text-[var(--accent)]">
                          {lang.count} repo{lang.count > 1 ? 's' : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-gray-400 bg-[#0e0e0e] border border-[#222] rounded-xl p-4">
                  Live GitHub repository breakdown populates automatically whenever the deployed server can reach{' '}
                  <span className="code-font text-gray-200">api.github.com</span>. When offline or rate-limited, exact verified baseline metrics remain active.
                </p>
              )}

              <div>
                <div className="flex items-center gap-2 mb-3">
                  <GitBranch className="w-4 h-4 text-[var(--accent)]" />
                  <h4 className="text-xs code-font text-gray-300 tracking-wider">
                    RECENT PUBLIC REPOSITORIES
                  </h4>
                </div>
                {recentRepos.length > 0 ? (
                  <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {recentRepos.slice(0, 3).map((repo) => {
                      const pushedAt = repo.pushed_at ? new Date(repo.pushed_at) : null;
                      const pushedAtLabel =
                        pushedAt && Number.isFinite(pushedAt.getTime())
                          ? pushedAt.toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })
                          : null;

                      return (
                        <article
                          key={repo.url || repo.name}
                          className="p-4 rounded-xl bg-[#0e0e0e] border border-[#222] min-w-0"
                        >
                          {repo.url ? (
                            <a
                              href={repo.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 max-w-full text-sm font-semibold text-white hover:text-[var(--accent)] transition"
                            >
                              <span className="truncate">{repo.name}</span>
                              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                            </a>
                          ) : (
                            <p className="text-sm font-semibold text-white truncate">
                              {repo.name}
                            </p>
                          )}
                          {repo.description && (
                            <p className="text-xs text-gray-400 mt-2 line-clamp-2 min-h-8">
                              {repo.description}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 text-[10px] code-font text-gray-500">
                            {repo.language && (
                              <span className="text-gray-300">{repo.language}</span>
                            )}
                            <span className="inline-flex items-center gap-1">
                              <Star className="w-3 h-3 text-amber-400" />
                              {repo.stars}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <GitFork className="w-3 h-3" />
                              {repo.forks}
                            </span>
                            {pushedAtLabel && <span>Updated {pushedAtLabel}</span>}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500 bg-[#0e0e0e] border border-[#222] rounded-xl p-4">
                    Recent repositories will appear here when GitHub sync is available.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
