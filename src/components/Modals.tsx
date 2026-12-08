import React, { useState } from 'react';
import { X, Key, Sparkles, BookOpen, Target, CheckCircle2 } from 'lucide-react';
import { PUZZLES, type PuzzleDefinition } from '../data/puzzles';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  apiKey: string;
  onSaveApiKey: (key: string) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  apiKey,
  onSaveApiKey,
}) => {
  const [draft, setDraft] = useState(apiKey);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="royal-card w-full max-w-md rounded-2xl p-6 relative animate-slide-up">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-2">
          <Key className="w-5 h-5 text-amber-400" />
          <h2 className="font-royal text-lg font-bold text-amber-100">
            Semantic Engine Settings
          </h2>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed mb-4">
          Royal Dartwords works out-of-the-box in <strong>Offline Mode</strong>. Add an optional
          Google Gemini API key below to unlock real-time AI semantic scoring for <em>any</em> English word!
        </p>

        <label className="block text-xs font-semibold uppercase tracking-wider text-amber-300/90 mb-1.5">
          Gemini API Key (Optional)
        </label>
        <input
          type="password"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="AIza..."
          className="w-full rounded-xl bg-slate-950/80 border border-amber-500/30 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400 mb-4"
        />

        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => {
              setDraft('');
              onSaveApiKey('');
              onClose();
            }}
            className="text-xs text-slate-400 hover:text-rose-300 transition-colors cursor-pointer"
          >
            Clear Key (Use Offline)
          </button>
          <button
            onClick={() => {
              onSaveApiKey(draft.trim());
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-110 transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Save & Apply
          </button>
        </div>
      </div>
    </div>
  );
};

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="royal-card w-full max-w-lg rounded-2xl p-6 relative animate-slide-up">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-3">
          <Target className="w-5 h-5 text-amber-400" />
          <h2 className="font-royal text-lg font-bold text-amber-100">How to Play Royal Dartwords</h2>
        </div>

        <ul className="space-y-3 text-sm text-slate-200 leading-relaxed">
          <li className="flex gap-2.5">
            <span className="font-mono-num text-amber-400 font-bold">01</span>
            <span>You have <strong>10 Darts</strong> to find the hidden secret word.</span>
          </li>
          <li className="flex gap-2.5">
            <span className="font-mono-num text-amber-400 font-bold">02</span>
            <span>
              Spelling doesn’t matter—<strong>meaning & context</strong> do! Words closer in meaning land closer to the golden bullseye.
            </span>
          </li>
          <li className="flex gap-2.5">
            <span className="font-mono-num text-amber-400 font-bold">03</span>
            <span>
              <strong>Sir Darty</strong> reacts to every throw with hints, and the <strong>Clue Ladder</strong> unlocks extra details at Darts 2, 4, 6, and 8.
            </span>
          </li>
        </ul>

        <button
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-950 hover:brightness-110 transition-all cursor-pointer"
        >
          Let’s Throw!
        </button>
      </div>
    </div>
  );
};

interface ArchiveModalProps {
  open: boolean;
  onClose: () => void;
  currentPuzzleId: string;
  solvedIds: string[];
  onSelectPuzzle: (puzzle: PuzzleDefinition) => void;
}

export const ArchiveModal: React.FC<ArchiveModalProps> = ({
  open,
  onClose,
  currentPuzzleId,
  solvedIds,
  onSelectPuzzle,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="royal-card w-full max-w-md rounded-2xl p-6 relative animate-slide-up">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-3">
          <BookOpen className="w-5 h-5 text-amber-400" />
          <h2 className="font-royal text-lg font-bold text-amber-100">Royal Puzzle Archive</h2>
        </div>

        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {PUZZLES.map((p) => {
            const active = p.id === currentPuzzleId;
            const solved = solvedIds.includes(p.id);
            return (
              <button
                key={p.id}
                onClick={() => {
                  onSelectPuzzle(p);
                  onClose();
                }}
                className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-amber-500/15 border-amber-400 text-amber-100'
                    : 'bg-slate-950/60 border-slate-800 hover:border-amber-500/40 text-slate-200'
                }`}
              >
                <div>
                  <div className="text-xs font-bold text-amber-300 font-mono-num">
                    Puzzle #{String(p.number).padStart(3, '0')}
                  </div>
                  <div className="text-sm font-medium">{p.category}</div>
                </div>
                {solved && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
