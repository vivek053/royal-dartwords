import React, { useState, useRef, useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  Crown,
  Volume2,
  VolumeX,
  HelpCircle,
  Settings,
  BookOpen,
  Send,
  RotateCcw,
  Share2,
  Sparkles,
  Check,
  Target,
  Home,
  Trophy,
  Coins,
  Gem,
  ShoppingBag,
  Users,
  Flame,
  Clock,
  X,
  BarChart3,
} from 'lucide-react';
import { createCustomPuzzle, getDailyPuzzle, PUZZLES, type PuzzleDefinition } from './data/puzzles';
import { EMOJI_RIDDLES, evaluateRiddleGuess, type EmojiRiddle } from './data/riddles';
import { getAvatarEmoji, getBannerClass, type ShopItem } from './data/shop';
import { evaluateGuess, evaluateNumberGuess, type GuessResult } from './services/semanticEngine';
import { soundEngine } from './services/sound';
import {
  pickBotWord,
  pickBotNumber,
  type DrawStroke,
  type LeaderboardEntry,
  type PublicRoomSummary,
  type RoomState,
} from './services/multiplayer';
import { Dartboard, type DartboardGuess } from './components/Dartboard';
import { NumberMascotStage } from './components/NumberMascotStage';
import { EmojiRiddleStage } from './components/EmojiRiddleStage';
import { DrawingArena } from './components/DrawingArena';
import { DartyMascot } from './components/DartyMascot';
import { ClueLadder } from './components/ClueLadder';
import { HomeScreen, type AuthUser } from './components/HomeScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { AuthModal } from './components/AuthModal';
import { ShopModal } from './components/ShopModal';
import { FriendsModal, type FriendEntry, type FriendRequestEntry } from './components/FriendsModal';
import { MissionsModal, type DailyMissionState } from './components/MissionsModal';
import { MultiplayerChat, type ChatMessage } from './components/MultiplayerChat';
import { StatsModal, type PlayerStats } from './components/StatsModal';
import { ArchiveModal, HowToPlayModal, SettingsModal } from './components/Modals';

const MAX_DARTS = 10;

function getWebSocketUrl(): string {
  if (import.meta.env.VITE_WS_URL) return import.meta.env.VITE_WS_URL;
  if (typeof window === 'undefined') return 'ws://localhost:5174';
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  // In Vite dev (port 5173), connect to the WS server on port 5174 of the same hostname (works across LAN devices!)
  if (window.location.port === '5173') {
    return `${proto}//${window.location.hostname}:5174`;
  }
  // In unified production build, WS shares the same host & port
  return `${proto}//${window.location.host}`;
}

const WS_URL = getWebSocketUrl();

type ScreenMode = 'home' | 'offline' | 'multiplayer';

export function App() {
  const [screen, setScreen] = useState<ScreenMode>('home');
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem('dartwords_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [playerName, setPlayerName] = useState<string>(
    () => localStorage.getItem('dartwords_name') || 'Royal Player'
  );
  const [showAuth, setShowAuth] = useState<boolean>(() => !localStorage.getItem('dartwords_user'));
  const [authError, setAuthError] = useState<string | null>(null);

  // Offline Solo State
  const [gameType, setGameType] = useState<'word' | 'number' | 'riddle' | 'draw'>('word');
  const [liveStrokes, setLiveStrokes] = useState<DrawStroke[]>([]);
  const [targetNumber, setTargetNumber] = useState<number>(() => Math.floor(1 + Math.random() * 100));
  const [riddle, setRiddle] = useState<EmojiRiddle>(() => EMOJI_RIDDLES[0]);
  const [puzzle, setPuzzle] = useState<PuzzleDefinition>(() => getDailyPuzzle());
  const [guesses, setGuesses] = useState<GuessResult[]>([]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [latestGuessWord, setLatestGuessWord] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  // Multiplayer WebSocket State
  const wsRef = useRef<WebSocket | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [playerId, setPlayerId] = useState<string>('');
  const [homeError, setHomeError] = useState<string | null>(null);

  const [apiKey, setApiKey] = useState<string>(
    () => localStorage.getItem('dartwords_gemini_key') || ''
  );
  const [solvedIds, setSolvedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('dartwords_solved') || '[]');
    } catch {
      return [];
    }
  });

  const [showSettings, setShowSettings] = useState(false);
  const [showHowTo, setShowHowTo] = useState(false);
  const [showArchive, setShowArchive] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [showFriends, setShowFriends] = useState(false);
  const [showMissions, setShowMissions] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [stats, setStats] = useState<PlayerStats>(() => {
    try {
      return JSON.parse(
        localStorage.getItem('dartwords_stats') ||
          '{"gamesPlayed":0,"wins":0,"totalThrows":0,"bestDarts":null}'
      );
    } catch {
      return { gamesPlayed: 0, wins: 0, totalThrows: 0, bestDarts: null };
    }
  });
  const [roomInvite, setRoomInvite] = useState<{
    roomId: string;
    roomName: string;
    maxPlayers: number;
    fromDisplayName: string;
    fromAvatar?: string;
  } | null>(null);
  const [turnSecondsLeft, setTurnSecondsLeft] = useState<number>(25);

  const [missionState, setMissionState] = useState<DailyMissionState>(() => {
    const today = new Date().toISOString().slice(0, 10);
    try {
      const saved = JSON.parse(localStorage.getItem('dartwords_missions') || 'null') as DailyMissionState | null;
      if (saved) {
        if (saved.dateKey === today) return saved;
        const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        const nextStreak = saved.dateKey === yesterday ? saved.streak + 1 : 1;
        const reset: DailyMissionState = {
          dateKey: today,
          streak: nextStreak,
          dailyClaimed: false,
          throwsToday: 0,
          winsToday: 0,
          claimedMissions: [],
        };
        localStorage.setItem('dartwords_missions', JSON.stringify(reset));
        return reset;
      }
    } catch {
      // ignore
    }
    const fresh: DailyMissionState = {
      dateKey: today,
      streak: 1,
      dailyClaimed: false,
      throwsToday: 0,
      winsToday: 0,
      claimedMissions: [],
    };
    localStorage.setItem('dartwords_missions', JSON.stringify(fresh));
    return fresh;
  });
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestEntry[]>([]);
  const [friendError, setFriendError] = useState<string | null>(null);
  const [friendNotice, setFriendNotice] = useState<string | null>(null);
  const [lastReward, setLastReward] = useState<{ coins: number; gems: number } | null>(null);

  // Rewards & Cosmetics State (persisted in localStorage)
  const [coins, setCoins] = useState<number>(() => Number(localStorage.getItem('dartwords_coins') || '50'));
  const [gems, setGems] = useState<number>(() => Number(localStorage.getItem('dartwords_gems') || '5'));
  const [ownedAvatars, setOwnedAvatars] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('dartwords_avatars') || '["crown"]');
    } catch {
      return ['crown'];
    }
  });
  const [ownedBanners, setOwnedBanners] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('dartwords_banners') || '["obsidian"]');
    } catch {
      return ['obsidian'];
    }
  });
  const [equippedAvatar, setEquippedAvatar] = useState<string>(
    () => localStorage.getItem('dartwords_eq_avatar') || 'crown'
  );
  const [equippedBanner, setEquippedBanner] = useState<string>(
    () => localStorage.getItem('dartwords_eq_banner') || 'obsidian'
  );

  const inputRef = useRef<HTMLInputElement>(null);

  // Save player name
  const handleNameChange = (name: string) => {
    setPlayerName(name);
    localStorage.setItem('dartwords_name', name);
  };

  // Connect to WebSocket server
  useEffect(() => {
    let closed = false;
    let reconnectTimer: number | undefined;

    function connect() {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        if (closed) return;
        setWsConnected(true);
        setHomeError(null);
        ws.send(JSON.stringify({ type: 'list_public_rooms' }));
        try {
          const saved = localStorage.getItem('dartwords_user');
          if (saved) {
            const parsed = JSON.parse(saved) as AuthUser;
            if (parsed?.username) {
              ws.send(JSON.stringify({ type: 'auth_sync', username: parsed.username }));
            }
          }
        } catch {
          // ignore
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'public_rooms') {
            setPublicRooms(msg.rooms || []);
          } else if (msg.type === 'online_count') {
            setOnlineCount(Math.max(1, Number(msg.count) || 1));
          } else if (msg.type === 'leaderboard') {
            setLeaderboard(msg.entries || []);
          } else if (msg.type === 'auth_success') {
            const user: AuthUser = msg.user;
            setAuthUser(user);
            setPlayerName(user.displayName);
            localStorage.setItem('dartwords_user', JSON.stringify(user));
            localStorage.setItem('dartwords_name', user.displayName);
            setAuthError(null);
            setShowAuth(false);
          } else if (msg.type === 'auth_error') {
            setAuthError(msg.message);
          } else if (msg.type === 'friends_state') {
            setFriends(msg.friends || []);
            setIncomingRequests(msg.incomingRequests || []);
          } else if (msg.type === 'friend_error') {
            setFriendError(msg.message);
            setFriendNotice(null);
          } else if (msg.type === 'friend_notice') {
            setFriendNotice(msg.message);
            setFriendError(null);
          } else if (msg.type === 'room_invite') {
            setRoomInvite(msg);
          } else if (msg.type === 'room_chat') {
            setChatMessages((prev) => [...prev.slice(-30), msg]);
          } else if (msg.type === 'draw_stroke') {
            setLiveStrokes((prev) => [...prev, msg.stroke]);
          } else if (msg.type === 'joined') {
            setPlayerId(msg.playerId);
            setRoom(msg.room);
            setLiveStrokes(msg.room?.drawStrokes || []);
            setChatMessages([]);
            setScreen('multiplayer');
            setHomeError(null);
          } else if (msg.type === 'room_state') {
            setRoom((prev) => {
              // Play sound on new guess from other players
              const nextRoom: RoomState = msg.room;
              setLiveStrokes(nextRoom.drawStrokes || []);
              if (prev && nextRoom.guesses.length > prev.guesses.length) {
                const newest = nextRoom.guesses[nextRoom.guesses.length - 1];
                setLatestGuessWord(newest.word);
                if (newest.closeness >= 100) {
                  soundEngine.playBullseye();
                  confetti({
                    particleCount: 95,
                    spread: 75,
                    origin: { y: 0.6 },
                    colors: ['#fde047', '#f59e0b', '#10b981', '#ffffff'],
                  });
                  if (newest.playerId === playerId) {
                    grantRewards(250, 35);
                    updateStats((prev) => ({
                      ...prev,
                      gamesPlayed: prev.gamesPlayed + 1,
                      wins: prev.wins + 1,
                      bestDarts: prev.bestDarts
                        ? Math.min(prev.bestDarts, nextRoom.guesses.length)
                        : nextRoom.guesses.length,
                    }));
                  } else {
                    updateStats((prev) => ({ ...prev, gamesPlayed: prev.gamesPlayed + 1 }));
                  }
                } else {
                  soundEngine.playImpact(newest.closeness);
                }
              }
              return nextRoom;
            });
          } else if (msg.type === 'error') {
            setHomeError(msg.message);
          }
        } catch {
          // ignore malformed frames
        }
      };

      ws.onclose = () => {
        if (closed) return;
        setWsConnected(false);
        reconnectTimer = window.setTimeout(connect, 2500);
      };
    }

    connect();
    return () => {
      closed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, []);

  useEffect(() => {
    soundEngine.muted = muted;
  }, [muted]);

  // Live 25s Turn Timer countdown in Multiplayer
  useEffect(() => {
    if (screen !== 'multiplayer' || !room || room.status !== 'playing' || !room.turnDeadline) {
      return;
    }
    const updateTimer = () => {
      const secs = Math.max(0, Math.ceil((room.turnDeadline! - Date.now()) / 1000));
      setTurnSecondsLeft(secs);
    };
    updateTimer();
    const id = window.setInterval(updateTimer, 500);
    return () => clearInterval(id);
  }, [screen, room]);

  // Host handles AI Bot turns automatically in multiplayer
  useEffect(() => {
    if (screen !== 'multiplayer' || !room || room.status !== 'playing') return;
    if (room.hostId !== playerId) return;
    const activePlayer = room.players[room.currentTurnIndex];
    if (!activePlayer) return;

    if (room.gameType === 'draw') {
      if (activePlayer.isBot && room.drawPhase === 'choosing') {
        const t = window.setTimeout(() => {
          wsRef.current?.send(
            JSON.stringify({ type: 'draw_choose_word', asBotId: activePlayer.id, index: 0 })
          );
        }, 1200);
        return () => clearTimeout(t);
      }
      if (activePlayer.isBot && room.drawPhase === 'drawing' && (room.drawStrokes || []).length === 0) {
        const t = window.setTimeout(() => {
          const stroke: DrawStroke = {
            color: '#2563eb',
            size: 6,
            points: [
              { x: 200, y: 240 },
              { x: 200, y: 140 },
              { x: 240, y: 180 },
              { x: 280, y: 130 },
              { x: 320, y: 180 },
              { x: 360, y: 140 },
              { x: 360, y: 240 },
              { x: 200, y: 240 },
            ],
          };
          wsRef.current?.send(
            JSON.stringify({ type: 'draw_stroke', asBotId: activePlayer.id, stroke })
          );
          setLiveStrokes((prev) => [...prev, stroke]);
        }, 1000);
        return () => clearTimeout(t);
      }
      return;
    }

    if (!activePlayer.isBot) return;

    const timer = window.setTimeout(async () => {
      if (room.gameType === 'number') {
        const numTarget = room.targetNumber || 50;
        const botNum = pickBotNumber(
          numTarget,
          room.guesses.map((g) => g.word)
        );
        const res = evaluateNumberGuess(botNum, numTarget);
        wsRef.current?.send(
          JSON.stringify({
            type: 'throw_dart',
            asBotId: activePlayer.id,
            guess: res,
          })
        );
        return;
      }
      if (room.gameType === 'riddle') {
        const mpRiddle = EMOJI_RIDDLES.find((r) => r.id === room.riddleId) || EMOJI_RIDDLES[0];
        const sampleGuesses = ['star', 'moon', 'hero', 'magic', 'king', 'fire'];
        const botGuess = sampleGuesses[Math.floor(Math.random() * sampleGuesses.length)];
        const res = evaluateRiddleGuess(botGuess, mpRiddle);
        wsRef.current?.send(
          JSON.stringify({
            type: 'throw_dart',
            asBotId: activePlayer.id,
            guess: res,
          })
        );
        return;
      }
      const mpPuzzle = PUZZLES.find((p) => p.id === room.puzzleId) || PUZZLES[0];
      const botWord = pickBotWord(
        room.puzzleId,
        room.guesses.map((g) => g.word)
      );
      const res = await evaluateGuess(botWord, mpPuzzle, apiKey);
      wsRef.current?.send(
        JSON.stringify({
          type: 'throw_dart',
          asBotId: activePlayer.id,
          guess: res,
        })
      );
    }, 1100);

    return () => clearTimeout(timer);
  }, [screen, room, playerId, apiKey]);

  const sendWs = useCallback((payload: Record<string, unknown>) => {
    if (!wsRef.current || wsRef.current.readyState !== 1) {
      setHomeError(
        'Multiplayer server is not connected yet. Start it with "npm run server" or play Offline!'
      );
      return false;
    }
    wsRef.current.send(JSON.stringify(payload));
    return true;
  }, []);

  // Active game data (Offline vs Multiplayer)
  const isMultiplayer = screen === 'multiplayer' && room !== null;
  const activeGameType: 'word' | 'number' | 'riddle' | 'draw' = isMultiplayer
    ? room.gameType || 'word'
    : gameType;
  const activeNumberTarget = isMultiplayer ? room.targetNumber || 50 : targetNumber;
  const activeRiddle: EmojiRiddle = isMultiplayer
    ? EMOJI_RIDDLES.find((r) => r.id === room.riddleId) || EMOJI_RIDDLES[0]
    : riddle;
  const activePuzzle: PuzzleDefinition =
    activeGameType === 'number'
      ? {
          id: 'number-arena',
          number: 100,
          word: String(activeNumberTarget),
          category: 'Numbers (1 – 100)',
          wordType: 'Noun',
          associationHint: `The secret number is ${activeNumberTarget % 2 === 0 ? 'EVEN' : 'ODD'} and between ${Math.max(1, activeNumberTarget - 15)} and ${Math.min(100, activeNumberTarget + 15)}.`,
          warmTopics: [],
          associations: {},
        }
      : activeGameType === 'riddle'
      ? {
          id: activeRiddle.id,
          number: 777,
          word: activeRiddle.answer,
          category: activeRiddle.category,
          wordType: 'Noun',
          associationHint: activeRiddle.hint,
          warmTopics: [],
          associations: {},
        }
      : isMultiplayer
      ? room.customWord
        ? createCustomPuzzle(room.customWord, room.customCategory || 'Custom Royal Duel')
        : PUZZLES.find((p) => p.id === room.puzzleId) || PUZZLES[0]
      : puzzle;
  const activeGuesses: DartboardGuess[] = isMultiplayer ? room.guesses : guesses;

  const won = isMultiplayer
    ? room.status === 'finished' && Boolean(room.winnerId)
    : guesses.some((g) => g.closeness >= 100);
  const lost = isMultiplayer ? false : !won && guesses.length >= MAX_DARTS;
  const gameOver = won || lost;
  const dartsLeft = MAX_DARTS - guesses.length;
  const lastGuess = activeGuesses[activeGuesses.length - 1];

  const currentTurnPlayer = isMultiplayer
    ? room.players[room.currentTurnIndex]
    : null;
  const isMyTurn = !isMultiplayer || currentTurnPlayer?.id === playerId;
  const winnerPlayer = isMultiplayer && room.winnerId
    ? room.players.find((p) => p.id === room.winnerId)
    : null;

  const grantRewards = useCallback((addCoins: number, addGems: number) => {
    setCoins((prev) => {
      const next = prev + addCoins;
      localStorage.setItem('dartwords_coins', String(next));
      return next;
    });
    setGems((prev) => {
      const next = prev + addGems;
      localStorage.setItem('dartwords_gems', String(next));
      return next;
    });
    setLastReward({ coins: addCoins, gems: addGems });
  }, []);

  const updateMissions = useCallback((updater: (prev: DailyMissionState) => DailyMissionState) => {
    setMissionState((prev) => {
      const next = updater(prev);
      localStorage.setItem('dartwords_missions', JSON.stringify(next));
      return next;
    });
  }, []);

  const updateStats = useCallback((updater: (prev: PlayerStats) => PlayerStats) => {
    setStats((prev) => {
      const next = updater(prev);
      localStorage.setItem('dartwords_stats', JSON.stringify(next));
      return next;
    });
  }, []);

  const handleBuyAndEquip = (item: ShopItem) => {
    if (item.currency === 'coins') {
      if (coins < item.price) return;
      const nextCoins = coins - item.price;
      setCoins(nextCoins);
      localStorage.setItem('dartwords_coins', String(nextCoins));
    } else {
      if (gems < item.price) return;
      const nextGems = gems - item.price;
      setGems(nextGems);
      localStorage.setItem('dartwords_gems', String(nextGems));
    }
    if (item.type === 'avatar') {
      const nextOwned = ownedAvatars.includes(item.id) ? ownedAvatars : [...ownedAvatars, item.id];
      setOwnedAvatars(nextOwned);
      localStorage.setItem('dartwords_avatars', JSON.stringify(nextOwned));
    } else {
      const nextOwned = ownedBanners.includes(item.id) ? ownedBanners : [...ownedBanners, item.id];
      setOwnedBanners(nextOwned);
      localStorage.setItem('dartwords_banners', JSON.stringify(nextOwned));
    }
    handleEquipItem(item);
  };

  const handleEquipItem = (item: ShopItem) => {
    soundEngine.playClick();
    const activeName = authUser ? authUser.displayName : playerName;
    if (item.type === 'avatar') {
      setEquippedAvatar(item.id);
      localStorage.setItem('dartwords_eq_avatar', item.id);
      if (wsRef.current?.readyState === 1) {
        wsRef.current.send(JSON.stringify({ type: 'update_cosmetics', playerName: activeName, avatar: item.id }));
      }
    } else {
      setEquippedBanner(item.id);
      localStorage.setItem('dartwords_eq_banner', item.id);
      if (wsRef.current?.readyState === 1) {
        wsRef.current.send(JSON.stringify({ type: 'update_cosmetics', playerName: activeName, banner: item.id }));
      }
    }
  };

  const handleSaveApiKey = (key: string) => {
    setApiKey(key);
    if (key) {
      localStorage.setItem('dartwords_gemini_key', key);
    } else {
      localStorage.removeItem('dartwords_gemini_key');
    }
  };

  const triggerWinCelebration = () => {
    soundEngine.playBullseye();
    confetti({
      particleCount: 95,
      spread: 75,
      origin: { y: 0.6 },
      colors: ['#fde047', '#f59e0b', '#10b981', '#ffffff'],
    });
  };

  const handleThrow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (gameOver || isThinking || !isMyTurn) return;

    let clean = '';
    let result: GuessResult;

    if (activeGameType === 'number') {
      const parsed = Number(input.trim());
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
        setErrorMsg('Enter a whole number between 1 and 100.');
        return;
      }
      clean = String(parsed);
      if (activeGuesses.some((g) => g.word === clean)) {
        setErrorMsg(`Number ${clean} was already thrown!`);
        return;
      }
      setErrorMsg(null);
      setInput('');
      setIsThinking(true);
      soundEngine.playThrow();
      await new Promise((r) => setTimeout(r, 180));
      result = evaluateNumberGuess(parsed, activeNumberTarget);
      setIsThinking(false);
    } else if (activeGameType === 'riddle') {
      clean = input.trim().toLowerCase().replace(/[^a-z]/g, '');
      if (!clean || clean.length < 2) {
        setErrorMsg('Enter a word to solve the Emoji Riddle.');
        return;
      }
      if (activeGuesses.some((g) => g.word === clean)) {
        setErrorMsg(`"${clean}" was already guessed!`);
        return;
      }
      setErrorMsg(null);
      setInput('');
      setIsThinking(true);
      soundEngine.playThrow();
      await new Promise((r) => setTimeout(r, 180));
      result = evaluateRiddleGuess(clean, activeRiddle);
      setIsThinking(false);
    } else {
      clean = input.trim().toLowerCase().replace(/[^a-z-]/g, '');
      if (!clean || clean.length < 2) {
        setErrorMsg('Enter a valid English word (2+ letters).');
        return;
      }
      if (activeGuesses.some((g) => g.word === clean)) {
        setErrorMsg(`"${clean}" was already thrown!`);
        return;
      }
      setErrorMsg(null);
      setInput('');
      setIsThinking(true);
      soundEngine.playThrow();
      result = await evaluateGuess(clean, activePuzzle, apiKey);
      setIsThinking(false);
    }

    updateMissions((prev) => ({ ...prev, throwsToday: prev.throwsToday + 1 }));
    updateStats((prev) => ({ ...prev, totalThrows: prev.totalThrows + 1 }));

    if (isMultiplayer) {
      if (result.closeness >= 100) {
        updateMissions((prev) => ({ ...prev, winsToday: prev.winsToday + 1 }));
      }
      sendWs({ type: 'throw_dart', guess: result });
    } else {
      setGuesses((prev) => [...prev, result]);
      setLatestGuessWord(result.word);
      if (result.closeness >= 100) {
        triggerWinCelebration();
        grantRewards(100, 15);
        updateMissions((prev) => ({ ...prev, winsToday: prev.winsToday + 1 }));
        const usedDarts = guesses.length + 1;
        updateStats((prev) => ({
          ...prev,
          gamesPlayed: prev.gamesPlayed + 1,
          wins: prev.wins + 1,
          bestDarts: prev.bestDarts ? Math.min(prev.bestDarts, usedDarts) : usedDarts,
        }));
        if (wsRef.current?.readyState === 1) {
          wsRef.current.send(
            JSON.stringify({
              type: 'record_win',
              playerName: authUser ? authUser.displayName : playerName,
              darts: guesses.length + 1,
              avatar: equippedAvatar,
              banner: equippedBanner,
            })
          );
        }
        if (!solvedIds.includes(puzzle.id)) {
          const nextSolved = [...solvedIds, puzzle.id];
          setSolvedIds(nextSolved);
          localStorage.setItem('dartwords_solved', JSON.stringify(nextSolved));
        }
      } else {
        if (guesses.length + 1 >= MAX_DARTS) {
          updateStats((prev) => ({ ...prev, gamesPlayed: prev.gamesPlayed + 1 }));
        }
        soundEngine.playImpact(result.closeness);
      }
    }

    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const startOfflinePuzzle = (nextPuzzle: PuzzleDefinition) => {
    soundEngine.playClick();
    setPuzzle(nextPuzzle);
    setTargetNumber(Math.floor(1 + Math.random() * 100));
    setRiddle(EMOJI_RIDDLES[Math.floor(Math.random() * EMOJI_RIDDLES.length)]);
    setGuesses([]);
    setLatestGuessWord(null);
    setLastReward(null);
    setErrorMsg(null);
    setInput('');
    setCopiedShare(false);
    setScreen('offline');
    setTimeout(() => inputRef.current?.focus(), 80);
  };

  const handleGoHome = () => {
    soundEngine.playClick();
    if (isMultiplayer) {
      sendWs({ type: 'leave_room' });
      setRoom(null);
    }
    setScreen('home');
    setErrorMsg(null);
  };

  const handleShare = async () => {
    const emojis = activeGuesses
      .map((g) => {
        if (g.closeness >= 100) return '🎯';
        if (g.closeness >= 78) return '🟡';
        if (g.closeness >= 52) return '🟢';
        if (g.closeness >= 28) return '🔵';
        return '⚪';
      })
      .join('');
    const text = `Royal Dartwords #${String(activePuzzle.number).padStart(3, '0')} — ${
      won ? `${activeGuesses.length} darts` : `X/${MAX_DARTS}`
    }\n${emojis}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // ignore
    }
  };

  const sortedGuesses = [...activeGuesses].sort((a, b) => b.closeness - a.closeness);

  const dartyMessage = won
    ? isMultiplayer && winnerPlayer
      ? `ALL HAIL ${winnerPlayer.name.toUpperCase()}! Hit "${activePuzzle.word.toUpperCase()}" dead center to claim the crown!`
      : `Splendid! "${activePuzzle.word.toUpperCase()}" is a direct bullseye in ${guesses.length} ${
          guesses.length === 1 ? 'dart' : 'darts'
        }!`
    : lost
    ? `Out of darts! The secret royal word was "${activePuzzle.word.toUpperCase()}". Ready for another round?`
    : lastGuess
    ? lastGuess.dartyComment
    : isMultiplayer
    ? `Battle begun! ${currentTurnPlayer?.name} steps up to the oche first. First to Bullseye wins!`
    : activeGameType === 'number'
    ? `Number Arena! I'm thinking of a secret number between 1 and 100. Throw your first number!`
    : activeGameType === 'riddle'
    ? `Emoji Riddle Arena! Look at the emojis ${activeRiddle.emojis} and guess the secret word!`
    : `Welcome to the Royal Oche! Throw any broad word—like "nature", "music", or "tool"—to gauge the target's meaning.`;

  const activeModeLabel = apiKey || import.meta.env.VITE_GEMINI_API_KEY ? 'Gemini AI' : 'Offline Engine';

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Royal Header */}
      <header className="border-b border-amber-500/20 bg-slate-950/60 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2 sm:py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={handleGoHome}
              title="Back to Home"
              className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-xl bg-gradient-to-br from-amber-400 to-amber-700 flex items-center justify-center shadow-lg shadow-amber-500/20 hover:brightness-110 transition-all cursor-pointer"
            >
              <Crown className="w-4 h-4 sm:w-5 sm:h-5 text-slate-950" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-royal text-sm sm:text-xl font-extrabold tracking-wide text-gold-gradient whitespace-nowrap">
                  ROYAL DARTWORDS
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-mono-num uppercase px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-200">
                  <Sparkles className="w-2.5 h-2.5" />
                  {activeModeLabel}
                </span>
                {wsConnected && (
                  <span className="hidden md:inline-flex items-center gap-1.5 text-[10px] font-mono-num px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    {onlineCount} Online
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 font-mono-num">
                {screen === 'home'
                  ? 'Choose Your Arena'
                  : isMultiplayer
                  ? `Room #${room.id} · ${room.maxPlayers}-Player Duel`
                  : `Puzzle #${String(activePuzzle.number).padStart(3, '0')} · Solo Mode`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              onClick={() => {
                soundEngine.playClick();
                setShowMissions(true);
              }}
              title="Daily Streak & Quests"
              className="relative inline-flex items-center gap-1.5 px-2 py-1.5 rounded-xl bg-slate-900/80 border border-slate-700/70 hover:border-orange-400/60 text-xs text-slate-200 transition-colors cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              <span className="hidden lg:inline">Quests</span>
              {(!missionState.dailyClaimed ||
                (missionState.throwsToday >= 5 && !missionState.claimedMissions.includes('throw_5')) ||
                (missionState.winsToday >= 1 && !missionState.claimedMissions.includes('win_1'))) && (
                <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
              )}
            </button>

            <button
              onClick={() => {
                soundEngine.playClick();
                setFriendError(null);
                setFriendNotice(null);
                setShowFriends(true);
              }}
              title="Friends & Unique Badge"
              className="relative inline-flex items-center gap-1.5 px-2 py-1.5 rounded-xl bg-slate-900/80 border border-slate-700/70 hover:border-emerald-400/60 text-xs text-slate-200 transition-colors cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden md:inline">Friends</span>
              {incomingRequests.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-mono-num font-bold">
                  {incomingRequests.length}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                soundEngine.playClick();
                setShowShop(true);
              }}
              title="Royal Treasury Shop"
              className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/35 hover:border-amber-300 text-xs font-mono-num text-amber-200 transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
              <span className="inline-flex items-center gap-0.5 text-amber-300 font-bold">
                <Coins className="w-3 h-3" />
                {coins}
              </span>
              <span className="hidden sm:inline-flex items-center gap-0.5 text-cyan-300 font-bold">
                <Gem className="w-3 h-3" />
                {gems}
              </span>
            </button>

            {screen !== 'home' && (
              <button
                onClick={handleGoHome}
                className="inline-flex items-center gap-1.5 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-slate-900/80 border border-slate-700/70 hover:border-amber-400/50 text-xs text-slate-200 transition-colors cursor-pointer"
              >
                <Home className="w-4 h-4 text-amber-400" />
                <span className="hidden md:inline">Home</span>
              </button>
            )}

            {screen === 'offline' && (
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setShowArchive(true);
                }}
                title="Puzzle Archive"
                className="inline-flex items-center gap-1.5 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-slate-900/80 border border-slate-700/70 hover:border-amber-400/50 text-xs text-slate-200 transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-amber-400" />
                <span className="hidden md:inline">Archive</span>
              </button>
            )}

            <button
              onClick={() => setMuted((m) => !m)}
              title={muted ? 'Unmute Sound' : 'Mute Sound'}
              className="p-1.5 sm:p-2 rounded-xl bg-slate-900/80 border border-slate-700/70 hover:border-amber-400/50 text-slate-200 transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
            </button>

            <button
              onClick={() => {
                soundEngine.playClick();
                setShowStats(true);
              }}
              title="Royal Stats"
              className="p-1.5 sm:p-2 rounded-xl bg-slate-900/80 border border-slate-700/70 hover:border-amber-400/50 text-slate-200 transition-colors cursor-pointer"
            >
              <BarChart3 className="w-4 h-4 text-amber-400" />
            </button>

            <button
              onClick={() => {
                soundEngine.playClick();
                setShowHowTo(true);
              }}
              title="How to Play"
              className="p-1.5 sm:p-2 rounded-xl bg-slate-900/80 border border-slate-700/70 hover:border-amber-400/50 text-slate-200 transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-amber-400" />
            </button>

            <button
              onClick={() => {
                soundEngine.playClick();
                setShowSettings(true);
              }}
              title="Gemini API Settings"
              className="p-1.5 sm:p-2 rounded-xl bg-slate-900/80 border border-slate-700/70 hover:border-amber-400/50 text-slate-200 transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4 text-amber-400" />
            </button>
          </div>
        </div>
      </header>

      {/* Screen Switcher */}
      {screen === 'home' && (
        <HomeScreen
          gameType={gameType}
          onChangeGameType={(t) => {
            soundEngine.playClick();
            setGameType(t);
          }}
          playerName={authUser ? authUser.displayName : playerName}
          authUser={authUser}
          equippedAvatar={equippedAvatar}
          equippedBanner={equippedBanner}
          onChangePlayerName={handleNameChange}
          onOpenAuth={() => {
            setAuthError(null);
            setShowAuth(true);
          }}
          onOpenShop={() => setShowShop(true)}
          onLogout={() => {
            setAuthUser(null);
            setFriends([]);
            setIncomingRequests([]);
            localStorage.removeItem('dartwords_user');
            if (wsRef.current?.readyState === 1) {
              wsRef.current.send(JSON.stringify({ type: 'logout' }));
            }
          }}
          wsConnected={wsConnected}
          onlineCount={onlineCount}
          publicRooms={publicRooms}
          leaderboard={leaderboard}
          onPlayOffline={() => {
            if (gameType === 'draw') {
              sendWs({
                type: 'quick_match',
                maxPlayers: 2,
                gameType: 'draw',
                playerName: authUser ? authUser.displayName : playerName,
                avatar: equippedAvatar,
                banner: equippedBanner,
              });
              return;
            }
            startOfflinePuzzle(getDailyPuzzle());
          }}
          onQuickMatch={(maxPlayers) =>
            sendWs({
              type: 'quick_match',
              maxPlayers,
              gameType,
              playerName: authUser ? authUser.displayName : playerName,
              avatar: equippedAvatar,
              banner: equippedBanner,
            })
          }
          onCreateRoom={(opts) =>
            sendWs({
              type: 'create_room',
              ...opts,
              gameType,
              playerName: authUser ? authUser.displayName : playerName,
              avatar: equippedAvatar,
              banner: equippedBanner,
            })
          }
          onJoinRoom={(roomId) =>
            sendWs({
              type: 'join_room',
              roomId,
              playerName: authUser ? authUser.displayName : playerName,
              avatar: equippedAvatar,
              banner: equippedBanner,
            })
          }
          onRefreshRooms={() => sendWs({ type: 'list_public_rooms' })}
          errorMsg={homeError}
        />
      )}

      {screen === 'multiplayer' && room && room.status === 'waiting' && (
        <LobbyScreen
          room={room}
          playerId={playerId}
          friends={friends}
          onInviteFriend={(friendUsername) => sendWs({ type: 'invite_friend', friendUsername })}
          onStartWithBots={() => sendWs({ type: 'start_with_bots' })}
          onLeave={handleGoHome}
        />
      )}

      {screen === 'multiplayer' && room && room.status !== 'waiting' && room.gameType === 'draw' && (
        <DrawingArena
          room={room}
          playerId={playerId}
          liveStrokes={liveStrokes}
          turnSecondsLeft={turnSecondsLeft}
          chatMessages={chatMessages}
          onChooseWord={(index) => sendWs({ type: 'draw_choose_word', index })}
          onSendStroke={(stroke) => {
            setLiveStrokes((prev) => [...prev, stroke]);
            sendWs({ type: 'draw_stroke', stroke });
          }}
          onUndo={() => sendWs({ type: 'draw_undo' })}
          onClear={() => {
            setLiveStrokes([]);
            sendWs({ type: 'draw_clear' });
          }}
          onSendGuess={(text) => sendWs({ type: 'draw_guess', text })}
          onPlayAgain={() => sendWs({ type: 'play_again' })}
        />
      )}

      {(screen === 'offline' ||
        (screen === 'multiplayer' && room && room.status !== 'waiting' && room.gameType !== 'draw')) && (
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Royal Dartboard & Turn Roster / Darts Remaining */}
          <section className="lg:col-span-5 flex flex-col items-center gap-4">
            <div className="royal-card rounded-3xl p-5 w-full flex flex-col items-center">
              <div className="w-full flex items-center justify-between mb-3">
                <span className="text-xs font-royal uppercase tracking-widest text-amber-300 font-bold flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5" />
                  {activeGameType === 'number'
                    ? 'Pipo’s Number Arena'
                    : activeGameType === 'riddle'
                    ? 'Emoji Riddle Arena'
                    : 'Semantic Board'}
                </span>
                {isMultiplayer ? (
                  <div className="flex items-center gap-2 font-mono-num text-xs text-amber-200">
                    <span>Turn {activeGuesses.length + 1}</span>
                    {room.status === 'playing' && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border ${
                          turnSecondsLeft <= 7
                            ? 'bg-rose-500/20 border-rose-400/50 text-rose-300 animate-pulse'
                            : 'bg-slate-900 border-amber-500/30 text-amber-300'
                        }`}
                      >
                        <Clock className="w-3 h-3" />
                        {turnSecondsLeft}s
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="font-mono-num text-xs text-slate-300">
                    <strong className="text-amber-300">{dartsLeft}</strong> / {MAX_DARTS} Darts Left
                  </span>
                )}
              </div>

              {activeGameType === 'number' ? (
                <NumberMascotStage
                  guesses={activeGuesses}
                  targetNumber={activeNumberTarget}
                  won={won}
                />
              ) : activeGameType === 'riddle' ? (
                <EmojiRiddleStage
                  riddle={activeRiddle}
                  guessesCount={activeGuesses.length}
                  won={won}
                />
              ) : (
                <Dartboard guesses={activeGuesses} latestGuessWord={latestGuessWord} won={won} />
              )}

              {/* Multiplayer Turn Roster OR Solo 10 Dart Pips */}
              {isMultiplayer ? (
                <div className="mt-4 w-full grid grid-cols-2 gap-2">
                  {room.players.map((p, idx) => {
                    const isTurn = room.status === 'playing' && idx === room.currentTurnIndex;
                    const isWin = room.winnerId === p.id;
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between rounded-xl px-3 py-2 border transition-all ${
                          isWin
                            ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.3)]'
                            : isTurn
                            ? `${getBannerClass(p.banner)} border-amber-400/70 scale-[1.02]`
                            : `${getBannerClass(p.banner)} opacity-80`
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-sm shrink-0">{getAvatarEmoji(p.avatar)}</span>
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: p.color }}
                          />
                          <span className="text-xs font-semibold text-slate-100 truncate">
                            {p.name}
                          </span>
                        </div>
                        {isWin ? (
                          <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        ) : isTurn ? (
                          <span className="text-[10px] font-mono-num uppercase text-amber-300 font-bold">
                            Turn
                          </span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-4 flex items-center gap-1.5">
                  {Array.from({ length: MAX_DARTS }).map((_, i) => {
                    const used = i < guesses.length;
                    return (
                      <div
                        key={i}
                        className={`h-2.5 rounded-full transition-all duration-300 ${
                          used
                            ? 'w-2.5 bg-slate-700/80 scale-90'
                            : 'w-5 bg-gradient-to-r from-amber-400 to-yellow-300 shadow-[0_0_8px_rgba(251,191,36,0.5)]'
                        }`}
                      />
                    );
                  })}
                </div>
              )}
            </div>

            {/* Game Over Result Banner */}
            {gameOver && (
              <div className="royal-card w-full rounded-2xl p-4 border border-amber-400/40 animate-slide-up flex flex-col sm:flex-row items-center justify-between gap-3">
                <div>
                  <div className="font-royal text-sm font-bold text-amber-200">
                    {isMultiplayer && winnerPlayer
                      ? `${winnerPlayer.name} Wins!`
                      : won
                      ? 'Royal Victory!'
                      : 'Round Complete'}
                  </div>
                  <div className="text-xs text-slate-300">
                    Secret word:{' '}
                    <strong className="text-amber-300 uppercase">{activePuzzle.word}</strong>
                  </div>
                  {won && lastReward && (
                    <div className="mt-1.5 inline-flex items-center gap-2 text-[11px] font-mono-num font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200">
                      <span>+{lastReward.coins} Coins</span>
                      <span>·</span>
                      <span className="text-cyan-300">+{lastReward.gems} Gems</span>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleShare}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-amber-500/30 text-xs font-semibold text-amber-200 hover:border-amber-400 transition-all cursor-pointer"
                  >
                    {copiedShare ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Share2 className="w-3.5 h-3.5" />
                    )}
                    {copiedShare ? 'Copied!' : 'Share'}
                  </button>
                  {(!isMultiplayer || room.hostId === playerId) && (
                    <button
                      onClick={() => {
                        if (isMultiplayer) {
                          sendWs({ type: 'play_again' });
                        } else {
                          const idx = PUZZLES.findIndex((p) => p.id === puzzle.id);
                          startOfflinePuzzle(PUZZLES[(idx + 1) % PUZZLES.length]);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-xs font-bold text-slate-950 hover:brightness-110 transition-all cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Next Puzzle
                    </button>
                  )}
                </div>
              </div>
            )}

            {isMultiplayer && (
              <MultiplayerChat
                messages={chatMessages}
                onSend={(text) => sendWs({ type: 'room_chat', text })}
              />
            )}
          </section>

          {/* Right Column: Sir Darty, Input, Clue Ladder, Guess History */}
          <section className="lg:col-span-7 flex flex-col gap-4">
            <DartyMascot
              message={dartyMessage}
              lastGuess={lastGuess}
              isThinking={isThinking}
              won={won}
              lost={lost}
            />

            {/* Throw Input Bar */}
            <form onSubmit={handleThrow} className="royal-card rounded-2xl p-3 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  disabled={gameOver || isThinking || !isMyTurn}
                  placeholder={
                    gameOver
                      ? 'Match finished!'
                      : !isMyTurn
                      ? `Waiting for ${currentTurnPlayer?.name}'s throw...`
                      : activeGameType === 'number'
                      ? 'Enter a number between 1 and 100...'
                      : activeGameType === 'riddle'
                      ? 'Decode the emojis into one word...'
                      : 'Your turn! Type any English word to throw...'
                  }
                  className="flex-1 bg-slate-950/75 border border-amber-500/25 rounded-xl px-4 py-3 text-base sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400 transition-colors disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={gameOver || isThinking || !isMyTurn || !input.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-400 px-5 py-3 text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-950 shadow-lg shadow-amber-500/25 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-40 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Throw</span>
                </button>
              </div>
              {errorMsg && <p className="text-xs text-rose-400 px-1">{errorMsg}</p>}
            </form>

            {/* Clue Ladder */}
            <ClueLadder
              guessesCount={activeGuesses.length}
              puzzle={activePuzzle}
              gameOver={gameOver}
            />

            {/* Ranked Throws List */}
            <div className="royal-card rounded-2xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-royal text-xs tracking-widest uppercase text-amber-300 font-bold">
                  Thrown Darts ({activeGuesses.length})
                </h3>
                <span className="text-[11px] text-slate-400">Sorted closest to bullseye</span>
              </div>

              {sortedGuesses.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500 italic">
                  No darts thrown yet. Aim for the bullseye!
                </div>
              ) : (
                <div className="space-y-2 max-h-[290px] overflow-y-auto pr-1">
                  {sortedGuesses.map((g) => {
                    const barColor =
                      g.closeness >= 100
                        ? 'from-yellow-300 to-amber-500'
                        : g.closeness >= 78
                        ? 'from-amber-400 to-orange-500'
                        : g.closeness >= 52
                        ? 'from-emerald-400 to-teal-500'
                        : g.closeness >= 28
                        ? 'from-blue-400 to-indigo-500'
                        : 'from-slate-500 to-slate-600';

                    return (
                      <div
                        key={g.word}
                        className={`animate-slide-up rounded-xl px-3.5 py-2.5 border transition-colors ${
                          g.word === latestGuessWord
                            ? 'bg-amber-500/10 border-amber-400/50'
                            : 'bg-slate-950/60 border-slate-800/80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3 mb-1.5">
                          <div className="flex items-center gap-2">
                            {g.playerColor && (
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: g.playerColor }}
                                title={g.playerName}
                              />
                            )}
                            <span className="text-sm font-semibold text-slate-100 capitalize">
                              {g.word}
                            </span>
                            {g.playerName && (
                              <span className="text-[10px] text-slate-400">
                                by {g.playerName}
                              </span>
                            )}
                            {g.closeness >= 100 && (
                              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-400 text-slate-950">
                                Bullseye
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 font-mono-num text-xs">
                            <span className="text-slate-400">#{g.rank}</span>
                            <span className="text-amber-300 font-bold">{g.closeness}%</span>
                          </div>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${barColor} transition-all duration-500`}
                            style={{ width: `${Math.max(4, g.closeness)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </main>
      )}

      {/* Live Room Invite Toast */}
      {roomInvite && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm w-[calc(100%-2rem)] royal-card rounded-2xl p-4 border border-emerald-400/60 shadow-2xl animate-slide-up">
          <button
            onClick={() => setRoomInvite(null)}
            className="absolute top-3 right-3 text-slate-400 hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-3 mb-3 pr-5">
            <span className="text-2xl">{getAvatarEmoji(roomInvite.fromAvatar)}</span>
            <div>
              <div className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                Royal Room Invite
              </div>
              <p className="text-xs text-slate-200">
                <strong>{roomInvite.fromDisplayName}</strong> invited you to{' '}
                <strong>{roomInvite.roomName}</strong> ({roomInvite.maxPlayers}P)
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                sendWs({
                  type: 'join_room',
                  roomId: roomInvite.roomId,
                  playerName: authUser ? authUser.displayName : playerName,
                  avatar: equippedAvatar,
                  banner: equippedBanner,
                });
                setRoomInvite(null);
              }}
              className="flex-1 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 py-2 text-xs font-bold text-slate-950 hover:brightness-110 cursor-pointer"
            >
              Join #{roomInvite.roomId}
            </button>
            <button
              onClick={() => setRoomInvite(null)}
              className="px-3 rounded-xl bg-slate-800 text-xs text-slate-300 hover:bg-slate-700 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <StatsModal
        open={showStats}
        onClose={() => setShowStats(false)}
        stats={stats}
        streak={missionState.streak}
        playerName={playerName}
        authUser={authUser}
        equippedAvatar={equippedAvatar}
        equippedBanner={equippedBanner}
      />
      <MissionsModal
        open={showMissions}
        onClose={() => setShowMissions(false)}
        state={missionState}
        onClaimDailyStreak={() => {
          if (missionState.dailyClaimed) return;
          const bonus = 50 + Math.min(missionState.streak - 1, 6) * 25;
          grantRewards(bonus, 5);
          soundEngine.playBullseye();
          updateMissions((prev) => ({ ...prev, dailyClaimed: true }));
        }}
        onClaimMission={(missionId, c, g) => {
          if (missionState.claimedMissions.includes(missionId)) return;
          grantRewards(c, g);
          soundEngine.playBullseye();
          updateMissions((prev) => ({
            ...prev,
            claimedMissions: [...prev.claimedMissions, missionId],
          }));
        }}
      />
      <FriendsModal
        open={showFriends}
        onClose={() => setShowFriends(false)}
        authUser={authUser}
        friends={friends}
        incomingRequests={incomingRequests}
        onSendRequest={(query) => {
          setFriendError(null);
          setFriendNotice(null);
          sendWs({ type: 'send_friend_request', query });
        }}
        onRespondRequest={(fromUsername, action) =>
          sendWs({ type: 'respond_friend_request', fromUsername, action })
        }
        onRemoveFriend={(friendUsername) =>
          sendWs({ type: 'remove_friend', friendUsername })
        }
        onOpenAuth={() => {
          setAuthError(null);
          setShowAuth(true);
        }}
        errorMsg={friendError}
        noticeMsg={friendNotice}
      />
      <ShopModal
        open={showShop}
        onClose={() => setShowShop(false)}
        coins={coins}
        gems={gems}
        ownedAvatars={ownedAvatars}
        ownedBanners={ownedBanners}
        equippedAvatar={equippedAvatar}
        equippedBanner={equippedBanner}
        onBuyAndEquip={handleBuyAndEquip}
        onEquip={handleEquipItem}
      />
      <AuthModal
        open={showAuth}
        onClose={() => setShowAuth(false)}
        onSignUp={(data) => {
          setAuthError(null);
          sendWs({ type: 'signup', ...data });
        }}
        onLogin={(data) => {
          setAuthError(null);
          sendWs({ type: 'login', ...data });
        }}
        errorMsg={authError}
        wsConnected={wsConnected}
      />
      <SettingsModal
        open={showSettings}
        onClose={() => setShowSettings(false)}
        apiKey={apiKey}
        onSaveApiKey={handleSaveApiKey}
      />
      <HowToPlayModal open={showHowTo} onClose={() => setShowHowTo(false)} />
      <ArchiveModal
        open={showArchive}
        onClose={() => setShowArchive(false)}
        currentPuzzleId={puzzle.id}
        solvedIds={solvedIds}
        onSelectPuzzle={startOfflinePuzzle}
      />
    </div>
  );
}

export default App;
