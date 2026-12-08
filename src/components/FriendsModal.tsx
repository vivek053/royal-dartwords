import React, { useState } from 'react';
import {
  X,
  UserPlus,
  Users,
  Check,
  Copy,
  Trash2,
  Hash,
  Bell,
} from 'lucide-react';
import { getAvatarEmoji } from '../data/shop';
import type { AuthUser } from './HomeScreen';

export interface FriendEntry {
  username: string;
  displayName: string;
  badgeId: string;
  avatar?: string;
  online: boolean;
}

export interface FriendRequestEntry {
  fromUsername: string;
  fromDisplayName: string;
  fromBadgeId: string;
  fromAvatar?: string;
  sentAt: number;
}

interface FriendsModalProps {
  open: boolean;
  onClose: () => void;
  authUser: AuthUser | null;
  friends: FriendEntry[];
  incomingRequests: FriendRequestEntry[];
  onSendRequest: (query: string) => void;
  onRespondRequest: (fromUsername: string, action: 'accept' | 'decline') => void;
  onRemoveFriend: (friendUsername: string) => void;
  onOpenAuth: () => void;
  errorMsg: string | null;
  noticeMsg: string | null;
}

export const FriendsModal: React.FC<FriendsModalProps> = ({
  open,
  onClose,
  authUser,
  friends,
  incomingRequests,
  onSendRequest,
  onRespondRequest,
  onRemoveFriend,
  onOpenAuth,
  errorMsg,
  noticeMsg,
}) => {
  const [query, setQuery] = useState('');
  const [copiedBadge, setCopiedBadge] = useState(false);

  if (!open) return null;

  const handleCopyBadge = async () => {
    if (!authUser?.badgeId) return;
    try {
      await navigator.clipboard.writeText(authUser.badgeId);
      setCopiedBadge(true);
      setTimeout(() => setCopiedBadge(false), 1800);
    } catch {
      // ignore
    }
  };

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
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center">
            <Users className="w-5 h-5 text-slate-950" />
          </div>
          <div>
            <h2 className="font-royal text-lg font-bold text-gold-gradient">Royal Friends &amp; Badges</h2>
            <p className="text-xs text-slate-400">
              Share your unique Badge Number to connect and play together
            </p>
          </div>
        </div>

        {!authUser ? (
          <div className="rounded-2xl bg-slate-950/75 border border-amber-500/30 p-5 text-center space-y-3">
            <p className="text-sm text-slate-200">
              Sign up or sign in to get your unique <strong>Royal Badge Number</strong> and add friends!
            </p>
            <button
              onClick={() => {
                onClose();
                onOpenAuth();
              }}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-xs font-bold uppercase tracking-wider text-slate-950 cursor-pointer"
            >
              Sign Up / Sign In
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4 overflow-y-auto pr-1">
            {/* User's Unique Badge Number Card */}
            <div className="rounded-2xl bg-slate-950/80 border border-amber-500/30 p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-amber-300/80 font-bold flex items-center gap-1">
                  <Hash className="w-3 h-3" />
                  Your Unique Badge Number
                </div>
                <div className="font-mono-num text-xl font-bold tracking-wider text-amber-200">
                  {authUser.badgeId || 'RD-0000'}
                </div>
              </div>
              <button
                onClick={handleCopyBadge}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs font-bold text-amber-200 hover:bg-amber-500/25 transition-all cursor-pointer"
              >
                {copiedBadge ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedBadge ? 'Copied!' : 'Copy Badge'}
              </button>
            </div>

            {/* Add Friend by Badge Number or Username */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (query.trim()) {
                  onSendRequest(query.trim());
                  setQuery('');
                }
              }}
              className="space-y-2"
            >
              <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-300/90">
                Add Friend by Badge # or Username
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g. RD-4829 or username"
                  className="flex-1 rounded-xl bg-slate-950/85 border border-amber-500/30 px-3.5 py-2.5 text-base sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={!query.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-xs font-bold uppercase tracking-wider text-slate-950 hover:brightness-110 disabled:opacity-40 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  Add
                </button>
              </div>
              {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
              {noticeMsg && <p className="text-xs text-emerald-400">{noticeMsg}</p>}
            </form>

            {/* Incoming Friend Requests */}
            {incomingRequests.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5" />
                  Friend Requests ({incomingRequests.length})
                </div>
                {incomingRequests.map((req) => (
                  <div
                    key={req.fromUsername}
                    className="flex items-center justify-between gap-2 rounded-xl bg-amber-500/10 border border-amber-400/35 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-lg">{getAvatarEmoji(req.fromAvatar)}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-100 truncate">
                          {req.fromDisplayName}
                        </div>
                        <div className="text-[10px] font-mono-num text-amber-300">
                          #{req.fromBadgeId} · @{req.fromUsername}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => onRespondRequest(req.fromUsername, 'accept')}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-[11px] font-bold hover:brightness-110 cursor-pointer"
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => onRespondRequest(req.fromUsername, 'decline')}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-[11px] font-semibold hover:bg-rose-500/20 hover:text-rose-200 cursor-pointer"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Friends List */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Friends List ({friends.length})
              </div>
              {friends.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500 italic rounded-xl bg-slate-950/40 border border-slate-800/70">
                  No friends added yet. Share your Badge #{authUser.badgeId} or add a friend above!
                </div>
              ) : (
                friends.map((f) => (
                  <div
                    key={f.username}
                    className="flex items-center justify-between gap-2 rounded-xl bg-slate-950/70 border border-slate-800 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xl">{getAvatarEmoji(f.avatar)}</span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-100 truncate">
                            {f.displayName}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-mono-num px-1.5 py-0.5 rounded-full ${
                              f.online
                                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                f.online ? 'bg-emerald-400' : 'bg-slate-500'
                              }`}
                            />
                            {f.online ? 'Online' : 'Offline'}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono-num text-slate-400">
                          #{f.badgeId} · @{f.username}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => onRemoveFriend(f.username)}
                      title="Remove Friend"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
