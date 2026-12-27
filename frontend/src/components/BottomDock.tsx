import React from 'react';
import {
  Award,
  BarChart3,
  Command,
  Compass,
  Cpu,
  FlaskConical,
  Home,
  Laptop,
  Mail,
} from 'lucide-react';

interface BottomDockProps {
  onOpenCommandPalette: () => void;
  onDockAction?: () => void;
}

const DOCK_ITEMS = [
  { href: '#intro', label: 'Intro', icon: Home },
  { href: '#about', label: 'Telemetry', icon: BarChart3 },
  { href: '#journey', label: 'Journey', icon: Compass },
  { href: '#skills', label: 'Skills', icon: Cpu },
  { href: '#work', label: 'Certs', icon: Award },
  { href: '#projects', label: 'Projects', icon: Laptop },
  { href: '#orbit-lab', label: 'Orbit Lab', icon: FlaskConical },
  { href: '#contact', label: 'Contact', icon: Mail },
];

export const BottomDock: React.FC<BottomDockProps> = ({
  onOpenCommandPalette,
  onDockAction,
}) => {
  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 hidden md:flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#0a0a0a]/85 backdrop-blur-xl border border-[#2a2a2a] shadow-[0_14px_40px_rgba(0,0,0,0.45)]">
      {DOCK_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <a
            key={item.href}
            href={item.href}
            onClick={onDockAction}
            className="group relative p-2.5 rounded-xl text-gray-400 hover:text-white hover:bg-[#1a1a1a] transition-all duration-200 hover:-translate-y-1.5 hover:scale-110"
            aria-label={item.label}
          >
            <Icon className="w-4 h-4" />
            <span className="pointer-events-none opacity-0 group-hover:opacity-100 absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-[#111] border border-[#2c2c2c] text-[10px] code-font text-white whitespace-nowrap transition-opacity">
              {item.label}
            </span>
          </a>
        );
      })}
      <div className="w-px h-5 bg-[#2a2a2a] mx-1" />
      <button
        type="button"
        onClick={onOpenCommandPalette}
        className="group relative p-2.5 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white transition-all duration-200 hover:-translate-y-1.5 hover:scale-110"
        aria-label="Command Palette"
      >
        <Command className="w-4 h-4" />
        <span className="pointer-events-none opacity-0 group-hover:opacity-100 absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-[#111] border border-[#2c2c2c] text-[10px] code-font text-white whitespace-nowrap transition-opacity">
          Ctrl+K · QUASAR
        </span>
      </button>
    </div>
  );
};
