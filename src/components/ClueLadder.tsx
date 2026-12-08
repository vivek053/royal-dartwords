import React from 'react';
import { Lock, Unlock, Compass, Type, Hash, Sparkles } from 'lucide-react';
import type { PuzzleDefinition } from '../data/puzzles';

interface ClueLadderProps {
  guessesCount: number;
  puzzle: PuzzleDefinition;
  gameOver: boolean;
}

export const ClueLadder: React.FC<ClueLadderProps> = ({ guessesCount, puzzle, gameOver }) => {
  const clues = [
    {
      unlockAt: 2,
      label: 'Royal Category',
      icon: Compass,
      value: puzzle.category,
    },
    {
      unlockAt: 4,
      label: 'Type & Length',
      icon: Hash,
      value: `${puzzle.wordType} · ${puzzle.word.length} letters`,
    },
    {
      unlockAt: 6,
      label: 'Opening Letter',
      icon: Type,
      value: `Starts with "${puzzle.word[0].toUpperCase()}"`,
    },
    {
      unlockAt: 8,
      label: 'Darty’s Oracle Hint',
      icon: Sparkles,
      value: `${puzzle.associationHint} (Ends in "${puzzle.word[puzzle.word.length - 1].toUpperCase()}")`,
    },
  ];

  return (
    <div className="royal-card rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-royal text-xs tracking-widest uppercase text-amber-300 font-bold">
          Clue Ladder
        </h3>
        <span className="text-[11px] text-slate-400">
          Unlocks as you throw
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {clues.map((clue) => {
          const unlocked = gameOver || guessesCount >= clue.unlockAt;
          const Icon = clue.icon;

          return (
            <div
              key={clue.label}
              className={`rounded-xl px-3 py-2.5 border transition-all duration-500 ${
                unlocked
                  ? 'bg-amber-500/10 border-amber-400/35 text-amber-50'
                  : 'bg-slate-950/50 border-slate-800/80 text-slate-500'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider">
                  <Icon className={`w-3.5 h-3.5 ${unlocked ? 'text-amber-400' : 'text-slate-600'}`} />
                  <span>{clue.label}</span>
                </div>
                {unlocked ? (
                  <Unlock className="w-3 h-3 text-emerald-400" />
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono-num text-slate-500">
                    <Lock className="w-2.5 h-2.5" />
                    Dart {clue.unlockAt}
                  </span>
                )}
              </div>
              <p className={`text-xs leading-snug ${unlocked ? 'text-amber-100 font-medium' : 'text-slate-600 italic'}`}>
                {unlocked ? clue.value : 'Throw more darts to reveal...'}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
