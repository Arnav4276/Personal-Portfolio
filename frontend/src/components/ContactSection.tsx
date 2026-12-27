import React, { useState } from 'react';
import {
  Check,
  Copy,
  Github,
  Linkedin,
  Mail,
  MapPin,
  Send,
} from 'lucide-react';
import type { PersonalInfo } from '../types/portfolio';
import { submitContact } from '../lib/api';

interface ContactSectionProps {
  personal: PersonalInfo;
}

export const ContactSection: React.FC<ContactSectionProps> = ({ personal }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Collaboration / AI Project');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
    refId?: string;
  } | null>(null);

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      window.setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await submitContact({ name, email, subject, message, website });
      if (res.status === 'success') {
        setFeedback({
          ok: true,
          text: res.message || 'Email sent successfully. I will reach out soon.',
          refId: res.reference_id,
        });
        setName('');
        setEmail('');
        setMessage('');
      } else {
        setFeedback({
          ok: false,
          text: res.message || 'Unable to send your message right now. Please try again later.',
          refId: res.reference_id,
        });
      }
    } catch {
      setFeedback({
        ok: false,
        text: 'Network error while sending your message. Please try again shortly.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="py-24">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-3xl font-black mb-16 text-center tracking-widest">
          <span className="text-[var(--accent)]">/</span> ESTABLISH_CONNECTION
        </h2>

        <div className="grid md:grid-cols-2 gap-12 lg:gap-20 items-center">
          <div className="flex flex-col justify-center">
            <h3 className="text-4xl md:text-5xl font-black text-white mb-6 leading-tight">
              Let&apos;s Build Something{' '}
              <span className="text-[var(--accent)]">Extraordinary.</span>
            </h3>
            <p className="text-gray-400 mb-10 leading-relaxed text-lg">
              Whether you have a complex AI problem to solve, a resilient data pipeline to engineer,
              or simply want to network, I am always ready for a new challenge. Send me a direct
              message or connect through my socials.
            </p>

            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4 group p-3 rounded-2xl bg-[#090909] border border-[#1d1d1d] hover:border-[var(--accent)] transition">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-12 h-12 bg-[#111] border border-[#262626] rounded-xl flex items-center justify-center text-gray-300 group-hover:bg-[var(--accent)] group-hover:text-white transition">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-gray-500 tracking-widest">
                      DIRECT EMAIL
                    </p>
                    <a
                      href={`mailto:${personal.email}`}
                      className="text-gray-200 font-semibold hover:text-[var(--accent)] transition text-sm sm:text-base truncate block"
                    >
                      {personal.email}
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('email', personal.email)}
                  className="p-2 rounded-lg border border-[#262626] text-gray-400 hover:text-white hover:border-[var(--accent)] transition shrink-0"
                  title="Copy Email"
                  aria-label="Copy Email"
                >
                  {copiedField === 'email' ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div className="flex items-center gap-4 p-3 rounded-2xl bg-[#090909] border border-[#1d1d1d]">
                <div className="w-12 h-12 bg-[#111] border border-[#262626] rounded-xl flex items-center justify-center text-gray-300">
                  <MapPin className="w-5 h-5 text-[var(--accent)]" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-gray-500 tracking-widest">LOCATION</p>
                  <p className="text-gray-200 font-semibold text-base">{personal.location}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 group p-3 rounded-2xl bg-[#090909] border border-[#1d1d1d] hover:border-[var(--accent)] transition">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-[#111] border border-[#262626] rounded-xl flex items-center justify-center text-gray-300 group-hover:bg-[var(--accent)] group-hover:text-white transition">
                    <Github className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-gray-500 tracking-widest">GITHUB</p>
                    <a
                      href={personal.github}
                      target="_blank"
                      rel="noreferrer"
                      className="text-gray-200 font-semibold hover:text-[var(--accent)] transition text-base"
                    >
                      {personal.github_username}
                    </a>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 group p-3 rounded-2xl bg-[#090909] border border-[#1d1d1d] hover:border-[var(--accent)] transition">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-[#111] border border-[#262626] rounded-xl flex items-center justify-center text-gray-300 group-hover:bg-[var(--accent)] group-hover:text-white transition">
                    <Linkedin className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-gray-500 tracking-widest">LINKEDIN</p>
                    <a
                      href={personal.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="text-gray-200 font-semibold hover:text-[var(--accent)] transition text-base"
                    >
                      {personal.name}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div>
            <form
              onSubmit={handleSubmit}
              className="bg-[#0a0a0a] p-8 sm:p-10 rounded-2xl border border-[#222] shadow-[0_10px_40px_rgba(0,0,0,0.6)] relative overflow-hidden space-y-5"
            >
              <div
                className="absolute top-0 right-0 w-36 h-36 rounded-bl-full pointer-events-none opacity-10"
                style={{ background: 'var(--accent)' }}
              />

              {/* Hidden Anti-Spam Honeypot */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-5 relative z-10">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-2 tracking-widest">
                    FULL NAME
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="John Doe"
                    className="w-full bg-[#050505] border border-[#333] focus:border-[var(--accent)] rounded-lg px-4 py-3 text-white outline-none transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-2 tracking-widest">
                    EMAIL ADDRESS
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={254}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="john@example.com"
                    className="w-full bg-[#050505] border border-[#333] focus:border-[var(--accent)] rounded-lg px-4 py-3 text-white outline-none transition"
                  />
                </div>
              </div>

              <div className="relative z-10">
                <label className="block text-xs font-bold text-gray-500 mb-2 tracking-widest">
                  TOPIC
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full bg-[#050505] border border-[#333] focus:border-[var(--accent)] rounded-lg px-4 py-3 text-white outline-none transition"
                >
                  <option>Collaboration / AI Project</option>
                  <option>Internship / Opportunity</option>
                  <option>Data Engineering / Analytics</option>
                  <option>General Hello</option>
                </select>
              </div>

              <div className="relative z-10">
                <label className="block text-xs font-bold text-gray-500 mb-2 tracking-widest">
                  MESSAGE
                </label>
                <textarea
                  rows={4}
                  required
                  maxLength={5000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Let's build something..."
                  className="w-full bg-[#050505] border border-[#333] focus:border-[var(--accent)] rounded-lg px-4 py-3 text-white outline-none transition"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-bold py-4 px-4 rounded-xl transition shadow-lg relative z-10 text-sm tracking-widest flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting ? 'TRANSMITTING...' : 'INITIATE TRANSMISSION'}
                <Send className="w-4 h-4" />
              </button>

              {feedback && (
                <div
                  className={`text-center p-3.5 rounded-xl text-sm border relative z-10 ${
                    feedback.ok
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                      : 'bg-red-500/10 border-red-500/40 text-red-300'
                  }`}
                >
                  <p className="font-semibold">{feedback.text}</p>
                  {feedback.refId && (
                    <p
                      className={`text-xs code-font mt-1 ${
                        feedback.ok ? 'text-emerald-200' : 'text-red-200'
                      }`}
                    >
                      Reference ID: {feedback.refId}
                    </p>
                  )}
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};
