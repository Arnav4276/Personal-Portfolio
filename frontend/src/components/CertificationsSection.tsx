import React, { useMemo, useState } from 'react';
import { Award, ExternalLink, Search } from 'lucide-react';
import type { CertificationItem } from '../types/portfolio';
import { trackEvent } from '../lib/api';

interface CertificationsSectionProps {
  certifications: CertificationItem[];
  activeIssuer: string;
  onIssuerChange: (issuer: string) => void;
}

export const CertificationsSection: React.FC<CertificationsSectionProps> = ({
  certifications,
  activeIssuer,
  onIssuerChange,
}) => {
  const [query, setQuery] = useState('');

  const issuers = useMemo(() => {
    return ['All', ...Array.from(new Set(certifications.map((c) => c.issuer)))];
  }, [certifications]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return certifications.filter((c) => {
      const issuerOk = activeIssuer === 'All' || c.issuer === activeIssuer;
      const queryOk =
        !needle ||
        c.title.toLowerCase().includes(needle) ||
        c.issuer.toLowerCase().includes(needle) ||
        c.category.toLowerCase().includes(needle);
      return issuerOk && queryOk;
    });
  }, [certifications, activeIssuer, query]);

  return (
    <section id="work" className="py-24">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-3xl font-black mb-4 text-center tracking-widest">
          <span className="text-[var(--accent)]">/</span> CERTIFICATIONS
        </h2>
        <p className="text-xs text-gray-500 text-center mb-8">
          {certifications.length} verified credentials &amp; industry job simulations
        </p>

        {/* Search & Issuer Filter */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-10">
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search certifications or issuers..."
              className="w-full bg-[#0a0a0a] border border-[#262626] focus:border-[var(--accent)] rounded-xl pl-10 pr-4 py-2 text-sm text-white outline-none transition"
            />
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {issuers.map((issuer) => (
              <button
                key={issuer}
                type="button"
                onClick={() => onIssuerChange(issuer)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                  activeIssuer === issuer
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                    : 'bg-[#0a0a0a] border-[#262626] text-gray-400 hover:text-white'
                }`}
              >
                {issuer}
              </button>
            ))}
          </div>
        </div>

        {/* Certification Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((cert) => (
            <div key={cert.id} className="surface-card p-6 flex flex-col h-full group">
              <div className="flex-grow">
                <div className="flex items-center justify-between mb-3">
                  <Award className="w-7 h-7 text-[var(--accent)]" />
                  <span className="text-[10px] code-font px-2.5 py-0.5 rounded-full bg-[#131313] border border-[#272727] text-gray-400">
                    {cert.category}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white mb-1">{cert.title}</h3>
                <p className="text-sm text-gray-400 mb-6">{cert.issuer}</p>
              </div>
              <a
                href={cert.link}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackEvent('cert_verify', cert.title, { issuer: cert.issuer })}
                className="mt-auto w-full text-center py-2.5 border border-[#333] rounded-lg text-sm text-gray-300 hover:bg-[var(--accent)] hover:border-[var(--accent)] hover:text-white transition flex justify-center items-center gap-2 font-semibold"
              >
                Verify on LinkedIn <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
