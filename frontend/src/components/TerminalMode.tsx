import React, { useEffect, useRef, useState } from 'react';
import { Terminal as TerminalIcon } from 'lucide-react';
import type {
  AccentTheme,
  ExperienceMode,
  PortfolioBundle,
  StatsData,
} from '../types/portfolio';
import { streamQuasarChat } from '../lib/api';

interface TerminalModeProps {
  portfolio: PortfolioBundle;
  stats: StatsData | null;
  onModeChange: (mode: ExperienceMode) => void;
  onThemeChange: (theme: AccentTheme) => void;
  onPreviewResume: () => void;
}

interface TermLine {
  id: string;
  kind: 'cmd' | 'out' | 'err' | 'accent';
  text: string;
}

const COMMANDS = [
  'help',
  'whoami',
  'stats',
  'ls skills',
  'ls projects',
  'ls certs',
  'timeline',
  'quasar',
  'theme',
  'mode',
  'open resume',
  'open github',
  'open linkedin',
  'clear',
];

export const TerminalMode: React.FC<TerminalModeProps> = ({
  portfolio,
  stats,
  onModeChange,
  onThemeChange,
  onPreviewResume,
}) => {
  const [lines, setLines] = useState<TermLine[]>([
    {
      id: 'init-1',
      kind: 'accent',
      text: 'ARNAV-OS v2.0 // Interactive Portfolio Shell (Type "help" for commands)',
    },
    {
      id: 'init-2',
      kind: 'out',
      text: `Loaded ${portfolio.projects.length} projects, ${portfolio.skills.length} skills, ${portfolio.certifications.length} certifications, and ${portfolio.timeline.length} journey milestones from SQLite.`,
    },
  ]);
  const [cmdInput, setCmdInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [quasarSessionId, setQuasarSessionId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines]);

  const appendLine = (kind: TermLine['kind'], text: string) => {
    setLines((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, kind, text },
    ]);
  };

  const runCommand = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    appendLine('cmd', `guest@arnav:~$ ${trimmed}`);
    setHistory((prev) => [trimmed, ...prev.slice(0, 30)]);
    setHistIdx(-1);

    const [cmd, ...rest] = trimmed.split(/\s+/);
    const arg = rest.join(' ').trim();
    const lowerCmd = cmd.toLowerCase();

    if (lowerCmd === 'clear') {
      setLines([]);
      return;
    }

    if (lowerCmd === 'help') {
      appendLine(
        'out',
        [
          'Available Commands:',
          '  whoami                   -> Bio, location, and contact links',
          '  stats                    -> Verified metrics & live GitHub status',
          '  ls skills [query]        -> List verified technical skills',
          '  ls projects [query]      -> List featured GitHub projects',
          '  ls certs [issuer]        -> List verified certifications',
          '  timeline [edu|work|proj] -> Show journey timeline',
          '  quasar <question>        -> Query QUASAR AI assistant directly',
          '  theme <crimson|cyan|amber|emerald>',
          '  mode <showcase|brief>    -> Switch portfolio view mode',
          '  open <resume|github|linkedin>',
          '  clear                    -> Clear terminal screen',
        ].join('\n')
      );
      return;
    }

    if (lowerCmd === 'whoami') {
      const p = portfolio.personal;
      appendLine(
        'out',
        [
          `Name     : ${p.name}`,
          `Role     : ${p.headline}`,
          `Location : ${p.location}`,
          `Email    : ${p.email}`,
          `GitHub   : ${p.github}`,
          `LinkedIn : ${p.linkedin}`,
          '',
          p.intro,
        ].join('\n')
      );
      return;
    }

    if (lowerCmd === 'stats') {
      appendLine(
        'out',
        [
          `Contributions: ${stats?.github_contributions_total ?? '—'}`,
          `Repositories : ${stats?.repos ?? 15}`,
          `Certificates : ${stats?.certificates ?? portfolio.certifications.length}`,
          `Projects     : ${stats?.projects ?? portfolio.projects.length}`,
          `Internships  : ${stats?.internships ?? portfolio.timeline.filter((t) => t.type === 'work').length} (${portfolio.personal.internships_summary})`,
          `GitHub Sync  : ${stats?.github_live ? 'LIVE API' : 'VERIFIED BASELINE'}`,
        ].join('\n')
      );
      return;
    }

    if (lowerCmd === 'ls') {
      const sub = (rest[0] || '').toLowerCase();
      const filter = rest.slice(1).join(' ').toLowerCase();
      if (sub === 'skills') {
        const matched = portfolio.skills.filter(
          (s) =>
            !filter ||
            s.name.toLowerCase().includes(filter) ||
            s.category.toLowerCase().includes(filter)
        );
        appendLine(
          'out',
          matched.map((s) => `[${s.category}] ${s.name}`).join('\n') || 'No matching skills.'
        );
        return;
      }
      if (sub === 'projects') {
        const matched = portfolio.projects.filter(
          (p) =>
            !filter ||
            p.name.toLowerCase().includes(filter) ||
            p.desc.toLowerCase().includes(filter)
        );
        appendLine(
          'out',
          matched.map((p) => `* ${p.name} (${p.domain})\n  ${p.desc}\n  ${p.repo}`).join('\n\n') ||
            'No matching projects.'
        );
        return;
      }
      if (sub === 'certs') {
        const matched = portfolio.certifications.filter(
          (c) =>
            !filter ||
            c.issuer.toLowerCase().includes(filter) ||
            c.title.toLowerCase().includes(filter)
        );
        appendLine(
          'out',
          matched.map((c) => `* ${c.title} — ${c.issuer}`).join('\n') ||
            'No matching certifications.'
        );
        return;
      }
      appendLine('err', 'Usage: ls <skills|projects|certs> [filter]');
      return;
    }

    if (lowerCmd === 'timeline') {
      const typeFilter = arg.toLowerCase();
      const matched = portfolio.timeline.filter(
        (t) => !typeFilter || t.type === typeFilter
      );
      appendLine(
        'out',
        matched
          .map((t) => `[${t.year}] (${t.type.toUpperCase()}) ${t.title} — ${t.subtitle}`)
          .join('\n') || 'No timeline items matched.'
      );
      return;
    }

    if (lowerCmd === 'theme') {
      const valid: AccentTheme[] = ['crimson', 'cyan', 'amber', 'emerald'];
      if (valid.includes(arg as AccentTheme)) {
        onThemeChange(arg as AccentTheme);
        appendLine('accent', `Accent palette switched to "${arg}".`);
      } else {
        appendLine('err', 'Valid themes: crimson, cyan, amber, emerald');
      }
      return;
    }

    if (lowerCmd === 'mode') {
      if (arg === 'showcase' || arg === 'brief') {
        onModeChange(arg);
      } else {
        appendLine('err', 'Usage: mode <showcase|brief>');
      }
      return;
    }

    if (lowerCmd === 'open') {
      const target = arg.toLowerCase();
      if (target === 'resume') {
        onPreviewResume();
        appendLine('accent', 'Opened resume preview modal.');
        return;
      }
      if (target === 'github') {
        window.open(portfolio.personal.github, '_blank', 'noreferrer');
        appendLine('accent', `Opening ${portfolio.personal.github}`);
        return;
      }
      if (target === 'linkedin') {
        window.open(portfolio.personal.linkedin, '_blank', 'noreferrer');
        appendLine('accent', `Opening ${portfolio.personal.linkedin}`);
        return;
      }
      appendLine('err', 'Usage: open <resume|github|linkedin>');
      return;
    }

    if (lowerCmd === 'quasar') {
      if (!arg) {
        appendLine('err', 'Usage: quasar <your question>');
        return;
      }
      setBusy(true);
      const streamId = `q-${Date.now()}`;
      setLines((prev) => [...prev, { id: streamId, kind: 'out', text: 'QUASAR: ' }]);
      try {
        await streamQuasarChat(
          arg,
          quasarSessionId,
          (sid) => setQuasarSessionId(sid),
          (delta) => {
            setLines((prev) =>
              prev.map((l) => (l.id === streamId ? { ...l, text: l.text + delta } : l))
            );
          },
          () => {}
        );
      } catch {
        appendLine('err', 'QUASAR core failed to respond.');
      } finally {
        setBusy(false);
      }
      return;
    }

    appendLine('err', `Unknown command: "${cmd}". Type "help" for available commands.`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const hit = COMMANDS.find((c) => c.startsWith(cmdInput.toLowerCase()));
      if (hit) setCmdInput(hit);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length > 0) {
        const nextIdx = Math.min(histIdx + 1, history.length - 1);
        setHistIdx(nextIdx);
        setCmdInput(history[nextIdx]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histIdx > 0) {
        const nextIdx = histIdx - 1;
        setHistIdx(nextIdx);
        setCmdInput(history[nextIdx]);
      } else {
        setHistIdx(-1);
        setCmdInput('');
      }
    }
  };

  return (
    <section className="min-h-screen pt-28 pb-16 px-4 sm:px-6 max-w-5xl mx-auto">
      <div
        onClick={() => inputRef.current?.focus()}
        className="keep-dark-terminal bg-[#080808] border border-[#2a2a2a] rounded-2xl overflow-hidden shadow-2xl flex flex-col h-[76vh]"
      >
        {/* Terminal Chrome */}
        <div className="term-bar bg-[#111] px-4 py-3 border-b border-[#222] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-500" />
            <span className="w-3 h-3 rounded-full bg-amber-500" />
            <span className="w-3 h-3 rounded-full bg-emerald-500" />
            <span className="ml-3 text-xs code-font text-gray-300 flex items-center gap-1.5">
              <TerminalIcon className="w-3.5 h-3.5 text-[var(--accent)]" />
              arnav-singh@portfolio:~
            </span>
          </div>
          <div className="flex gap-2">
            {['whoami', 'stats', 'ls projects', 'ls certs', 'help'].map((quick) => (
              <button
                key={quick}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  runCommand(quick);
                }}
                className="hidden sm:inline-block px-2 py-1 rounded bg-[#181818] border border-[#2c2c2c] hover:border-[var(--accent)] text-[11px] code-font text-gray-300 transition"
              >
                {quick}
              </button>
            ))}
          </div>
        </div>

        {/* Output Buffer */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 code-font text-xs sm:text-sm">
          {lines.map((line) => (
            <pre
              key={line.id}
              className={`whitespace-pre-wrap break-words font-inherit ${
                line.kind === 'cmd'
                  ? 'text-white font-semibold'
                  : line.kind === 'err'
                    ? 'text-red-400'
                    : line.kind === 'accent'
                      ? 'text-[var(--accent)] font-semibold'
                      : 'text-gray-300'
              }`}
            >
              {line.text}
            </pre>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Prompt Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const val = cmdInput;
            setCmdInput('');
            runCommand(val);
          }}
          className="px-5 py-3.5 border-t border-[#222] bg-[#0b0b0b] flex items-center gap-2 code-font text-sm"
        >
          <span className="text-[var(--accent)] font-bold shrink-0">guest@arnav:~$</span>
          <input
            ref={inputRef}
            type="text"
            autoFocus
            disabled={busy}
            value={cmdInput}
            onChange={(e) => setCmdInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={busy ? 'Streaming response...' : 'Type a command (e.g. help, ls projects, quasar)...'}
            className="flex-1 bg-transparent text-white outline-none placeholder:text-gray-600"
          />
        </form>
      </div>
    </section>
  );
};
