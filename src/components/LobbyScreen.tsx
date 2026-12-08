import React, { useState } from 'react';
import { Copy, Check, Bot, Users, ArrowLeft, Lock, Globe, Send } from 'lucide-react';
import type { RoomState } from '../services/multiplayer';
import type { FriendEntry } from './FriendsModal';
import { getAvatarEmoji } from '../data/shop';

interface LobbyScreenProps {
  room: RoomState;
  playerId: string;
  friends: FriendEntry[];
  onInviteFriend: (friendUsername: string) => void;
  onStartWithBots: () => void;
  onLeave: () => void;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  room,
  playerId,
  friends,
  onInviteFriend,
  onStartWithBots,
  onLeave,
}) => {
  const [copied, setCopied] = useState(false);
  const [invitedSet, setInvitedSet] = useState<string[]>([]);
  const isHost = room.hostId === playerId;
  const onlineFriends = friends.filter((f) => f.online);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-xl w-full mx-auto px-4 py-10 animate-slide-up">
      <div className="royal-card rounded-3xl p-6 sm:p-8">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={onLeave}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Leave Room
          </button>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-900 border border-amber-500/30 text-amber-200">
            {room.isPublic ? (
              <>
                <Globe className="w-3.5 h-3.5 text-emerald-400" />
                Public Global
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                Private Room
              </>
            )}
          </span>
        </div>

        <h2 className="font-royal text-2xl font-bold text-gold-gradient mb-1">{room.name}</h2>
        <p className="text-xs text-slate-400 mb-6">
          {room.gameType === 'number'
            ? 'Guess the Number (1–100) · '
            : room.gameType === 'riddle'
            ? 'Emoji Riddle · '
            : room.gameType === 'draw'
            ? 'Guess the Drawing (Points Battle) · '
            : 'Word Darts · '}
          Waiting for {room.maxPlayers} players ({room.players.length}/{room.maxPlayers} joined).
          Match starts automatically once full!
        </p>

        {/* Room Code Box */}
        <div className="rounded-2xl bg-slate-950/80 border border-amber-500/30 p-4 flex items-center justify-between mb-6">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">
              Room Code
            </div>
            <div className="font-mono-num text-2xl font-bold tracking-[0.22em] text-amber-300">
              {room.id}
            </div>
          </div>
          <button
            onClick={copyCode}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs font-bold text-amber-200 hover:bg-amber-500/25 transition-all cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied!' : 'Copy Code'}
          </button>
        </div>

        {/* Player Slots */}
        <div className="space-y-2.5 mb-6">
          {Array.from({ length: room.maxPlayers }).map((_, idx) => {
            const p = room.players[idx];
            return (
              <div
                key={idx}
                className={`flex items-center justify-between rounded-xl px-4 py-3 border ${
                  p
                    ? 'bg-slate-900/80 border-amber-500/30'
                    : 'bg-slate-950/40 border-slate-800/70 border-dashed'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: p ? p.color : '#334155' }}
                  />
                  <span className={`text-sm font-medium ${p ? 'text-slate-100' : 'text-slate-500 italic'}`}>
                    {p ? p.name : `Waiting for Player ${idx + 1}...`}
                  </span>
                </div>
                {p && p.id === room.hostId && (
                  <span className="text-[10px] font-mono-num uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                    Host
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {onlineFriends.length > 0 && (
          <div className="mb-5 rounded-2xl bg-slate-950/65 border border-emerald-500/25 p-3.5 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Invite Online Friends
            </div>
            {onlineFriends.map((f) => {
              const invited = invitedSet.includes(f.username);
              return (
                <div key={f.username} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span>{getAvatarEmoji(f.avatar)}</span>
                    <span className="text-xs font-semibold text-slate-100 truncate">
                      {f.displayName}
                    </span>
                    <span className="text-[10px] font-mono-num text-slate-400">#{f.badgeId}</span>
                  </div>
                  <button
                    disabled={invited}
                    onClick={() => {
                      onInviteFriend(f.username);
                      setInvitedSet((prev) => [...prev, f.username]);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    {invited ? 'Invited' : 'Invite'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {isHost && (
          <button
            onClick={onStartWithBots}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 py-3 text-xs font-bold uppercase tracking-wider text-slate-950 hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-amber-500/20"
          >
            <Bot className="w-4 h-4" />
            Fill Empty Seats with Royal AI Bots &amp; Start Now
          </button>
        )}

        {!isHost && (
          <div className="text-center text-xs text-slate-400 flex items-center justify-center gap-2">
            <Users className="w-4 h-4 text-amber-400 animate-pulse" />
            Waiting for host or more players to join...
          </div>
        )}
      </div>
    </div>
  );
};
