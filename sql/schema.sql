-- Canonical relational SQL schema for Arnav Singh Dynamic Portfolio
-- Compatible with SQLite (local/default) and PostgreSQL (production deployment)

CREATE TABLE IF NOT EXISTS portfolio_profile (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    headline TEXT NOT NULL,
    email TEXT NOT NULL,
    github TEXT NOT NULL,
    linkedin TEXT NOT NULL,
    github_username TEXT NOT NULL,
    location TEXT NOT NULL,
    intro TEXT NOT NULL,
    typing_phrases_json TEXT NOT NULL,
    internships_summary TEXT NOT NULL,
    baseline_commits INTEGER NOT NULL DEFAULT 420,
    baseline_repos INTEGER NOT NULL DEFAULT 15,
    baseline_internships INTEGER NOT NULL DEFAULT 2,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_visible INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS certifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    issuer TEXT NOT NULL,
    category TEXT NOT NULL,
    link TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_visible INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    repo TEXT NOT NULL,
    domain TEXT NOT NULL,
    tags_json TEXT NOT NULL,
    clicks_count INTEGER NOT NULL DEFAULT 0,
    stars_cached INTEGER DEFAULT NULL,
    forks_cached INTEGER DEFAULT NULL,
    language_cached TEXT DEFAULT NULL,
    pushed_at_cached TEXT DEFAULT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_visible INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS timeline_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    year_label TEXT NOT NULL,
    title TEXT NOT NULL,
    subtitle TEXT NOT NULL,
    item_type TEXT NOT NULL CHECK (item_type IN ('edu', 'work', 'proj')),
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_visible INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS contact_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference_id TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT DEFAULT 'Portfolio Inquiry',
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'unread' CHECK (status IN ('unread', 'read', 'archived')),
    source_ip TEXT DEFAULT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS analytics_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT NOT NULL,
    target TEXT DEFAULT NULL,
    metadata_json TEXT DEFAULT NULL,
    session_id TEXT DEFAULT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chat_sessions (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    last_active_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    model_used TEXT DEFAULT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS github_cache (
    username TEXT PRIMARY KEY,
    payload_json TEXT NOT NULL,
    fetched_at TEXT NOT NULL
);
