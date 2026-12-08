import React from 'react';
import { Sparkles } from 'lucide-react';
import type { EmojiRiddle } from '../data/riddles';

interface EmojiRiddleStageProps {
  riddle: EmojiRiddle;
  guessesCount: number;
  won: boolean;
}

export const EmojiRiddleStage: React.FC<EmojiRiddleStageProps> = ({
  riddle,
  guessesCount,
  won,
}) => {
  const showHint = won || guessesCount >= 3;

  return (
    <div className="w-full flex flex-col items-center gap-4">
      <div
        className={`w-full rounded-2xl border p-6 flex flex-col items-center text-center transition-all duration-500 ${
          won
            ? 'bg-gradient-to-br from-amber-500/20 via-yellow-500/15 to-emerald-500/20 border-amber-400'
            : 'bg-gradient-to-br from-indigo-950/60 via-slate-900/90 to-slate-950 border-amber-500/30'
        }`}
      >
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-[11px] font-bold uppercase tracking-wider text-amber-200 mb-4">
          <Sparkles className="w-3 h-3 text-amber-400" />
          {riddle.category} · {riddle.answer.length} Letters
        </span>

        <div className={`text-5xl sm:text-6xl tracking-widest py-4 select-none ${won ? 'animate-cartoon-bounce' : 'animate-float-slow'}`}>
          {riddle.emojis}
        </div>

        <p className="text-xs text-slate-300 mt-2">
          {won
            ? `Solved! The answer is "${riddle.answer.toUpperCase()}"!`
            : 'Combine the emojis into a single word!'}
        </p>

        <div className="mt-4 w-full rounded-xl bg-slate-950/75 border border-slate-800 px-3.5 py-2.5 text-xs">
          {showHint ? (
            <span className="text-amber-200">
              <strong>Hint:</strong> {riddle.hint}
            </span>
          ) : (
            <span className="text-slate-500 italic">
              Hint unlocks after 3 guesses ({Math.max(0, 3 - guessesCount)} left)
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
