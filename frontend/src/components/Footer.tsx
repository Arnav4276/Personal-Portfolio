import React, { useState } from 'react';
import {
  ArrowUp,
  Bot,
  Check,
  ChevronRight,
  Command,
  Copy,
  Download,
  Eye,
  FileText,
  LayoutGrid,
  MapPin,
  Terminal,
} from 'lucide-react';
import type { ExperienceMode, PersonalInfo } from '../types/portfolio';
import { getResumeDownloadHref } from '../lib/api';
import { SocialLinks } from './SocialLinks';

interface FooterProps {
  personal: PersonalInfo;
  year: number;
  counts: {
    projects: number;
    certifications: number;
    internships: number;
    skills: number;
  };
  mode: ExperienceMode;
  reducedMotion: boolean;
  onModeChange: (mode: ExperienceMode) => void;
  onPreviewResume: () => void;
  onOpenQuasar: () => void;
  onOpenCommandPalette: () => void;
  onInteractSound?: () => void;
}

const FOOTER_NAV_LINKS = [
  { href: '#intro', label: 'Intro & Overview' },
  { href: '#about', label: 'About & Telemetry' },
  { href: '#journey', label: 'Journey & Experience' },
  { href: '#skills', label: 'Technical Skills' },
  { href: '#work', label: 'Certifications' },
  { href: '#projects', label: 'Developed Projects' },
  { href: '#github-profile', label: 'GitHub Profile' },
  { href: '#orbit-lab', label: 'Orbit Lab Sandbox' },
  { href: '#contact', label: 'Establish Connection' },
];

function summarizeIntro(intro: string): string {
  const sentences = intro
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length <= 2) return intro;
  return `${sentences[0]} ${sentences[1]}`;
}

export const Footer: React.FC<FooterProps> = ({
  personal,
  year,
  counts,
  mode,
  reducedMotion,
  onModeChange,
  onPreviewResume,
  onOpenQuasar,
  onOpenCommandPalette,
  onInteractSound,
}) => {
  const [copiedEmail, setCopiedEmail] = useState(false);

  const scrollToLanding = (hash = '#intro') => {
    onInteractSound?.();
    const scrollBehavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';

    const performScroll = () => {
      if (hash === '#intro') {
        window.scrollTo({ top: 0, behavior: scrollBehavior });
        return;
      }
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
      }
    };

    if (mode !== 'showcase') {
      onModeChange('showcase');
      window.requestAnimationFrame(() => {
        window.setTimeout(performScroll, 40);
      });
    } else {
      performScroll();
    }
  };

  const handleCopyEmail = async () => {
    onInteractSound?.();
    try {
      await navigator.clipboard.writeText(personal.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const briefIntro = summarizeIntro(personal.intro);

  return (
    <footer
      aria-label="Site Footer"
      className="relative bg-transparent border-t border-[#222] pt-14 pb-24 md:pb-28 px-6"
    >
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Column 1: Name, Brief Intro & Direct Contact */}
          <div className="md:col-span-5 space-y-5">
            <div>
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <a
                  href="#intro"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToLanding('#intro');
                  }}
                  className="text-2xl sm:text-3xl font-black tracking-wider text-white hover:text-[var(--accent)] transition"
                >
                  {personal.name.toUpperCase()}
                  <span className="text-[var(--accent)]">.</span>
                </a>
                <span className="inline-flex items-center gap-1.5 text-[11px] code-font px-2.5 py-0.5 rounded-full border border-emerald-500/30 text-emerald-400 bg-transparent">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Available for Collaborations
                </span>
              </div>
              <p className="text-xs sm:text-sm code-font text-[var(--accent)] tracking-wide">
                {personal.headline}
              </p>
            </div>

            <p className="text-sm text-gray-400 leading-relaxed border-l-2 border-[#262626] pl-4 hover:border-[var(--accent)] transition-colors duration-300 max-w-lg">
              {briefIntro}
            </p>

            <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#262626] bg-transparent">
                <MapPin className="w-3.5 h-3.5 text-[var(--accent)]" />
                {personal.location}
              </span>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#262626] bg-transparent hover:border-[var(--accent)] hover:text-white transition"
                title="Copy email address"
              >
                {copiedEmail ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400 code-font">Copied email</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span className="code-font">{personal.email}</span>
                  </>
                )}
              </button>
            </div>

            <div className="pt-1">
              <SocialLinks
                personal={personal}
                onInteractSound={onInteractSound}
                className="justify-start"
              />
            </div>
          </div>

          {/* Column 2: Vertically Stacked Navigation Buttons */}
          <div className="md:col-span-3">
            <p className="text-[11px] code-font text-gray-500 uppercase tracking-widest mb-3">
              // NAVIGATION
            </p>
            <nav aria-label="Footer Navigation" className="flex flex-col gap-1">
              {FOOTER_NAV_LINKS.map((item) => (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => scrollToLanding(item.href)}
                  className="group w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-transparent border border-transparent hover:border-[#262626] hover:bg-[var(--accent-soft)] text-left text-sm text-gray-400 hover:text-white transition"
                >
                  <span>{item.label}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-gray-500 group-hover:text-[var(--accent)] group-hover:translate-x-0.5 transition-all" />
                </button>
              ))}
            </nav>
          </div>

          {/* Column 3: Resources, Experience Modes, Snapshot & Back to Top */}
          <div className="md:col-span-4 space-y-5">
            <div>
              <p className="text-[11px] code-font text-gray-500 uppercase tracking-widest mb-3">
                // QUICK_ACCESS
              </p>
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={getResumeDownloadHref()}
                  download="Arnav_Singh_Resume.png"
                  onClick={() => onInteractSound?.()}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#262626] bg-transparent hover:border-[var(--accent)] text-xs font-medium text-gray-300 hover:text-white transition"
                >
                  <Download className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  <span>Resume</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    onInteractSound?.();
                    onPreviewResume();
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#262626] bg-transparent hover:border-[var(--accent)] text-xs font-medium text-gray-300 hover:text-white transition"
                >
                  <Eye className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  <span>Preview CV</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onInteractSound?.();
                    onOpenQuasar();
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#262626] bg-transparent hover:border-[var(--accent)] text-xs font-medium text-gray-300 hover:text-white transition"
                >
                  <Bot className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  <span>Ask QUASAR</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onInteractSound?.();
                    onOpenCommandPalette();
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#262626] bg-transparent hover:border-[var(--accent)] text-xs font-medium text-gray-300 hover:text-white transition"
                >
                  <Command className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  <span>Palette (Ctrl+K)</span>
                </button>
              </div>
            </div>

            <div>
              <p className="text-[11px] code-font text-gray-500 uppercase tracking-widest mb-2.5">
                // EXPERIENCE_MODES
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['showcase', 'Showcase', LayoutGrid],
                    ['terminal', 'Terminal', Terminal],
                    ['brief', 'Recruiter', FileText],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      onInteractSound?.();
                      onModeChange(id);
                      window.scrollTo({
                        top: 0,
                        behavior: reducedMotion ? 'auto' : 'smooth',
                      });
                    }}
                    className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-medium transition ${
                      mode === id
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[#262626] bg-transparent text-gray-400 hover:border-[var(--accent)] hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Verified Snapshot Strip */}
            <div className="grid grid-cols-4 gap-2 pt-1">
              {[
                ['PROJECTS', counts.projects],
                ['CERTS', counts.certifications],
                ['SKILLS', counts.skills],
                ['INTERNS', counts.internships],
              ].map(([label, val]) => (
                <div
                  key={String(label)}
                  className="px-2.5 py-2 rounded-xl border border-[#262626] bg-transparent text-center"
                >
                  <p className="text-sm font-bold text-white code-font">{val}</p>
                  <p className="text-[9px] code-font text-gray-500 tracking-wider">{label}</p>
                </div>
              ))}
            </div>

            {/* Back to Top Button */}
            <button
              type="button"
              onClick={() => scrollToLanding('#intro')}
              className="group w-full flex items-center justify-between px-4 py-3 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white font-semibold text-sm transition duration-300"
              aria-label="Back to top of landing page"
            >
              <span className="flex items-center gap-2 tracking-wide">
                <ArrowUp className="w-4 h-4 group-hover:-translate-y-0.5 transition-transform" />
                BACK TO TOP
              </span>
              <span className="text-[10px] code-font uppercase tracking-widest opacity-85">
                Landing Page
              </span>
            </button>
          </div>
        </div>

        {/* Bottom Telemetry Bar */}
        <div className="mt-10 pt-6 border-t border-[#1e1e1e] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs code-font text-gray-500">
          <p>
            SYSTEM INITIATED // {year} // {personal.name.toUpperCase()}
          </p>
          <p>
            AI Builder &amp; Data Engineering Portfolio · {personal.location}
          </p>
        </div>
      </div>
    </footer>
  );
};
