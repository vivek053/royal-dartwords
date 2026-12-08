import React from 'react';
import { Sparkles } from 'lucide-react';
import type { GuessResult } from '../services/semanticEngine';

interface DartyMascotProps {
  message: string;
  lastGuess?: GuessResult;
  isThinking: boolean;
  won: boolean;
  lost: boolean;
}

export const DartyMascot: React.FC<DartyMascotProps> = ({
  message,
  lastGuess,
  isThinking,
  won,
  lost,
}) => {
  const moodColor = won
    ? 'border-amber-400/60 bg-amber-500/10'
    : lost
    ? 'border-rose-400/40 bg-rose-500/10'
    : lastGuess && lastGuess.closeness >= 75
    ? 'border-amber-400/50 bg-amber-500/10'
    : lastGuess && lastGuess.closeness >= 50
    ? 'border-emerald-400/40 bg-emerald-500/10'
    : 'border-amber-500/25 bg-slate-900/60';

  return (
    <div className={`royal-card rounded-2xl p-4 border transition-all duration-300 ${moodColor}`}>
      <div className="flex items-start gap-3.5">
        {/* Animated SVG Darty Character */}
        <div className="relative shrink-0 w-14 h-14 flex items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/20 to-slate-900 border border-amber-400/30">
          <svg
            viewBox="0 0 64 64"
            className={`w-11 h-11 ${isThinking ? 'animate-pulse' : 'animate-float-slow'}`}
          >
            {/* Crown */}
            <polygon
              points="20,16 25,8 32,14 39,8 44,16"
              fill="#facc15"
              stroke="#fef08a"
              strokeWidth="1.2"
            />
            {/* Dart Body */}
            <path
              d="M22 20 L42 20 L36 46 L32 58 L28 46 Z"
              fill="url(#dartyBody)"
              stroke="#fde68a"
              strokeWidth="1.5"
            />
            <defs>
              <linearGradient id="dartyBody" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
            </defs>
            {/* Cute Eyes */}
            <circle cx="27" cy="29" r="2.6" fill="#0f172a" />
            <circle cx="37" cy="29" r="2.6" fill="#0f172a" />
            <circle cx="27.8" cy="28.2" r="0.9" fill="#ffffff" />
            <circle cx="37.8" cy="28.2" r="0.9" fill="#ffffff" />
            {/* Smile / Expression */}
            {won ? (
              <path d="M27 35 Q32 41 37 35" fill="none" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />
            ) : (
              <path d="M28 36 Q32 39 36 36" fill="none" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
            )}
          </svg>
          {lastGuess?.source === 'gemini' && (
            <span
              title="Powered by Gemini AI"
              className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 rounded-full p-0.5 shadow-md"
            >
              <Sparkles className="w-3 h-3" />
            </span>
          )}
        </div>

        {/* Speech Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="font-royal text-xs tracking-widest uppercase text-amber-300 font-bold">
              Sir Darty
            </span>
            {lastGuess && (
              <span className="text-[11px] font-mono-num px-2 py-0.5 rounded-full bg-slate-950/70 border border-amber-500/25 text-amber-200">
                Rank #{lastGuess.rank}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-100 leading-relaxed">
            {isThinking ? (
              <span className="text-amber-200/80 italic">Calculating semantic trajectory...</span>
            ) : (
              message
            )}
          </p>
        </div>
      </div>
    </div>
  );
};
