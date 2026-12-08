import React from 'react';
import { X, Flame, CheckCircle2, Coins, Gem, Sparkles } from 'lucide-react';

export interface DailyMissionState {
  dateKey: string;
  streak: number;
  dailyClaimed: boolean;
  throwsToday: number;
  winsToday: number;
  claimedMissions: string[];
}

interface MissionsModalProps {
  open: boolean;
  onClose: () => void;
  state: DailyMissionState;
  onClaimDailyStreak: () => void;
  onClaimMission: (missionId: string, coins: number, gems: number) => void;
}

export const MissionsModal: React.FC<MissionsModalProps> = ({
  open,
  onClose,
  state,
  onClaimDailyStreak,
  onClaimMission,
}) => {
  if (!open) return null;

  const missions = [
    {
      id: 'throw_5',
      title: 'Warm Up the Arm',
      desc: 'Throw 5 darts today',
      progress: Math.min(5, state.throwsToday),
      target: 5,
      coins: 75,
      gems: 5,
    },
    {
      id: 'win_1',
      title: 'Bullseye Striker',
      desc: 'Win 1 match today',
      progress: Math.min(1, state.winsToday),
      target: 1,
      coins: 150,
      gems: 15,
    },
    {
      id: 'win_3',
      title: 'Royal Hat-Trick',
      desc: 'Win 3 matches today',
      progress: Math.min(3, state.winsToday),
      target: 3,
      coins: 300,
      gems: 35,
    },
  ];

  const streakBonusCoins = 50 + Math.min(state.streak - 1, 6) * 25;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="royal-card w-full max-w-lg rounded-3xl p-6 relative animate-slide-up border border-amber-400/35 max-h-[90vh] flex flex-col">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-400 to-amber-600 flex items-center justify-center">
            <Flame className="w-5 h-5 text-slate-950" />
          </div>
          <div>
            <h2 className="font-royal text-lg font-bold text-gold-gradient">
              Daily Streak &amp; Quests
            </h2>
            <p className="text-xs text-slate-400">
              Complete quests to earn bonus Coins &amp; Gems for the Royal Shop
            </p>
          </div>
        </div>

        {/* Daily Streak Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-yellow-500/15 border border-amber-400/45 p-4 flex items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Flame className="w-4 h-4 text-orange-400" />
              {state.streak}-Day Royal Streak
            </div>
            <p className="text-xs text-slate-200 mt-0.5">
              Daily Login Bonus: <strong className="text-amber-300">+{streakBonusCoins} Coins</strong> &amp;{' '}
              <strong className="text-cyan-300">+5 Gems</strong>
            </p>
          </div>
          {state.dailyClaimed ? (
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-xs font-bold text-emerald-300 shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Claimed
            </span>
          ) : (
            <button
              onClick={onClaimDailyStreak}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-xs font-bold text-slate-950 hover:brightness-110 transition-all cursor-pointer shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Claim
            </button>
          )}
        </div>

        {/* Daily Quests */}
        <div className="space-y-2.5 overflow-y-auto pr-1">
          {missions.map((m) => {
            const done = m.progress >= m.target;
            const claimed = state.claimedMissions.includes(m.id);
            const pct = Math.round((m.progress / m.target) * 100);

            return (
              <div
                key={m.id}
                className="rounded-2xl bg-slate-950/70 border border-slate-800 p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-bold text-slate-100">{m.title}</span>
                    <span className="text-[11px] font-mono-num text-slate-400">
                      {m.progress}/{m.target}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mb-2">{m.desc}</p>
                  <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="shrink-0 flex flex-col items-end gap-1.5">
                  <div className="flex items-center gap-2 text-[11px] font-mono-num">
                    <span className="inline-flex items-center gap-0.5 text-amber-300 font-bold">
                      <Coins className="w-3 h-3" />+{m.coins}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-cyan-300 font-bold">
                      <Gem className="w-3 h-3" />+{m.gems}
                    </span>
                  </div>
                  {claimed ? (
                    <span className="text-[11px] font-bold text-emerald-400">Claimed ✓</span>
                  ) : (
                    <button
                      disabled={!done}
                      onClick={() => onClaimMission(m.id, m.coins, m.gems)}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-[11px] font-bold hover:brightness-110 disabled:opacity-35 transition-all cursor-pointer"
                    >
                      Claim
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
