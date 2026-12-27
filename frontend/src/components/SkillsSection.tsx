import React, { useMemo, useState } from 'react';
import { Award, Briefcase, ExternalLink, Search, Sparkles, X } from 'lucide-react';
import type {
  CertificationItem,
  ProjectItem,
  SkillItem,
  TimelineEntry,
} from '../types/portfolio';

interface SkillsSectionProps {
  skills: SkillItem[];
  projects: ProjectItem[];
  timeline: TimelineEntry[];
  certifications: CertificationItem[];
  activeCategory: string;
  onCategoryChange: (cat: string) => void;
  onInspectProject: (proj: ProjectItem) => void;
}

export const SkillsSection: React.FC<SkillsSectionProps> = ({
  skills,
  projects,
  timeline,
  certifications,
  activeCategory,
  onCategoryChange,
  onInspectProject,
}) => {
  const [query, setQuery] = useState('');
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(skills.map((s) => s.category)));
    return ['All', ...cats];
  }, [skills]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return skills.filter((s) => {
      const catOk = activeCategory === 'All' || s.category === activeCategory;
      const queryOk =
        !needle ||
        s.name.toLowerCase().includes(needle) ||
        s.category.toLowerCase().includes(needle);
      return catOk && queryOk;
    });
  }, [skills, activeCategory, query]);

  const proof = useMemo(() => {
    if (!selectedSkill) return { projects: [], timeline: [], certs: [] };
    const tokens = selectedSkill
      .toLowerCase()
      .replace(/[()]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 2 || t === 'ai' || t === 'ml');

    const matchesText = (txt: string) => {
      const low = txt.toLowerCase();
      return tokens.some((tok) => low.includes(tok));
    };

    return {
      projects: projects.filter((p) =>
        matchesText(`${p.name} ${p.desc} ${p.domain} ${p.tags.join(' ')}`)
      ),
      timeline: timeline.filter(
        (t) => t.type !== 'proj' && matchesText(`${t.title} ${t.subtitle}`)
      ),
      certs: certifications.filter((c) =>
        matchesText(`${c.title} ${c.issuer} ${c.category}`)
      ),
    };
  }, [selectedSkill, projects, timeline, certifications]);

  return (
    <section id="skills" className="py-24">
      <div className="max-w-5xl mx-auto px-6 text-center">
        <h2 className="text-3xl font-black mb-4 tracking-widest">
          <span className="text-[var(--accent)]">/</span> TECHNICAL_SKILLS
        </h2>
        <p className="text-xs text-gray-500 mb-8">
          Evidence-based skill matrix — click any verified skill to filter matching Proof of Work across projects, internships, and credentials.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-8">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search skills..."
              className="w-full bg-[#111] border border-[#2a2a2a] focus:border-[var(--accent)] rounded-xl pl-10 pr-4 py-2 text-sm text-white outline-none transition"
            />
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onCategoryChange(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                  activeCategory === cat
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                    : 'bg-[#111] border-[#2a2a2a] text-gray-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3.5">
          {filtered.map((skill) => {
            const isSelected = selectedSkill === skill.name;
            return (
              <button
                key={skill.id}
                type="button"
                onClick={() => setSelectedSkill(isSelected ? null : skill.name)}
                className={`px-5 py-2.5 rounded-full text-sm font-medium border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-white shadow-lg'
                    : 'bg-[#111] border-[#333] text-gray-200 hover:border-[var(--accent)] hover:text-white'
                }`}
              >
                {skill.name}
              </button>
            );
          })}
          {filtered.length === 0 && (
            <p className="text-sm text-gray-500 py-6">No matching skills found.</p>
          )}
        </div>

        {selectedSkill && (
          <div className="mt-8 p-5 rounded-2xl bg-[#0e0e0e] border border-[#2a2a2a] text-left space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Sparkles className="w-4 h-4 text-[var(--accent)]" />
                Proof of Work for &ldquo;{selectedSkill}&rdquo;
              </div>
              <button
                type="button"
                onClick={() => setSelectedSkill(null)}
                className="text-gray-500 hover:text-white"
                aria-label="Clear Skill Filter"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {proof.projects.length > 0 && (
              <div className="grid sm:grid-cols-2 gap-3">
                {proof.projects.map((proj) => (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => onInspectProject(proj)}
                    className="p-3 rounded-xl bg-[#141414] border border-[#262626] hover:border-[var(--accent)] text-left transition flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{proj.name}</p>
                      <p className="text-xs text-gray-400 line-clamp-1">{proj.desc}</p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  </button>
                ))}
              </div>
            )}

            {proof.timeline.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {proof.timeline.map((item) => (
                  <span
                    key={item.id}
                    className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-[#141414] border border-[#262626] text-gray-200"
                  >
                    <Briefcase className="w-3.5 h-3.5 text-[var(--accent)]" />
                    {item.title} · {item.subtitle} ({item.year})
                  </span>
                ))}
              </div>
            )}

            {proof.certs.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {proof.certs.map((c) => (
                  <a
                    key={c.id}
                    href={c.link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-[#141414] border border-[#262626] hover:border-[var(--accent)] text-gray-200 transition"
                  >
                    <Award className="w-3.5 h-3.5 text-[var(--accent)]" />
                    {c.title} ({c.issuer})
                  </a>
                ))}
              </div>
            )}

            {proof.projects.length === 0 && proof.timeline.length === 0 && proof.certs.length === 0 && (
              <p className="text-xs text-gray-400">
                Core capability applied across coursework, industry simulations, and ongoing AI &amp; data engineering work.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
