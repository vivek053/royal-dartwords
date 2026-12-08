import React from 'react';
import { X, BarChart3, Trophy, Target, Flame, Award } from 'lucide-react';
import { getAvatarEmoji, getBannerClass } from '../data/shop';
import type { AuthUser } from './HomeScreen';

export interface PlayerStats {
  gamesPlayed: number;
  wins: number;
  totalThrows: number;
  bestDarts: number | null;
}

interface StatsModalProps {
  open: boolean;
  onClose: () => void;
  stats: PlayerStats;
  streak: number;
  playerName: string;
  authUser: AuthUser | null;
  equippedAvatar: string;
  equippedBanner: string;
}

export const StatsModal: React.FC<StatsModalProps> = ({
  open,
  onClose,
  stats,
  streak,
  playerName,
  authUser,
  equippedAvatar,
  equippedBanner,
}) => {
  if (!open) return null;

  const winRate =
    stats.gamesPlayed > 0 ? Math.round((stats.wins / stats.gamesPlayed) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="royal-card w-full max-w-md rounded-3xl p-6 relative animate-slide-up border border-amber-400/35">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-700 flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-slate-950" />
          </div>
          <div>
            <h2 className="font-royal text-lg font-bold text-gold-gradient">Royal Player Stats</h2>
            <p className="text-xs text-slate-400">Your career performance in the arena</p>
          </div>
        </div>

        {/* Profile Banner Preview */}
        <div className={`rounded-2xl border p-4 flex items-center gap-3 mb-4 ${getBannerClass(equippedBanner)}`}>
          <span className="text-3xl">{getAvatarEmoji(equippedAvatar)}</span>
          <div className="min-w-0">
            <div className="text-base font-bold text-slate-100 truncate">
              {authUser ? authUser.displayName : playerName}
            </div>
            <div className="text-xs font-mono-num text-amber-200/80 truncate">
              {authUser
                ? `@${authUser.username}${authUser.badgeId ? ` · #${authUser.badgeId}` : ''}`
                : 'Guest Challenger'}
            </div>
          </div>
        </div>

        {/* Stat Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-slate-950/70 border border-slate-800 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 uppercase font-bold mb-1">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              Total Wins
            </div>
            <div className="font-mono-num text-2xl font-bold text-amber-300">{stats.wins}</div>
          </div>

          <div className="rounded-2xl bg-slate-950/70 border border-slate-800 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 uppercase font-bold mb-1">
              <Award className="w-3.5 h-3.5 text-emerald-400" />
              Win Rate
            </div>
            <div className="font-mono-num text-2xl font-bold text-emerald-300">{winRate}%</div>
          </div>

          <div className="rounded-2xl bg-slate-950/70 border border-slate-800 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 uppercase font-bold mb-1">
              <Target className="w-3.5 h-3.5 text-sky-400" />
              Best Bullseye
            </div>
            <div className="font-mono-num text-2xl font-bold text-sky-300">
              {stats.bestDarts ? `${stats.bestDarts}d` : '—'}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-950/70 border border-slate-800 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 uppercase font-bold mb-1">
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              Daily Streak
            </div>
            <div className="font-mono-num text-2xl font-bold text-orange-300">{streak}d</div>
          </div>
        </div>

        <div className="mt-3 rounded-xl bg-slate-950/50 border border-slate-800/80 px-4 py-2.5 flex items-center justify-between text-xs text-slate-400">
          <span>Matches Played: <strong className="text-slate-200 font-mono-num">{stats.gamesPlayed}</strong></span>
          <span>Total Darts Thrown: <strong className="text-slate-200 font-mono-num">{stats.totalThrows}</strong></span>
        </div>
      </div>
    </div>
  );
};
