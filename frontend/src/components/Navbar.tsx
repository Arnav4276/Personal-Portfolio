import React, { useEffect, useRef, useState } from 'react';
import {
  Command,
  FileText,
  LayoutGrid,
  Menu,
  Moon,
  Palette,
  Settings,
  Sparkles,
  Sun,
  Terminal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AccentTheme, ColorScheme, ExperienceMode } from '../types/portfolio';

interface NavbarProps {
  mode: ExperienceMode;
  onModeChange: (mode: ExperienceMode) => void;
  theme: AccentTheme;
  onThemeChange: (theme: AccentTheme) => void;
  colorScheme: ColorScheme;
  onToggleColorScheme: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  reducedMotion: boolean;
  onToggleMotion: () => void;
  onOpenCommandPalette: () => void;
  onOpenAdmin: () => void;
}

const THEMES: { id: AccentTheme; label: string; swatch: string }[] = [
  { id: 'crimson', label: 'Crimson Core', swatch: '#cc0000' },
  { id: 'cyan', label: 'Quasar Cyan', swatch: '#06b6d4' },
  { id: 'amber', label: 'Solar Amber', swatch: '#f59e0b' },
  { id: 'emerald', label: 'Matrix Emerald', swatch: '#10b981' },
];

const NAV_LINKS = [
  { href: '#intro', label: 'INTRO' },
  { href: '#about', label: 'ABOUT' },
  { href: '#journey', label: 'JOURNEY' },
  { href: '#skills', label: 'SKILLS' },
  { href: '#work', label: 'CERTS' },
  { href: '#projects', label: 'PROJECTS' },
  { href: '#github-profile', label: 'GITHUB' },
  { href: '#orbit-lab', label: 'LAB' },
  { href: '#contact', label: 'CONTACT' },
];

function getIstClock(): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return '--:--:--';
  }
}

export const Navbar: React.FC<NavbarProps> = ({
  mode,
  onModeChange,
  theme,
  onThemeChange,
  colorScheme,
  onToggleColorScheme,
  soundEnabled,
  onToggleSound,
  reducedMotion,
  onToggleMotion,
  onOpenCommandPalette,
  onOpenAdmin,
}) => {
  const headerRef = useRef<HTMLElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [navVisible, setNavVisible] = useState(true);
  const [istTime, setIstTime] = useState(getIstClock);

  useEffect(() => {
    const id = window.setInterval(() => setIstTime(getIstClock()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let previousScrollY = window.scrollY;
    let frameId = 0;

    const handleScroll = () => {
      if (frameId) return;
      frameId = window.requestAnimationFrame(() => {
        const currentScrollY = Math.max(0, window.scrollY);
        const scrollDelta = currentScrollY - previousScrollY;
        const headerHasKeyboardFocus = Boolean(
          headerRef.current?.querySelector(':focus-visible')
        );

        if (currentScrollY <= 80 || mobileOpen || themeOpen || headerHasKeyboardFocus) {
          setNavVisible(true);
        } else if (scrollDelta >= 6) {
          setNavVisible(false);
        } else if (scrollDelta <= -6) {
          setNavVisible(true);
        }

        if (Math.abs(scrollDelta) >= 6) previousScrollY = currentScrollY;
        frameId = 0;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, [mobileOpen, themeOpen]);

  return (
    <header
      ref={headerRef}
      aria-hidden={!navVisible}
      inert={!navVisible}
      className={`fixed top-0 inset-x-0 z-40 bg-transparent navbar-autohide ${
        navVisible ? '' : 'navbar-hidden'
      }`}
    >
      {/* Subtle Top Telemetry Strip */}
      <div className="hidden md:flex max-w-7xl mx-auto px-6 h-7 items-center justify-between text-[11px] code-font text-gray-400">
        <div className="flex items-center gap-4">
          <span>Varanasi / Mathura, IN · {istTime} IST</span>
          <span className="inline-flex items-center gap-1.5 text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Open to Internships &amp; Collaborations
          </span>
        </div>
        <div className="flex items-center gap-3 text-gray-500">
          <span>Press Ctrl+K for QUASAR Command Palette</span>
        </div>
      </div>

      {/* Main Nav Bar */}
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <a
          href="#intro"
          onClick={() => onModeChange('showcase')}
          className="font-bold text-2xl tracking-widest text-white flex items-center gap-1 shrink-0"
        >
          ARNAV<span className="text-[var(--accent)]">.</span>
          <span className="hidden sm:inline-block ml-2 text-[10px] code-font px-2 py-0.5 rounded-full border border-[#2a2a2a] text-gray-400">
            v2.1
          </span>
        </a>

        {mode === 'showcase' && (
          <div className="hidden xl:flex items-center gap-1 text-xs font-semibold tracking-widest text-gray-400">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="nav-glass rounded-full border px-1.5 py-1.5 hover:text-white transition-colors duration-200"
              >
                {item.label}
              </a>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          {/* View Mode Switcher */}
          <div className="hidden sm:flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => onModeChange('showcase')}
              className={`px-2.5 py-1.5 rounded-full border border-white/10 backdrop-blur-md flex items-center gap-1.5 font-medium transition ${
                mode === 'showcase'
                  ? 'bg-[var(--accent)] text-white shadow'
                  : 'nav-glass text-gray-400 hover:text-white'
              }`}
              title="Interactive Showcase Mode"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Showcase</span>
            </button>
            <button
              type="button"
              onClick={() => onModeChange('terminal')}
              className={`px-2.5 py-1.5 rounded-full border border-white/10 backdrop-blur-md flex items-center gap-1.5 font-medium transition ${
                mode === 'terminal'
                  ? 'bg-[var(--accent)] text-white shadow'
                  : 'nav-glass text-gray-400 hover:text-white'
              }`}
              title="Interactive Terminal Shell Mode"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Terminal</span>
            </button>
            <button
              type="button"
              onClick={() => onModeChange('brief')}
              className={`px-2.5 py-1.5 rounded-full border border-white/10 backdrop-blur-md flex items-center gap-1.5 font-medium transition ${
                mode === 'brief'
                  ? 'bg-[var(--accent)] text-white shadow'
                  : 'nav-glass text-gray-400 hover:text-white'
              }`}
              title="Recruiter Fast-Track Mode"
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Recruiter</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="nav-glass px-2.5 py-2 rounded-full border text-gray-300 hover:text-white text-xs code-font flex items-center gap-1.5 transition"
            title="Open Command Palette & QUASAR (Ctrl+K)"
            aria-label="Open Command Palette"
          >
            <Command className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span className="hidden 2xl:inline">Ctrl+K</span>
          </button>

          {/* Audio Toggle */}
          <button
            type="button"
            onClick={onToggleSound}
            className={`nav-glass hidden sm:block p-2 rounded-full border transition ${
              soundEnabled
                ? 'border-[var(--accent)] text-[var(--accent)]'
                : 'text-gray-400 hover:text-white'
            }`}
            title={soundEnabled ? 'Mute Tactile UI Audio' : 'Enable Subtle Tactile UI Audio'}
            aria-label="Toggle UI Audio"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Daylight / Obsidian Mode Toggle */}
          <button
            type="button"
            onClick={onToggleColorScheme}
            className="nav-glass hidden sm:block p-2 rounded-full border text-gray-300 hover:text-white transition"
            title={
              colorScheme === 'dark'
                ? 'Switch to Daylight Observatory (Light Mode)'
                : 'Switch to Obsidian Observatory (Dark Mode)'
            }
            aria-label="Toggle Light/Dark Mode"
          >
            {colorScheme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--accent)]" />
            )}
          </button>

          {/* Accent Theme Picker */}
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => setThemeOpen((prev) => !prev)}
              className="nav-glass p-2 rounded-full border text-gray-300 hover:text-white transition"
              title="Switch Accent Palette & Motion"
              aria-label="Theme Palette"
            >
              <Palette className="w-4 h-4 text-[var(--accent)]" />
            </button>

            {themeOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-[#0d0d0d] border border-[#2a2a2a] rounded-xl shadow-2xl p-3 z-50">
                <p className="text-[10px] code-font text-gray-500 uppercase tracking-widest mb-2">
                  Accent Telemetry
                </p>
                <div className="space-y-1">
                  {THEMES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onThemeChange(item.id);
                        setThemeOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition ${
                        theme === item.id
                          ? 'bg-white/10 text-white font-semibold'
                          : 'text-gray-400 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: item.swatch }}
                        />
                        {item.label}
                      </span>
                      {theme === item.id && <Sparkles className="w-3 h-3 text-[var(--accent)]" />}
                    </button>
                  ))}
                </div>
                <div className="border-t border-[#222] mt-2.5 pt-2.5">
                  <button
                    type="button"
                    onClick={onToggleMotion}
                    className="w-full flex items-center justify-between px-2 py-1 text-xs text-gray-400 hover:text-white"
                  >
                    <span>Reduced Motion</span>
                    <span className="code-font text-[11px] text-[var(--accent)]">
                      {reducedMotion ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenAdmin}
            className="nav-glass hidden sm:block p-2 rounded-full border text-gray-400 hover:text-white transition"
            title="Owner Dynamic Studio (/admin)"
            aria-label="Owner Studio"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="nav-glass xl:hidden p-2 rounded-full border text-gray-300"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="nav-glass-panel xl:hidden mx-3 sm:mx-6 mt-2 rounded-2xl border px-4 sm:px-6 py-4 space-y-4">
          <div className="flex gap-2">
            {(['showcase', 'terminal', 'brief'] as ExperienceMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  onModeChange(m);
                  setMobileOpen(false);
                }}
                className={`flex-1 py-2 rounded-full text-xs font-semibold uppercase tracking-wider border backdrop-blur-md ${
                  mode === m
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                    : 'nav-glass text-gray-400'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          {mode === 'showcase' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-semibold tracking-widest">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="nav-glass py-2 px-3 rounded-full border text-gray-300 hover:text-white"
                >
                  {item.label}
                </a>
              ))}
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
            <button
              type="button"
              onClick={onToggleSound}
              className="nav-glass px-3 py-2 rounded-full border text-xs text-gray-300"
            >
              Sound: {soundEnabled ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={onToggleColorScheme}
              className="nav-glass px-3 py-2 rounded-full border text-xs text-gray-300"
            >
              {colorScheme === 'dark' ? 'Light mode' : 'Dark mode'}
            </button>
            <button
              type="button"
              onClick={onToggleMotion}
              className="nav-glass px-3 py-2 rounded-full border text-xs text-gray-300"
            >
              Reduced motion: {reducedMotion ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenAdmin();
                setMobileOpen(false);
              }}
              className="nav-glass px-3 py-2 rounded-full border text-xs text-gray-300"
            >
              Owner Studio
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {THEMES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onThemeChange(item.id)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs transition ${
                  theme === item.id
                    ? 'border-[var(--accent)] bg-white/10 text-white'
                    : 'nav-glass text-gray-400'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.swatch }} />
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
