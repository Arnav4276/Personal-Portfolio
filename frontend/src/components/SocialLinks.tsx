import { Github, Linkedin, Mail } from 'lucide-react';
import type { PersonalInfo } from '../types/portfolio';
import { trackEvent } from '../lib/api';

interface SocialLinksProps {
  personal: PersonalInfo;
  onInteractSound?: () => void;
  className?: string;
}

const LINK_CLASS =
  'p-2.5 rounded-xl bg-[#0d0d0d] border border-[#262626] text-gray-300 hover:text-[var(--accent)] hover:border-[var(--accent)] transition transform hover:scale-105';

export function SocialLinks({
  personal,
  onInteractSound,
  className = '',
}: SocialLinksProps) {
  const handleClick = (target: string) => {
    onInteractSound?.();
    void trackEvent('social_click', target);
  };

  return (
    <div role="group" aria-label="Social links" className={`flex items-center gap-3 ${className}`}>
      <a
        href={`mailto:${personal.email}`}
        onClick={() => handleClick('email')}
        className={LINK_CLASS}
        title="Send Email"
        aria-label="Send Email"
      >
        <Mail className="w-5 h-5" />
      </a>
      <a
        href={personal.linkedin}
        target="_blank"
        rel="noreferrer"
        onClick={() => handleClick('linkedin')}
        className={LINK_CLASS}
        title="LinkedIn"
        aria-label="LinkedIn"
      >
        <Linkedin className="w-5 h-5" />
      </a>
      <a
        href={personal.github}
        target="_blank"
        rel="noreferrer"
        onClick={() => handleClick('github')}
        className={LINK_CLASS}
        title="GitHub"
        aria-label="GitHub"
      >
        <Github className="w-5 h-5" />
      </a>
    </div>
  );
}
