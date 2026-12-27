import { useCallback, useEffect, useState } from 'react';
import type {
  AccentTheme,
  AnalyticsSummary,
  ColorScheme,
  ExperienceMode,
  PortfolioBundle,
  ProjectItem,
  StatsData,
} from './types/portfolio';
import {
  buildFallbackPortfolio,
  fetchAnalyticsSummary,
  fetchPortfolio,
  fetchStats,
  trackEvent,
} from './lib/api';
import { playTactileSound } from './lib/audio';
import { Navbar } from './components/Navbar';
import { BottomDock } from './components/BottomDock';
import { HeroSection } from './components/HeroSection';
import { AboutInfographics } from './components/AboutInfographics';
import { JourneySection } from './components/JourneySection';
import { SkillsSection } from './components/SkillsSection';
import { CertificationsSection } from './components/CertificationsSection';
import { ProjectsSection } from './components/ProjectsSection';
import { GithubProfileSection } from './components/GithubProfileSection';
import { OrbitLabSection } from './components/OrbitLabSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { InterstellarBackground } from './components/InterstellarBackground';
import { QuasarChatWidget } from './components/QuasarChatWidget';
import { TerminalMode } from './components/TerminalMode';
import { RecruiterBriefMode } from './components/RecruiterBriefMode';
import { CommandPalette } from './components/CommandPalette';
import { ResumeModal } from './components/ResumeModal';
import { ProjectModal } from './components/ProjectModal';
import { AdminStudioModal } from './components/AdminStudioModal';

const GITHUB_REFRESH_INTERVAL_MS = 15 * 60 * 1000;

export function App() {
  const [portfolio, setPortfolio] = useState<PortfolioBundle | null>(() =>
    buildFallbackPortfolio()
  );
  const [stats, setStats] = useState<StatsData | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [mode, setMode] = useState<ExperienceMode>(() => {
    const params = new URLSearchParams(window.location.search);
    const qMode = params.get('mode');
    if (qMode === 'recruiter' || window.location.pathname === '/brief') return 'brief';
    if (qMode === 'terminal' || window.location.pathname === '/terminal') return 'terminal';
    return 'showcase';
  });

  const [theme, setTheme] = useState<AccentTheme>(() => {
    return (localStorage.getItem('arnav_theme') as AccentTheme | null) || 'crimson';
  });

  const [colorScheme, setColorScheme] = useState<ColorScheme>(() => {
    return (localStorage.getItem('arnav_color_scheme') as ColorScheme | null) || 'dark';
  });

  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    return localStorage.getItem('arnav_sound_enabled') === '1';
  });

  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    const saved = localStorage.getItem('arnav_reduced_motion');
    if (saved !== null) return saved === '1';
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  const [refreshingStats, setRefreshingStats] = useState(false);
  const [skillCategory, setSkillCategory] = useState('All');
  const [certIssuer, setCertIssuer] = useState('All');
  const [timelineType, setTimelineType] = useState<'all' | 'edu' | 'work'>('all');

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [quasarOpen, setQuasarOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(() => window.location.pathname === '/admin');
  const [inspectedProject, setInspectedProject] = useState<ProjectItem | null>(null);

  const openProjectDrawer = useCallback(
    (proj: ProjectItem | null) => {
      setInspectedProject(proj);
      const url = new URL(window.location.href);
      if (proj) {
        url.searchParams.set('project', proj.slug);
        playTactileSound('open', soundEnabled);
      } else {
        url.searchParams.delete('project');
      }
      window.history.replaceState({}, '', url.toString());
    },
    [soundEnabled]
  );

  const loadAll = useCallback(async () => {
    const statsRequest = fetchStats(false);
    const analyticsRequest = fetchAnalyticsSummary();

    try {
      const bundle = await fetchPortfolio();
      setPortfolio(bundle);
      setError(null);

      // Deep-link support for ?project=<slug>
      const slugParam = new URLSearchParams(window.location.search).get('project');
      if (slugParam) {
        const matched = bundle.projects.find((p) => p.slug === slugParam);
        if (matched) setInspectedProject(matched);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load portfolio data');
    }

    void Promise.all([statsRequest, analyticsRequest])
      .then(([statsRes, analyticsRes]) => {
        setStats(statsRes);
        if (analyticsRes) setAnalytics(analyticsRes);
      })
      .catch((err: unknown) => {
        console.error('Unable to load supplemental portfolio data', err);
      });
  }, []);

  useEffect(() => {
    loadAll();
    trackEvent('page_view', window.location.pathname);
  }, [loadAll]);

  useEffect(() => {
    let lastRefreshAt = Date.now();
    let refreshInFlight = false;

    const refreshStatsIfDue = () => {
      if (
        document.visibilityState !== 'visible' ||
        refreshInFlight ||
        Date.now() - lastRefreshAt < GITHUB_REFRESH_INTERVAL_MS
      ) {
        return;
      }

      lastRefreshAt = Date.now();
      refreshInFlight = true;
      void fetchStats(false)
        .then((freshStats) => {
          setStats((currentStats) => {
            const currentSyncedAt = currentStats?.synced_at
              ? Date.parse(currentStats.synced_at)
              : Number.NaN;
            const freshSyncedAt = freshStats.synced_at
              ? Date.parse(freshStats.synced_at)
              : Number.NaN;

            if (
              currentStats &&
              Number.isFinite(currentSyncedAt) &&
              (!Number.isFinite(freshSyncedAt) || freshSyncedAt < currentSyncedAt)
            ) {
              return Date.now() - currentSyncedAt >= GITHUB_REFRESH_INTERVAL_MS
                ? { ...currentStats, github_live: false }
                : currentStats;
            }
            return freshStats;
          });
        })
        .catch((err: unknown) => {
          console.error('Unable to refresh GitHub stats', err);
        })
        .finally(() => {
          refreshInFlight = false;
        });
    };

    const intervalId = window.setInterval(
      refreshStatsIfDue,
      GITHUB_REFRESH_INTERVAL_MS
    );
    document.addEventListener('visibilitychange', refreshStatsIfDue);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', refreshStatsIfDue);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'crimson') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', theme);
    }
    localStorage.setItem('arnav_theme', theme);
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (colorScheme === 'light') {
      root.setAttribute('data-color-scheme', 'light');
    } else {
      root.removeAttribute('data-color-scheme');
    }
    localStorage.setItem('arnav_color_scheme', colorScheme);
  }, [colorScheme]);

  useEffect(() => {
    localStorage.setItem('arnav_sound_enabled', soundEnabled ? '1' : '0');
  }, [soundEnabled]);

  useEffect(() => {
    document.documentElement.classList.toggle('reduced-motion', reducedMotion);
    document.body.classList.toggle('reduced-motion', reducedMotion);
    localStorage.setItem('arnav_reduced_motion', reducedMotion ? '1' : '0');
  }, [reducedMotion]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        playTactileSound('open', soundEnabled);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
        setResumeOpen(false);
        openProjectDrawer(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [soundEnabled, openProjectDrawer]);

  const handleRefreshStats = async () => {
    setRefreshingStats(true);
    playTactileSound('click', soundEnabled);
    try {
      const [freshStats, freshPortfolio, freshAnalytics] = await Promise.all([
        fetchStats(true),
        fetchPortfolio(),
        fetchAnalyticsSummary().catch(() => null),
      ]);
      setStats(freshStats);
      setPortfolio(freshPortfolio);
      if (freshAnalytics) setAnalytics(freshAnalytics);
    } finally {
      setRefreshingStats(false);
    }
  };

  const handleProjectClickUpdated = (slug: string, updatedClicks: number) => {
    setPortfolio((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        projects: prev.projects.map((p) =>
          p.slug === slug ? { ...p, clicks_count: updatedClicks } : p
        ),
      };
    });
    setInspectedProject((prev) =>
      prev && prev.slug === slug ? { ...prev, clicks_count: updatedClicks } : prev
    );
  };

  if (!portfolio) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center gap-4">
        <p className="text-red-400 code-font text-sm">{error || 'Portfolio unavailable'}</p>
        <button
          type="button"
          onClick={loadAll}
          className="px-4 py-2 rounded-lg bg-[var(--accent)] text-white text-sm font-semibold"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  const proofPoints = [
    { label: 'PROJECTS', value: stats?.projects ?? portfolio.projects.length },
    { label: 'CERTIFICATIONS', value: stats?.certificates ?? portfolio.certifications.length },
    {
      label: 'INTERNSHIPS',
      value:
        stats?.internships ??
        portfolio.timeline.filter((entry) => entry.type === 'work').length,
    },
  ];

  return (
    <div className="min-h-screen text-[#f3f3f3] pb-10">
      <InterstellarBackground reducedMotion={reducedMotion} theme={theme} />
      <Navbar
        mode={mode}
        onModeChange={(next) => {
          setMode(next);
          playTactileSound('switch', soundEnabled);
          trackEvent('mode_switch', next);
        }}
        theme={theme}
        onThemeChange={(t) => {
          setTheme(t);
          playTactileSound('click', soundEnabled);
        }}
        colorScheme={colorScheme}
        onToggleColorScheme={() => {
          setColorScheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
          playTactileSound('switch', soundEnabled);
        }}
        soundEnabled={soundEnabled}
        onToggleSound={() => {
          const next = !soundEnabled;
          setSoundEnabled(next);
          if (next) playTactileSound('switch', true);
        }}
        reducedMotion={reducedMotion}
        onToggleMotion={() => setReducedMotion((prev) => !prev)}
        onOpenCommandPalette={() => {
          playTactileSound('open', soundEnabled);
          setPaletteOpen(true);
        }}
        onOpenAdmin={() => {
          playTactileSound('click', soundEnabled);
          setAdminOpen(true);
        }}
      />

      {mode === 'showcase' && (
        <main>
          <HeroSection
            personal={portfolio.personal}
            proofPoints={proofPoints}
            reducedMotion={reducedMotion}
            onPreviewResume={() => setResumeOpen(true)}
            onOpenQuasar={() => setQuasarOpen(true)}
            onInteractSound={() => playTactileSound('click', soundEnabled)}
          />
          <AboutInfographics
            personal={portfolio.personal}
            stats={stats}
            infographics={portfolio.infographics}
            internshipsSummary={portfolio.personal.internships_summary}
            analytics={analytics}
            refreshingStats={refreshingStats}
            onRefreshStats={handleRefreshStats}
            onSelectSkillCategory={setSkillCategory}
            onSelectCertIssuer={setCertIssuer}
            onSelectTimelineType={setTimelineType}
          />
          <JourneySection
            timeline={portfolio.timeline}
            activeType={timelineType}
            onTypeChange={setTimelineType}
          />
          <SkillsSection
            skills={portfolio.skills}
            projects={portfolio.projects}
            timeline={portfolio.timeline}
            certifications={portfolio.certifications}
            activeCategory={skillCategory}
            onCategoryChange={setSkillCategory}
            onInspectProject={openProjectDrawer}
          />
          <CertificationsSection
            certifications={portfolio.certifications}
            activeIssuer={certIssuer}
            onIssuerChange={setCertIssuer}
          />
          <ProjectsSection
            projects={portfolio.projects}
            onInspectProject={openProjectDrawer}
            onProjectClicked={handleProjectClickUpdated}
          />
          <GithubProfileSection
            personal={portfolio.personal}
            stats={stats}
            refreshing={refreshingStats}
            onRefresh={handleRefreshStats}
          />
          <OrbitLabSection colorScheme={colorScheme} />
          <ContactSection personal={portfolio.personal} />
        </main>
      )}

      {mode === 'terminal' && (
        <TerminalMode
          portfolio={portfolio}
          stats={stats}
          onModeChange={setMode}
          onThemeChange={setTheme}
          onPreviewResume={() => setResumeOpen(true)}
        />
      )}

      {mode === 'brief' && (
        <RecruiterBriefMode
          portfolio={portfolio}
          stats={stats}
          onPreviewResume={() => setResumeOpen(true)}
        />
      )}

      <Footer
        personal={portfolio.personal}
        year={portfolio.year}
        counts={{
          projects: stats?.projects ?? portfolio.projects.length,
          certifications: stats?.certificates ?? portfolio.certifications.length,
          internships:
            stats?.internships ??
            portfolio.timeline.filter((entry) => entry.type === 'work').length,
          skills: portfolio.skills.length,
        }}
        mode={mode}
        reducedMotion={reducedMotion}
        onModeChange={setMode}
        onPreviewResume={() => setResumeOpen(true)}
        onOpenQuasar={() => setQuasarOpen(true)}
        onOpenCommandPalette={() => {
          playTactileSound('open', soundEnabled);
          setPaletteOpen(true);
        }}
        onInteractSound={() => playTactileSound('click', soundEnabled)}
      />

      {mode === 'showcase' && (
        <BottomDock
          onOpenCommandPalette={() => {
            playTactileSound('open', soundEnabled);
            setPaletteOpen(true);
          }}
          onDockAction={() => playTactileSound('click', soundEnabled)}
        />
      )}

      <QuasarChatWidget open={quasarOpen} onToggle={setQuasarOpen} />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        portfolio={portfolio}
        colorScheme={colorScheme}
        onToggleColorScheme={() =>
          setColorScheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
        }
        onModeChange={setMode}
        onThemeChange={setTheme}
        onInspectProject={openProjectDrawer}
        onPreviewResume={() => setResumeOpen(true)}
        onOpenQuasar={() => setQuasarOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
      />

      <ResumeModal open={resumeOpen} onClose={() => setResumeOpen(false)} />

      <ProjectModal
        project={inspectedProject}
        onClose={() => openProjectDrawer(null)}
        onProjectClicked={handleProjectClickUpdated}
      />

      <AdminStudioModal
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        onPortfolioUpdated={loadAll}
      />
    </div>
  );
}

export default App;
