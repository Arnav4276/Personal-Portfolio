import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { GoogleGenAI, ThinkingLevel, type Content } from '@google/genai';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveBaseDir(): string {
  const candidates = [__dirname, path.resolve(__dirname, '..'), process.cwd()];
  for (const candidate of candidates) {
    if (fs.existsSync(path.join(candidate, 'data', 'seed_portfolio.json'))) {
      return candidate;
    }
  }
  return __dirname;
}

const BASE_DIR = resolveBaseDir();
const DATA_DIR = path.join(BASE_DIR, 'data');
const SEED_FILE = path.join(DATA_DIR, 'seed_portfolio.json');
const STATIC_DIR =
  [
    path.join(BASE_DIR, 'static'),
    path.join(BASE_DIR, 'frontend', 'public', 'static'),
    path.join(BASE_DIR, 'frontend', 'dist', 'static'),
  ].find((dir) => fs.existsSync(dir)) ?? path.join(BASE_DIR, 'static');
const FRONTEND_DIR = path.join(BASE_DIR, 'frontend');
const FRONTEND_DIST_DIR = path.join(FRONTEND_DIR, 'dist');

const PORT = Number(process.env.PORT || 3000);
const GITHUB_CACHE_TTL_MS = Number(process.env.GITHUB_CACHE_TTL || 900) * 1000;
const GITHUB_TOKEN = (process.env.GITHUB_TOKEN || '').trim();
const ADMIN_PASSWORD = (process.env.ADMIN_PASSWORD || '').trim();
const JWT_SECRET =
  (process.env.JWT_SECRET || '').trim() ||
  (ADMIN_PASSWORD ? `arnav-portfolio-${ADMIN_PASSWORD}` : '');
const CONTACT_WEBHOOK_URL = (process.env.CONTACT_WEBHOOK_URL || '').trim();
const CONTACT_TO_EMAIL = (process.env.CONTACT_TO_EMAIL || 'arnavsinghark4276@gmail.com').trim();
const CORS_ORIGINS = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

function sanitizeEnvKey(raw: string | undefined): string {
  return (raw || '').trim().replace(/^['"]|['"]$/g, '').trim();
}

type GeminiKeySource = 'GOOGLE_API_KEY' | 'GEMINI_API_KEY';

function getGeminiApiKeyCandidates(): { source: GeminiKeySource; apiKey: string }[] {
  const candidates: { source: GeminiKeySource; apiKey: string }[] = [];
  const seen = new Set<string>();

  const customGoogleKey = sanitizeEnvKey(process.env.GOOGLE_API_KEY);
  if (customGoogleKey) {
    seen.add(customGoogleKey);
    candidates.push({ source: 'GOOGLE_API_KEY', apiKey: customGoogleKey });
  }

  const defaultGeminiKey = sanitizeEnvKey(process.env.GEMINI_API_KEY);
  if (defaultGeminiKey && !seen.has(defaultGeminiKey)) {
    candidates.push({ source: 'GEMINI_API_KEY', apiKey: defaultGeminiKey });
  }

  return candidates;
}

function getGeminiApiKey(): string {
  return getGeminiApiKeyCandidates()[0]?.apiKey || '';
}

interface SeedPersonal {
  name: string;
  headline: string;
  email: string;
  github: string;
  linkedin: string;
  github_username: string;
  location: string;
  intro: string;
  typing_phrases: string[];
  internships_summary: string;
  baseline_stats: {
    commits: number;
    repos: number;
    internships: number;
  };
}

interface SeedFile {
  personal: SeedPersonal;
  skills: { name: string; category: string }[];
  certifications: { title: string; issuer: string; category: string; link: string }[];
  projects: {
    slug: string;
    name: string;
    desc: string;
    repo: string;
    live_url?: string | null;
    domain: string;
    tags: string[];
  }[];
  timeline: {
    year: string;
    title: string;
    subtitle: string;
    type: 'edu' | 'work' | 'proj';
    description?: string;
    highlights?: string[];
    projects?: string[];
  }[];
}

interface SkillRecord {
  id: number;
  name: string;
  category: string;
  sort_order: number;
  is_visible: boolean;
}

interface CertificationRecord {
  id: number;
  title: string;
  issuer: string;
  category: string;
  link: string;
  sort_order: number;
  is_visible: boolean;
}

interface ProjectRecord {
  id: number;
  slug: string;
  name: string;
  desc: string;
  repo: string;
  live_url: string | null;
  domain: string;
  tags: string[];
  clicks_count: number;
  stars: number | null;
  forks: number | null;
  language: string | null;
  pushed_at: string | null;
  sort_order: number;
  is_visible: boolean;
}

interface TimelineRecord {
  id: number;
  year: string;
  title: string;
  subtitle: string;
  type: 'edu' | 'work' | 'proj';
  description?: string;
  highlights?: string[];
  projects?: string[];
  sort_order: number;
  is_visible: boolean;
}

interface ContactRecord {
  id: number;
  reference_id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'unread' | 'read' | 'archived';
  created_at: string;
}

interface AnalyticsRecord {
  event_type: string;
  target: string | null;
  metadata: Record<string, unknown> | null;
  session_id: string | null;
  created_at: string;
}

interface ChatTurnRecord {
  role: 'user' | 'assistant';
  content: string;
  model_used?: string;
  created_at: string;
}

interface BreakdownEntry {
  label: string;
  count: number;
  items: string[];
}

interface GithubCacheEntry {
  fetchedAtMs: number;
  syncedAt: string;
  payload: Record<string, unknown>;
}

// --- IN-MEMORY DATABASE (seeded from data/seed_portfolio.json) ---
let profileState: SeedPersonal;
let skillsState: SkillRecord[] = [];
let certsState: CertificationRecord[] = [];
let projectsState: ProjectRecord[] = [];
let timelineState: TimelineRecord[] = [];
const messagesState: ContactRecord[] = [];
const analyticsState: AnalyticsRecord[] = [];
const chatSessions = new Map<string, ChatTurnRecord[]>();
const githubCache = new Map<string, GithubCacheEntry>();

let nextSkillId = 1;
let nextCertId = 1;
let nextProjectId = 1;
let nextTimelineId = 1;
let nextMessageId = 1;
let cachedPortfolioContextJson: string | null = null;
let cachedQuasarSystemInstruction: string | null = null;

function invalidateQuasarContextCache(): void {
  cachedPortfolioContextJson = null;
  cachedQuasarSystemInstruction = null;
}

const EMPTY_SEED_FALLBACK: SeedFile = {
  personal: {
    name: 'Arnav Singh',
    headline: 'AI Builder & Data Engineering Portfolio',
    email: 'arnavsinghark4276@gmail.com',
    github: 'https://github.com/Arnav4276',
    linkedin: 'https://www.linkedin.com/in/arnav-singh-444335383',
    github_username: 'Arnav4276',
    location: 'India',
    intro: '',
    typing_phrases: [],
    internships_summary: '',
    baseline_stats: { commits: 0, repos: 0, internships: 0 },
  },
  skills: [],
  certifications: [],
  projects: [],
  timeline: [],
};

function loadSeedData(): SeedFile {
  try {
    const raw = fs.readFileSync(SEED_FILE, 'utf-8');
    return JSON.parse(raw) as SeedFile;
  } catch (err) {
    console.warn('[Portfolio] Seed file unavailable, using empty fallback:', err);
    return EMPTY_SEED_FALLBACK;
  }
}

function seedStore(forceReset = false): void {
  const seed = loadSeedData();
  if (forceReset || !profileState) {
    profileState = {
      ...seed.personal,
      typing_phrases: [...seed.personal.typing_phrases],
      baseline_stats: { ...seed.personal.baseline_stats },
    };
    skillsState = seed.skills.map((s, idx) => ({
      id: idx + 1,
      name: s.name,
      category: s.category,
      sort_order: idx,
      is_visible: true,
    }));
    nextSkillId = skillsState.length + 1;

    certsState = seed.certifications.map((c, idx) => ({
      id: idx + 1,
      title: c.title,
      issuer: c.issuer,
      category: c.category,
      link: c.link,
      sort_order: idx,
      is_visible: true,
    }));
    nextCertId = certsState.length + 1;

    projectsState = seed.projects.map((p, idx) => ({
      id: idx + 1,
      slug: p.slug,
      name: p.name,
      desc: p.desc,
      repo: p.repo,
      live_url: p.live_url ?? null,
      domain: p.domain,
      tags: [...p.tags],
      clicks_count: 0,
      stars: null,
      forks: null,
      language: null,
      pushed_at: null,
      sort_order: idx,
      is_visible: true,
    }));
    nextProjectId = projectsState.length + 1;

    timelineState = seed.timeline.map((t, idx) => ({
      id: idx + 1,
      year: t.year,
      title: t.title,
      subtitle: t.subtitle,
      type: t.type,
      ...(t.description ? { description: t.description } : {}),
      ...(t.highlights ? { highlights: t.highlights } : {}),
      ...(t.projects ? { projects: t.projects } : {}),
      sort_order: idx,
      is_visible: true,
    }));
    nextTimelineId = timelineState.length + 1;
    invalidateQuasarContextCache();
  }
}

seedStore(true);

// --- HELPERS ---
function groupCounts(pairs: [string, string][]): BreakdownEntry[] {
  const map = new Map<string, string[]>();
  for (const [label, item] of pairs) {
    const arr = map.get(label) ?? [];
    arr.push(item);
    map.set(label, arr);
  }
  return Array.from(map.entries())
    .map(([label, items]) => ({ label, count: items.length, items }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

function getPortfolioBundle(includeHidden = false) {
  const skills = [...skillsState]
    .filter((s) => includeHidden || s.is_visible)
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  const certifications = [...certsState]
    .filter((c) => includeHidden || c.is_visible)
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  const projects = [...projectsState]
    .filter((p) => includeHidden || p.is_visible)
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  const timeline = [...timelineState]
    .filter((t) => (t.type === 'edu' || t.type === 'work') && (includeHidden || t.is_visible))
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);

  const typeLabels: Record<string, string> = {
    edu: 'Education',
    work: 'Internships',
    proj: 'Projects',
  };

  return {
    personal: {
      name: profileState.name,
      headline: profileState.headline,
      email: profileState.email,
      github: profileState.github,
      linkedin: profileState.linkedin,
      github_username: profileState.github_username,
      location: profileState.location,
      intro: profileState.intro,
      typing_phrases: profileState.typing_phrases,
      internships_summary: profileState.internships_summary,
    },
    skills,
    certifications,
    projects,
    timeline,
    infographics: {
      skill_domains: groupCounts(skills.map((s) => [s.category, s.name])),
      certification_issuers: groupCounts(certifications.map((c) => [c.issuer, c.title])),
      certification_categories: groupCounts(certifications.map((c) => [c.category, c.title])),
      timeline_breakdown: groupCounts(
        timeline.map((t) => [typeLabels[t.type] || t.type, `${t.title} (${t.subtitle})`])
      ),
      project_domains: groupCounts(projects.map((p) => [p.domain, p.name])),
    },
    year: new Date().getFullYear(),
  };
}

function getContextDictionary() {
  const bundle = getPortfolioBundle(false);
  return {
    personal: bundle.personal,
    skills: bundle.skills.map((s) => s.name),
    skill_categories: bundle.infographics.skill_domains,
    certifications: bundle.certifications.map((c) => ({
      title: c.title,
      issuer: c.issuer,
      link: c.link,
    })),
    projects: bundle.projects.map((p) => ({
      name: p.name,
      desc: p.desc,
      repo: p.repo,
      live_url: p.live_url,
      domain: p.domain,
      tags: p.tags,
    })),
    timeline: bundle.timeline.map((t) => ({
      year: t.year,
      title: t.title,
      subtitle: t.subtitle,
      type: t.type,
      ...(t.description ? { description: t.description } : {}),
      ...(t.highlights ? { highlights: t.highlights } : {}),
      ...(t.projects ? { projects: t.projects } : {}),
    })),
  };
}

function getSafePortfolioContextJson(): string {
  if (cachedPortfolioContextJson !== null) {
    return cachedPortfolioContextJson;
  }
  try {
    cachedPortfolioContextJson = JSON.stringify(getContextDictionary());
    return cachedPortfolioContextJson;
  } catch (err) {
    console.warn('[QUASAR] Unable to serialize portfolio context:', err);
    return '{}';
  }
}

function recordEvent(
  eventType: string,
  target: string | null = null,
  metadata: Record<string, unknown> | null = null,
  sessionId: string | null = null
): void {
  analyticsState.push({
    event_type: eventType,
    target,
    metadata,
    session_id: sessionId,
    created_at: new Date().toISOString(),
  });
}

function getAnalyticsSummary() {
  const counts = new Map<string, number>();
  const targets = new Map<string, number>();
  const sessions = new Set<string>();

  for (const ev of analyticsState) {
    counts.set(ev.event_type, (counts.get(ev.event_type) ?? 0) + 1);
    if (ev.target) {
      targets.set(ev.target, (targets.get(ev.target) ?? 0) + 1);
    }
    if (ev.session_id) {
      sessions.add(ev.session_id);
    }
  }

  const unreadMessages = messagesState.filter((m) => m.status === 'unread').length;
  const topTargets = Array.from(targets.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([target, count]) => ({ target, count }));

  return {
    total_events: analyticsState.length,
    unique_sessions: sessions.size,
    page_views: counts.get('page_view') ?? 0,
    resume_downloads: counts.get('resume_download') ?? 0,
    resume_previews: counts.get('resume_preview') ?? 0,
    project_clicks: counts.get('project_click') ?? 0,
    cert_verifications: counts.get('cert_verify') ?? 0,
    quasar_queries: counts.get('quasar_chat') ?? 0,
    unread_messages: unreadMessages,
    total_messages: messagesState.length,
    event_breakdown: Array.from(counts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([event, count]) => ({ event, count })),
    top_targets: topTargets,
  };
}

function incrementProjectClick(slugOrId: string): number | null {
  const proj = /^\d+$/.test(slugOrId)
    ? projectsState.find((p) => p.id === Number(slugOrId))
    : projectsState.find((p) => p.slug === slugOrId);
  if (!proj) return null;
  proj.clicks_count += 1;
  return proj.clicks_count;
}

// --- AUTH (HMAC-SHA256 JWT) ---
function isAdminConfigured(): boolean {
  return Boolean(ADMIN_PASSWORD);
}

function verifyAdminPassword(candidate: string): boolean {
  if (!isAdminConfigured()) return false;
  const a = Buffer.from(candidate, 'utf-8');
  const b = Buffer.from(ADMIN_PASSWORD, 'utf-8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function createAdminToken(): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: 'arnav-admin',
      iat: nowSec,
      exp: nowSec + 12 * 3600,
    })
  );
  const sig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest();
  return `${header}.${payload}.${base64UrlEncode(sig)}`;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!isAdminConfigured()) {
    res.status(503).json({
      detail: 'Admin Studio is disabled until ADMIN_PASSWORD is set in .env.',
    });
    return;
  }
  const auth = req.headers.authorization || '';
  if (!auth.toLowerCase().startsWith('bearer ')) {
    res.status(401).json({ detail: 'Authentication required.' });
    return;
  }
  const token = auth.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    res.status(401).json({ detail: 'Invalid or expired admin token.' });
    return;
  }
  const [header, payload, signature] = parts;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest()
  );
  const sigBuf = Buffer.from(signature, 'utf-8');
  const expBuf = Buffer.from(expectedSig, 'utf-8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    res.status(401).json({ detail: 'Invalid or expired admin token.' });
    return;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      exp?: number;
    };
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      res.status(401).json({ detail: 'Invalid or expired admin token.' });
      return;
    }
    next();
  } catch {
    res.status(401).json({ detail: 'Invalid or expired admin token.' });
  }
}

// --- GITHUB SYNC SERVICE ---
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function optionalText(obj: Record<string, unknown>, key: string): string | null {
  const val = obj[key];
  return typeof val === 'string' && val.length > 0 ? val : null;
}

function optionalCount(obj: Record<string, unknown>, key: string): number | null {
  const val = obj[key];
  return typeof val === 'number' && Number.isFinite(val) && val >= 0 ? val : null;
}

function decodeGithubReadme(data: unknown): string | null {
  if (!isRecord(data)) return null;
  const content = data.content;
  const encoding = data.encoding;
  if (typeof content !== 'string' || !content) return null;
  if (encoding === 'utf-8' || encoding === 'utf8') return content;
  if (encoding !== 'base64') return null;
  try {
    return Buffer.from(content.replace(/\s+/g, ''), 'base64').toString('utf-8');
  } catch {
    return null;
  }
}

function parseGithubContributions(html: string): {
  total: number;
  days: { date: string; count: number; level: number }[];
} | null {
  const totalMatch = html.match(
    /id="js-contribution-activity-description"[^>]*>([\s\S]*?)<\/h2>/i
  );
  const countMatch = totalMatch?.[1]?.match(/([\d,]+)\s+contributions?\s+in the last year/i);
  if (!countMatch) return null;

  const daysById = new Map<string, { date: string; count: number; level: number }>();
  const days: { date: string; count: number; level: number }[] = [];

  const tdRegex = /<td\b([^>]*ContributionCalendar-day[^>]*)>/gi;
  let tdMatch: RegExpExecArray | null;
  while ((tdMatch = tdRegex.exec(html)) !== null) {
    const attrs = tdMatch[1];
    const dateMatch = attrs.match(/data-date="([^"]+)"/i);
    if (!dateMatch) continue;
    const levelMatch = attrs.match(/data-level="(\d+)"/i);
    const idMatch = attrs.match(/id="([^"]+)"/i);
    const day = {
      date: dateMatch[1],
      count: 0,
      level: Math.max(0, Math.min(Number(levelMatch?.[1] || 0), 4)),
    };
    days.push(day);
    if (idMatch) daysById.set(idMatch[1], day);
  }

  const tipRegex = /<tool-tip\b[^>]*for="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/gi;
  let tipMatch: RegExpExecArray | null;
  while ((tipMatch = tipRegex.exec(html)) !== null) {
    const day = daysById.get(tipMatch[1]);
    if (!day) continue;
    const numMatch = tipMatch[2].match(/([\d,]+)\s+contributions?/i);
    if (numMatch) {
      day.count = Number(numMatch[1].replace(/,/g, ''));
    }
  }

  if (days.length === 0) return null;
  days.sort((a, b) => a.date.localeCompare(b.date));
  return {
    total: Number(countMatch[1].replace(/,/g, '')),
    days,
  };
}

function summarizePublicEvents(eventsData: unknown) {
  if (!Array.isArray(eventsData)) return [];
  const activities: {
    id: string;
    event_type: string;
    action: string;
    repo: string;
    url: string;
    created_at: string;
  }[] = [];

  for (const event of eventsData) {
    if (!isRecord(event)) continue;
    const eventType = event.type;
    const repo = event.repo;
    const payload = event.payload;
    if (typeof eventType !== 'string' || !isRecord(repo) || !isRecord(payload)) continue;
    const repoName = repo.name;
    const createdAt = event.created_at;
    if (typeof repoName !== 'string' || !repoName.includes('/') || typeof createdAt !== 'string') {
      continue;
    }

    let action = '';
    if (eventType === 'PushEvent') {
      const commits = Array.isArray(payload.commits) ? payload.commits.length : 0;
      const count = typeof payload.size === 'number' && payload.size > 0 ? payload.size : commits;
      action = count > 0 ? `Pushed ${count} commit${count !== 1 ? 's' : ''} to` : 'Pushed updates to';
    } else if (eventType === 'WatchEvent') {
      action = 'Starred';
    } else if (eventType === 'ForkEvent') {
      action = 'Forked';
    } else if (eventType === 'PullRequestEvent') {
      const verb = typeof payload.action === 'string' ? payload.action : 'updated';
      action = `${verb.charAt(0).toUpperCase()}${verb.slice(1)} a pull request in`;
    } else if (eventType === 'PullRequestReviewEvent') {
      action = 'Reviewed a pull request in';
    } else if (eventType === 'IssuesEvent') {
      const verb = typeof payload.action === 'string' ? payload.action : 'updated';
      action = `${verb.charAt(0).toUpperCase()}${verb.slice(1)} an issue in`;
    } else if (eventType === 'CreateEvent') {
      const refType = typeof payload.ref_type === 'string' ? payload.ref_type : 'resource';
      action = `Created a ${refType} in`;
    } else if (eventType === 'ReleaseEvent') {
      action = 'Published a release in';
    } else {
      continue;
    }

    activities.push({
      id: event.id !== undefined ? String(event.id) : `${eventType}-${repoName}-${createdAt}`,
      event_type: eventType,
      action,
      repo: repoName,
      url: `https://github.com/${repoName}`,
      created_at: createdAt,
    });
    if (activities.length === 6) break;
  }
  return activities;
}

function buildBaselineStats() {
  const visibleCerts = certsState.filter((c) => c.is_visible).length;
  const visibleProjects = projectsState.filter((p) => p.is_visible).length;
  const workItems = timelineState.filter((t) => t.is_visible && t.type === 'work').length;
  return {
    commits: profileState.baseline_stats.commits,
    repos: profileState.baseline_stats.repos,
    certificates: visibleCerts,
    projects: visibleProjects,
    internships: Math.max(profileState.baseline_stats.internships, workItems),
    github_live: false,
    github_profile: null as Record<string, unknown> | null,
    github_profile_readme: null as string | null,
    github_followers: null as number | null,
    github_stars_total: null as number | null,
    github_languages: [] as BreakdownEntry[],
    github_recent_repos: [] as Record<string, unknown>[],
    github_recent_events: [] as ReturnType<typeof summarizePublicEvents>,
    github_contributions_total: null as number | null,
    github_contributions: [] as { date: string; count: number; level: number }[],
    synced_at: null as string | null,
  };
}

function applyCachedGithubPayload(entry: GithubCacheEntry) {
  const base = buildBaselineStats();
  const payload = entry.payload;
  const userData = isRecord(payload.user) ? payload.user : {};
  const reposData = Array.isArray(payload.repos) ? payload.repos : [];
  const eventsData = payload.events;
  const readmeData =
    typeof payload.readme === 'string' && payload.readme.trim() ? payload.readme : null;
  const contributionTotal =
    typeof payload.contribution_total === 'number' && payload.contribution_total >= 0
      ? payload.contribution_total
      : null;
  const contributionDays = Array.isArray(payload.contributions)
    ? (payload.contributions as { date: string; count: number; level: number }[])
    : [];

  const hasUser = Object.keys(userData).length > 0;
  const githubProfile = hasUser
    ? {
        login: optionalText(userData, 'login') || profileState.github_username,
        name: optionalText(userData, 'name'),
        avatar_url: optionalText(userData, 'avatar_url'),
        html_url: optionalText(userData, 'html_url'),
        bio: optionalText(userData, 'bio'),
        location: optionalText(userData, 'location'),
        followers: optionalCount(userData, 'followers'),
        following: optionalCount(userData, 'following'),
        public_repos: optionalCount(userData, 'public_repos'),
        created_at: optionalText(userData, 'created_at'),
      }
    : null;

  const langCounter = new Map<string, number>();
  const repoLookup = new Map<string, Record<string, unknown>>();
  let totalStars = 0;
  const recentRepos: Record<string, unknown>[] = [];

  for (const repo of reposData) {
    if (!isRecord(repo)) continue;
    const repoName = String(repo.name || '');
    repoLookup.set(repoName.toLowerCase(), repo);
    const stars = Number(repo.stargazers_count || 0);
    totalStars += stars;
    const lang = typeof repo.language === 'string' ? repo.language : null;
    if (lang) {
      langCounter.set(lang, (langCounter.get(lang) ?? 0) + 1);
    }
    if (recentRepos.length < 6 && !repo.fork) {
      recentRepos.push({
        name: repoName,
        url: repo.html_url ?? null,
        description: repo.description || '',
        language: lang,
        stars,
        forks: Number(repo.forks_count || 0),
        pushed_at: repo.pushed_at ?? null,
      });
    }
  }

  for (const proj of projectsState) {
    const repoSlug = proj.repo.replace(/\/+$/, '').split('/').pop()?.toLowerCase() || '';
    const matched = repoLookup.get(repoSlug);
    if (matched) {
      proj.stars = Number(matched.stargazers_count || 0);
      proj.forks = Number(matched.forks_count || 0);
      proj.language = typeof matched.language === 'string' ? matched.language : null;
      proj.pushed_at = typeof matched.pushed_at === 'string' ? matched.pushed_at : null;
    }
  }

  const githubLanguages: BreakdownEntry[] = Array.from(langCounter.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([label, count]) => ({ label, count, items: [] }));

  const isFresh = Date.now() - entry.fetchedAtMs < GITHUB_CACHE_TTL_MS;

  return {
    ...base,
    repos: githubProfile?.public_repos ?? base.repos,
    github_live: hasUser && isFresh,
    github_profile: githubProfile,
    github_profile_readme: readmeData,
    github_followers: githubProfile?.followers ?? null,
    github_stars_total: reposData.length > 0 ? totalStars : null,
    github_languages: githubLanguages,
    github_recent_repos: recentRepos,
    github_recent_events: summarizePublicEvents(eventsData),
    github_contributions_total: contributionTotal,
    github_contributions: contributionDays,
    synced_at: entry.syncedAt,
  };
}

async function fetchJsonWithTimeout(url: string, headers: Record<string, string>) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(4000) });
  if (!res.ok) return null;
  return res.json();
}

async function getLiveStats(forceRefresh = false) {
  const username = profileState.github_username;
  const cached = githubCache.get(username);
  if (cached && !forceRefresh && Date.now() - cached.fetchedAtMs < GITHUB_CACHE_TTL_MS) {
    return applyCachedGithubPayload(cached);
  }

  const headers: Record<string, string> = {
    'User-Agent': 'Arnav-Dynamic-Portfolio/2.0',
    Accept: 'application/vnd.github+json',
  };
  if (GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${GITHUB_TOKEN}`;
  }

  try {
    const [userJson, contributionsHtml] = await Promise.all([
      fetchJsonWithTimeout(`https://api.github.com/users/${encodeURIComponent(username)}`, headers),
      fetch(`https://github.com/users/${encodeURIComponent(username)}/contributions`, {
        headers,
        signal: AbortSignal.timeout(4000),
      })
        .then((r) => (r.ok ? r.text() : null))
        .catch(() => null),
    ]);

    const contributionData = contributionsHtml
      ? parseGithubContributions(contributionsHtml)
      : null;

    if (isRecord(userJson)) {
      const [reposJson, eventsJson, readmeJson] = await Promise.all([
        fetchJsonWithTimeout(
          `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=30`,
          headers
        ),
        fetchJsonWithTimeout(
          `https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=20`,
          headers
        ),
        fetchJsonWithTimeout(
          `https://api.github.com/repos/${encodeURIComponent(username)}/${encodeURIComponent(username)}/readme`,
          headers
        ),
      ]);

      const entry: GithubCacheEntry = {
        fetchedAtMs: Date.now(),
        syncedAt: new Date().toISOString(),
        payload: {
          user: userJson,
          repos: Array.isArray(reposJson) ? reposJson : [],
          events: Array.isArray(eventsJson) ? eventsJson : [],
          readme: decodeGithubReadme(readmeJson),
          contribution_total: contributionData?.total ?? null,
          contributions: contributionData?.days ?? [],
        },
      };
      githubCache.set(username, entry);
      return applyCachedGithubPayload(entry);
    }

    if (contributionData) {
      const base = cached ? applyCachedGithubPayload(cached) : buildBaselineStats();
      return {
        ...base,
        github_contributions_total: contributionData.total,
        github_contributions: contributionData.days,
      };
    }
  } catch {
    if (cached) {
      return applyCachedGithubPayload(cached);
    }
  }

  return cached ? applyCachedGithubPayload(cached) : buildBaselineStats();
}

// --- QUASAR AI ENGINE ---
const DEFAULT_PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODELS = ['gemini-3.1-flash-lite', 'gemini-helium'] as const;
const MAX_CHAT_MESSAGE_LENGTH = 4000;
const MAX_CHAT_HISTORY_MESSAGES = 10;
const QUASAR_MAX_OUTPUT_TOKENS = 1024;
const QUASAR_FIRST_CHUNK_TIMEOUT_MS = 12_000;
const QUASAR_ERROR_FALLBACK_MESSAGE =
  'QUASAR could not reach the AI model right now. Please try again shortly.';

// Best-effort in-memory per-IP rate limit (serverless instances do not share memory).
const CHAT_RATE_LIMIT_MAX = 20;
const CHAT_RATE_LIMIT_WINDOW_MS = 60_000;
const chatRateLimits = new Map<string, number[]>();

const cachedGenAiClients = new Map<string, GoogleGenAI>();

type QuasarFailureReason =
  | 'missing-api-key'
  | 'invalid-api-key'
  | 'rate-limited'
  | 'upstream-error';

const QUASAR_INVALID_KEY_MESSAGE =
  'QUASAR could not authenticate with the Gemini API right now. Please verify the server API key configuration.';

function getQuasarThinkingLevel(modelName: string): ThinkingLevel {
  const lower = modelName.toLowerCase();
  if (lower.includes('hydrogen') || lower.includes('3.8-flash') || lower.includes('neon')) {
    return ThinkingLevel.LOW;
  }
  return ThinkingLevel.MINIMAL;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return String(forwarded[0]).trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function checkChatRateLimit(req: Request): { allowed: boolean; retryAfterSec: number } {
  const ip = getClientIp(req);
  const now = Date.now();
  const windowStart = now - CHAT_RATE_LIMIT_WINDOW_MS;
  const recent = (chatRateLimits.get(ip) ?? []).filter((ts) => ts > windowStart);

  if (recent.length >= CHAT_RATE_LIMIT_MAX) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + CHAT_RATE_LIMIT_WINDOW_MS - now) / 1000));
    chatRateLimits.set(ip, recent);
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  chatRateLimits.set(ip, recent);
  if (chatRateLimits.size > 500) {
    for (const [key, timestamps] of chatRateLimits.entries()) {
      if (timestamps.every((ts) => ts <= windowStart)) {
        chatRateLimits.delete(key);
      }
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}

function getQuasarModelsToTry(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim() || DEFAULT_PRIMARY_MODEL;
  return Array.from(new Set([configured, ...FALLBACK_MODELS]));
}

function getGenAiClientForKey(apiKey: string): GoogleGenAI | null {
  if (!apiKey) return null;
  const keyHash = crypto.createHash('sha256').update(apiKey).digest('hex');
  const cached = cachedGenAiClients.get(keyHash);
  if (cached) {
    return cached;
  }
  try {
    const client = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedGenAiClients.set(keyHash, client);
    return client;
  } catch (err) {
    console.error('[QUASAR] Gemini error:', err);
    return null;
  }
}

function ensureSession(sessionId?: string | null): string {
  const sid = (sessionId || '').trim() || `q-${crypto.randomBytes(6).toString('hex')}`;
  if (!chatSessions.has(sid)) {
    chatSessions.set(sid, []);
  }
  return sid;
}

function getSessionHistory(sessionId: string, limit = MAX_CHAT_HISTORY_MESSAGES) {
  const list = chatSessions.get(sessionId) ?? [];
  return list.slice(-limit).map((m) => ({ role: m.role, content: m.content }));
}

function saveChatMessage(
  sessionId: string,
  role: 'user' | 'assistant',
  content: string,
  modelUsed?: string
): void {
  const list = chatSessions.get(sessionId) ?? [];
  list.push({ role, content, model_used: modelUsed, created_at: new Date().toISOString() });
  if (list.length > 40) {
    list.splice(0, list.length - 40);
  }
  chatSessions.set(sessionId, list);
}

function buildQuasarSystemInstruction(portfolioContextJson: string): string {
  return `You are QUASAR AI, a helpful, clear, and concise general-purpose AI assistant embedded in Arnav Singh's portfolio website.

Behavior guidelines:
1. Answer any question the user asks directly and naturally—including casual greetings (e.g., "hi", "hello"), programming and debugging, AI/ML, data science, math, science, writing, brainstorming, career advice, and everyday topics.
2. When—and only when—the user asks about Arnav Singh, his education, projects, internships, certifications, skills, resume, or contact details, answer accurately using the Portfolio Context JSON below.
3. Never claim you can only answer portfolio questions, never refuse benign off-topic prompts, and never paste Arnav's bio, project list, or email into unrelated replies (for example, when someone simply says "hi" or asks a coding question).
4. If asked for a specific personal detail about Arnav that is not present in the Portfolio Context JSON, honestly say you do not have that information rather than guessing.
5. Keep responses clean and readable without starting replies with large markdown headings (# or ##).
6. Keep answers crisp and direct by default unless the user explicitly asks for a detailed explanation.

Portfolio Context JSON (use only when asked about Arnav Singh):
${portfolioContextJson}`;
}

function getQuasarSystemInstruction(): string {
  if (cachedQuasarSystemInstruction !== null) {
    return cachedQuasarSystemInstruction;
  }
  cachedQuasarSystemInstruction = buildQuasarSystemInstruction(getSafePortfolioContextJson());
  return cachedQuasarSystemInstruction;
}

function normalizeConversationContents(
  userMsg: string,
  incomingHistory: unknown,
  sessionHistory: { role: string; content: string }[]
): Content[] {
  const source = Array.isArray(incomingHistory) ? incomingHistory : sessionHistory;
  const trimmed = source.slice(-MAX_CHAT_HISTORY_MESSAGES);
  const contents: Content[] = [];

  for (const item of trimmed) {
    if (!isRecord(item)) continue;
    const rawContent = typeof item.content === 'string' ? item.content.trim() : '';
    if (!rawContent) continue;
    const rawRole = typeof item.role === 'string' ? item.role.toLowerCase() : '';
    const role = rawRole === 'assistant' || rawRole === 'model' ? 'model' : rawRole === 'user' ? 'user' : null;
    if (!role) continue;
    if (contents.length === 0 && role === 'model') continue;

    const text = rawContent.slice(0, MAX_CHAT_MESSAGE_LENGTH);
    const prev = contents[contents.length - 1];
    if (prev && prev.role === role) {
      prev.parts = [...(prev.parts ?? []), { text }];
    } else {
      contents.push({
        role,
        parts: [{ text }],
      });
    }
  }

  const prev = contents[contents.length - 1];
  if (prev && prev.role === 'user') {
    prev.parts = [...(prev.parts ?? []), { text: userMsg }];
  } else {
    contents.push({
      role: 'user',
      parts: [{ text: userMsg }],
    });
  }

  return contents;
}

function classifyGeminiError(err: unknown): {
  shouldRetryNextModel: boolean;
  shouldFailoverKey: boolean;
  reason: QuasarFailureReason;
} {
  const raw = isRecord(err) ? err : null;
  const status =
    typeof raw?.status === 'number'
      ? raw.status
      : typeof raw?.code === 'number'
        ? raw.code
        : null;
  const code =
    typeof raw?.code === 'string'
      ? raw.code
      : typeof raw?.status === 'string'
        ? raw.status
        : '';
  const message =
    err instanceof Error ? err.message : typeof raw?.message === 'string' ? raw.message : String(err);
  const lower = `${status ?? ''} ${code} ${message}`.toLowerCase();

  const isInvalidKey =
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied') ||
    status === 403;
  const isNotFound =
    status === 404 ||
    lower.includes('404') ||
    lower.includes('not_found') ||
    lower.includes('not found');
  const isRateLimited =
    status === 429 ||
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit');
  const isUnavailable =
    status === 503 ||
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('overloaded');

  return {
    shouldRetryNextModel: !isInvalidKey && (isNotFound || isRateLimited || isUnavailable),
    shouldFailoverKey: isInvalidKey || isRateLimited || isUnavailable,
    reason: isInvalidKey ? 'invalid-api-key' : isRateLimited ? 'rate-limited' : 'upstream-error',
  };
}

// --- EXPRESS APP ---
const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

if (CORS_ORIGINS.length > 0) {
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && CORS_ORIGINS.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });
}

if (fs.existsSync(STATIC_DIR)) {
  app.use('/static', express.static(STATIC_DIR));
}

// --- HEALTH ---
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'arnav-dynamic-portfolio',
    quasar_ai_configured: Boolean(getGeminiApiKey()),
    admin_configured: isAdminConfigured(),
    frontend_built: fs.existsSync(path.join(FRONTEND_DIST_DIR, 'index.html')),
    timestamp: new Date().toISOString(),
  });
});

// --- PUBLIC PORTFOLIO ---
app.get('/api/portfolio', (req, res) => {
  const bundle = getPortfolioBundle(false);
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  if (!q) {
    res.json(bundle);
    return;
  }
  res.json({
    ...bundle,
    skills: bundle.skills.filter(
      (s) => s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
    ),
    certifications: bundle.certifications.filter(
      (c) => c.title.toLowerCase().includes(q) || c.issuer.toLowerCase().includes(q)
    ),
    projects: bundle.projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.desc.toLowerCase().includes(q) ||
        p.domain.toLowerCase().includes(q) ||
        p.tags.some((tag) => tag.toLowerCase().includes(q))
    ),
    timeline: bundle.timeline.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        t.year.toLowerCase().includes(q) ||
        (t.description && t.description.toLowerCase().includes(q)) ||
        (t.highlights && t.highlights.some((h) => h.toLowerCase().includes(q))) ||
        (t.projects && t.projects.some((p) => p.toLowerCase().includes(q)))
    ),
  });
});

app.get('/api/portfolio/export', (_req, res) => {
  res.setHeader('Content-Disposition', 'attachment; filename="arnav-singh-portfolio.json"');
  res.json(getPortfolioBundle(false));
});

app.get('/api/stats', async (req, res) => {
  const refresh = req.query.refresh === '1' || req.query.refresh === 'true';
  const stats = await getLiveStats(refresh);
  res.json(stats);
});

app.get('/api/analytics/summary', (_req, res) => {
  res.json(getAnalyticsSummary());
});

app.post('/api/analytics/event', (req, res) => {
  const body = isRecord(req.body) ? req.body : {};
  const eventType = typeof body.event_type === 'string' ? body.event_type.trim() : '';
  if (eventType.length < 2) {
    res.status(400).json({ detail: 'Invalid event_type' });
    return;
  }
  const target = typeof body.target === 'string' ? body.target : null;
  const sessionId = typeof body.session_id === 'string' ? body.session_id : null;
  const metadata = isRecord(body.metadata) ? body.metadata : null;
  if (eventType === 'project_click' && target) {
    incrementProjectClick(target);
  }
  recordEvent(eventType, target, metadata, sessionId);
  res.status(201).json({ status: 'recorded' });
});

app.post('/api/projects/:slug_or_id/click', (req, res) => {
  const slugOrId = String(req.params.slug_or_id || '');
  const clicks = incrementProjectClick(slugOrId);
  if (clicks === null) {
    res.status(404).json({ detail: 'Project not found' });
    return;
  }
  recordEvent('project_click', slugOrId);
  res.json({ slug: slugOrId, clicks_count: clicks });
});

app.get('/download/resume', (_req, res) => {
  const resumePath = path.join(STATIC_DIR, 'resume.png');
  if (!fs.existsSync(resumePath)) {
    res.status(404).json({ detail: 'Resume file not found.' });
    return;
  }
  recordEvent('resume_download', 'resume.png');
  res.download(resumePath, 'Arnav_Singh_Resume.png');
});

// --- CONTACT SMTP & RATE LIMIT HELPERS ---
const MAX_CONTACT_NAME_LENGTH = 120;
const MAX_CONTACT_EMAIL_LENGTH = 254;
const MAX_CONTACT_SUBJECT_LENGTH = 160;
const MAX_CONTACT_MESSAGE_LENGTH = 5000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Best-effort in-memory per-IP rate limit (serverless instances do not share memory).
const CONTACT_RATE_LIMIT_MAX = 5;
const CONTACT_RATE_LIMIT_WINDOW_MS = 10 * 60_000;
const contactRateLimits = new Map<string, number[]>();

let cachedSmtpKey = '';
let cachedSmtpTransporter: Transporter | null = null;

function checkContactRateLimit(req: Request): { allowed: boolean; retryAfterSec: number } {
  const ip = getClientIp(req);
  const now = Date.now();
  const windowStart = now - CONTACT_RATE_LIMIT_WINDOW_MS;
  const recent = (contactRateLimits.get(ip) ?? []).filter((ts) => ts > windowStart);

  if (recent.length >= CONTACT_RATE_LIMIT_MAX) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + CONTACT_RATE_LIMIT_WINDOW_MS - now) / 1000)
    );
    contactRateLimits.set(ip, recent);
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  contactRateLimits.set(ip, recent);
  if (contactRateLimits.size > 500) {
    for (const [key, timestamps] of contactRateLimits.entries()) {
      if (timestamps.every((ts) => ts <= windowStart)) {
        contactRateLimits.delete(key);
      }
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripHeaderLineBreaks(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function getSmtpConfig() {
  const host = (process.env.SMTP_HOST || '').trim();
  const parsedPort = Number((process.env.SMTP_PORT || '').trim() || 587);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 587;
  const username = (process.env.SMTP_USERNAME || '').trim();
  const password = (process.env.SMTP_PASSWORD || '').replace(/\s+/g, '');
  const fromEmail = (process.env.SMTP_FROM_EMAIL || username || '').trim();
  const toEmail = (process.env.CONTACT_TO_EMAIL || CONTACT_TO_EMAIL || 'arnavsinghark4276@gmail.com').trim();
  return { host, port, username, password, fromEmail, toEmail };
}

function getOrCreateSmtpTransporter(config: {
  host: string;
  port: number;
  username: string;
  password: string;
}): Transporter {
  const configHash = crypto
    .createHash('sha256')
    .update(`${config.host}:${config.port}:${config.username}:${config.password}`)
    .digest('hex');

  if (cachedSmtpTransporter && cachedSmtpKey === configHash) {
    return cachedSmtpTransporter;
  }

  cachedSmtpTransporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: {
      user: config.username,
      pass: config.password,
    },
  });
  cachedSmtpKey = configHash;
  return cachedSmtpTransporter;
}

app.post('/api/contact', async (req, res) => {
  const rateLimit = checkContactRateLimit(req);
  if (!rateLimit.allowed) {
    res.setHeader('Retry-After', String(rateLimit.retryAfterSec));
    res.status(429).json({
      status: 'error',
      message: 'Too many contact submissions right now. Please wait a few minutes and try again.',
    });
    return;
  }

  const body = isRecord(req.body) ? req.body : {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const rawSubject =
    typeof body.subject === 'string' && body.subject.trim()
      ? body.subject.trim()
      : 'Portfolio Inquiry';
  const subject = rawSubject.slice(0, MAX_CONTACT_SUBJECT_LENGTH);
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const website = typeof body.website === 'string' ? body.website.trim() : '';

  if (name.length < 2 || name.length > MAX_CONTACT_NAME_LENGTH) {
    res.status(400).json({
      status: 'error',
      message: `Please provide a name between 2 and ${MAX_CONTACT_NAME_LENGTH} characters.`,
    });
    return;
  }
  if (email.length > MAX_CONTACT_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) {
    res.status(400).json({ status: 'error', message: 'Please provide a valid email address.' });
    return;
  }
  if (message.length < 5 || message.length > MAX_CONTACT_MESSAGE_LENGTH) {
    res.status(400).json({
      status: 'error',
      message: `Message must be between 5 and ${MAX_CONTACT_MESSAGE_LENGTH} characters.`,
    });
    return;
  }

  // Silent honeypot trap for spam bots
  if (website) {
    res.json({ status: 'success', message: 'Message sent successfully!' });
    return;
  }

  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const refId = `MSG-${datePart}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  try {
    const msg: ContactRecord = {
      id: nextMessageId++,
      reference_id: refId,
      name,
      email,
      subject,
      message,
      status: 'unread',
      created_at: new Date().toISOString(),
    };
    messagesState.unshift(msg);
    recordEvent('contact_submission', refId);
  } catch (storeErr) {
    console.warn('[CONTACT] Non-fatal storage error:', storeErr);
  }

  const smtp = getSmtpConfig();
  if (smtp.host && smtp.username && smtp.password && smtp.fromEmail) {
    try {
      const transporter = getOrCreateSmtpTransporter(smtp);
      const safeName = stripHeaderLineBreaks(name);
      const safeEmail = stripHeaderLineBreaks(email);
      const safeSubject = stripHeaderLineBreaks(subject);

      await transporter.sendMail({
        from: smtp.fromEmail,
        to: smtp.toEmail,
        replyTo: safeEmail,
        subject: `[Portfolio] ${safeSubject} — ${safeName}`,
        text: [
          `New portfolio message (${refId})`,
          '',
          `Name: ${safeName}`,
          `Email: ${safeEmail}`,
          `Topic: ${safeSubject}`,
          '',
          'Message:',
          message,
        ].join('\n'),
        html: [
          `<p><strong>New portfolio message</strong> (${escapeHtml(refId)})</p>`,
          `<p><strong>Name:</strong> ${escapeHtml(safeName)}<br/>`,
          `<strong>Email:</strong> ${escapeHtml(safeEmail)}<br/>`,
          `<strong>Topic:</strong> ${escapeHtml(safeSubject)}</p>`,
          `<p><strong>Message:</strong><br/>${escapeHtml(message).replace(/\r?\n/g, '<br/>')}</p>`,
        ].join(''),
      });

      res.status(200).json({
        status: 'success',
        message: 'Message delivered successfully!',
        reference_id: refId,
      });
      return;
    } catch (err) {
      console.error('[CONTACT] Email error:', err);
      res.status(500).json({
        status: 'error',
        message: `Unable to send your message right now. Please try again later or email ${smtp.toEmail} directly.`,
        reference_id: refId,
      });
      return;
    }
  }

  const webhookUrl = (process.env.CONTACT_WEBHOOK_URL || CONTACT_WEBHOOK_URL || '').trim();
  if (webhookUrl) {
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: `New portfolio inquiry (${refId}) from ${name} <${email}>: ${message}`,
        }),
        signal: AbortSignal.timeout(4000),
      });
      if (response.ok) {
        res.status(200).json({
          status: 'success',
          message: 'Message delivered successfully!',
          reference_id: refId,
        });
        return;
      }
    } catch (err) {
      console.error('[CONTACT] Email error:', err);
    }
  }

  console.error(
    '[CONTACT] Email error: missing SMTP configuration (SMTP_HOST, SMTP_USERNAME, SMTP_PASSWORD)'
  );
  res.status(503).json({
    status: 'error',
    message: `Email delivery is not configured on the server right now. Please email ${smtp.toEmail} directly.`,
    reference_id: refId,
  });
});

// --- QUASAR AI ENDPOINTS ---
app.post('/api/chat', async (req, res) => {
  const rateLimit = checkChatRateLimit(req);
  if (!rateLimit.allowed) {
    res.setHeader('Retry-After', String(rateLimit.retryAfterSec));
    res.status(429).json({
      detail: 'Too many chat requests right now. Please wait a moment and try again.',
      engine: 'error-fallback',
      reason: 'rate-limited',
    });
    return;
  }

  const body = isRecord(req.body) ? req.body : {};
  const userMsg = typeof body.message === 'string' ? body.message.trim() : '';
  const sessionId = typeof body.session_id === 'string' ? body.session_id : null;
  if (!userMsg) {
    res.status(400).json({ detail: 'Message cannot be empty.' });
    return;
  }
  if (userMsg.length > MAX_CHAT_MESSAGE_LENGTH) {
    res.status(400).json({
      detail: `Message is too long. Please keep prompts under ${MAX_CHAT_MESSAGE_LENGTH} characters.`,
    });
    return;
  }

  const sid = ensureSession(sessionId);
  const sessionHistory = getSessionHistory(sid);
  const contents = normalizeConversationContents(userMsg, body.history, sessionHistory);
  const systemInstruction = getQuasarSystemInstruction();
  saveChatMessage(sid, 'user', userMsg);
  recordEvent('quasar_chat', 'standard', null, sid);

  const keyCandidates = getGeminiApiKeyCandidates();
  if (keyCandidates.length === 0) {
    console.error('[QUASAR] Gemini error: missing GOOGLE_API_KEY / GEMINI_API_KEY');
    saveChatMessage(sid, 'assistant', QUASAR_ERROR_FALLBACK_MESSAGE, 'error-fallback');
    res.json({
      response: QUASAR_ERROR_FALLBACK_MESSAGE,
      session_id: sid,
      model: 'error-fallback',
      engine: 'error-fallback',
      reason: 'missing-api-key',
    });
    return;
  }

  let failureReason: QuasarFailureReason = 'upstream-error';
  let stopAllAttempts = false;

  for (let keyIdx = 0; keyIdx < keyCandidates.length && !stopAllAttempts; keyIdx++) {
    const keyCandidate = keyCandidates[keyIdx];
    const hasNextKey = keyIdx < keyCandidates.length - 1;
    const client = getGenAiClientForKey(keyCandidate.apiKey);
    if (!client) continue;

    for (const modelName of getQuasarModelsToTry()) {
      const modelStartedAt = Date.now();
      const abortController = new AbortController();
      let timedOut = false;
      const timeoutHandle = setTimeout(() => {
        timedOut = true;
        abortController.abort(new Error(`QUASAR model ${modelName} timed out`));
      }, QUASAR_FIRST_CHUNK_TIMEOUT_MS);

      try {
        const response = await client.models.generateContent({
          model: modelName,
          contents,
          config: {
            systemInstruction,
            maxOutputTokens: QUASAR_MAX_OUTPUT_TOKENS,
            thinkingConfig: {
              thinkingLevel: getQuasarThinkingLevel(modelName),
              includeThoughts: false,
            },
            abortSignal: abortController.signal,
          },
        });
        const text = (response.text || '').trim();
        if (text) {
          const totalMs = Date.now() - modelStartedAt;
          console.log('[QUASAR] Timing:', {
            model: modelName,
            keySource: keyCandidate.source,
            ttftMs: totalMs,
            totalMs,
          });
          saveChatMessage(sid, 'assistant', text, modelName);
          res.json({
            response: text,
            session_id: sid,
            model: modelName,
            engine: modelName,
          });
          return;
        }
      } catch (err) {
        console.error('[QUASAR] Gemini error:', err);
        const info = classifyGeminiError(err);
        failureReason = info.reason;
        if (hasNextKey && info.shouldFailoverKey) {
          console.warn('[QUASAR] Failing over API key:', {
            from: keyCandidate.source,
            reason: info.reason,
            model: modelName,
          });
          break;
        }
        if (!timedOut && !info.shouldRetryNextModel) {
          stopAllAttempts = true;
          break;
        }
      } finally {
        clearTimeout(timeoutHandle);
      }
    }
  }

  const fallbackText =
    failureReason === 'invalid-api-key' ? QUASAR_INVALID_KEY_MESSAGE : QUASAR_ERROR_FALLBACK_MESSAGE;
  saveChatMessage(sid, 'assistant', fallbackText, 'error-fallback');
  res.json({
    response: fallbackText,
    session_id: sid,
    model: 'error-fallback',
    engine: 'error-fallback',
    reason: failureReason,
  });
});

app.post('/api/chat/stream', async (req, res) => {
  const rateLimit = checkChatRateLimit(req);
  if (!rateLimit.allowed) {
    res.setHeader('Retry-After', String(rateLimit.retryAfterSec));
    res.status(429).json({
      detail: 'Too many chat requests right now. Please wait a moment and try again.',
      engine: 'error-fallback',
      reason: 'rate-limited',
    });
    return;
  }

  const body = isRecord(req.body) ? req.body : {};
  const userMsg = typeof body.message === 'string' ? body.message.trim() : '';
  const sessionId = typeof body.session_id === 'string' ? body.session_id : null;
  if (!userMsg) {
    res.status(400).json({ detail: 'Message cannot be empty.' });
    return;
  }
  if (userMsg.length > MAX_CHAT_MESSAGE_LENGTH) {
    res.status(400).json({
      detail: `Message is too long. Please keep prompts under ${MAX_CHAT_MESSAGE_LENGTH} characters.`,
    });
    return;
  }

  const sid = ensureSession(sessionId);
  const sessionHistory = getSessionHistory(sid);
  const contents = normalizeConversationContents(userMsg, body.history, sessionHistory);
  const systemInstruction = getQuasarSystemInstruction();
  saveChatMessage(sid, 'user', userMsg);
  recordEvent('quasar_chat', 'stream', null, sid);

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();
  res.socket?.setNoDelay(true);

  res.write(`data: ${JSON.stringify({ type: 'meta', session_id: sid })}\n\n`);

  let clientClosed = false;
  const onClientClose = () => {
    if (!res.writableEnded) {
      clientClosed = true;
    }
  };
  res.on('close', onClientClose);

  const keyCandidates = getGeminiApiKeyCandidates();
  let failureReason: QuasarFailureReason = 'missing-api-key';

  try {
    if (keyCandidates.length === 0) {
      console.error('[QUASAR] Gemini error: missing GOOGLE_API_KEY / GEMINI_API_KEY');
    } else {
      failureReason = 'upstream-error';
      let stopAllAttempts = false;

      for (let keyIdx = 0; keyIdx < keyCandidates.length && !stopAllAttempts; keyIdx++) {
        const keyCandidate = keyCandidates[keyIdx];
        const hasNextKey = keyIdx < keyCandidates.length - 1;
        const client = getGenAiClientForKey(keyCandidate.apiKey);
        if (!client) continue;

        for (const modelName of getQuasarModelsToTry()) {
          if (clientClosed || res.writableEnded) {
            return;
          }

          const modelStartedAt = Date.now();
          const abortController = new AbortController();
          const onCloseAbort = () => {
            if (!res.writableEnded) {
              abortController.abort(new Error('Client disconnected'));
            }
          };
          res.on('close', onCloseAbort);

          let fullText = '';
          let streamedAnyChunk = false;
          let firstChunkTimedOut = false;
          let ttftMs: number | null = null;
          let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

          const firstChunkTimeoutPromise = new Promise<never>((_, reject) => {
            timeoutHandle = setTimeout(() => {
              if (!streamedAnyChunk) {
                firstChunkTimedOut = true;
                const timeoutErr = new Error(
                  `QUASAR model ${modelName} exceeded ${QUASAR_FIRST_CHUNK_TIMEOUT_MS}ms before first chunk`
                );
                abortController.abort(timeoutErr);
                reject(timeoutErr);
              }
            }, QUASAR_FIRST_CHUNK_TIMEOUT_MS);
          });
          firstChunkTimeoutPromise.catch(() => {});

          try {
            const streamPromise = client.models.generateContentStream({
              model: modelName,
              contents,
              config: {
                systemInstruction,
                maxOutputTokens: QUASAR_MAX_OUTPUT_TOKENS,
                thinkingConfig: {
                  thinkingLevel: getQuasarThinkingLevel(modelName),
                  includeThoughts: false,
                },
                abortSignal: abortController.signal,
              },
            });
            streamPromise.catch(() => {});

            const stream = await Promise.race([streamPromise, firstChunkTimeoutPromise]);
            const iterator = stream[Symbol.asyncIterator]();

            while (true) {
              const nextPromise = iterator.next();
              nextPromise.catch(() => {});

              const step = streamedAnyChunk
                ? await nextPromise
                : await Promise.race([nextPromise, firstChunkTimeoutPromise]);

              if (step.done) break;

              const piece = step.value.text;
              if (piece) {
                if (!streamedAnyChunk) {
                  streamedAnyChunk = true;
                  if (timeoutHandle) {
                    clearTimeout(timeoutHandle);
                    timeoutHandle = undefined;
                  }
                  ttftMs = Date.now() - modelStartedAt;
                }
                fullText += piece;
                if (!clientClosed && !res.writableEnded) {
                  res.write(`data: ${JSON.stringify({ type: 'chunk', text: piece })}\n\n`);
                }
              }
            }

            if (timeoutHandle) {
              clearTimeout(timeoutHandle);
              timeoutHandle = undefined;
            }

            const cleaned = fullText.trim();
            if (cleaned) {
              const totalMs = Date.now() - modelStartedAt;
              saveChatMessage(sid, 'assistant', cleaned, modelName);
              console.log('[QUASAR] Timing:', {
                model: modelName,
                keySource: keyCandidate.source,
                ttftMs: ttftMs ?? totalMs,
                totalMs,
              });
              if (!clientClosed && !res.writableEnded) {
                res.write(
                  `data: ${JSON.stringify({
                    type: 'done',
                    model: modelName,
                    engine: modelName,
                    session_id: sid,
                  })}\n\n`
                );
                res.end();
              }
              return;
            }
          } catch (err) {
            if (clientClosed || res.writableEnded) {
              return;
            }
            console.error('[QUASAR] Gemini error:', err);
            const info = classifyGeminiError(err);
            failureReason = info.reason;
            if (streamedAnyChunk && fullText.trim()) {
              const totalMs = Date.now() - modelStartedAt;
              saveChatMessage(sid, 'assistant', fullText.trim(), modelName);
              console.log('[QUASAR] Timing:', {
                model: modelName,
                keySource: keyCandidate.source,
                ttftMs: ttftMs ?? totalMs,
                totalMs,
              });
              res.write(
                `data: ${JSON.stringify({
                  type: 'done',
                  model: modelName,
                  engine: modelName,
                  session_id: sid,
                })}\n\n`
              );
              res.end();
              return;
            }
            if (streamedAnyChunk) {
              stopAllAttempts = true;
              break;
            }
            if (hasNextKey && info.shouldFailoverKey) {
              console.warn('[QUASAR] Failing over API key:', {
                from: keyCandidate.source,
                reason: info.reason,
                model: modelName,
              });
              break;
            }
            if (!firstChunkTimedOut && !info.shouldRetryNextModel) {
              stopAllAttempts = true;
              break;
            }
          } finally {
            if (timeoutHandle) {
              clearTimeout(timeoutHandle);
              timeoutHandle = undefined;
            }
            res.off('close', onCloseAbort);
          }
        }
      }
    }

    if (!clientClosed && !res.writableEnded) {
      const fallbackText =
        failureReason === 'invalid-api-key'
          ? QUASAR_INVALID_KEY_MESSAGE
          : QUASAR_ERROR_FALLBACK_MESSAGE;
      res.write(`data: ${JSON.stringify({ type: 'chunk', text: fallbackText })}\n\n`);
      saveChatMessage(sid, 'assistant', fallbackText, 'error-fallback');
      res.write(
        `data: ${JSON.stringify({
          type: 'done',
          model: 'error-fallback',
          engine: 'error-fallback',
          reason: failureReason,
          session_id: sid,
        })}\n\n`
      );
      res.end();
    }
  } finally {
    res.off('close', onClientClose);
  }
});

app.get('/api/chat/history/:session_id', (req, res) => {
  const sid = String(req.params.session_id || '');
  res.json({ session_id: sid, messages: getSessionHistory(sid, 30) });
});

// --- ADMIN CMS ENDPOINTS ---
app.get('/api/admin/status', (_req, res) => {
  res.json({ configured: isAdminConfigured() });
});

app.post('/api/admin/login', (req, res) => {
  if (!isAdminConfigured()) {
    res.status(503).json({
      detail: 'Admin Studio is not configured. Add ADMIN_PASSWORD to .env.',
    });
    return;
  }
  const password = isRecord(req.body) && typeof req.body.password === 'string' ? req.body.password : '';
  if (!verifyAdminPassword(password)) {
    res.status(401).json({ detail: 'Incorrect admin password.' });
    return;
  }
  res.json({ token: createAdminToken(), token_type: 'bearer' });
});

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  res.json({
    portfolio: getPortfolioBundle(true),
    messages: messagesState,
    analytics: getAnalyticsSummary(),
  });
});

app.put('/api/admin/profile', requireAdmin, (req, res) => {
  const body = isRecord(req.body) ? req.body : {};
  if (typeof body.headline === 'string') profileState.headline = body.headline.trim();
  if (typeof body.location === 'string') profileState.location = body.location.trim();
  if (typeof body.intro === 'string') profileState.intro = body.intro.trim();
  if (Array.isArray(body.typing_phrases)) {
    profileState.typing_phrases = body.typing_phrases.map(String);
  }
  if (typeof body.internships_summary === 'string') {
    profileState.internships_summary = body.internships_summary.trim();
  }
  invalidateQuasarContextCache();
  res.json({ status: 'updated' });
});

app.post('/api/admin/skills', requireAdmin, (req, res) => {
  const body = isRecord(req.body) ? req.body : {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  if (!name || !category) {
    res.status(400).json({ detail: 'Skill name and category are required.' });
    return;
  }
  const row: SkillRecord = {
    id: nextSkillId++,
    name,
    category,
    sort_order: typeof body.sort_order === 'number' ? body.sort_order : 0,
    is_visible: body.is_visible !== false,
  };
  skillsState.push(row);
  invalidateQuasarContextCache();
  res.status(201).json({ id: row.id, name: row.name, category: row.category });
});

app.delete('/api/admin/skills/:skill_id', requireAdmin, (req, res) => {
  const id = Number(req.params.skill_id);
  const idx = skillsState.findIndex((s) => s.id === id);
  if (idx === -1) {
    res.status(404).json({ detail: 'Skill not found' });
    return;
  }
  skillsState.splice(idx, 1);
  invalidateQuasarContextCache();
  res.json({ status: 'deleted' });
});

app.post('/api/admin/certifications', requireAdmin, (req, res) => {
  const body = isRecord(req.body) ? req.body : {};
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const issuer = typeof body.issuer === 'string' ? body.issuer.trim() : '';
  const category =
    typeof body.category === 'string' && body.category.trim()
      ? body.category.trim()
      : 'Industry Job Simulations';
  const link = typeof body.link === 'string' ? body.link.trim() : '';
  if (!title || !issuer || !link) {
    res.status(400).json({ detail: 'Title, issuer, and link are required.' });
    return;
  }
  const row: CertificationRecord = {
    id: nextCertId++,
    title,
    issuer,
    category,
    link,
    sort_order: typeof body.sort_order === 'number' ? body.sort_order : 0,
    is_visible: body.is_visible !== false,
  };
  certsState.push(row);
  invalidateQuasarContextCache();
  res.status(201).json({ id: row.id, title: row.title, issuer: row.issuer });
});

app.delete('/api/admin/certifications/:cert_id', requireAdmin, (req, res) => {
  const id = Number(req.params.cert_id);
  const idx = certsState.findIndex((c) => c.id === id);
  if (idx === -1) {
    res.status(404).json({ detail: 'Certification not found' });
    return;
  }
  certsState.splice(idx, 1);
  invalidateQuasarContextCache();
  res.json({ status: 'deleted' });
});

app.post('/api/admin/projects', requireAdmin, (req, res) => {
  const body = isRecord(req.body) ? req.body : {};
  const slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const desc = typeof body.desc === 'string' ? body.desc.trim() : '';
  const repo = typeof body.repo === 'string' ? body.repo.trim() : '';
  const liveUrl =
    typeof body.live_url === 'string' && body.live_url.trim() ? body.live_url.trim() : null;
  const domain =
    typeof body.domain === 'string' && body.domain.trim() ? body.domain.trim() : 'Engineering';
  const tags = Array.isArray(body.tags) ? body.tags.map(String) : [];

  if (!slug || !name || !repo) {
    res.status(400).json({ detail: 'Slug, name, and repository URL are required.' });
    return;
  }

  const row: ProjectRecord = {
    id: nextProjectId++,
    slug,
    name,
    desc: desc || 'Dynamic portfolio project',
    repo,
    live_url: liveUrl,
    domain,
    tags,
    clicks_count: 0,
    stars: null,
    forks: null,
    language: null,
    pushed_at: null,
    sort_order: typeof body.sort_order === 'number' ? body.sort_order : 0,
    is_visible: body.is_visible !== false,
  };
  projectsState.push(row);
  invalidateQuasarContextCache();
  res.status(201).json({ id: row.id, slug: row.slug, name: row.name });
});

app.delete('/api/admin/projects/:project_id', requireAdmin, (req, res) => {
  const id = Number(req.params.project_id);
  const idx = projectsState.findIndex((p) => p.id === id);
  if (idx === -1) {
    res.status(404).json({ detail: 'Project not found' });
    return;
  }
  projectsState.splice(idx, 1);
  invalidateQuasarContextCache();
  res.json({ status: 'deleted' });
});

app.post('/api/admin/timeline', requireAdmin, (req, res) => {
  const body = isRecord(req.body) ? req.body : {};
  const year = typeof body.year === 'string' ? body.year.trim() : '';
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const subtitle = typeof body.subtitle === 'string' ? body.subtitle.trim() : '';
  const type = body.type === 'edu' || body.type === 'work' || body.type === 'proj' ? body.type : null;
  if (!year || !title || !subtitle || !type) {
    res.status(400).json({ detail: 'Year, title, subtitle, and valid type are required.' });
    return;
  }
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const highlights = Array.isArray(body.highlights)
    ? body.highlights.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : [];
  const projects = Array.isArray(body.projects)
    ? body.projects.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : [];
  const row: TimelineRecord = {
    id: nextTimelineId++,
    year,
    title,
    subtitle,
    type,
    ...(description ? { description } : {}),
    ...(highlights.length > 0 ? { highlights } : {}),
    ...(projects.length > 0 ? { projects } : {}),
    sort_order: typeof body.sort_order === 'number' ? body.sort_order : 0,
    is_visible: body.is_visible !== false,
  };
  timelineState.push(row);
  invalidateQuasarContextCache();
  res.status(201).json({ id: row.id, title: row.title });
});

app.delete('/api/admin/timeline/:item_id', requireAdmin, (req, res) => {
  const id = Number(req.params.item_id);
  const idx = timelineState.findIndex((t) => t.id === id);
  if (idx === -1) {
    res.status(404).json({ detail: 'Timeline item not found' });
    return;
  }
  timelineState.splice(idx, 1);
  invalidateQuasarContextCache();
  res.json({ status: 'deleted' });
});

app.patch('/api/admin/messages/:msg_id', requireAdmin, (req, res) => {
  const id = Number(req.params.msg_id);
  const row = messagesState.find((m) => m.id === id);
  if (!row) {
    res.status(404).json({ detail: 'Message not found' });
    return;
  }
  const status = isRecord(req.body) ? req.body.status : null;
  if (status !== 'unread' && status !== 'read' && status !== 'archived') {
    res.status(400).json({ detail: 'Invalid message status' });
    return;
  }
  row.status = status;
  res.json({ id: row.id, status: row.status });
});

app.delete('/api/admin/messages/:msg_id', requireAdmin, (req, res) => {
  const id = Number(req.params.msg_id);
  const idx = messagesState.findIndex((m) => m.id === id);
  if (idx === -1) {
    res.status(404).json({ detail: 'Message not found' });
    return;
  }
  messagesState.splice(idx, 1);
  res.json({ status: 'deleted' });
});

app.post('/api/admin/reset-seed', requireAdmin, (_req, res) => {
  seedStore(true);
  res.json({ status: 'restored' });
});

// Return 404 for unknown API/asset paths before SPA fallback
app.use(['/api', '/download', '/static'], (_req, res) => {
  res.status(404).json({ detail: 'Resource not found' });
});

async function startServer(): Promise<void> {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      configFile: path.join(FRONTEND_DIR, 'vite.config.ts'),
      root: FRONTEND_DIR,
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(FRONTEND_DIST_DIR));
    app.use((_req, res) => {
      const indexFile = path.join(FRONTEND_DIST_DIR, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(503).send('Frontend build missing. Run `npm run build` first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

export { app };
export default app;

function isDirectServerEntry(): boolean {
  if (process.env.VERCEL || process.env.NOW_REGION) return false;
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return fs.realpathSync(path.resolve(entry)) === fs.realpathSync(__filename);
  } catch {
    return path.resolve(entry) === __filename;
  }
}

if (isDirectServerEntry()) {
  void startServer();
}
