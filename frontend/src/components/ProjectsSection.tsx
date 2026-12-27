import React, { useMemo, useState } from 'react';
import {
  ExternalLink,
  Eye,
  GitFork,
  Github,
  Laptop,
  MousePointerClick,
  Search,
  Star,
} from 'lucide-react';
import type { ProjectItem } from '../types/portfolio';
import { recordProjectClick } from '../lib/api';

interface ProjectsSectionProps {
  projects: ProjectItem[];
  onInspectProject: (proj: ProjectItem) => void;
  onProjectClicked: (slug: string, updatedClicks: number) => void;
}

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({
  projects,
  onInspectProject,
  onProjectClicked,
}) => {
  const [activeDomain, setActiveDomain] = useState('All');
  const [query, setQuery] = useState('');

  const domains = useMemo(
    () => ['All', ...Array.from(new Set(projects.map((p) => p.domain)))],
    [projects]
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return projects.filter((p) => {
      const domOk = activeDomain === 'All' || p.domain === activeDomain;
      const qOk =
        !needle ||
        p.name.toLowerCase().includes(needle) ||
        p.desc.toLowerCase().includes(needle) ||
        p.tags.some((t) => t.toLowerCase().includes(needle));
      return domOk && qOk;
    });
  }, [projects, activeDomain, query]);

  const handleOpenRepo = async (proj: ProjectItem) => {
    const count = await recordProjectClick(proj.slug);
    if (count !== null) {
      onProjectClicked(proj.slug, count);
    }
  };

  return (
    <section id="projects" className="py-24">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-3xl font-black mb-4 text-center tracking-widest">
          <span className="text-[var(--accent)]">/</span> DEVELOPED_PROJECTS
        </h2>
        <p className="text-xs text-gray-500 text-center mb-8">
          Filter by domain, inspect technical details, or launch directly on GitHub
        </p>

        {/* Search & Domain Filters */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-10">
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects or stack..."
              className="w-full bg-[#070707] border border-[#262626] focus:border-[var(--accent)] rounded-xl pl-10 pr-4 py-2 text-sm text-white outline-none transition"
            />
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {domains.map((dom) => (
              <button
                key={dom}
                type="button"
                onClick={() => setActiveDomain(dom)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${
                  activeDomain === dom
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                    : 'bg-[#070707] border-[#262626] text-gray-400 hover:text-white'
                }`}
              >
                {dom}
              </button>
            ))}
          </div>
        </div>

        {/* Project Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((proj) => (
            <div key={proj.id} className="surface-card p-7 flex flex-col h-full group">
              <div className="flex items-center justify-between mb-4">
                <Laptop className="w-7 h-7 text-[var(--accent)]" />
                <div className="flex items-center gap-2 text-[11px] code-font text-gray-400">
                  {proj.language && (
                    <span className="px-2 py-0.5 rounded bg-[#141414] border border-[#262626]">
                      {proj.language}
                    </span>
                  )}
                  {proj.stars !== null && (
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3 h-3 text-amber-400" />
                      {proj.stars}
                    </span>
                  )}
                  {proj.forks !== null && proj.forks > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <GitFork className="w-3 h-3 text-gray-500" />
                      {proj.forks}
                    </span>
                  )}
                </div>
              </div>

              <h3 className="text-xl font-bold text-white mb-2 break-words">{proj.name}</h3>
              <p className="text-gray-400 text-sm mb-5 flex-grow leading-relaxed">{proj.desc}</p>

              {/* Tags */}
              {proj.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-5">
                  {proj.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] code-font px-2 py-0.5 rounded bg-[#141414] border border-[#252525] text-gray-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2.5 mt-auto pt-2 border-t border-[#181818]">
                <a
                  href={proj.repo}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => handleOpenRepo(proj)}
                  className="flex-1 text-center py-2.5 border border-[#333] rounded-lg text-xs text-white hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] transition font-bold flex items-center justify-center gap-1.5"
                >
                  <Github className="w-4 h-4" />
                  GitHub
                </a>
                {proj.live_url && (
                  <a
                    href={proj.live_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 text-center py-2.5 border border-[var(--accent)]/60 rounded-lg text-xs text-white hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] transition font-bold flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Live View
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onInspectProject(proj)}
                  className="px-3.5 py-2.5 rounded-lg border border-[#2b2b2b] bg-[#111] text-gray-300 hover:border-[var(--accent)] hover:text-white transition text-xs font-semibold flex items-center gap-1.5"
                  title="Inspect Project Details"
                >
                  <Eye className="w-3.5 h-3.5 text-[var(--accent)]" />
                  Details
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between text-[10px] code-font text-gray-500">
                <span>{proj.domain}</span>
                <span className="inline-flex items-center gap-1">
                  <MousePointerClick className="w-3 h-3" />
                  {proj.clicks_count} clicks
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
