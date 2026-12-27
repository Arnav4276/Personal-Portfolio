import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  ExternalLink,
  GitFork,
  Github,
  Layers,
  MousePointerClick,
  Share2,
  Star,
  Workflow,
  X,
} from 'lucide-react';
import type { ProjectItem } from '../types/portfolio';
import { CASE_STUDIES } from '../data/caseStudies';
import { recordProjectClick } from '../lib/api';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
  onProjectClicked: (slug: string, updatedClicks: number) => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({
  project,
  onClose,
  onProjectClicked,
}) => {
  const [activeNodeIdx, setActiveNodeIdx] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setActiveNodeIdx(0);
    setCopiedLink(false);
  }, [project?.slug]);

  if (!project) return null;

  const caseStudy = CASE_STUDIES[project.slug];

  const handleLaunch = async () => {
    const count = await recordProjectClick(project.slug);
    if (count !== null) onProjectClicked(project.slug, count);
  };

  const handleShare = async () => {
    try {
      const shareUrl = `${window.location.origin}/?project=${encodeURIComponent(project.slug)}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex justify-end"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`${project.name} Case Study`}
        className="bg-[#0b0b0b] border-l border-[#2d2d2d] max-w-2xl w-full h-full flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-[#222] flex items-center justify-between bg-[#111] shrink-0">
          <div className="min-w-0 pr-3">
            <span className="text-[11px] code-font text-[var(--accent)] uppercase tracking-widest">
              {project.domain} · Systems Case Study
            </span>
            <h3 className="text-xl font-bold text-white mt-0.5 truncate">{project.name}</h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleShare}
              className="px-2.5 py-1.5 rounded-lg border border-[#2c2c2c] text-xs code-font text-gray-300 hover:border-[var(--accent)] hover:text-white flex items-center gap-1.5 transition"
              title="Copy Deep Link to Project"
            >
              {copiedLink ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Share2 className="w-3.5 h-3.5 text-[var(--accent)]" />
              )}
              {copiedLink ? 'Copied' : 'Share'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-white"
              aria-label="Close Case Study Drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {caseStudy && (
            <div className="px-3.5 py-2 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/40 text-xs code-font text-gray-200">
              {caseStudy.context}
            </div>
          )}

          <p className="text-gray-300 leading-relaxed text-sm">{project.desc}</p>

          {/* Verified GitHub & Telemetry Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-[#121212] border border-[#252525]">
              <p className="text-[10px] code-font text-gray-500">LANGUAGE</p>
              <p className="text-sm font-semibold text-white mt-0.5">
                {project.language || project.tags[0] || 'Python'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#121212] border border-[#252525]">
              <p className="text-[10px] code-font text-gray-500">STARS</p>
              <p className="text-sm font-semibold text-white mt-0.5 flex items-center gap-1">
                <Star className="w-3.5 h-3.5 text-amber-400" />
                {project.stars ?? 'N/A'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#121212] border border-[#252525]">
              <p className="text-[10px] code-font text-gray-500">FORKS</p>
              <p className="text-sm font-semibold text-white mt-0.5 flex items-center gap-1">
                <GitFork className="w-3.5 h-3.5 text-gray-400" />
                {project.forks ?? 'N/A'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#121212] border border-[#252525]">
              <p className="text-[10px] code-font text-gray-500">PORTFOLIO CLICKS</p>
              <p className="text-sm font-semibold text-white mt-0.5 flex items-center gap-1">
                <MousePointerClick className="w-3.5 h-3.5 text-[var(--accent)]" />
                {project.clicks_count}
              </p>
            </div>
          </div>

          {caseStudy && (
            <>
              {/* Problem Statement */}
              <div className="p-4 rounded-xl bg-[#111] border border-[#242424]">
                <h4 className="text-xs font-bold code-font text-[var(--accent)] uppercase tracking-widest mb-2">
                  Problem Statement
                </h4>
                <p className="text-sm text-gray-300 leading-relaxed">{caseStudy.problem}</p>
              </div>

              {/* Interactive Architecture Pipeline */}
              <div className="p-4 rounded-xl bg-[#111] border border-[#242424] space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold code-font text-[var(--accent)] uppercase tracking-widest flex items-center gap-1.5">
                    <Workflow className="w-3.5 h-3.5" />
                    Interactive System Pipeline
                  </h4>
                  <span className="text-[10px] code-font text-gray-500">
                    Click a node to inspect
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {caseStudy.architecture.map((node, idx) => {
                    const active = idx === activeNodeIdx;
                    return (
                      <button
                        key={node.stage}
                        type="button"
                        onClick={() => setActiveNodeIdx(idx)}
                        className={`p-3 rounded-xl border text-left transition ${
                          active
                            ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-white'
                            : 'bg-[#0a0a0a] border-[#262626] text-gray-300 hover:border-[var(--accent)]'
                        }`}
                      >
                        <p className="text-[10px] code-font text-[var(--accent)]">{node.stage}</p>
                        <p className="text-sm font-bold mt-0.5">{node.label}</p>
                      </button>
                    );
                  })}
                </div>

                {caseStudy.architecture[activeNodeIdx] && (
                  <div className="p-3 rounded-lg bg-[#090909] border border-[#222] text-xs text-gray-300">
                    <span className="code-font text-[var(--accent)] mr-2">
                      [{caseStudy.architecture[activeNodeIdx].label}]
                    </span>
                    {caseStudy.architecture[activeNodeIdx].detail}
                  </div>
                )}
              </div>

              {/* Engineering Trade-offs */}
              <div className="p-4 rounded-xl bg-[#111] border border-[#242424]">
                <h4 className="text-xs font-bold code-font text-[var(--accent)] uppercase tracking-widest mb-2 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  Key Engineering Decisions
                </h4>
                <ul className="space-y-2 text-sm text-gray-300 list-disc pl-5">
                  {caseStudy.tradeoffs.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              {/* Honest Scope & Limitations */}
              <div className="p-4 rounded-xl bg-[#111] border border-[#242424]">
                <h4 className="text-xs font-bold code-font text-amber-400 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Scope &amp; Honest Limitations
                </h4>
                <p className="text-sm text-gray-400 leading-relaxed">{caseStudy.limitations}</p>
              </div>
            </>
          )}

          {project.pushed_at && (
            <p className="text-xs code-font text-gray-400 flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-[var(--accent)]" />
              Last GitHub push: {new Date(project.pushed_at).toLocaleDateString()}
            </p>
          )}

          {project.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {project.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-xs code-font px-3 py-1 rounded-full bg-[#151515] border border-[#2a2a2a] text-gray-300"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Footer Action */}
        <div className="px-6 py-4 border-t border-[#222] bg-[#111] shrink-0 flex gap-3">
          {project.live_url && (
            <a
              href={project.live_url}
              target="_blank"
              rel="noreferrer"
              className="flex-1 border border-[var(--accent)] text-white font-bold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition hover:bg-[var(--accent-soft)]"
            >
              <ExternalLink className="w-4 h-4" />
              Live View
            </a>
          )}
          <a
            href={project.repo}
            target="_blank"
            rel="noreferrer"
            onClick={handleLaunch}
            className="flex-1 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-bold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition"
          >
            <Github className="w-4 h-4" />
            GitHub Repository
          </a>
        </div>
      </aside>
    </div>
  );
};
