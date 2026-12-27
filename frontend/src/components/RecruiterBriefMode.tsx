import React from 'react';
import {
  Award,
  Briefcase,
  Download,
  ExternalLink,
  Eye,
  FileJson,
  Github,
  GraduationCap,
  Linkedin,
  Mail,
  MapPin,
} from 'lucide-react';
import type { PortfolioBundle, StatsData } from '../types/portfolio';
import { getResumeDownloadHref } from '../lib/api';

interface RecruiterBriefModeProps {
  portfolio: PortfolioBundle;
  stats: StatsData | null;
  onPreviewResume: () => void;
}

export const RecruiterBriefMode: React.FC<RecruiterBriefModeProps> = ({
  portfolio,
  stats,
  onPreviewResume,
}) => {
  const education = portfolio.timeline.filter((t) => t.type === 'edu');
  const internships = portfolio.timeline.filter((t) => t.type === 'work');

  return (
    <section className="min-h-screen pt-28 pb-20 px-4 sm:px-6 max-w-5xl mx-auto space-y-8">
      {/* Header Summary Card */}
      <div className="bg-[#0a0a0a] border border-[#262626] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
        <div className="flex items-center gap-5">
          <img
            src="/profile-transparent.png"
            alt={portfolio.personal.name}
            className="w-20 h-20 rounded-2xl object-cover border border-[#333]"
          />
          <div>
            <span className="text-[11px] code-font text-[var(--accent)] uppercase tracking-widest">
              Executive Recruiter Brief
            </span>
            <h1 className="text-3xl font-black text-white">{portfolio.personal.name}</h1>
            <p className="text-sm text-gray-300">{portfolio.personal.headline}</p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-gray-400 mt-2">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[var(--accent)]" />
                {portfolio.personal.location}
              </span>
              <a
                href={`mailto:${portfolio.personal.email}`}
                className="hover:text-white flex items-center gap-1"
              >
                <Mail className="w-3.5 h-3.5 text-[var(--accent)]" />
                {portfolio.personal.email}
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onPreviewResume}
            className="px-3.5 py-2 rounded-lg border border-[#333] text-xs font-semibold text-gray-200 hover:border-[var(--accent)] flex items-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5 text-[var(--accent)]" />
            Preview Resume
          </button>
          <a
            href={getResumeDownloadHref()}
            download="Arnav_Singh_Resume.png"
            className="px-3.5 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-xs font-semibold text-white flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Download PNG
          </a>
          <a
            href="/api/portfolio/export"
            className="px-3.5 py-2 rounded-lg border border-[#333] text-xs font-semibold text-gray-200 hover:border-[var(--accent)] flex items-center gap-1.5"
          >
            <FileJson className="w-3.5 h-3.5 text-[var(--accent)]" />
            JSON Snapshot
          </a>
        </div>
      </div>

      {/* Verified Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {[
          ['Contributions', stats?.github_contributions_total ?? '—'],
          ['Repositories', stats?.repos ?? 15],
          ['Certificates', stats?.certificates ?? portfolio.certifications.length],
          ['Projects', stats?.projects ?? portfolio.projects.length],
          ['Internships', stats?.internships ?? internships.length],
        ].map(([label, value]) => (
          <div
            key={String(label)}
            className="bg-[#0a0a0a] border border-[#222] rounded-xl p-4 text-center"
          >
            <p className="text-2xl font-black text-white">{value}</p>
            <p className="text-[11px] code-font text-gray-400 uppercase tracking-wider">{label}</p>
          </div>
        ))}
      </div>

      {/* Summary */}
      <div className="bg-[#0a0a0a] border border-[#222] rounded-2xl p-6">
        <h2 className="text-sm font-bold code-font text-[var(--accent)] uppercase tracking-widest mb-3">
          Profile Summary
        </h2>
        <p className="text-sm text-gray-300 leading-relaxed">{portfolio.personal.intro}</p>
      </div>

      {/* Experience & Education */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-[#0a0a0a] border border-[#222] rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-bold code-font text-[var(--accent)] uppercase tracking-widest flex items-center gap-2">
            <Briefcase className="w-4 h-4" />
            Internships
          </h2>
          {internships.map((item) => (
            <div key={item.id} className="p-3.5 rounded-xl bg-[#111] border border-[#252525]">
              <p className="text-xs code-font text-[var(--accent)]">{item.year}</p>
              <p className="text-base font-bold text-white">{item.title}</p>
              <p className="text-xs text-gray-400">{item.subtitle}</p>
            </div>
          ))}
        </div>

        <div className="bg-[#0a0a0a] border border-[#222] rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-bold code-font text-[var(--accent)] uppercase tracking-widest flex items-center gap-2">
            <GraduationCap className="w-4 h-4" />
            Education
          </h2>
          {education.map((item) => (
            <div key={item.id} className="p-3.5 rounded-xl bg-[#111] border border-[#252525]">
              <p className="text-xs code-font text-[var(--accent)]">{item.year}</p>
              <p className="text-base font-bold text-white">{item.title}</p>
              <p className="text-xs text-gray-400">{item.subtitle}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Skills Grouped */}
      <div className="bg-[#0a0a0a] border border-[#222] rounded-2xl p-6">
        <h2 className="text-sm font-bold code-font text-[var(--accent)] uppercase tracking-widest mb-4">
          Skills by Domain ({portfolio.skills.length})
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {portfolio.infographics.skill_domains.map((group) => (
            <div key={group.label} className="p-4 rounded-xl bg-[#111] border border-[#252525]">
              <p className="text-xs font-bold text-white mb-2">
                {group.label} ({group.count})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {group.items.map((item) => (
                  <span
                    key={item}
                    className="text-xs px-2.5 py-1 rounded-full bg-[#1a1a1a] border border-[#2d2d2d] text-gray-300"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Featured Projects */}
      <div className="bg-[#0a0a0a] border border-[#222] rounded-2xl p-6">
        <h2 className="text-sm font-bold code-font text-[var(--accent)] uppercase tracking-widest mb-4">
          Developed Projects ({portfolio.projects.length})
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {portfolio.projects.map((proj) => (
            <a
              key={proj.id}
              href={proj.repo}
              target="_blank"
              rel="noreferrer"
              className="p-4 rounded-xl bg-[#111] border border-[#252525] hover:border-[var(--accent)] transition flex items-start justify-between gap-3"
            >
              <div>
                <p className="text-sm font-bold text-white">{proj.name}</p>
                <p className="text-xs text-gray-400 mt-1">{proj.desc}</p>
              </div>
              <Github className="w-4 h-4 text-[var(--accent)] shrink-0 mt-1" />
            </a>
          ))}
        </div>
      </div>

      {/* Certifications */}
      <div className="bg-[#0a0a0a] border border-[#222] rounded-2xl p-6">
        <h2 className="text-sm font-bold code-font text-[var(--accent)] uppercase tracking-widest mb-4 flex items-center gap-2">
          <Award className="w-4 h-4" />
          Verified Certifications ({portfolio.certifications.length})
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {portfolio.certifications.map((cert) => (
            <a
              key={cert.id}
              href={cert.link}
              target="_blank"
              rel="noreferrer"
              className="p-3.5 rounded-xl bg-[#111] border border-[#252525] hover:border-[var(--accent)] transition flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{cert.title}</p>
                <p className="text-[11px] text-gray-400">{cert.issuer}</p>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
            </a>
          ))}
        </div>
      </div>

      {/* Direct Social Bar */}
      <div className="flex justify-center gap-6 pt-2 text-xs code-font text-gray-400">
        <a href={portfolio.personal.github} target="_blank" rel="noreferrer" className="hover:text-white flex items-center gap-1.5">
          <Github className="w-4 h-4 text-[var(--accent)]" /> GitHub
        </a>
        <a href={portfolio.personal.linkedin} target="_blank" rel="noreferrer" className="hover:text-white flex items-center gap-1.5">
          <Linkedin className="w-4 h-4 text-[var(--accent)]" /> LinkedIn
        </a>
        <a href={`mailto:${portfolio.personal.email}`} className="hover:text-white flex items-center gap-1.5">
          <Mail className="w-4 h-4 text-[var(--accent)]" /> {portfolio.personal.email}
        </a>
      </div>
    </section>
  );
};
