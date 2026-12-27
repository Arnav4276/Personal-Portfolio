import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Download,
  Eye,
  MapPin,
} from 'lucide-react';
import type { PersonalInfo } from '../types/portfolio';
import { getResumeDownloadHref, trackEvent } from '../lib/api';
import { SocialLinks } from './SocialLinks';

interface HeroSectionProps {
  personal: PersonalInfo;
  proofPoints: { label: string; value: number }[];
  reducedMotion: boolean;
  onPreviewResume: () => void;
  onOpenQuasar: () => void;
  onInteractSound?: () => void;
}

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_/>';

function AnimatedCounter({ target }: { target: number }) {
  const [value, setValue] = useState(0);
  const elementRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    let started = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !started) {
          started = true;
          const duration = 700;
          const start = performance.now();
          const step = (now: number) => {
            const progress = Math.min(1, (now - start) / duration);
            setValue(Math.round(target * progress));
            if (progress < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [target]);

  return (
    <h3 ref={elementRef} className="text-xl sm:text-2xl font-black text-white tabular-nums">
      {value}
    </h3>
  );
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  personal,
  proofPoints,
  reducedMotion,
  onPreviewResume,
  onOpenQuasar,
  onInteractSound,
}) => {
  const [typedText, setTypedText] = useState(personal.typing_phrases[0] || '');
  const [headlineText, setHeadlineText] = useState(personal.headline);
  const [portraitSrc, setPortraitSrc] = useState('/profile-transparent.png');
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

  // Subtle non-blocking monospace scramble-in on headline on mount
  useEffect(() => {
    const target = personal.headline;
    if (reducedMotion) {
      setHeadlineText(target);
      return;
    }
    let iteration = 0;
    const interval = window.setInterval(() => {
      setHeadlineText(
        target
          .split('')
          .map((ch, idx) => {
            if (ch === ' ') return ' ';
            if (idx < iteration) return target[idx];
            return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
          })
          .join('')
      );
      iteration += 1.5;
      if (iteration >= target.length) {
        setHeadlineText(target);
        window.clearInterval(interval);
      }
    }, 24);
    return () => window.clearInterval(interval);
  }, [personal.headline, reducedMotion]);

  useEffect(() => {
    const phrases = personal.typing_phrases.length
      ? personal.typing_phrases
      : ['Building Resilient ETL Pipelines'];
    if (reducedMotion) {
      setTypedText(phrases[0]);
      return;
    }

    let phraseIdx = 0;
    let charIdx = 0;
    let deleting = false;
    let timerId: number;

    const tick = () => {
      const current = phrases[phraseIdx];
      if (deleting) {
        charIdx = Math.max(0, charIdx - 1);
        setTypedText(current.slice(0, charIdx));
      } else {
        charIdx = Math.min(current.length, charIdx + 1);
        setTypedText(current.slice(0, charIdx));
      }

      let delay = deleting ? 28 : 65;
      if (!deleting && charIdx === current.length) {
        delay = 1900;
        deleting = true;
      } else if (deleting && charIdx === 0) {
        deleting = false;
        phraseIdx = (phraseIdx + 1) % phrases.length;
        delay = 420;
      }
      timerId = window.setTimeout(tick, delay);
    };

    timerId = window.setTimeout(tick, 700);
    return () => window.clearTimeout(timerId);
  }, [personal.typing_phrases, reducedMotion]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rotateX: Number((-y * 10).toFixed(2)),
      rotateY: Number((x * 10).toFixed(2)),
    });
  };

  return (
    <section
      id="intro"
      className="min-h-screen flex items-center justify-center pt-28 pb-16 px-6 relative"
    >
      <div
        className="hero-glow pointer-events-none absolute top-28 left-1/2 -translate-x-1/2 h-[340px] rounded-full blur-[140px] opacity-20"
        style={{ background: 'var(--accent)' }}
      />

      <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center z-10 w-full">
        <div className="order-2 lg:order-1 text-left">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <p className="text-[var(--accent)] font-bold tracking-widest code-font text-sm">
              &gt;&gt; HELLO_WORLD
            </p>
            <span className="inline-flex items-center gap-1.5 text-[11px] code-font px-2.5 py-0.5 rounded-full bg-[#101010] border border-[#262626] text-gray-400">
              <MapPin className="w-3 h-3 text-[var(--accent)]" />
              {personal.location}
            </span>
          </div>

          <div className="mb-3.5">
            <h1
              className="hero-title hero-name-heading font-black tracking-tight"
              aria-label={personal.name.toUpperCase()}
            >
              <span aria-hidden="true" className="inline-flex flex-wrap gap-x-[0.26em]">
                {(() => {
                  let charIndex = 0;
                  return personal.name
                    .toUpperCase()
                    .trim()
                    .split(/\s+/)
                    .map((word, wordIdx) => (
                      <span
                        key={`${word}-${wordIdx}`}
                        className="inline-block whitespace-nowrap"
                      >
                        {word.split('').map((ch) => {
                          const currentIdx = charIndex++;
                          return (
                            <span
                              key={`${currentIdx}-${ch}`}
                              className="hero-name-char"
                              style={{ '--char-i': currentIdx } as React.CSSProperties}
                            >
                              {ch}
                            </span>
                          );
                        })}
                      </span>
                    ));
                })()}
              </span>
            </h1>
            <div className="hero-name-track mt-2.5" aria-hidden="true" />
          </div>

          <p className="text-xs sm:text-sm code-font text-gray-400 mb-3 tracking-wide">
            {headlineText}
          </p>

          <h2 className="text-lg sm:text-xl md:text-2xl font-light text-gray-400 mb-6 min-h-[2rem] flex items-center">
            <span className="text-[var(--accent)] mr-2 code-font">&gt;</span>
            <span className="text-white font-medium">{typedText}</span>
            <span className="type-cursor ml-1" />
          </h2>

          <div
            role="group"
            aria-label="Verified portfolio highlights"
            className="grid grid-cols-3 gap-2.5 sm:gap-3 max-w-xl mb-6"
          >
            {proofPoints.map((point) => (
              <div
                key={point.label}
                className="rounded-xl border border-[#262626] bg-[#0d0d0d]/70 px-3 py-3 text-center sm:text-left"
              >
                <AnimatedCounter target={point.value} />
                <p className="text-[9px] sm:text-[10px] code-font text-gray-500 tracking-wider uppercase leading-tight">
                  {point.label}
                </p>
              </div>
            ))}
          </div>

          <p className="text-gray-400 text-[15px] mb-8 leading-relaxed text-justify max-w-xl border-l-2 border-[#262626] pl-4 hover:border-[var(--accent)] transition-colors duration-300">
            {personal.intro}
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <SocialLinks
              personal={personal}
              onInteractSound={onInteractSound}
              className="mr-1"
            />

            <a
              href={getResumeDownloadHref()}
              download="Arnav_Singh_Resume.png"
              onClick={() => onInteractSound?.()}
              className="border border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white font-bold py-3 px-5 rounded-xl transition duration-300 flex items-center gap-2 text-sm tracking-wide"
            >
              <Download className="w-4 h-4" />
              DOWNLOAD RESUME
            </a>

            <button
              type="button"
              onClick={() => {
                onInteractSound?.();
                trackEvent('resume_preview', 'modal');
                onPreviewResume();
              }}
              className="border border-[#2b2b2b] bg-[#0c0c0c] text-gray-200 hover:border-[var(--accent)] hover:text-white font-semibold py-3 px-4 rounded-xl transition duration-300 flex items-center gap-2 text-sm"
            >
              <Eye className="w-4 h-4 text-[var(--accent)]" />
              PREVIEW
            </button>

            <button
              type="button"
              onClick={() => {
                onInteractSound?.();
                onOpenQuasar();
              }}
              className="border border-[#2b2b2b] bg-[#0c0c0c] text-gray-200 hover:border-[var(--accent)] hover:text-white font-semibold py-3 px-4 rounded-xl transition duration-300 flex items-center gap-2 text-sm"
            >
              <Bot className="w-4 h-4 text-[var(--accent)]" />
              ASK QUASAR
            </button>
          </div>
        </div>

        <div className="order-1 lg:order-2 flex justify-center lg:self-start lg:-mt-1">
          <div
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setTilt({ rotateX: 0, rotateY: 0 })}
            style={{
              transform: `perspective(1000px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
            }}
            className="image-wrapper w-3/4 md:w-full max-w-sm"
          >
            <img
              src={portraitSrc}
              alt={personal.name}
              className="w-full h-auto rounded-[2.5rem] object-cover grayscale-[8%] hover:grayscale-0 transition duration-500"
              onError={() => {
                if (portraitSrc !== '/static/profile.png') {
                  setPortraitSrc('/static/profile.png');
                }
              }}
            />
            <div className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between px-3.5 py-2 rounded-2xl bg-black/75 backdrop-blur-md border border-white/10 text-[11px] code-font">
              <span className="flex items-center gap-2 text-white">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                {personal.headline}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
