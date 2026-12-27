import React, { useState } from 'react';
import { Download, X, ZoomIn, ZoomOut } from 'lucide-react';
import { getResumeDownloadHref } from '../lib/api';

interface ResumeModalProps {
  open: boolean;
  onClose: () => void;
}

export const ResumeModal: React.FC<ResumeModalProps> = ({ open, onClose }) => {
  const [zoomed, setZoomed] = useState(false);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#0b0b0b] border border-[#2d2d2d] rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-3 sm:px-5 py-3.5 border-b border-[#222] flex items-center justify-between bg-[#111]">
          <span className="min-w-0 flex-1 mr-2 text-xs sm:text-sm font-bold code-font text-white truncate">
            ARNAV_SINGH_RESUME.PNG
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              className="px-3 py-1.5 rounded-lg border border-[#2c2c2c] text-xs text-gray-300 hover:text-white flex items-center gap-1.5"
            >
              {zoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{zoomed ? 'Fit' : 'Zoom'}</span>
            </button>
            <a
              href={getResumeDownloadHref()}
              download="Arnav_Singh_Resume.png"
              className="px-3 py-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-xs font-semibold text-white flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Download</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4 bg-[#070707] flex justify-center">
          <img
            src="/static/resume.png"
            alt="Arnav Singh Resume"
            className={`rounded-lg border border-[#222] transition-all duration-200 ${
              zoomed ? 'w-[140%] max-w-none' : 'max-h-[76vh] w-auto object-contain'
            }`}
          />
        </div>
      </div>
    </div>
  );
};
