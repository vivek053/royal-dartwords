import type { GuessResult } from './semanticEngine';
import { PUZZLES } from '../data/puzzles';

export interface RoomPlayer {
  id: string;
  name: string;
  color: string;
  isBot: boolean;
  avatar?: string;
  banner?: string;
}

export interface MultiplayerGuess extends GuessResult {
  playerId: string;
  playerName: string;
  playerColor: string;
}

export interface DrawStroke {
  points: { x: number; y: number }[];
  color: string;
  size: number;
}

export interface RoomState {
  id: string;
  name: string;
  isPublic: boolean;
  maxPlayers: 2 | 4;
  hostId: string;
  status: 'waiting' | 'playing' | 'finished';
  gameType?: 'word' | 'number' | 'riddle' | 'draw';
  targetNumber?: number | null;
  riddleId?: string | null;
  puzzleId: string;
  customWord?: string | null;
  customCategory?: string | null;
  turnDeadline?: number | null;
  currentTurnIndex: number;
  winnerId: string | null;
  players: RoomPlayer[];
  guesses: MultiplayerGuess[];
  drawPhase?: 'choosing' | 'drawing' | 'round_end';
  drawChoices?: { word: string; category: string }[];
  drawCategory?: string | null;
  drawMasked?: string | null;
  drawWord?: string | null;
  drawStrokes?: DrawStroke[];
  scores?: Record<string, number>;
  guessedPlayerIds?: string[];
}

export interface PublicRoomSummary {
  id: string;
  name: string;
  maxPlayers: 2 | 4;
  playerCount: number;
  hostName: string;
}

export interface LeaderboardEntry {
  name: string;
  wins: number;
  bestDarts: number;
  lastWinAt: number;
  avatar?: string;
  banner?: string;
}

export const PLAYER_COLORS = ['#fbbf24', '#34d399', '#60a5fa', '#f472b6'];

export function pickBotWord(puzzleId: string, alreadyGuessed: string[]): string {
  const puzzle = PUZZLES.find((p) => p.id === puzzleId) || PUZZLES[0];
  const used = new Set(alreadyGuessed.map((w) => w.toLowerCase()));
  const candidates = Object.entries(puzzle.associations)
    .filter(([w]) => !used.has(w.toLowerCase()))
    .sort((a, b) => a[1] - b[1]);

  if (candidates.length === 0) return puzzle.word;

  // Pick a plausible medium-to-good word so bots feel competitive without instantly sniping
  const minIdx = Math.floor(candidates.length * 0.35);
  const maxIdx = Math.max(minIdx + 1, Math.floor(candidates.length * 0.85));
  const slice = candidates.slice(minIdx, maxIdx);
  return slice[Math.floor(Math.random() * slice.length)][0];
}

export function pickBotNumber(target: number, alreadyGuessed: string[]): number {
  const used = new Set(alreadyGuessed.map((n) => Number(n)));
  // Narrow down based on previous guesses if any
  let low = 1;
  let high = 100;
  for (const g of used) {
    if (!Number.isNaN(g)) {
      if (g < target && g + 1 > low) low = g + 1;
      if (g > target && g - 1 < high) high = g - 1;
    }
  }
  const mid = Math.floor((low + high) / 2);
  const jitter = Math.floor(Math.random() * 11) - 5;
  const candidate = Math.min(high, Math.max(low, mid + jitter));
  if (!used.has(candidate)) return candidate;
  for (let n = low; n <= high; n++) {
    if (!used.has(n)) return n;
  }
  return target;
}
