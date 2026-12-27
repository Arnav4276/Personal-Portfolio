import { useEffect, useMemo, useState } from 'react';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import {
  BookOpen,
  CalendarDays,
  ExternalLink,
  FolderKanban,
  GitBranch,
  GitFork,
  Github,
  MapPin,
  Package,
  RefreshCw,
  Star,
  Users,
} from 'lucide-react';
import type { PersonalInfo, StatsData } from '../types/portfolio';
import { fetchGithubProfileReadme } from '../lib/api';

interface GithubProfileSectionProps {
  personal: PersonalInfo;
  stats: StatsData | null;
  refreshing: boolean;
  onRefresh: () => void;
}

function formatDate(
  value: string | null | undefined,
  options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }
): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString(undefined, options);
}

function formatCount(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : new Intl.NumberFormat().format(value);
}

function readmeThroughAboutMe(markdown: string): string {
  const lines = markdown.split(/\r?\n/);
  const aboutMeIndex = lines.findIndex((line) => /^##\s+.*\babout\s+me\b/i.test(line));
  if (aboutMeIndex < 0) return markdown;

  const nextSectionIndex = lines.findIndex(
    (line, index) => index > aboutMeIndex && /^##\s+/.test(line)
  );
  return lines.slice(0, nextSectionIndex < 0 ? undefined : nextSectionIndex).join('\n').trim();
}

export function GithubProfileSection({
  personal,
  stats,
  refreshing,
  onRefresh,
}: GithubProfileSectionProps) {
  const [avatarIndex, setAvatarIndex] = useState(0);
  const [profileReadme, setProfileReadme] = useState<string | null>(null);
  const [readmeLoading, setReadmeLoading] = useState(false);
  const profile = stats?.github_profile;
  const login = profile?.login || personal.github_username;
  const avatarCandidates = [
    profile?.avatar_url,
    `https://github.com/${encodeURIComponent(login)}.png?size=460`,
    '/static/profile.png',
  ].filter((url): url is string => Boolean(url));
  const profileUrl = (profile?.html_url || personal.github).replace(/\/$/, '');
  const recentRepos = stats?.github_recent_repos ?? [];
  const contributionDays = useMemo(
    () =>
      [...(stats?.github_contributions ?? [])].sort((left, right) =>
        left.date.localeCompare(right.date)
      ),
    [stats?.github_contributions]
  );
  const syncStatus = stats?.github_live
    ? 'SYNCED WITH GITHUB'
    : stats?.synced_at
      ? 'STALE CACHE'
      : 'CACHED PROFILE';
  const joinedDate = formatDate(profile?.created_at, { month: 'long', year: 'numeric' });
  const readmeHtml = useMemo(() => {
    const source = stats?.github_profile_readme || profileReadme;
    if (!source) return null;
    const parsed = marked.parse(readmeThroughAboutMe(source), { async: false });
    return DOMPurify.sanitize(typeof parsed === 'string' ? parsed : '');
  }, [profileReadme, stats?.github_profile_readme]);

  useEffect(() => {
    setAvatarIndex(0);
  }, [profile?.avatar_url, login]);

  useEffect(() => {
    if (stats?.github_profile_readme) {
      setProfileReadme(stats.github_profile_readme);
      setReadmeLoading(false);
      return;
    }

    let active = true;
    setReadmeLoading(true);
    fetchGithubProfileReadme(login)
      .then((readme) => {
        if (active) setProfileReadme(readme);
      })
      .catch((err: unknown) => {
        console.error('Unable to load GitHub profile README', err);
      })
      .finally(() => {
        if (active) setReadmeLoading(false);
      });

    return () => {
      active = false;
    };
  }, [login, stats?.github_profile_readme]);

  const avatarUrl = avatarCandidates[avatarIndex];
  const tabs = [
    { label: 'Overview', href: '#github-profile', icon: BookOpen, active: true },
    {
      label: 'Repositories',
      href: `${profileUrl}?tab=repositories`,
      icon: GitBranch,
      count: profile?.public_repos ?? stats?.repos,
    },
    { label: 'Projects', href: `${profileUrl}?tab=projects`, icon: FolderKanban },
    { label: 'Packages', href: `${profileUrl}?tab=packages`, icon: Package },
    { label: 'Stars', href: `${profileUrl}?tab=stars`, icon: Star },
  ];

  return (
    <section
      id="github-profile"
      aria-labelledby="github-profile-heading"
      className="py-20 scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-wrap justify-between items-center gap-3 min-h-9 mb-3">
          <h2
            id="github-profile-heading"
            className="text-3xl font-black tracking-widest text-white"
          >
            GitHub Profile
          </h2>
          <div className="flex items-center gap-3 text-[10px] code-font text-gray-500">
            <span className="inline-flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  stats?.github_live ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              {syncStatus}
            </span>
            {stats?.synced_at && (
              <time dateTime={stats.synced_at}>
                Last synced{' '}
                {formatDate(stats.synced_at, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </time>
            )}
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              aria-label="Sync GitHub profile"
              title="Sync GitHub profile"
              className="inline-flex items-center justify-center rounded-md border border-[#30363d] bg-[#0d1117] p-2 text-gray-400 hover:border-[var(--accent)] hover:text-white transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <nav
          aria-label="GitHub profile tabs"
          className="flex items-center gap-2 overflow-x-auto border-b border-[#30363d] text-sm"
        >
          {tabs.map(({ label, href, icon: Icon, active, count }) => (
            <a
              key={label}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 transition ${
                active
                  ? 'border-[var(--accent)] font-semibold text-white'
                  : 'border-transparent text-gray-400 hover:border-[#6e7681] hover:text-white'
              }`}
              {...(!active ? { target: '_blank', rel: 'noreferrer' } : {})}
            >
              <Icon className="w-4 h-4" />
              {label}
              {count !== undefined && (
                <span className="rounded-full bg-[#21262d] px-1.5 py-0.5 text-[10px] text-gray-300">
                  {formatCount(count)}
                </span>
              )}
            </a>
          ))}
        </nav>

        <div className="grid grid-cols-1 gap-8 pt-6 lg:grid-cols-[296px_minmax(0,1fr)]">
          <aside className="min-w-0">
            <div className="flex items-center gap-4 lg:block">
              <div className="relative w-20 h-20 shrink-0 overflow-hidden rounded-full border border-[#30363d] bg-[#161b22] sm:w-24 sm:h-24 lg:w-full lg:h-auto lg:aspect-square">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={`${login} GitHub avatar`}
                    className="h-full w-full object-cover"
                    loading="eager"
                    decoding="async"
                    onError={() => setAvatarIndex((index) => index + 1)}
                  />
                ) : (
                  <Github className="absolute inset-0 m-auto h-10 w-10 text-[var(--accent)] lg:h-16 lg:w-16" />
                )}
              </div>
              <div className="min-w-0 lg:mt-4">
                <h1 className="truncate text-2xl font-semibold text-white">
                  {profile?.name || personal.name}
                </h1>
                <p className="truncate text-xl font-light text-gray-400">
                  {profile?.login || personal.github_username}
                </p>
              </div>
            </div>

            <a
              href={profileUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-4 flex w-full items-center justify-center rounded-md border border-[#30363d] bg-[#21262d] px-4 py-1.5 text-sm font-medium text-white hover:border-[#8b949e] hover:bg-[#30363d] transition"
            >
              Follow
            </a>

            <p className="mt-4 text-sm leading-relaxed text-gray-300">
              {profile?.bio || personal.headline}
            </p>

            <a
              href={`${profileUrl}?tab=followers`}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition"
            >
              <Users className="h-4 w-4" />
              <strong className="text-white">
                {formatCount(profile?.followers ?? stats?.github_followers)}
              </strong>
              followers
              <span aria-hidden="true">·</span>
              <strong className="text-white">{formatCount(profile?.following)}</strong>
              following
            </a>

            <ul className="mt-4 space-y-2 text-sm text-gray-400">
              {(profile?.location || personal.location) && (
                <li className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0" />
                  {profile?.location || personal.location}
                </li>
              )}
              {joinedDate && (
                <li className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 shrink-0" />
                  Joined {joinedDate}
                </li>
              )}
            </ul>
          </aside>

          <div className="min-w-0 space-y-8">
            <article className="overflow-hidden rounded-md border border-[#30363d] bg-[#0d1117]">
              <div className="flex items-center gap-2 border-b border-[#30363d] px-4 py-3 text-xs text-gray-400">
                <Github className="h-4 w-4" />
                <span className="font-semibold text-gray-200">
                  {profile?.login || personal.github_username}
                </span>
                <span>/</span>
                <span>README.md</span>
                <span className="ml-auto rounded-full border border-[#30363d] px-2 py-0.5 text-[10px]">
                  Public
                </span>
              </div>
              {readmeHtml ? (
                <div
                  className="github-markdown p-4 sm:p-6"
                  dangerouslySetInnerHTML={{ __html: readmeHtml }}
                />
              ) : (
                <div className="p-4 sm:p-6">
                  <p className="mb-3 text-xs code-font text-gray-500">
                    {readmeLoading
                      ? 'LOADING PROFILE README'
                      : 'PROFILE README COULD NOT BE LOADED — SHOWING PROFILE BIO INSTEAD'}
                  </p>
                  <p className="text-sm leading-relaxed text-gray-300">
                    {profile?.bio || personal.intro}
                  </p>
                </div>
              )}
            </article>

            <section>
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-normal text-white">Repositories</h2>
                <a
                  href={`${profileUrl}?tab=repositories`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-gray-400 hover:text-[var(--accent)] transition"
                >
                  View all repositories
                </a>
              </div>

              {recentRepos.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {recentRepos.slice(0, 6).map((repo) => (
                    <article
                      key={repo.url || repo.name}
                      className="flex min-w-0 flex-col rounded-md border border-[#30363d] bg-[#0d1117] p-4"
                    >
                      <div className="flex items-center gap-2">
                        {repo.url ? (
                          <a
                            href={repo.url}
                            target="_blank"
                            rel="noreferrer"
                            className="truncate text-sm font-semibold text-[var(--accent)] hover:underline"
                          >
                            {repo.name}
                          </a>
                        ) : (
                          <p className="truncate text-sm font-semibold text-[var(--accent)]">
                            {repo.name}
                          </p>
                        )}
                        <span className="shrink-0 rounded-full border border-[#30363d] px-1.5 py-0.5 text-[10px] text-gray-400">
                          Public
                        </span>
                        {repo.url && (
                          <ExternalLink className="ml-auto h-3.5 w-3.5 shrink-0 text-gray-500" />
                        )}
                      </div>
                      <p className="mt-2 min-h-10 text-xs leading-relaxed text-gray-400 line-clamp-2">
                        {repo.description || 'Public repository'}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-400">
                        {repo.language && (
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-3 w-3 rounded-full bg-[var(--accent)]" />
                            {repo.language}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Star className="h-3.5 w-3.5" />
                          {formatCount(repo.stars)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <GitFork className="h-3.5 w-3.5" />
                          {formatCount(repo.forks)}
                        </span>
                        {formatDate(repo.pushed_at) && (
                          <span className="text-gray-500">
                            Updated {formatDate(repo.pushed_at)}
                          </span>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="rounded-md border border-[#30363d] bg-[#0d1117] p-4 text-sm text-gray-400">
                  Repository information is unavailable right now. Visit the public profile to
                  browse all repositories.
                </p>
              )}
            </section>

            <section className="rounded-md border border-[#30363d] bg-[#0d1117] p-4 sm:p-5">
              <div className="mb-4">
                <h2 className="text-base font-normal text-white">Contribution activity</h2>
              </div>
              <div>
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-gray-200">Contribution graph</h3>
                  <span className="text-xs text-gray-400">
                    {stats?.github_contributions_total == null
                      ? 'Contribution count unavailable'
                      : `${formatCount(stats.github_contributions_total)} contributions in the last year`}
                  </span>
                </div>
                {contributionDays.length > 0 ? (
                  <>
                    <div className="overflow-x-auto pb-2">
                      <div
                        role="img"
                        aria-label="GitHub contributions for each day over the past year"
                        className="grid w-max grid-flow-col grid-rows-7 gap-1"
                      >
                        {contributionDays.map((day) => (
                          <span
                            key={day.date}
                            aria-hidden="true"
                            title={`${formatCount(day.count)} contributions on ${
                              formatDate(day.date, {
                                month: 'long',
                                day: 'numeric',
                                year: 'numeric',
                              }) || day.date
                            }`}
                            className="h-3 w-3 rounded-sm"
                            style={{
                              backgroundColor:
                                day.level === 0
                                  ? '#161b22'
                                  : `color-mix(in srgb, var(--accent) ${Math.min(day.level, 4) * 25}%, #161b22)`,
                            }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-end gap-1.5 text-[10px] text-gray-500">
                      <span className="mr-1">Less</span>
                      {[0, 1, 2, 3, 4].map((level) => (
                        <span
                          key={level}
                          aria-hidden="true"
                          className="h-3 w-3 rounded-sm"
                          style={{
                            backgroundColor:
                              level === 0
                                ? '#161b22'
                                : `color-mix(in srgb, var(--accent) ${level * 25}%, #161b22)`,
                          }}
                        />
                      ))}
                      <span className="ml-1">More</span>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-gray-400">
                    GitHub contribution data is unavailable right now.
                  </p>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </section>
  );
}
