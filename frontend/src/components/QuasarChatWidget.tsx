import React, { useEffect, useMemo, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import {
  Bot,
  Maximize2,
  MessageSquare,
  Minimize2,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import type { ChatTurn } from '../types/portfolio';
import { streamQuasarChat } from '../lib/api';

interface QuasarChatWidgetProps {
  open: boolean;
  onToggle: (open: boolean) => void;
}

const STARTER_PROMPTS = [
  "Summarize Arnav's AI & ML experience",
  'Tell me about his projects',
  'Which certifications does Arnav hold?',
  'Explain gradient descent simply',
];

const INITIAL_TURN: ChatTurn = {
  id: 'welcome',
  role: 'assistant',
  content:
    "System online. I am **QUASAR AI**. Ask me anything—from coding, AI/ML, math, and writing to questions about Arnav's projects, internships, certifications, skills, or how to reach him.",
};

const AssistantBubble = React.memo<{ turn: ChatTurn; isWaiting: boolean }>(
  ({ turn, isWaiting }) => {
    const html = useMemo(
      () =>
        DOMPurify.sanitize(
          marked.parse(turn.content || (isWaiting ? '...' : ''), {
            async: false,
          }) as string
        ),
      [turn.content, isWaiting]
    );

    return (
      <div className="bg-[#181818] text-gray-200 p-3 rounded-xl rounded-tl-none self-start max-w-[88%] border border-[#2a2a2a]">
        <div
          className="markdown-body leading-relaxed"
          dangerouslySetInnerHTML={{ __html: html }}
        />
        {turn.model && (
          <p className="text-[10px] code-font text-gray-500 mt-2">
            engine: {turn.model}
          </p>
        )}
      </div>
    );
  }
);
AssistantBubble.displayName = 'AssistantBubble';

export const QuasarChatWidget: React.FC<QuasarChatWidgetProps> = ({ open, onToggle }) => {
  const [expanded, setExpanded] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(() =>
    localStorage.getItem('quasar_session_id')
  );
  const [turns, setTurns] = useState<ChatTurn[]>([INITIAL_TURN]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: streaming ? 'auto' : 'smooth' });
  }, [turns, open, streaming]);

  const sendPrompt = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;

    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    const botId = `a-${Date.now() + 1}`;
    const botTurn: ChatTurn = {
      id: botId,
      role: 'assistant',
      content: '',
    };

    const historyPayload = turns
      .filter((t) => t.id !== 'welcome' && t.content.trim().length > 0 && t.model !== 'error-fallback')
      .slice(-10)
      .map((t) => ({ role: t.role, content: t.content }));

    setTurns((prev) => [...prev, userTurn, botTurn]);
    setInput('');
    setStreaming(true);

    try {
      await streamQuasarChat(
        trimmed,
        sessionId,
        (sid) => {
          setSessionId(sid);
          localStorage.setItem('quasar_session_id', sid);
        },
        (delta) => {
          setTurns((prev) =>
            prev.map((t) => (t.id === botId ? { ...t, content: t.content + delta } : t))
          );
        },
        (engine, sid) => {
          if (sid) {
            setSessionId(sid);
            localStorage.setItem('quasar_session_id', sid);
          }
          setTurns((prev) =>
            prev.map((t) => (t.id === botId ? { ...t, model: engine } : t))
          );
        },
        historyPayload
      );
    } catch {
      setTurns((prev) =>
        prev.map((t) =>
          t.id === botId
            ? { ...t, content: 'System Error: Unable to connect to QUASAR Core.' }
            : t
        )
      );
    } finally {
      setStreaming(false);
    }
  };

  const resetChat = () => {
    localStorage.removeItem('quasar_session_id');
    setSessionId(null);
    setTurns([INITIAL_TURN]);
  };

  return (
    <div className="quasar-widget fixed bottom-3 right-3 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end">
      {open && (
        <div
          className="bg-[#0a0a0a] border border-[#2d2d2d] rounded-2xl shadow-[0_14px_50px_rgba(0,0,0,0.85)] mb-4 overflow-hidden flex flex-col transition-all duration-200"
          style={{
            width: expanded ? 'min(92vw, 30rem)' : 'min(88vw, 24rem)',
            height: expanded
              ? 'min(540px, calc(100dvh - 6rem))'
              : 'min(430px, calc(100dvh - 6rem))',
          }}
        >
          {/* Header */}
          <div className="bg-[#111] px-4 py-3 border-b border-[#262626] flex justify-between items-center">
            <div className="font-bold text-white flex items-center gap-2 tracking-widest text-sm">
              <Bot className="w-4 h-4 text-[var(--accent)]" />
              QUASAR AI
              <span className="text-[10px] code-font px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                STREAMING
              </span>
            </div>
            <div className="flex items-center gap-2 text-gray-400">
              <button
                type="button"
                onClick={resetChat}
                className="hover:text-white transition p-1"
                title="Reset Conversation"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="hover:text-white transition p-1"
                title={expanded ? 'Compact' : 'Expand'}
              >
                {expanded ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onToggle(false)}
                className="hover:text-[var(--accent)] transition p-1"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="p-4 flex-1 overflow-y-auto flex flex-col gap-3 text-sm">
            {turns.map((turn, index) => {
              if (turn.role === 'user') {
                return (
                  <div
                    key={turn.id}
                    className="bg-[var(--accent)] text-white p-3 rounded-xl rounded-tr-none self-end max-w-[85%] shadow"
                  >
                    {turn.content}
                  </div>
                );
              }
              return (
                <AssistantBubble
                  key={turn.id}
                  turn={turn}
                  isWaiting={streaming && index === turns.length - 1}
                />
              );
            })}

            {turns.length === 1 && (
              <div className="flex flex-wrap gap-1.5 mt-1">
                {STARTER_PROMPTS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => sendPrompt(chip)}
                    className="text-xs px-2.5 py-1.5 rounded-lg bg-[#121212] border border-[#2b2b2b] hover:border-[var(--accent)] text-gray-300 hover:text-white text-left transition"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="p-3 border-t border-[#262626] flex gap-2 bg-[#060606]"
          >
            <input
              type="text"
              value={input}
              maxLength={4000}
              onChange={(e) => setInput(e.target.value)}
              disabled={streaming}
              placeholder={streaming ? 'QUASAR is responding...' : 'Ask QUASAR anything...'}
              className="flex-1 bg-[#111] border border-[#2e2e2e] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-[var(--accent)] transition"
            />
            <button
              type="submit"
              disabled={streaming || !input.trim()}
              className="bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-3.5 py-2 rounded-lg transition disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => onToggle(!open)}
        className="w-14 h-14 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded-full flex items-center justify-center shadow-[0_0_24px_var(--accent-glow)] transition transform hover:scale-110"
        title="Toggle QUASAR AI"
      >
        {open ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
      </button>
    </div>
  );
};
