import React, { useState } from 'react';
import {
  Crown,
  Globe,
  Users,
  User,
  Lock,
  Unlock,
  Swords,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Wifi,
  WifiOff,
  Trophy,
  Medal,
  LogIn,
  LogOut,
  BadgeCheck,
  ShoppingBag,
  Hash,
  Target,
  Palette,
} from 'lucide-react';
import type { LeaderboardEntry, PublicRoomSummary } from '../services/multiplayer';
import { getAvatarEmoji, getBannerClass } from '../data/shop';

export interface AuthUser {
  username: string;
  displayName: string;
  badgeId?: string;
}

interface HomeScreenProps {
  gameType: 'word' | 'number' | 'riddle' | 'draw';
  onChangeGameType: (type: 'word' | 'number' | 'riddle' | 'draw') => void;
  playerName: string;
  authUser: AuthUser | null;
  equippedAvatar: string;
  equippedBanner: string;
  onChangePlayerName: (name: string) => void;
  onOpenAuth: () => void;
  onOpenShop: () => void;
  onLogout: () => void;
  wsConnected: boolean;
  onlineCount: number;
  publicRooms: PublicRoomSummary[];
  leaderboard: LeaderboardEntry[];
  onPlayOffline: () => void;
  onQuickMatch: (maxPlayers: 2 | 4) => void;
  onCreateRoom: (options: {
    isPublic: boolean;
    maxPlayers: 2 | 4;
    roomName: string;
    customWord?: string;
  }) => void;
  onJoinRoom: (roomId: string) => void;
  onRefreshRooms: () => void;
  errorMsg: string | null;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  gameType,
  onChangeGameType,
  playerName,
  authUser,
  equippedAvatar,
  equippedBanner,
  onChangePlayerName,
  onOpenAuth,
  onOpenShop,
  onLogout,
  wsConnected,
  onlineCount,
  publicRooms,
  leaderboard,
  onPlayOffline,
  onQuickMatch,
  onCreateRoom,
  onJoinRoom,
  onRefreshRooms,
  errorMsg,
}) => {
  const [roomCode, setRoomCode] = useState('');
  const [createPublic, setCreatePublic] = useState(true);
  const [createMaxPlayers, setCreateMaxPlayers] = useState<2 | 4>(2);
  const [roomName, setRoomName] = useState('');
  const [customWord, setCustomWord] = useState('');

  return (
    <div className="max-w-6xl w-full mx-auto px-4 py-8 flex flex-col gap-6 animate-slide-up">
      {/* Hero Banner */}
      <div className="royal-card rounded-3xl p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-200 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Semantic Word Darts Arena
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-xs font-mono-num font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                {wsConnected ? `${onlineCount} Playing Now` : '1 Playing Offline'}
              </div>
            </div>
            <h2 className="font-royal text-2xl sm:text-4xl font-extrabold text-gold-gradient tracking-wide mb-2">
              AIM BY MEANING. CLAIM THE CROWN.
            </h2>
            <p className="text-sm text-slate-300 max-w-xl leading-relaxed">
              Throw words at the royal dartboard—whoever hits the bullseye first wins! Play solo
              offline, battle 2 or 4 players online, or host private &amp; global rooms with friends.
            </p>
          </div>

          {/* Player Identity & Account Box */}
          <div className="bg-slate-950/75 border border-amber-500/25 rounded-2xl p-4 w-full md:w-80 shrink-0">
            <div className="flex items-center justify-between mb-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                {authUser ? 'Signed-In Player' : 'Guest Player Name'}
              </label>
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-mono-num px-2 py-0.5 rounded-full ${
                  wsConnected
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                }`}
              >
                {wsConnected ? <Wifi className="w-2.5 h-2.5" /> : <WifiOff className="w-2.5 h-2.5" />}
                {wsConnected ? 'Live' : 'Offline'}
              </span>
            </div>

            {authUser ? (
              <div className="space-y-2">
                <div className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${getBannerClass(equippedBanner)}`}>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xl shrink-0">{getAvatarEmoji(equippedAvatar)}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-bold text-slate-100 truncate">
                        <BadgeCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span className="truncate">{authUser.displayName}</span>
                      </div>
                      <div className="text-[11px] font-mono-num text-slate-300/80 truncate">
                        @{authUser.username}
                        {authUser.badgeId && (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-400/30">
                            #{authUser.badgeId}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={onLogout}
                    title="Sign Out"
                    className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-950/70 hover:bg-rose-500/25 border border-slate-700 hover:border-rose-400/40 text-[11px] font-semibold text-slate-200 transition-colors cursor-pointer shrink-0"
                  >
                    <LogOut className="w-3 h-3" />
                  </button>
                </div>
                <button
                  onClick={onOpenShop}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 py-2 text-xs font-bold text-amber-200 transition-all cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  Customize Avatar &amp; Banner
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <input
                  type="text"
                  maxLength={18}
                  value={playerName}
                  onChange={(e) => onChangePlayerName(e.target.value)}
                  placeholder="Enter your name..."
                  className="w-full rounded-xl bg-slate-900/90 border border-slate-700/80 px-3 py-2 text-base sm:text-sm text-slate-100 focus:outline-none focus:border-amber-400"
                />
                <button
                  onClick={onOpenAuth}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 hover:brightness-110 transition-all cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign Up / Sign In
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 px-4 py-2.5 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Games Category Selector */}
      <div className="royal-card rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="px-2">
          <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300/80">
            Games Category
          </div>
          <div className="text-xs text-slate-300">
            Choose which Royal Game you want to play (Offline, Online, or Multiplayer)
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-950/80 border border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => onChangeGameType('word')}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              gameType === 'word'
                ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 shadow'
                : 'text-slate-300 hover:text-amber-200'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            <span>Dartwords</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeGameType('number')}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              gameType === 'number'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 shadow'
                : 'text-slate-300 hover:text-emerald-200'
            }`}
          >
            <Hash className="w-3.5 h-3.5" />
            <span>Guess Number</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeGameType('riddle')}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              gameType === 'riddle'
                ? 'bg-gradient-to-r from-fuchsia-500 to-pink-400 text-slate-950 shadow'
                : 'text-slate-300 hover:text-pink-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Emoji Riddle</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeGameType('draw')}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              gameType === 'draw'
                ? 'bg-gradient-to-r from-sky-400 to-indigo-400 text-slate-950 shadow'
                : 'text-slate-300 hover:text-sky-200'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Draw &amp; Guess</span>
          </button>
        </div>
      </div>

      {/* Three Primary Modes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 1. Play Offline */}
        <div className="royal-card rounded-3xl p-6 flex flex-col justify-between border border-slate-700/60 hover:border-amber-400/45 transition-all">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-slate-800/90 border border-amber-400/30 flex items-center justify-center mb-4">
              <User className="w-6 h-6 text-amber-400" />
            </div>
            <h3 className="font-royal text-xl font-bold text-amber-100 mb-1.5">Play Offline</h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-5">
              {gameType === 'number'
                ? 'Guess the secret number between 1 and 100 in 10 darts with Cute Cartoon reactions!'
                : gameType === 'riddle'
                ? 'Decode hilarious Emoji Riddles into a single word before your 10 darts run out!'
                : gameType === 'draw'
                ? 'Take turns drawing on a white canvas while others race to guess for points!'
                : 'Solo classic mode with 10 darts, Sir Darty’s progressive Clue Ladder, and the full Royal Puzzle Archive.'}
            </p>
          </div>
          <button
            onClick={onPlayOffline}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-400/40 py-3 text-xs font-bold uppercase tracking-wider text-amber-200 transition-all cursor-pointer"
          >
            <span>
              Enter{' '}
              {gameType === 'number'
                ? 'Number'
                : gameType === 'riddle'
                ? 'Riddle'
                : gameType === 'draw'
                ? 'Drawing'
                : 'Solo'}{' '}
              Arena
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* 2. Play Online (2P or 4P Quick Match) */}
        <div className="royal-card rounded-3xl p-6 flex flex-col justify-between border border-amber-400/35 hover:border-amber-400/70 transition-all relative overflow-hidden">
          <div className="absolute top-3 right-3 text-[10px] font-mono-num uppercase px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-400/30">
            Turn-Based
          </div>
          <div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500/25 to-amber-700/20 border border-amber-400/40 flex items-center justify-center mb-4">
              <Swords className="w-6 h-6 text-amber-300" />
            </div>
            <h3 className="font-royal text-xl font-bold text-amber-100 mb-1.5">Play Online</h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-5">
              Take turns one by one—first player to hit the Bullseye wins! Match globally or
              battle Royal AI rivals.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => onQuickMatch(2)}
              className="flex flex-col items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-yellow-500 py-3 px-2 text-slate-950 font-bold hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-amber-500/20"
            >
              <span className="text-sm font-royal">2 Players</span>
              <span className="text-[10px] opacity-80">1v1 Duel</span>
            </button>
            <button
              onClick={() => onQuickMatch(4)}
              className="flex flex-col items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 py-3 px-2 text-slate-950 font-bold hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-emerald-500/20"
            >
              <span className="text-sm font-royal">4 Players</span>
              <span className="text-[10px] opacity-80">Royal Quartet</span>
            </button>
          </div>
        </div>

        {/* 3. Play Multiplayer (Create Private / Public Room) */}
        <div className="royal-card rounded-3xl p-6 flex flex-col justify-between border border-emerald-500/30 hover:border-emerald-400/60 transition-all">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center mb-4">
              <Users className="w-6 h-6 text-emerald-300" />
            </div>
            <h3 className="font-royal text-xl font-bold text-amber-100 mb-1.5">
              Play Multiplayer
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-3">
              Create a <strong>Private</strong> room with a code for friends or a{' '}
              <strong>Public</strong> room open to the world.
            </p>

            {/* Room Creation Controls */}
            <div className="space-y-2.5 mb-4">
              <input
                type="text"
                maxLength={24}
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Room name (optional)..."
                className="w-full rounded-xl bg-slate-950/80 border border-slate-700/80 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
              {gameType === 'word' && (
                <input
                  type="text"
                  maxLength={18}
                  value={customWord}
                  onChange={(e) => setCustomWord(e.target.value.replace(/[^a-zA-Z-]/g, ''))}
                  placeholder="Custom secret word (optional)..."
                  className="w-full rounded-xl bg-slate-950/80 border border-slate-700/80 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCreatePublic(true)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold border transition-all cursor-pointer ${
                    createPublic
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400'
                  }`}
                >
                  <Unlock className="w-3.5 h-3.5" />
                  Public
                </button>
                <button
                  type="button"
                  onClick={() => setCreatePublic(false)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold border transition-all cursor-pointer ${
                    !createPublic
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  Private
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {([2, 4] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCreateMaxPlayers(n)}
                    className={`rounded-xl py-1.5 text-xs font-mono-num font-bold border transition-all cursor-pointer ${
                      createMaxPlayers === n
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400'
                    }`}
                  >
                    {n} Players
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={() =>
              onCreateRoom({
                isPublic: createPublic,
                maxPlayers: createMaxPlayers,
                roomName,
                customWord: customWord.trim() || undefined,
              })
            }
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3 text-xs font-bold uppercase tracking-wider text-slate-950 hover:brightness-110 transition-all cursor-pointer"
          >
            <Crown className="w-4 h-4" />
            Create {createPublic ? 'Public' : 'Private'} Room
          </button>
        </div>
      </div>

      {/* Bottom Row: Join by Private Code & Global Public Rooms */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Join Private Room by Code */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (roomCode.trim()) onJoinRoom(roomCode.trim());
          }}
          className="lg:col-span-5 royal-card rounded-2xl p-5 flex flex-col justify-between gap-3"
        >
          <div>
            <h4 className="font-royal text-sm font-bold text-amber-200 uppercase tracking-wider flex items-center gap-2 mb-1">
              <Lock className="w-4 h-4 text-amber-400" />
              Join Friend’s Private Room
            </h4>
            <p className="text-xs text-slate-400">
              Enter the 6-character royal room code shared by your friend.
            </p>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={8}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="e.g. K7M9PQ"
              className="flex-1 rounded-xl bg-slate-950/80 border border-amber-500/30 px-3.5 py-2.5 text-sm font-mono-num tracking-widest uppercase text-amber-100 placeholder-slate-600 focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              disabled={!roomCode.trim()}
              className="px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold uppercase tracking-wider hover:brightness-110 disabled:opacity-40 cursor-pointer"
            >
              Join
            </button>
          </div>
        </form>

        {/* Global Public Rooms */}
        <div className="lg:col-span-7 royal-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-royal text-sm font-bold text-amber-200 uppercase tracking-wider flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-400" />
              Global Public Rooms
            </h4>
            <button
              onClick={onRefreshRooms}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
          </div>

          {publicRooms.length === 0 ? (
            <div className="text-center py-5 text-xs text-slate-500 italic">
              No open public rooms right now. Create one or click Play Online!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-40 overflow-y-auto pr-1">
              {publicRooms.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-xl bg-slate-950/70 border border-slate-800 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-100 truncate">{r.name}</div>
                    <div className="text-[11px] font-mono-num text-slate-400">
                      {r.playerCount}/{r.maxPlayers} Players · #{r.id}
                    </div>
                  </div>
                  <button
                    onClick={() => onJoinRoom(r.id)}
                    className="shrink-0 ml-2 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold hover:bg-emerald-500/30 transition-all cursor-pointer"
                  >
                    Join
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Global Royal Leaderboard */}
      <div className="royal-card rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center">
              <Trophy className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h4 className="font-royal text-sm sm:text-base font-bold text-amber-200 uppercase tracking-wider">
                Global Royal Leaderboard
              </h4>
              <p className="text-[11px] text-slate-400">
                Top champions ranked by total Bullseye victories
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono-num text-amber-300/80">
            {leaderboard.length} {leaderboard.length === 1 ? 'Champion' : 'Champions'}
          </span>
        </div>

        {leaderboard.length === 0 ? (
          <div className="text-center py-6 text-xs text-slate-500 italic">
            No champions crowned yet. Win a match to claim Rank #1!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
            {leaderboard.map((entry, idx) => {
              const rank = idx + 1;
              const isTop1 = rank === 1;
              const isTop2 = rank === 2;
              const isTop3 = rank === 3;
              const isSelf = entry.name.toLowerCase() === playerName.trim().toLowerCase();

              return (
                <div
                  key={entry.name}
                  className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 border transition-all ${
                    entry.banner
                      ? getBannerClass(entry.banner)
                      : isTop1
                      ? 'bg-gradient-to-r from-amber-500/20 to-yellow-500/10 border-amber-400/60 shadow-[0_0_16px_rgba(251,191,36,0.15)]'
                      : isSelf
                      ? 'bg-emerald-500/10 border-emerald-400/40'
                      : 'bg-slate-950/65 border-slate-800/80'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono-num text-xs font-bold shrink-0 ${
                        isTop1
                          ? 'bg-amber-400 text-slate-950'
                          : isTop2
                          ? 'bg-slate-300 text-slate-950'
                          : isTop3
                          ? 'bg-amber-700 text-amber-100'
                          : 'bg-slate-900 text-slate-400 border border-slate-700'
                      }`}
                    >
                      {isTop1 ? <Crown className="w-3.5 h-3.5" /> : isTop2 || isTop3 ? <Medal className="w-3.5 h-3.5" /> : `#${rank}`}
                    </div>
                    <span className="text-lg shrink-0">{getAvatarEmoji(entry.avatar)}</span>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-semibold text-slate-100 truncate">
                        {entry.name}
                        {isSelf && (
                          <span className="ml-1.5 text-[10px] font-mono-num text-emerald-300">
                            (You)
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono-num text-slate-400">
                        Best: {entry.bestDarts} {entry.bestDarts === 1 ? 'dart' : 'darts'}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 ml-2 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/30 text-xs font-mono-num font-bold text-amber-300">
                    {entry.wins} {entry.wins === 1 ? 'Win' : 'Wins'}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
