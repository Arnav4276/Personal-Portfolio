export type ExperienceMode = 'showcase' | 'terminal' | 'brief';
export type AccentTheme = 'crimson' | 'cyan' | 'amber' | 'emerald';
export type ColorScheme = 'dark' | 'light';

export interface PersonalInfo {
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
}

export interface SkillItem {
  id: number;
  name: string;
  category: string;
  sort_order: number;
  is_visible: boolean;
}

export interface CertificationItem {
  id: number;
  title: string;
  issuer: string;
  category: string;
  link: string;
  sort_order: number;
  is_visible: boolean;
}

export interface ProjectItem {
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

export interface TimelineEntry {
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

export interface BreakdownEntry {
  label: string;
  count: number;
  items: string[];
}

export interface InfographicsData {
  skill_domains: BreakdownEntry[];
  certification_issuers: BreakdownEntry[];
  certification_categories: BreakdownEntry[];
  timeline_breakdown: BreakdownEntry[];
  project_domains: BreakdownEntry[];
}

export interface PortfolioBundle {
  personal: PersonalInfo;
  skills: SkillItem[];
  certifications: CertificationItem[];
  projects: ProjectItem[];
  timeline: TimelineEntry[];
  infographics: InfographicsData;
  year: number;
}

export interface GithubRepoItem {
  name: string;
  url: string;
  description: string;
  language: string | null;
  stars: number;
  forks: number;
  pushed_at: string | null;
}

export interface GithubProfileItem {
  login: string;
  name: string | null;
  avatar_url: string | null;
  html_url: string | null;
  bio: string | null;
  location: string | null;
  followers: number | null;
  following: number | null;
  public_repos: number | null;
  created_at: string | null;
}

export interface GithubActivityItem {
  id: string;
  event_type: string;
  action: string;
  repo: string;
  url: string;
  created_at: string;
}

export interface GithubContributionDay {
  date: string;
  count: number;
  level: number;
}

export interface StatsData {
  commits: number;
  repos: number;
  certificates: number;
  projects: number;
  internships: number;
  github_live: boolean;
  github_profile: GithubProfileItem | null;
  github_profile_readme: string | null;
  github_followers: number | null;
  github_stars_total: number | null;
  github_languages: BreakdownEntry[];
  github_recent_repos: GithubRepoItem[];
  github_recent_events: GithubActivityItem[];
  github_contributions_total: number | null;
  github_contributions: GithubContributionDay[];
  synced_at: string | null;
}

export interface AnalyticsSummary {
  total_events: number;
  unique_sessions: number;
  page_views: number;
  resume_downloads: number;
  resume_previews: number;
  project_clicks: number;
  cert_verifications: number;
  quasar_queries: number;
  unread_messages: number;
  total_messages: number;
  event_breakdown: { event: string; count: number }[];
  top_targets: { target: string; count: number }[];
}

export interface ContactMessageRecord {
  id: number;
  reference_id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'unread' | 'read' | 'archived';
  created_at: string;
}

export interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  model?: string;
}

export interface HealthStatus {
  status: string;
  quasar_ai_configured: boolean;
  admin_configured: boolean;
}
