import React, { useEffect, useMemo, useState } from 'react';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import {
  Award,
  Bot,
  FileText,
  FlaskConical,
  Laptop,
  LayoutGrid,
  Moon,
  Palette,
  Search,
  Send,
  Settings,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import type {
  AccentTheme,
  ColorScheme,
  ExperienceMode,
  PortfolioBundle,
  ProjectItem,
} from '../types/portfolio';
import { streamQuasarChat } from '../lib/api';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  portfolio: PortfolioBundle;
  colorScheme: ColorScheme;
  onToggleColorScheme: () => void;
  onModeChange: (mode: ExperienceMode) => void;
  onThemeChange: (theme: AccentTheme) => void;
  onInspectProject: (proj: ProjectItem) => void;
  onPreviewResume: () => void;
  onOpenQuasar: () => void;
  onOpenAdmin: () => void;
}

interface PaletteAction {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  run: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  portfolio,
  colorScheme,
  onToggleColorScheme,
  onModeChange,
  onThemeChange,
  onInspectProject,
  onPreviewResume,
  onOpenQuasar,
  onOpenAdmin,
}) => {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'navigate' | 'quasar'>('navigate');
  const [askInput, setAskInput] = useState('');
  const [askAnswer, setAskAnswer] = useState('');
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    if (open) {
      setQuery('');
    }
  }, [open]);

  const askQuasar = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || asking) return;
    setAsking(true);
    setAskAnswer('');
    try {
      await streamQuasarChat(
        trimmed,
        localStorage.getItem('quasar_session_id'),
        (sid) => localStorage.setItem('quasar_session_id', sid),
        (delta) => setAskAnswer((prev) => prev + delta),
        () => {}
      );
    } finally {
      setAsking(false);
    }
  };

  const actions = useMemo<PaletteAction[]>(() => {
    const base: PaletteAction[] = [
      {
        id: 'mode-showcase',
        group: 'Modes',
        title: 'Switch to Showcase Mode',
        subtitle: 'Interactive cyber-telemetry portfolio layout',
        icon: <LayoutGrid className="w-4 h-4 text-[var(--accent)]" />,
        run: () => onModeChange('showcase'),
      },
      {
        id: 'mode-terminal',
        group: 'Modes',
        title: 'Switch to Terminal CLI Mode',
        subtitle: 'Interactive command-line shell portfolio',
        icon: <Terminal className="w-4 h-4 text-[var(--accent)]" />,
        run: () => onModeChange('terminal'),
      },
      {
        id: 'mode-brief',
        group: 'Modes',
        title: 'Switch to Recruiter Fast-Track Mode',
        subtitle: 'High-density scannable summary & JSON snapshot',
        icon: <FileText className="w-4 h-4 text-[var(--accent)]" />,
        run: () => onModeChange('brief'),
      },
      {
        id: 'color-scheme',
        group: 'Actions',
        title:
          colorScheme === 'dark'
            ? 'Switch to Daylight Observatory (Light Mode)'
            : 'Switch to Obsidian Observatory (Dark Mode)',
        subtitle: 'Toggle high-contrast light/dark theme',
        icon:
          colorScheme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-[var(--accent)]" />
          ),
        run: onToggleColorScheme,
      },
      {
        id: 'jump-lab',
        group: 'Sections',
        title: 'Open Orbit Lab (Interactive ML Sandbox)',
        subtitle: '2D K-Means clustering & Gradient Descent visualizer',
        icon: <FlaskConical className="w-4 h-4 text-[var(--accent)]" />,
        run: () => {
          onModeChange('showcase');
          window.setTimeout(
            () => document.getElementById('orbit-lab')?.scrollIntoView({ behavior: 'smooth' }),
            50
          );
        },
      },
      {
        id: 'resume-preview',
        group: 'Actions',
        title: 'Preview Resume',
        subtitle: 'Open Arnav Singh resume viewer',
        icon: <FileText className="w-4 h-4 text-[var(--accent)]" />,
        run: onPreviewResume,
      },
      {
        id: 'open-quasar',
        group: 'Actions',
        title: 'Open Floating QUASAR AI Drawer',
        subtitle: 'Launch full multi-turn streaming assistant',
        icon: <Bot className="w-4 h-4 text-[var(--accent)]" />,
        run: onOpenQuasar,
      },
      {
        id: 'open-admin',
        group: 'Actions',
        title: 'Open Owner Dynamic Studio',
        subtitle: 'Manage dynamic content, inbox, and live analytics',
        icon: <Settings className="w-4 h-4 text-[var(--accent)]" />,
        run: onOpenAdmin,
      },
      ...(
        [
          ['crimson', 'Crimson Core'],
          ['cyan', 'Quasar Cyan'],
          ['amber', 'Solar Amber'],
          ['emerald', 'Matrix Emerald'],
        ] as [AccentTheme, string][]
      ).map(([id, label]) => ({
        id: `theme-${id}`,
        group: 'Themes',
        title: `Theme: ${label}`,
        subtitle: `Apply ${label} accent palette`,
        icon: <Palette className="w-4 h-4 text-[var(--accent)]" />,
        run: () => onThemeChange(id),
      })),
    ];

    const projActions: PaletteAction[] = portfolio.projects.map((p) => ({
      id: `proj-${p.id}`,
      group: 'Case Studies',
      title: p.name,
      subtitle: p.desc,
      icon: <Laptop className="w-4 h-4 text-[var(--accent)]" />,
      run: () => onInspectProject(p),
    }));

    const certActions: PaletteAction[] = portfolio.certifications.map((c) => ({
      id: `cert-${c.id}`,
      group: 'Certifications',
      title: c.title,
      subtitle: `Issued by ${c.issuer}`,
      icon: <Award className="w-4 h-4 text-[var(--accent)]" />,
      run: () => window.open(c.link, '_blank', 'noreferrer'),
    }));

    return [...base, ...projActions, ...certActions];
  }, [
    portfolio,
    colorScheme,
    onToggleColorScheme,
    onModeChange,
    onThemeChange,
    onInspectProject,
    onPreviewResume,
    onOpenQuasar,
    onOpenAdmin,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions.slice(0, 12);
    return actions.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.subtitle.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q)
    );
  }, [actions, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center pt-[10vh] p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="QUASAR Command Palette"
        className="bg-[#0b0b0b] border border-[#2d2d2d] rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Mode Tabs */}
        <div className="px-4 py-2.5 border-b border-[#222] bg-[#111] flex items-center justify-between">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('navigate')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                tab === 'navigate'
                  ? 'bg-[var(--accent)] text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Navigate &amp; Actions
            </button>
            <button
              type="button"
              onClick={() => setTab('quasar')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                tab === 'quasar'
                  ? 'bg-[var(--accent)] text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              Ask QUASAR
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-500 hover:text-white"
            aria-label="Close Palette"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {tab === 'navigate' ? (
          <>
            <div className="px-4 py-3.5 border-b border-[#222] flex items-center gap-3">
              <Search className="w-4 h-4 text-[var(--accent)]" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search case studies, certifications, themes, or modes..."
                className="flex-1 bg-transparent text-white text-sm outline-none placeholder:text-gray-500"
              />
            </div>

            <div className="max-h-[54vh] overflow-y-auto p-2 space-y-1">
              {filtered.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-[#161616] transition flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.icon}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{item.title}</p>
                      <p className="text-xs text-gray-500 truncate">{item.subtitle}</p>
                    </div>
                  </div>
                  <span className="text-[10px] code-font px-2 py-0.5 rounded bg-[#1a1a1a] text-gray-400 shrink-0">
                    {item.group}
                  </span>
                </button>
              ))}
              {filtered.length === 0 && (
                <p className="text-center text-sm text-gray-500 py-8">
                  No matching commands found.
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="p-4 space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                askQuasar(askInput);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                autoFocus
                value={askInput}
                onChange={(e) => setAskInput(e.target.value)}
                placeholder="Ask QUASAR anything about Arnav's experience..."
                className="flex-1 bg-[#111] border border-[#2e2e2e] focus:border-[var(--accent)] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
              />
              <button
                type="submit"
                disabled={asking || !askInput.trim()}
                className="px-4 py-2.5 rounded-xl bg-[var(--accent)] text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                Ask
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5">
              {[
                'Tell me about his 3 internships',
                'What projects did he build?',
                'Which certifications does he have?',
              ].map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => {
                    setAskInput(starter);
                    askQuasar(starter);
                  }}
                  className="text-xs px-2.5 py-1 rounded-lg bg-[#141414] border border-[#262626] hover:border-[var(--accent)] text-gray-300"
                >
                  {starter}
                </button>
              ))}
            </div>

            {askAnswer && (
              <div
                className="p-4 rounded-xl bg-[#111] border border-[#262626] text-sm text-gray-200 max-h-60 overflow-y-auto markdown-body"
                dangerouslySetInnerHTML={{
                  __html: DOMPurify.sanitize(marked.parse(askAnswer, { async: false }) as string),
                }}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};
