import fallbackSeed from '../data/fallbackSeed.json';
import type {
  AnalyticsSummary,
  BreakdownEntry,
  ContactMessageRecord,
  HealthStatus,
  GithubRepoItem,
  InfographicsData,
  PortfolioBundle,
  StatsData,
} from '../types/portfolio';

const SESSION_KEY = 'arnav_portfolio_session_id';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const githubReadmeRequests = new Map<string, Promise<string | null>>();

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

export function getResumeDownloadHref(): string {
  return API_BASE ? apiUrl('/download/resume') : '/download/resume';
}

export function getVisitorSessionId(): string {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = `v-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

function groupCounts(pairs: [string, string][]): BreakdownEntry[] {
  const map = new Map<string, string[]>();
  for (const [label, item] of pairs) {
    const arr = map.get(label) || [];
    arr.push(item);
    map.set(label, arr);
  }
  return Array.from(map.entries())
    .map(([label, items]) => ({ label, count: items.length, items }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readText(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function readNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

async function readGithubCollection(response: Response | null): Promise<Record<string, unknown>[]> {
  if (!response?.ok) return [];
  try {
    const payload: unknown = await response.json();
    return Array.isArray(payload) ? payload.filter(isRecord) : [];
  } catch {
    return [];
  }
}

async function readGithubReadme(response: Response | null): Promise<string | null> {
  if (!response?.ok) return null;
  try {
    const payload: unknown = await response.json();
    if (!isRecord(payload) || typeof payload.content !== 'string') return null;
    if (payload.encoding === 'utf-8' || payload.encoding === 'utf8') return payload.content;
    if (payload.encoding !== 'base64') return null;

    const binary = atob(payload.content.replace(/\s/g, ''));
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

export function fetchGithubProfileReadme(username: string): Promise<string | null> {
  const key = username.toLowerCase();
  const existingRequest = githubReadmeRequests.get(key);
  if (existingRequest) return existingRequest;

  const request = loadGithubProfileReadme(username).then((readme) => {
    if (!readme) githubReadmeRequests.delete(key);
    return readme;
  });
  githubReadmeRequests.set(key, request);
  return request;
}

async function loadGithubProfileReadme(username: string): Promise<string | null> {
  try {
    const apiReadme = await readGithubReadme(
      await fetch(`https://api.github.com/repos/${username}/${username}/readme`)
    );
    if (apiReadme) return apiReadme;
  } catch {
    // The raw README endpoint remains available when the GitHub API is rate-limited.
  }

  for (const branch of ['main', 'master']) {
    try {
      const response = await fetch(
        `https://raw.githubusercontent.com/${encodeURIComponent(username)}/${encodeURIComponent(username)}/${branch}/README.md`
      );
      if (response.ok) {
        const markdown = await response.text();
        if (markdown.trim()) return markdown;
      }
    } catch {
      // Try the next common default branch.
    }
  }
  return null;
}

export function buildFallbackPortfolio(query?: string): PortfolioBundle {
  const skills = fallbackSeed.skills.map((s, idx) => ({
    id: idx + 1,
    name: s.name,
    category: s.category,
    sort_order: idx,
    is_visible: true,
  }));

  const certifications = fallbackSeed.certifications.map((c, idx) => ({
    id: idx + 1,
    title: c.title,
    issuer: c.issuer,
    category: c.category,
    link: c.link,
    sort_order: idx,
    is_visible: true,
  }));

  const projects = fallbackSeed.projects.map((p, idx) => ({
    id: idx + 1,
    slug: p.slug,
    name: p.name,
    desc: p.desc,
    repo: p.repo,
    live_url: p.live_url ?? null,
    domain: p.domain,
    tags: p.tags,
    clicks_count: 0,
    stars: null,
    forks: null,
    language: null,
    pushed_at: null,
    sort_order: idx,
    is_visible: true,
  }));

  const timeline = fallbackSeed.timeline.map((t, idx) => {
    const entry = t as {
      year: string;
      title: string;
      subtitle: string;
      type: 'edu' | 'work' | 'proj';
      description?: string;
      highlights?: string[];
      projects?: string[];
    };
    return {
      id: idx + 1,
      year: entry.year,
      title: entry.title,
      subtitle: entry.subtitle,
      type: entry.type,
      ...(entry.description ? { description: entry.description } : {}),
      ...(entry.highlights ? { highlights: entry.highlights } : {}),
      ...(entry.projects ? { projects: entry.projects } : {}),
      sort_order: idx,
      is_visible: true,
    };
  });

  const typeLabels: Record<string, string> = {
    edu: 'Education',
    work: 'Internships',
    proj: 'Projects',
  };

  const infographics: InfographicsData = {
    skill_domains: groupCounts(skills.map((s) => [s.category, s.name])),
    certification_issuers: groupCounts(certifications.map((c) => [c.issuer, c.title])),
    certification_categories: groupCounts(certifications.map((c) => [c.category, c.title])),
    timeline_breakdown: groupCounts(
      timeline.map((t) => [typeLabels[t.type] || t.type, `${t.title} (${t.subtitle})`])
    ),
    project_domains: groupCounts(projects.map((p) => [p.domain, p.name])),
  };

  const bundle: PortfolioBundle = {
    personal: {
      name: fallbackSeed.personal.name,
      headline: fallbackSeed.personal.headline,
      email: fallbackSeed.personal.email,
      github: fallbackSeed.personal.github,
      linkedin: fallbackSeed.personal.linkedin,
      github_username: fallbackSeed.personal.github_username,
      location: fallbackSeed.personal.location,
      intro: fallbackSeed.personal.intro,
      typing_phrases: fallbackSeed.personal.typing_phrases,
      internships_summary: fallbackSeed.personal.internships_summary,
    },
    skills,
    certifications,
    projects,
    timeline,
    infographics,
    year: new Date().getFullYear(),
  };

  if (!query || !query.trim()) return bundle;
  const needle = query.trim().toLowerCase();
  return {
    ...bundle,
    skills: bundle.skills.filter(
      (s) => s.name.toLowerCase().includes(needle) || s.category.toLowerCase().includes(needle)
    ),
    certifications: bundle.certifications.filter(
      (c) => c.title.toLowerCase().includes(needle) || c.issuer.toLowerCase().includes(needle)
    ),
    projects: bundle.projects.filter(
      (p) =>
        p.name.toLowerCase().includes(needle) ||
        p.desc.toLowerCase().includes(needle) ||
        p.domain.toLowerCase().includes(needle) ||
        p.tags.some((tag) => tag.toLowerCase().includes(needle))
    ),
    timeline: bundle.timeline.filter(
      (t) =>
        t.title.toLowerCase().includes(needle) ||
        t.subtitle.toLowerCase().includes(needle) ||
        t.year.toLowerCase().includes(needle) ||
        (t.description && t.description.toLowerCase().includes(needle)) ||
        (t.highlights && t.highlights.some((h) => h.toLowerCase().includes(needle))) ||
        (t.projects && t.projects.some((p) => p.toLowerCase().includes(needle)))
    ),
  };
}

function buildFallbackStats(): StatsData {
  return {
    commits: fallbackSeed.personal.baseline_stats.commits,
    repos: fallbackSeed.personal.baseline_stats.repos,
    certificates: fallbackSeed.certifications.length,
    projects: fallbackSeed.projects.length,
    internships: fallbackSeed.personal.baseline_stats.internships,
    github_live: false,
    github_profile: null,
    github_profile_readme: null,
    github_followers: null,
    github_stars_total: null,
    github_languages: [],
    github_recent_repos: [],
    github_recent_events: [],
    github_contributions_total: null,
    github_contributions: [],
    synced_at: null,
  };
}

export async function fetchHealth(): Promise<HealthStatus> {
  const res = await fetch(apiUrl('/api/health'));
  if (!res.ok) throw new Error('Health check failed');
  return res.json();
}

export async function fetchPortfolio(query?: string): Promise<PortfolioBundle> {
  try {
    const url = query
      ? apiUrl(`/api/portfolio?q=${encodeURIComponent(query)}`)
      : apiUrl('/api/portfolio');
    const res = await fetch(url);
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        return await res.json();
      }
    }
  } catch {
    // Graceful static-host fallback (e.g. Firebase Hosting without backend server)
  }
  return buildFallbackPortfolio(query);
}

export async function fetchStats(refresh = false): Promise<StatsData> {
  try {
    const res = await fetch(apiUrl(refresh ? '/api/stats?refresh=1' : '/api/stats'));
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const stats: StatsData = await res.json();
        if (!stats.github_profile_readme && stats.github_live) {
          const username =
            stats.github_profile?.login || fallbackSeed.personal.github_username;
          const readme = await fetchGithubProfileReadme(username);
          if (readme) return { ...stats, github_profile_readme: readme };
        }
        return stats;
      }
    }
  } catch {
    // Backend unavailable; attempt direct browser-side GitHub fetch if online
  }

  const base = buildFallbackStats();
  try {
    const username = fallbackSeed.personal.github_username;
    const [ghUser, ghRepos, ghReadme] = await Promise.all([
      fetch(`https://api.github.com/users/${username}`).catch(() => null),
      fetch(
        `https://api.github.com/users/${username}/repos?sort=updated&per_page=30`
      ).catch(() => null),
      fetchGithubProfileReadme(username),
    ]);
    if (ghUser?.ok) {
      const userPayload: unknown = await ghUser.json();
      if (!isRecord(userPayload)) {
        return ghReadme ? { ...base, github_profile_readme: ghReadme } : base;
      }

      const repoRecords = await readGithubCollection(ghRepos);
      const publicRepos = readNumber(userPayload.public_repos) ?? base.repos;
      const recentRepos: GithubRepoItem[] = repoRecords.flatMap((repo) => {
        const name = readText(repo.name);
        if (!name || repo.fork === true) return [];
        return [
          {
            name,
            url: readText(repo.html_url) ?? '',
            description: readText(repo.description) ?? '',
            language: readText(repo.language),
            stars: readNumber(repo.stargazers_count) ?? 0,
            forks: readNumber(repo.forks_count) ?? 0,
            pushed_at: readText(repo.pushed_at),
          },
        ];
      });
      const languagePairs: [string, string][] = recentRepos.flatMap((repo) =>
        repo.language ? [[repo.language, repo.name]] : []
      );

      return {
        ...base,
        repos: publicRepos,
        commits: base.commits,
        github_live: true,
        github_profile: {
          login: readText(userPayload.login) ?? username,
          name: readText(userPayload.name),
          avatar_url: readText(userPayload.avatar_url),
          html_url: readText(userPayload.html_url) ?? `https://github.com/${username}`,
          bio: readText(userPayload.bio),
          location: readText(userPayload.location),
          followers: readNumber(userPayload.followers),
          following: readNumber(userPayload.following),
          public_repos: readNumber(userPayload.public_repos),
          created_at: readText(userPayload.created_at),
        },
        github_profile_readme: ghReadme,
        github_followers: readNumber(userPayload.followers),
        github_stars_total: ghRepos?.ok
          ? repoRecords.reduce(
              (total, repo) => total + (readNumber(repo.stargazers_count) ?? 0),
              0
            )
          : null,
        github_languages: groupCounts(languagePairs),
        github_recent_repos: recentRepos.slice(0, 6),
        synced_at: new Date().toISOString(),
      };
    }
    return ghReadme ? { ...base, github_profile_readme: ghReadme } : base;
  } catch {
    // Offline fallback
  }
  return base;
}

export async function fetchAnalyticsSummary(): Promise<AnalyticsSummary | null> {
  try {
    const res = await fetch(apiUrl('/api/analytics/summary'));
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function trackEvent(
  eventType: string,
  target?: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  try {
    await fetch(apiUrl('/api/analytics/event'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event_type: eventType,
        target: target ?? null,
        metadata: metadata ?? null,
        session_id: getVisitorSessionId(),
      }),
    });
  } catch {
    // Non-blocking telemetry
  }
}

export async function recordProjectClick(slug: string): Promise<number | null> {
  try {
    const res = await fetch(apiUrl(`/api/projects/${encodeURIComponent(slug)}/click`), {
      method: 'POST',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.clicks_count ?? null;
  } catch {
    return null;
  }
}

export async function submitContact(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
  website?: string;
}): Promise<{ status: string; message: string; reference_id?: string }> {
  try {
    const res = await fetch(apiUrl('/api/contact'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data: unknown = await res.json();
      if (isRecord(data)) {
        const message =
          typeof data.message === 'string' && data.message
            ? data.message
            : typeof data.detail === 'string' && data.detail
              ? data.detail
              : res.ok
                ? 'Message delivered successfully!'
                : 'Unable to send your message right now. Please try again later.';
        return {
          status: typeof data.status === 'string' ? data.status : res.ok ? 'success' : 'error',
          message,
          ...(typeof data.reference_id === 'string' ? { reference_id: data.reference_id } : {}),
        };
      }
    }
    return {
      status: 'error',
      message: res.ok
        ? 'Unexpected response from contact service.'
        : `Unable to send your message right now (HTTP ${res.status}). Please try again later.`,
    };
  } catch {
    return {
      status: 'error',
      message: 'Network error while sending your message. Please try again shortly.',
    };
  }
}

export interface QuasarHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function streamQuasarChat(
  message: string,
  sessionId: string | null,
  onMeta: (sessionId: string) => void,
  onChunk: (delta: string) => void,
  onDone: (engine: string, sessionId: string) => void,
  history: QuasarHistoryMessage[] = []
): Promise<void> {
  const sid = sessionId || getVisitorSessionId();
  try {
    const res = await fetch(apiUrl('/api/chat/stream'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        session_id: sid,
        history: history.slice(-10),
      }),
    });

    if (!res.ok) {
      const errPayload: unknown = await res.json().catch(() => null);
      const errMsg =
        isRecord(errPayload) && typeof errPayload.detail === 'string'
          ? errPayload.detail
          : 'QUASAR could not reach the AI service right now. Please try again shortly.';
      const errEngine =
        isRecord(errPayload) && typeof errPayload.engine === 'string'
          ? errPayload.engine
          : 'error-fallback';
      onMeta(sid);
      onChunk(errMsg);
      onDone(errEngine, sid);
      return;
    }

    if (res.body && (res.headers.get('content-type') || '').includes('text/event-stream')) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let receivedDone = false;

      const processSseFrame = (part: string) => {
        for (const rawLine of part.split(/\r?\n/)) {
          if (!rawLine.startsWith('data:')) continue;
          const jsonStr = rawLine.slice(5).trim();
          if (!jsonStr) continue;
          try {
            const event = JSON.parse(jsonStr);
            if (event.type === 'meta' && event.session_id) {
              onMeta(event.session_id);
            } else if (event.type === 'chunk' && typeof event.text === 'string') {
              onChunk(event.text);
            } else if (event.type === 'done') {
              receivedDone = true;
              const engineName =
                typeof event.engine === 'string' && event.engine
                  ? event.engine
                  : typeof event.model === 'string' && event.model
                    ? event.model
                    : 'error-fallback';
              onDone(engineName, event.session_id || sid);
            }
          } catch {
            // Ignore malformed SSE chunks
          }
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          buffer += decoder.decode();
          break;
        }
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split(/\r?\n\r?\n/);
        buffer = parts.pop() || '';
        for (const part of parts) {
          processSseFrame(part);
        }
      }

      if (buffer.trim()) {
        processSseFrame(buffer);
      }

      if (!receivedDone) {
        onDone('error-fallback', sid);
      }
      return;
    }
  } catch {
    // Network error falls through to graceful error message below
  }

  onMeta(sid);
  onChunk('QUASAR could not reach the AI service right now. Please try again shortly.');
  onDone('error-fallback', sid);
}

export async function fetchAdminStatus(): Promise<{ configured: boolean }> {
  try {
    const res = await fetch(apiUrl('/api/admin/status'));
    if (!res.ok) return { configured: false };
    return res.json();
  } catch {
    return { configured: false };
  }
}

export async function adminLogin(password: string): Promise<{ token: string }> {
  const res = await fetch(apiUrl('/api/admin/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Login failed' }));
    throw new Error(err.detail || 'Login failed');
  }
  return res.json();
}

export async function fetchAdminOverview(token: string): Promise<{
  portfolio: PortfolioBundle;
  messages: ContactMessageRecord[];
  analytics: AnalyticsSummary;
}> {
  const res = await fetch(apiUrl('/api/admin/overview'), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Unauthorized or expired session');
  return res.json();
}

export async function adminMutate(
  token: string,
  path: string,
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  body?: unknown
): Promise<unknown> {
  const res = await fetch(apiUrl(path), {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Action failed' }));
    throw new Error(err.detail || 'Action failed');
  }
  return res.json();
}
