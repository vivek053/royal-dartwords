import React, { useState } from 'react';
import type { GuessResult } from '../services/semanticEngine';

export interface DartboardGuess extends GuessResult {
  playerColor?: string;
  playerName?: string;
}

interface DartboardProps {
  guesses: DartboardGuess[];
  latestGuessWord: string | null;
  won: boolean;
}

const BOARD_SIZE = 420;
const CENTER = BOARD_SIZE / 2;
const MAX_RADIUS = 178;

function getCoordinates(guess: GuessResult) {
  if (guess.closeness >= 100) {
    return { x: CENTER, y: CENTER };
  }
  // Map closeness 0..99 -> radius MAX_RADIUS..18
  const normalizedDist = 1 - Math.min(99, Math.max(0, guess.closeness)) / 100;
  const r = 18 + normalizedDist * (MAX_RADIUS - 22);
  return {
    x: CENTER + Math.cos(guess.angle) * r,
    y: CENTER + Math.sin(guess.angle) * r,
  };
}

function getDartColors(zone: GuessResult['zone']) {
  switch (zone) {
    case 'bullseye':
      return { shaft: '#fde047', gem: '#ffffff', glow: 'rgba(250, 204, 21, 0.95)' };
    case 'inner':
      return { shaft: '#fbbf24', gem: '#ef4444', glow: 'rgba(251, 191, 36, 0.75)' };
    case 'mid':
      return { shaft: '#34d399', gem: '#10b981', glow: 'rgba(52, 211, 153, 0.65)' };
    case 'outer':
      return { shaft: '#60a5fa', gem: '#3b82f6', glow: 'rgba(96, 165, 250, 0.55)' };
    default:
      return { shaft: '#94a3b8', gem: '#64748b', glow: 'rgba(148, 163, 184, 0.4)' };
  }
}

export const Dartboard: React.FC<DartboardProps> = ({ guesses, latestGuessWord, won }) => {
  const [hoveredWord, setHoveredWord] = useState<string | null>(null);

  // Radial sector lines (20 classic dartboard segments)
  const sectors = Array.from({ length: 20 }, (_, i) => {
    const angle = (i * 18 - 9) * (Math.PI / 180);
    return {
      x1: CENTER + Math.cos(angle) * 20,
      y1: CENTER + Math.sin(angle) * 20,
      x2: CENTER + Math.cos(angle) * MAX_RADIUS,
      y2: CENTER + Math.sin(angle) * MAX_RADIUS,
    };
  });

  return (
    <div className="relative flex items-center justify-center select-none">
      {/* Ambient Royal Halo */}
      <div
        className={`absolute inset-4 rounded-full blur-3xl transition-all duration-700 pointer-events-none ${
          won
            ? 'bg-amber-400/30 scale-110'
            : 'bg-gradient-to-tr from-amber-500/15 via-emerald-500/10 to-indigo-500/15'
        }`}
      />

      <svg
        viewBox={`0 0 ${BOARD_SIZE} ${BOARD_SIZE}`}
        className="w-full max-w-[400px] h-auto drop-shadow-[0_24px_45px_rgba(0,0,0,0.85)] overflow-visible"
      >
        <defs>
          <radialGradient id="royalFrame" cx="50%" cy="50%" r="50%">
            <stop offset="82%" stopColor="#1e293b" />
            <stop offset="94%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>

          <radialGradient id="goldBezel" cx="30%" cy="25%" r="75%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="40%" stopColor="#d97706" />
            <stop offset="75%" stopColor="#92400e" />
            <stop offset="100%" stopColor="#fef08a" />
          </radialGradient>

          <radialGradient id="bullseyeGrad" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="45%" stopColor="#facc15" />
            <stop offset="100%" stopColor="#b45309" />
          </radialGradient>

          <radialGradient id="innerRingGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#7f1d1d" />
            <stop offset="100%" stopColor="#450a0a" />
          </radialGradient>

          <radialGradient id="midRingGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#065f46" />
            <stop offset="100%" stopColor="#022c22" />
          </radialGradient>

          <radialGradient id="outerRingGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#172554" />
            <stop offset="100%" stopColor="#090d1e" />
          </radialGradient>
        </defs>

        {/* Outer Obsidian & Gold Frame */}
        <circle cx={CENTER} cy={CENTER} r={MAX_RADIUS + 20} fill="url(#royalFrame)" stroke="url(#goldBezel)" strokeWidth="4" />
        <circle cx={CENTER} cy={CENTER} r={MAX_RADIUS + 10} fill="none" stroke="rgba(254, 240, 138, 0.18)" strokeWidth="1" strokeDasharray="3 5" />

        {/* Concentric Semantic Rings */}
        {/* Rim / Outer Cold Zone */}
        <circle cx={CENTER} cy={CENTER} r={MAX_RADIUS} fill="url(#outerRingGrad)" stroke="rgba(234, 179, 8, 0.35)" strokeWidth="1.5" />
        {/* Outer Warm-Up Zone */}
        <circle cx={CENTER} cy={CENTER} r={136} fill="#0c1936" stroke="rgba(96, 165, 250, 0.25)" strokeWidth="1" />
        {/* Mid Emerald Zone */}
        <circle cx={CENTER} cy={CENTER} r={96} fill="url(#midRingGrad)" stroke="rgba(52, 211, 153, 0.4)" strokeWidth="1.5" />
        {/* Inner Crimson/Gold Hot Zone */}
        <circle cx={CENTER} cy={CENTER} r={54} fill="url(#innerRingGrad)" stroke="rgba(251, 191, 36, 0.55)" strokeWidth="1.5" />

        {/* Classic Dartboard Wire Sectors */}
        <g opacity="0.22" stroke="#fde68a" strokeWidth="0.9">
          {sectors.map((s, i) => (
            <line key={i} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} />
          ))}
        </g>

        {/* Subtle Zone Labels */}
        <g className="font-mono-num" fontSize="8.5" fill="rgba(254, 240, 138, 0.42)" textAnchor="middle" letterSpacing="1.5">
          <text x={CENTER} y={CENTER - 152}>FAR</text>
          <text x={CENTER} y={CENTER - 108}>WARM</text>
          <text x={CENTER} y={CENTER - 65}>HOT</text>
        </g>

        {/* Royal Bullseye */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={20}
          fill="url(#bullseyeGrad)"
          stroke="#fef9c3"
          strokeWidth="2"
          className={won ? 'animate-bullseye-pulse' : ''}
        />
        <circle cx={CENTER} cy={CENTER} r={7} fill="#78350f" opacity="0.85" />

        {/* Pinned Darts */}
        {guesses.map((g, idx) => {
          const { x, y } = getCoordinates(g);
          const colors = g.playerColor
            ? { shaft: g.playerColor, gem: g.playerColor, glow: `${g.playerColor}99` }
            : getDartColors(g.zone);
          const isLatest = g.word === latestGuessWord;
          const isHovered = hoveredWord === g.word;

          return (
            <g
              key={`${g.word}-${idx}`}
              transform={`translate(${x}, ${y})`}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredWord(g.word)}
              onMouseLeave={() => setHoveredWord(null)}
              onClick={() => setHoveredWord(isHovered ? null : g.word)}
            >
              {/* Impact Ripple for latest dart */}
              {isLatest && (
                <circle
                  cx={0}
                  cy={0}
                  r={4}
                  fill="none"
                  stroke={colors.shaft}
                  className="animate-impact-ripple"
                />
              )}

              {/* Animated Dart Pin */}
              <g className={isLatest ? 'animate-dart-fly' : ''}>
                {/* Shadow on board */}
                <ellipse cx={3} cy={4} rx={5} ry={3} fill="rgba(0,0,0,0.55)" />

                {/* Dart Tip */}
                <circle cx={0} cy={0} r={3.5} fill="#0f172a" stroke={colors.shaft} strokeWidth="1.5" />

                {/* Angled Dart Barrel & Royal Fletching */}
                <line
                  x1={0}
                  y1={0}
                  x2={14}
                  y2={-18}
                  stroke={colors.shaft}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  style={{ filter: `drop-shadow(0 0 6px ${colors.glow})` }}
                />
                {/* Fletching / Wings */}
                <polygon
                  points="11,-14 21,-19 17,-25 13,-17"
                  fill={colors.gem}
                  stroke="#fef08a"
                  strokeWidth="0.6"
                />
                <polygon
                  points="11,-14 10,-25 16,-24 13,-17"
                  fill={colors.shaft}
                  opacity="0.9"
                />

                {/* Dart Number Badge */}
                <circle cx={0} cy={0} r={isHovered || isLatest ? 7.5 : 5.5} fill={colors.gem} stroke="#0f172a" strokeWidth="1.2" />
                <text
                  x={0}
                  y={2.5}
                  textAnchor="middle"
                  fontSize="7"
                  fontWeight="700"
                  fill="#0f172a"
                  className="font-mono-num pointer-events-none"
                >
                  {idx + 1}
                </text>
              </g>

              {/* Hover or Latest Word Pill */}
              {(isHovered || isLatest) && (
                <g transform="translate(0, 16)" className="pointer-events-none">
                  <rect
                    x={-44}
                    y={-1}
                    width={88}
                    height={18}
                    rx={6}
                    fill="rgba(7, 11, 20, 0.94)"
                    stroke={colors.shaft}
                    strokeWidth="1"
                  />
                  <text
                    x={0}
                    y={11}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="600"
                    fill="#fef3c7"
                  >
                    {g.word} · {g.closeness}%
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
