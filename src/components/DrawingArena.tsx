import React, { useRef, useState, useEffect } from 'react';
import {
  Palette,
  Eraser,
  Undo2,
  Trash2,
  Clock,
  Send,
  Trophy,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import type { DrawStroke, RoomState } from '../services/multiplayer';
import { getAvatarEmoji, getBannerClass } from '../data/shop';
import { MultiplayerChat, type ChatMessage } from './MultiplayerChat';

interface DrawingArenaProps {
  room: RoomState;
  playerId: string;
  liveStrokes: DrawStroke[];
  turnSecondsLeft: number;
  chatMessages: ChatMessage[];
  onChooseWord: (index: number) => void;
  onSendStroke: (stroke: DrawStroke) => void;
  onUndo: () => void;
  onClear: () => void;
  onSendGuess: (text: string) => void;
  onPlayAgain: () => void;
}

const COLORS = [
  '#0f172a', // Black
  '#ef4444', // Red
  '#2563eb', // Blue
  '#16a34a', // Green
  '#eab308', // Gold
  '#9333ea', // Purple
  '#ea580c', // Orange
  '#78350f', // Brown
];

const SIZES = [4, 9, 16];

export const DrawingArena: React.FC<DrawingArenaProps> = ({
  room,
  playerId,
  liveStrokes,
  turnSecondsLeft,
  chatMessages,
  onChooseWord,
  onSendStroke,
  onUndo,
  onClear,
  onSendGuess,
  onPlayAgain,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [brushColor, setBrushColor] = useState('#0f172a');
  const [brushSize, setBrushSize] = useState(4);
  const [isEraser, setIsEraser] = useState(false);
  const [guessInput, setGuessInput] = useState('');
  const activeStrokeRef = useRef<DrawStroke | null>(null);

  const drawer = room.players[room.currentTurnIndex];
  const isDrawer = drawer?.id === playerId;
  const hasGuessed = (room.guessedPlayerIds || []).includes(playerId);
  const scores = room.scores || {};
  const sortedPlayers = [...room.players].sort(
    (a, b) => (scores[b.id] || 0) - (scores[a.id] || 0)
  );
  const winner = room.winnerId
    ? room.players.find((p) => p.id === room.winnerId)
    : sortedPlayers[0];

  // Redraw canvas whenever liveStrokes changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const drawOne = (s: DrawStroke) => {
      if (!s.points || s.points.length === 0) return;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(s.points[0].x, s.points[0].y);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x, s.points[i].y);
      }
      if (s.points.length === 1) {
        ctx.lineTo(s.points[0].x + 0.1, s.points[0].y + 0.1);
      }
      ctx.stroke();
    };

    for (const stroke of liveStrokes) {
      drawOne(stroke);
    }
  }, [liveStrokes]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawer || room.drawPhase !== 'drawing') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    const color = isEraser ? '#ffffff' : brushColor;
    const size = isEraser ? 18 : brushSize;
    activeStrokeRef.current = { points: [pt], color, size };

    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, size / 2, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return;
    const pt = getCanvasPoint(e);
    const prev = activeStrokeRef.current.points[activeStrokeRef.current.points.length - 1];
    activeStrokeRef.current.points.push(pt);

    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && prev) {
      ctx.strokeStyle = activeStrokeRef.current.color;
      ctx.lineWidth = activeStrokeRef.current.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    }
  };

  const handlePointerUp = () => {
    if (!activeStrokeRef.current) return;
    onSendStroke(activeStrokeRef.current);
    activeStrokeRef.current = null;
  };

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left / Main: White Drawing Canvas & Tools */}
      <section className="lg:col-span-8 flex flex-col gap-3">
        {/* Top Word & Timer Bar */}
        <div className="royal-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-royal uppercase tracking-wider text-amber-300 font-bold">
              Turn {room.currentTurnIndex + 1}/{room.players.length}
            </span>
            {room.drawCategory && (
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-200 font-semibold">
                {room.drawCategory}
              </span>
            )}
          </div>

          <div className="font-mono-num text-base sm:text-lg font-bold tracking-[0.18em] text-amber-200">
            {room.status === 'finished'
              ? 'MATCH COMPLETE!'
              : room.drawPhase === 'choosing'
              ? 'PICKING WORD...'
              : isDrawer || room.drawPhase === 'round_end'
              ? (room.drawWord || '').toUpperCase()
              : room.drawMasked || '_ _ _ _'}
          </div>

          {room.status === 'playing' && (
            <span
              className={`inline-flex items-center gap-1 text-xs font-mono-num px-2.5 py-1 rounded-full border ${
                turnSecondsLeft <= 10
                  ? 'bg-rose-500/20 border-rose-400/50 text-rose-300 animate-pulse'
                  : 'bg-slate-900 border-amber-500/30 text-amber-300'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {turnSecondsLeft}s
            </span>
          )}
        </div>

        {/* White Canvas Container */}
        <div className="royal-card rounded-3xl p-3 sm:p-4 relative">
          <div className="relative w-full aspect-[14/9] rounded-2xl overflow-hidden bg-white border-2 border-amber-400/50 shadow-inner">
            <canvas
              ref={canvasRef}
              width={560}
              height={360}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className={`w-full h-full touch-none ${
                isDrawer && room.drawPhase === 'drawing' ? 'cursor-crosshair' : 'cursor-default'
              }`}
            />

            {/* Choosing Word Overlay */}
            {room.status === 'playing' && room.drawPhase === 'choosing' && (
              <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-start sm:justify-center p-3 sm:p-6 text-center overflow-y-auto">
                {isDrawer ? (
                  <>
                    <Sparkles className="w-5 h-5 sm:w-7 sm:h-7 text-amber-400 mb-1 sm:mb-2 shrink-0" />
                    <h3 className="font-royal text-sm sm:text-xl font-bold text-gold-gradient mb-0.5 sm:mb-1">
                      Choose What to Draw!
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-300 mb-2.5 sm:mb-5">
                      Pick a category &amp; word ({turnSecondsLeft}s)
                    </p>
                    <div className="grid grid-cols-3 gap-2 sm:gap-3 w-full max-w-lg">
                      {(room.drawChoices || []).map((choice, idx) => (
                        <button
                          key={choice.word}
                          onClick={() => onChooseWord(idx)}
                          className="rounded-xl sm:rounded-2xl bg-slate-900/90 hover:bg-amber-500/20 border border-amber-400/40 hover:border-amber-300 p-2 sm:p-4 transition-all cursor-pointer group"
                        >
                          <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-0.5 sm:mb-1 truncate">
                            {choice.category}
                          </div>
                          <div className="font-royal text-xs sm:text-base font-bold text-slate-100 group-hover:text-amber-200 capitalize truncate">
                            {choice.word}
                          </div>
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="space-y-2">
                    <Palette className="w-8 h-8 text-amber-400 mx-auto animate-bounce" />
                    <h3 className="font-royal text-lg font-bold text-amber-200">
                      {drawer?.name} is choosing a word...
                    </h3>
                    <p className="text-xs text-slate-400">Get ready to guess the drawing!</p>
                  </div>
                )}
              </div>
            )}

            {/* Round End Reveal Overlay */}
            {room.status === 'playing' && room.drawPhase === 'round_end' && (
              <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
                <span className="text-xs uppercase tracking-widest text-amber-300 font-bold mb-1">
                  Turn Complete!
                </span>
                <h3 className="font-royal text-2xl font-extrabold text-gold-gradient">
                  The word was: {(room.drawWord || '').toUpperCase()}
                </h3>
                <p className="text-xs text-slate-300 mt-2">Preparing next player’s turn...</p>
              </div>
            )}

            {/* Final Match Winner Overlay */}
            {room.status === 'finished' && (
              <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
                <Trophy className="w-10 h-10 text-amber-400 mb-2 animate-bounce" />
                <h3 className="font-royal text-2xl font-extrabold text-gold-gradient mb-1">
                  {winner?.name} Wins!
                </h3>
                <p className="text-xs text-slate-300 mb-4">
                  Final Score: <strong className="text-amber-300">{scores[winner?.id || ''] || 0} pts</strong>
                </p>
                {room.hostId === playerId && (
                  <button
                    onClick={onPlayAgain}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-xs font-bold uppercase tracking-wider text-slate-950 hover:brightness-110 cursor-pointer"
                  >
                    Play Again
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Drawing Toolbar (Only for Active Drawer) */}
          {isDrawer && room.drawPhase === 'drawing' && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 bg-slate-950/75 border border-slate-800 rounded-2xl p-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setIsEraser(false);
                      setBrushColor(c);
                    }}
                    className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                      !isEraser && brushColor === c
                        ? 'border-amber-300 scale-110'
                        : 'border-slate-700'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setIsEraser((v) => !v)}
                  title="Eraser"
                  className={`p-1.5 rounded-lg border text-xs cursor-pointer ${
                    isEraser
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}
                >
                  <Eraser className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {SIZES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setBrushSize(s)}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center border cursor-pointer ${
                      brushSize === s
                        ? 'bg-amber-500/20 border-amber-400'
                        : 'bg-slate-900 border-slate-700'
                    }`}
                  >
                    <span
                      className="rounded-full bg-slate-200"
                      style={{ width: Math.min(14, s + 2), height: Math.min(14, s + 2) }}
                    />
                  </button>
                ))}

                <button
                  type="button"
                  onClick={onUndo}
                  title="Undo"
                  className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:border-amber-400/50 cursor-pointer"
                >
                  <Undo2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClear}
                  title="Clear Canvas"
                  className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-rose-300 hover:border-rose-400/50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Guess Input Bar (For Guessers) */}
          {!isDrawer && room.drawPhase === 'drawing' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!guessInput.trim() || hasGuessed) return;
                onSendGuess(guessInput.trim());
                setGuessInput('');
              }}
              className="mt-3 flex gap-2"
            >
              <input
                type="text"
                disabled={hasGuessed}
                value={guessInput}
                onChange={(e) => setGuessInput(e.target.value)}
                placeholder={
                  hasGuessed
                    ? 'You already guessed it! Waiting for others...'
                    : 'Type your guess for the drawing...'
                }
                className="flex-1 rounded-xl bg-slate-950/80 border border-amber-500/30 px-4 py-2.5 text-base sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={hasGuessed || !guessInput.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-950 hover:brightness-110 disabled:opacity-40 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Guess
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Right Column: Live Scoreboard & Chat */}
      <section className="lg:col-span-4 flex flex-col gap-4">
        <div className="royal-card rounded-2xl p-4">
          <h3 className="font-royal text-xs tracking-widest uppercase text-amber-300 font-bold mb-3 flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5" />
            Points Standings
          </h3>
          <div className="space-y-2">
            {sortedPlayers.map((p) => {
              const drawingNow = drawer?.id === p.id && room.status === 'playing';
              const guessed = (room.guessedPlayerIds || []).includes(p.id);
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between rounded-xl px-3 py-2 border ${getBannerClass(
                    p.banner
                  )} ${drawingNow ? 'border-amber-400' : ''}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-base shrink-0">{getAvatarEmoji(p.avatar)}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-100 truncate flex items-center gap-1.5">
                        {p.name}
                        {drawingNow && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-400 text-slate-950 font-bold">
                            Drawing
                          </span>
                        )}
                        {guessed && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-amber-300 shrink-0">
                    {scores[p.id] || 0} pts
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <MultiplayerChat
          messages={chatMessages}
          onSend={(text) =>
            isDrawer || room.drawPhase !== 'drawing'
              ? onSendGuess(text)
              : onSendGuess(text)
          }
        />
      </section>
    </main>
  );
};
