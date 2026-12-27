import React, { useMemo, useState } from 'react';
import { ArrowDownUp, Briefcase, GraduationCap } from 'lucide-react';
import type { TimelineEntry } from '../types/portfolio';

interface JourneySectionProps {
  timeline: TimelineEntry[];
  activeType: 'all' | 'edu' | 'work';
  onTypeChange: (type: 'all' | 'edu' | 'work') => void;
}

export const JourneySection: React.FC<JourneySectionProps> = ({
  timeline,
  activeType,
  onTypeChange,
}) => {
  const [reverseOrder, setReverseOrder] = useState(false);
  const journeyItems = useMemo(
    () => timeline.filter((item) => item.type === 'edu' || item.type === 'work'),
    [timeline]
  );

  const counts = useMemo(
    () => ({
      edu: journeyItems.filter((item) => item.type === 'edu').length,
      work: journeyItems.filter((item) => item.type === 'work').length,
    }),
    [journeyItems]
  );

  const filtered = useMemo(() => {
    const base =
      activeType === 'all'
        ? journeyItems
        : journeyItems.filter((item) => item.type === activeType);
    return reverseOrder ? [...base].reverse() : base;
  }, [journeyItems, activeType, reverseOrder]);

  return (
    <section id="journey" className="py-24">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-3xl font-black mb-6 text-center tracking-widest">
          <span className="text-[var(--accent)]">/</span> MY_JOURNEY
        </h2>

        {/* Dynamic Filter & Order Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 mb-14">
          {(
            [
              ['all', `All (${counts.edu + counts.work})`],
              ['edu', `Education (${counts.edu})`],
              ['work', `Internships (${counts.work})`],
            ] as ['all' | 'edu' | 'work', string][]
          ).map(([type, label]) => (
            <button
              key={type}
              type="button"
              onClick={() => onTypeChange(type)}
              className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${
                activeType === type
                  ? 'bg-[var(--accent)] border-[var(--accent)] text-white shadow'
                  : 'bg-[#0b0b0b] border-[#262626] text-gray-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setReverseOrder((prev) => !prev)}
            className="px-4 py-2 rounded-full text-xs font-semibold border border-[#262626] bg-[#0b0b0b] text-gray-300 hover:border-[var(--accent)] flex items-center gap-1.5 transition"
          >
            <ArrowDownUp className="w-3.5 h-3.5 text-[var(--accent)]" />
            {reverseOrder ? 'Newest First' : 'Chronological'}
          </button>
        </div>

        {/* Responsive Timeline */}
        <div className="relative max-w-5xl mx-auto">
          <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-1 -ml-0.5 bg-[#222] rounded-full" />
          <div className="md:hidden absolute left-4 top-0 bottom-0 w-1 bg-[#222] rounded-full" />

          <div className="space-y-8">
            {filtered.map((item, idx) => {
              const isLeft = idx % 2 === 0;
              const Icon = item.type === 'edu' ? GraduationCap : Briefcase;
              return (
                <div
                  key={`${item.id}-${item.title}`}
                  className={`relative flex flex-col md:flex-row items-start md:items-center ${
                    isLeft ? 'md:justify-start' : 'md:justify-end'
                  }`}
                >
                  {/* Node Dot */}
                  <div
                    className="absolute left-2 md:left-1/2 md:-ml-2.5 w-5 h-5 rounded-full bg-[#050505] border-4 z-10"
                    style={{
                      borderColor: 'var(--accent)',
                      boxShadow: '0 0 14px var(--accent-glow)',
                    }}
                  />

                  <div
                    className={`pl-12 md:pl-0 w-full md:w-[46%] ${
                      isLeft ? 'md:text-right md:pr-4' : 'md:text-left md:pl-4'
                    }`}
                  >
                    <div className="surface-card p-5 hover:-translate-y-1">
                      <div
                        className={`flex items-center gap-2 mb-2 ${
                          isLeft ? 'md:justify-end' : 'justify-start'
                        }`}
                      >
                        <span className="text-[var(--accent)] text-xs font-bold code-font">
                          {item.year}
                        </span>
                        <span className="text-[10px] uppercase code-font px-2 py-0.5 rounded bg-[#141414] border border-[#262626] text-gray-400">
                          {item.type === 'edu' ? 'Education' : 'Internship'}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-white mb-1">{item.title}</h3>
                      <p
                        className={`text-gray-400 text-sm flex items-center gap-2 ${
                          isLeft ? 'md:justify-end' : 'justify-start'
                        }`}
                      >
                        <Icon className="w-4 h-4 text-gray-500 shrink-0" />
                        <span>{item.subtitle}</span>
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
