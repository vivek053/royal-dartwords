import React, { useState } from 'react';
import type { DartboardGuess } from './Dartboard';

interface NumberMascotStageProps {
  guesses: DartboardGuess[];
  targetNumber: number;
  won: boolean;
}

type CharacterId = 'pipo' | 'momo' | 'sparky';

type MoodType =
  | 'idle'
  | 'bullseye'
  | 'burning'
  | 'so_close'
  | 'warm'
  | 'thinking'
  | 'far'
  | 'freezing';

const CHARACTERS: { id: CharacterId; label: string; emoji: string }[] = [
  { id: 'pipo', label: 'Pipo Fox', emoji: '🦊' },
  { id: 'momo', label: 'Momo Panda', emoji: '🐼' },
  { id: 'sparky', label: 'Sparky Bot', emoji: '🤖' },
];

function getMood(
  lastGuess: DartboardGuess | undefined,
  target: number,
  won: boolean,
  charName: string
): {
  mood: MoodType;
  badge: string;
  title: string;
  subtitle: string;
  accent: string;
  animClass: string;
} {
  if (won || (lastGuess && lastGuess.closeness >= 100)) {
    return {
      mood: 'bullseye',
      badge: 'JACKPOT! 🎉',
      title: 'WOOHOO! EXACT HIT!',
      subtitle: `${charName} is dancing with joy! Pure genius!`,
      accent: 'from-amber-400/25 via-yellow-400/20 to-emerald-400/20 border-amber-400',
      animClass: 'animate-cartoon-bounce',
    };
  }
  if (!lastGuess) {
    return {
      mood: 'idle',
      badge: 'READY TO PLAY ✨',
      title: `Hi! I’m ${charName}!`,
      subtitle: 'Guess a number from 1 to 100 and watch my reaction!',
      accent: 'from-slate-800/70 to-slate-900/90 border-amber-500/30',
      animClass: 'animate-float-slow',
    };
  }

  const guessNum = Number(lastGuess.word);
  const diff = Math.abs(guessNum - target);
  const dir = guessNum < target ? 'Go Higher ⬆️' : 'Go Lower ⬇️';

  if (diff <= 2) {
    return {
      mood: 'burning',
      badge: 'SOOO CLOSE!! 🔥',
      title: 'OMG! 1-2 NUMBERS AWAY!',
      subtitle: `My ears are steaming! ${dir}`,
      accent: 'from-rose-500/25 via-orange-500/20 to-amber-500/20 border-rose-400',
      animClass: 'animate-cartoon-shake',
    };
  }
  if (diff <= 6) {
    return {
      mood: 'so_close',
      badge: 'SUPER CLOSE! 💖',
      title: 'ALMOST TOUCHING IT!',
      subtitle: `Just a tiny step! ${dir}`,
      accent: 'from-pink-500/20 via-amber-500/15 to-orange-500/15 border-pink-400/70',
      animClass: 'animate-cartoon-bounce',
    };
  }
  if (diff <= 15) {
    return {
      mood: 'warm',
      badge: 'GETTING WARM! 😊',
      title: 'NICE THROW, BUDDY!',
      subtitle: `You’re in the cozy zone! ${dir}`,
      accent: 'from-emerald-500/20 via-teal-500/15 to-amber-500/10 border-emerald-400/60',
      animClass: 'animate-cartoon-wobble',
    };
  }
  if (diff <= 30) {
    return {
      mood: 'thinking',
      badge: 'HMMM... NOT BAD 🤔',
      title: 'CLOSER, KEEP AIMING!',
      subtitle: `Put on your thinking cap! ${dir}`,
      accent: 'from-amber-500/15 to-slate-900/90 border-amber-400/40',
      animClass: 'animate-float-slow',
    };
  }
  if (diff <= 50) {
    return {
      mood: 'far',
      badge: 'PRETTY FAR! 🥶',
      title: 'BRRR... CHILLY ZONE!',
      subtitle: `Make a bigger jump! ${dir}`,
      accent: 'from-sky-500/20 via-blue-600/15 to-slate-900/90 border-sky-400/50',
      animClass: 'animate-cartoon-shake',
    };
  }
  return {
    mood: 'freezing',
    badge: 'WAY TOO FAR! 😵‍💫',
    title: 'WHOA! MILES AWAY!',
    subtitle: `Big leap needed! ${dir}`,
    accent: 'from-indigo-500/20 via-blue-900/25 to-slate-950/90 border-indigo-400/50',
    animClass: 'animate-cartoon-wobble',
  };
}

export const NumberMascotStage: React.FC<NumberMascotStageProps> = ({
  guesses,
  targetNumber,
  won,
}) => {
  const [character, setCharacter] = useState<CharacterId>(
    () => (localStorage.getItem('dartwords_number_char') as CharacterId) || 'pipo'
  );

  const charMeta = CHARACTERS.find((c) => c.id === character) || CHARACTERS[0];
  const lastGuess = guesses[guesses.length - 1];
  const info = getMood(lastGuess, targetNumber, won, charMeta.label.split(' ')[0]);

  let low = 1;
  let high = 100;
  for (const g of guesses) {
    const n = Number(g.word);
    if (!Number.isNaN(n)) {
      if (n < targetNumber && n + 1 > low) low = n + 1;
      if (n > targetNumber && n - 1 < high) high = n - 1;
    }
  }
  if (won) {
    low = targetNumber;
    high = targetNumber;
  }

  const bodyColor =
    character === 'momo'
      ? info.mood === 'far' || info.mood === 'freezing'
        ? '#bfdbfe'
        : '#f8fafc'
      : character === 'sparky'
      ? info.mood === 'burning'
        ? '#fb7185'
        : info.mood === 'far' || info.mood === 'freezing'
        ? '#60a5fa'
        : '#38bdf8'
      : info.mood === 'burning'
      ? '#fb7185'
      : info.mood === 'far' || info.mood === 'freezing'
      ? '#60a5fa'
      : info.mood === 'bullseye'
      ? '#facc15'
      : '#fbbf24';

  const bellyColor =
    character === 'momo'
      ? '#e2e8f0'
      : character === 'sparky'
      ? '#0f172a'
      : info.mood === 'far' || info.mood === 'freezing'
      ? '#dbeafe'
      : '#fef3c7';

  return (
    <div className="w-full flex flex-col items-center gap-4">
      {/* Character Switcher Pills */}
      <div className="flex items-center gap-1.5 bg-slate-950/80 border border-slate-800 rounded-xl p-1">
        {CHARACTERS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              setCharacter(c.id);
              localStorage.setItem('dartwords_number_char', c.id);
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
              character === c.id
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {c.emoji} {c.label}
          </button>
        ))}
      </div>

      {/* Reaction Stage Card */}
      <div
        className={`w-full rounded-2xl bg-gradient-to-br ${info.accent} border p-5 flex flex-col items-center text-center transition-all duration-500 relative overflow-hidden`}
      >
        <span className="inline-block px-3 py-1 rounded-full bg-slate-950/75 border border-white/15 text-[11px] font-mono-num font-bold tracking-wider text-amber-200 mb-3">
          {info.badge}
        </span>

        {/* Cute Cartoon Character SVG */}
        <div className={`w-36 h-36 flex items-center justify-center ${info.animClass}`}>
          <svg viewBox="0 0 160 160" className="w-full h-full drop-shadow-[0_12px_20px_rgba(0,0,0,0.45)]">
            {/* Character-specific Ears / Antenna */}
            {character === 'pipo' && (
              <>
                <polygon points="34,54 24,18 62,38" fill={bodyColor} stroke="#0f172a" strokeWidth="3" strokeLinejoin="round" />
                <polygon points="126,54 136,18 98,38" fill={bodyColor} stroke="#0f172a" strokeWidth="3" strokeLinejoin="round" />
                <polygon points="37,48 31,27 54,40" fill="#fef08a" />
                <polygon points="123,48 129,27 106,40" fill="#fef08a" />
              </>
            )}
            {character === 'momo' && (
              <>
                <circle cx="38" cy="42" r="16" fill="#0f172a" />
                <circle cx="122" cy="42" r="16" fill="#0f172a" />
              </>
            )}
            {character === 'sparky' && (
              <>
                <line x1="80" y1="42" x2="80" y2="18" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
                <circle cx="80" cy="14" r="7" fill={info.mood === 'burning' ? '#f43f5e' : '#facc15'} stroke="#0f172a" strokeWidth="2.5" />
                <rect x="18" y="76" width="12" height="24" rx="5" fill="#64748b" stroke="#0f172a" strokeWidth="2.5" />
                <rect x="130" y="76" width="12" height="24" rx="5" fill="#64748b" stroke="#0f172a" strokeWidth="2.5" />
              </>
            )}

            {/* Crown on Bullseye */}
            {info.mood === 'bullseye' && (
              <polygon
                points="58,28 66,10 80,22 94,10 102,28"
                fill="#fde047"
                stroke="#0f172a"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            )}

            {/* Head / Body */}
            {character === 'sparky' ? (
              <>
                <rect x="28" y="42" width="104" height="92" rx="26" fill={bodyColor} stroke="#0f172a" strokeWidth="3.5" />
                <rect x="40" y="58" width="80" height="58" rx="16" fill={bellyColor} stroke="#1e293b" strokeWidth="2" />
              </>
            ) : (
              <>
                <ellipse cx="80" cy="92" rx="54" ry="48" fill={bodyColor} stroke="#0f172a" strokeWidth="3.5" />
                <ellipse cx="80" cy="106" rx="34" ry="26" fill={bellyColor} />
                {character === 'momo' && (
                  <>
                    <ellipse cx="56" cy="80" rx="14" ry="11" transform="rotate(-15 56 80)" fill="#1e293b" />
                    <ellipse cx="104" cy="80" rx="14" ry="11" transform="rotate(15 104 80)" fill="#1e293b" />
                  </>
                )}
              </>
            )}

            {/* Rosy Cheeks */}
            {character !== 'sparky' && (
              <>
                <ellipse cx="46" cy="95" rx="8" ry="5" fill="#f43f5e" opacity="0.45" />
                <ellipse cx="114" cy="95" rx="8" ry="5" fill="#f43f5e" opacity="0.45" />
              </>
            )}

            {/* Expressive Eyes */}
            {(() => {
              const eyeStroke = character === 'sparky' || character === 'momo' ? '#38bdf8' : '#0f172a';
              const eyeFill = character === 'sparky' ? '#38bdf8' : character === 'momo' ? '#ffffff' : '#0f172a';
              if (info.mood === 'bullseye' || info.mood === 'so_close') {
                return (
                  <>
                    <path d="M50 82 Q58 70 66 82" fill="none" stroke={eyeStroke} strokeWidth="4" strokeLinecap="round" />
                    <path d="M94 82 Q102 70 110 82" fill="none" stroke={eyeStroke} strokeWidth="4" strokeLinecap="round" />
                    <text x="42" y="65" fontSize="14">✨</text>
                    <text x="106" y="65" fontSize="14">✨</text>
                  </>
                );
              }
              if (info.mood === 'burning') {
                return (
                  <>
                    <circle cx="58" cy="80" r="9" fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" />
                    <circle cx="102" cy="80" r="9" fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" />
                    <circle cx="58" cy="80" r="4" fill="#0f172a" />
                    <circle cx="102" cy="80" r="4" fill="#0f172a" />
                    <text x="118" y="60" fontSize="16">💦</text>
                  </>
                );
              }
              if (info.mood === 'freezing') {
                return (
                  <>
                    <path d="M52 75 L64 85 M64 75 L52 85" stroke={eyeStroke} strokeWidth="3.5" strokeLinecap="round" />
                    <path d="M96 75 L108 85 M108 75 L96 85" stroke={eyeStroke} strokeWidth="3.5" strokeLinecap="round" />
                    <text x="115" y="58" fontSize="16">❄️</text>
                  </>
                );
              }
              if (info.mood === 'warm') {
                return (
                  <>
                    <circle cx="58" cy="80" r="6" fill={eyeFill} />
                    <path d="M94 80 Q102 72 110 80" fill="none" stroke={eyeStroke} strokeWidth="3.5" strokeLinecap="round" />
                  </>
                );
              }
              return (
                <>
                  <circle cx="58" cy="80" r="6" fill={eyeFill} />
                  <circle cx="102" cy="80" r="6" fill={eyeFill} />
                  {character === 'pipo' && (
                    <>
                      <circle cx="56" cy="77.5" r="2.2" fill="#ffffff" />
                      <circle cx="100" cy="77.5" r="2.2" fill="#ffffff" />
                    </>
                  )}
                </>
              );
            })()}

            {/* Nose */}
            {character !== 'sparky' && <ellipse cx="80" cy="91" rx="5" ry="3.5" fill="#0f172a" />}

            {/* Expressive Mouth */}
            {(() => {
              const mouthColor = character === 'sparky' ? '#38bdf8' : '#0f172a';
              if (info.mood === 'bullseye' || info.mood === 'so_close' || info.mood === 'warm') {
                return <path d="M68 100 Q80 114 92 100" fill="none" stroke={mouthColor} strokeWidth="3.2" strokeLinecap="round" />;
              }
              if (info.mood === 'burning') {
                return <ellipse cx="80" cy="105" rx="7" ry="9" fill="#be123c" stroke={mouthColor} strokeWidth="2.5" />;
              }
              if (info.mood === 'far' || info.mood === 'freezing') {
                return <path d="M68 107 Q80 99 92 107" fill="none" stroke={mouthColor} strokeWidth="3" strokeLinecap="round" />;
              }
              return <path d="M72 102 Q80 107 88 102" fill="none" stroke={mouthColor} strokeWidth="3" strokeLinecap="round" />;
            })()}

            {/* Cute Paws */}
            <ellipse cx="44" cy="134" rx="11" ry="8" fill={character === 'momo' ? '#0f172a' : bodyColor} stroke="#0f172a" strokeWidth="3" />
            <ellipse cx="116" cy="134" rx="11" ry="8" fill={character === 'momo' ? '#0f172a' : bodyColor} stroke="#0f172a" strokeWidth="3" />
          </svg>
        </div>

        <h3 className="font-royal text-base sm:text-lg font-extrabold text-slate-100 mt-2">
          {info.title}
        </h3>
        <p className="text-xs text-slate-300 mt-0.5">{info.subtitle}</p>
      </div>

      {/* Live 1-100 Number Range Tracker */}
      <div className="w-full rounded-2xl bg-slate-950/75 border border-slate-800 p-3.5">
        <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-400 mb-2">
          <span>1</span>
          <span className="text-amber-300 font-bold">
            Active Zone: {low} – {high}
          </span>
          <span>100</span>
        </div>
        <div className="relative h-3 w-full rounded-full bg-slate-900 overflow-hidden border border-slate-800">
          <div
            className="absolute top-0 bottom-0 bg-gradient-to-r from-emerald-500/70 to-amber-400/80 transition-all duration-500 rounded-full"
            style={{
              left: `${low - 1}%`,
              width: `${Math.max(3, high - low + 1)}%`,
            }}
          />
          {guesses.map((g, i) => {
            const val = Number(g.word);
            if (Number.isNaN(val)) return null;
            return (
              <div
                key={`${g.word}-${i}`}
                title={`${g.word}${g.playerName ? ` (${g.playerName})` : ''}`}
                className="absolute top-0 bottom-0 w-1.5 rounded-full -ml-0.5"
                style={{
                  left: `${val}%`,
                  backgroundColor: g.playerColor || '#fbbf24',
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
