import React, { useState } from 'react';
import { Crown, UserPlus, LogIn, X, Sparkles } from 'lucide-react';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSignUp: (data: { displayName: string; username: string; password: string }) => void;
  onLogin: (data: { username: string; password: string }) => void;
  errorMsg: string | null;
  wsConnected: boolean;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  onSignUp,
  onLogin,
  errorMsg,
  wsConnected,
}) => {
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'signup') {
      onSignUp({ displayName, username, password });
    } else {
      onLogin({ username, password });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="royal-card w-full max-w-md rounded-3xl p-6 relative animate-slide-up border border-amber-400/35">
        <button
          onClick={onClose}
          title="Continue as Guest"
          className="absolute top-4 right-4 text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-700 flex items-center justify-center shadow-lg shadow-amber-500/20">
            <Crown className="w-5 h-5 text-slate-950" />
          </div>
          <div>
            <h2 className="font-royal text-lg font-bold text-gold-gradient">
              {mode === 'signup' ? 'Create Royal Account' : 'Welcome Back, Champion'}
            </h2>
            <p className="text-xs text-slate-400">
              {mode === 'signup'
                ? 'Sign up so your name & wins appear on the Global Leaderboard'
                : 'Sign in to load your Royal Name and stats'}
            </p>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-950/80 border border-slate-800 mb-4">
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              mode === 'signup'
                ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            Sign Up
          </button>
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              mode === 'login'
                ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign In
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'signup' && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-300/90 mb-1">
                Your Name (Shown on Leaderboard &amp; Rooms)
              </label>
              <input
                type="text"
                maxLength={18}
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Vivek Sharma"
                className="w-full rounded-xl bg-slate-950/85 border border-amber-500/30 px-3.5 py-2.5 text-base sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-300/90 mb-1">
              Username
            </label>
            <input
              type="text"
              maxLength={20}
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. vivek_01"
              className="w-full rounded-xl bg-slate-950/85 border border-amber-500/30 px-3.5 py-2.5 text-base sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-300/90 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 4 characters"
              className="w-full rounded-xl bg-slate-950/85 border border-amber-500/30 px-3.5 py-2.5 text-base sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}

          {!wsConnected && (
            <p className="text-[11px] text-amber-300/80">
              Connecting to Royal Server... (You can still continue as Guest for offline play.)
            </p>
          )}

          <button
            type="submit"
            disabled={!wsConnected}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-400 py-3 text-xs font-bold uppercase tracking-wider text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-110 disabled:opacity-40 transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {mode === 'signup' ? 'Create Account & Play' : 'Sign In & Play'}
          </button>
        </form>

        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full text-center text-xs text-slate-400 hover:text-amber-200 transition-colors cursor-pointer"
        >
          Continue as Guest for now
        </button>
      </div>
    </div>
  );
};
