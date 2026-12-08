import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { getAvatarEmoji } from '../data/shop';

export interface ChatMessage {
  id: string;
  senderName: string;
  senderAvatar?: string;
  senderColor: string;
  text: string;
  ts: number;
}

interface MultiplayerChatProps {
  messages: ChatMessage[];
  onSend: (text: string) => void;
}

const QUICK_REACTIONS = ['🔥 Close!', '👏 Nice!', '🎯 Bullseye!', '😂 Oops!'];

export const MultiplayerChat: React.FC<MultiplayerChatProps> = ({ messages, onSend }) => {
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSend(draft.trim());
    setDraft('');
  };

  return (
    <div className="royal-card w-full rounded-2xl p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h4 className="font-royal text-xs tracking-widest uppercase text-amber-300 font-bold flex items-center gap-1.5">
          <MessageSquare className="w-3.5 h-3.5" />
          Arena Chat &amp; Reactions
        </h4>
      </div>

      {/* Quick Reaction Pills */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_REACTIONS.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => onSend(r)}
            className="px-2.5 py-1 rounded-full bg-slate-900/90 border border-amber-500/25 hover:border-amber-400/60 text-[11px] text-amber-100 transition-all cursor-pointer active:scale-95"
          >
            {r}
          </button>
        ))}
      </div>

      {/* Chat Messages */}
      <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1">
        {messages.length === 0 ? (
          <p className="text-[11px] text-slate-500 italic text-center py-2">
            Send a reaction or chat with players in the arena!
          </p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="text-xs flex items-start gap-1.5 animate-slide-up">
              <span className="shrink-0">{getAvatarEmoji(m.senderAvatar)}</span>
              <div>
                <span className="font-bold mr-1.5" style={{ color: m.senderColor }}>
                  {m.senderName}:
                </span>
                <span className="text-slate-200 break-words">{m.text}</span>
              </div>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="flex gap-1.5">
        <input
          type="text"
          maxLength={100}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Say something..."
          className="flex-1 rounded-xl bg-slate-950/80 border border-slate-700/80 px-3 py-1.5 text-base sm:text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 hover:brightness-110 disabled:opacity-40 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
