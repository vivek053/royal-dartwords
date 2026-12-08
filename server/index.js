import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const LEADERBOARD_FILE = path.join(__dirname, 'leaderboard.json');
const USERS_FILE = path.join(__dirname, 'users.json');
const PORT = process.env.PORT ? Number(process.env.PORT) : 5174;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
};

const server = http.createServer((req, res) => {
  if (!fs.existsSync(DIST_DIR)) {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Royal Dartwords WebSocket Server is running. Run "npm run build" to serve the web app here.');
    return;
  }

  const reqPath = (req.url || '/').split('?')[0];
  let filePath = path.join(DIST_DIR, reqPath === '/' ? 'index.html' : reqPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

const wss = new WebSocketServer({ server });

const PLAYER_COLORS = ['#fbbf24', '#34d399', '#60a5fa', '#f472b6'];
const BOT_NAMES = ['Lord Aurelius (Bot)', 'Lady Seraphina (Bot)', 'Sir Cedric (Bot)', 'Duchess Lyra (Bot)'];

const TURN_DURATION_MS = 25000;
const DRAW_CHOOSE_MS = 20000;
const DRAW_ROUND_MS = 60000;
const DRAW_WORDS = [
  { word: 'apple', category: 'Food' },
  { word: 'pizza', category: 'Food' },
  { word: 'cake', category: 'Food' },
  { word: 'crown', category: 'Royal' },
  { word: 'castle', category: 'Royal' },
  { word: 'sword', category: 'Royal' },
  { word: 'rocket', category: 'Space' },
  { word: 'star', category: 'Space' },
  { word: 'moon', category: 'Space' },
  { word: 'cat', category: 'Animals' },
  { word: 'fish', category: 'Animals' },
  { word: 'butterfly', category: 'Animals' },
  { word: 'sun', category: 'Nature' },
  { word: 'tree', category: 'Nature' },
  { word: 'rainbow', category: 'Nature' },
  { word: 'house', category: 'Objects' },
  { word: 'umbrella', category: 'Objects' },
  { word: 'glasses', category: 'Objects' },
  { word: 'guitar', category: 'Music' },
  { word: 'car', category: 'Vehicles' },
  { word: 'bicycle', category: 'Vehicles' },
];
const PUZZLE_IDS = Array.from({ length: 25 }, (_, i) => `royal-${String(i + 1).padStart(3, '0')}`);
const RIDDLE_IDS = Array.from({ length: 15 }, (_, i) => `er-${String(i + 1).padStart(2, '0')}`);

const rooms = new Map();

function loadLeaderboard() {
  try {
    if (fs.existsSync(LEADERBOARD_FILE)) {
      return JSON.parse(fs.readFileSync(LEADERBOARD_FILE, 'utf8'));
    }
  } catch {
    // ignore corrupt file
  }
  return {};
}

const leaderboard = loadLeaderboard();

function loadUsers() {
  try {
    if (fs.existsSync(USERS_FILE)) {
      return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
    }
  } catch {
    // ignore corrupt file
  }
  return {};
}

const users = loadUsers();
const onlineUsers = new Map(); // username -> Set<ws>

function generateBadgeId() {
  const existingBadges = new Set(Object.values(users).map((u) => u.badgeId).filter(Boolean));
  for (let i = 0; i < 100; i++) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const badge = `RD-${num}`;
    if (!existingBadges.has(badge)) return badge;
  }
  return `RD-${Date.now().toString().slice(-4)}`;
}

// Ensure every existing user has a unique badgeId & friend arrays
let usersDirty = false;
for (const u of Object.values(users)) {
  if (!u.badgeId) {
    u.badgeId = generateBadgeId();
    usersDirty = true;
  }
  if (!Array.isArray(u.friends)) {
    u.friends = [];
    usersDirty = true;
  }
  if (!Array.isArray(u.incomingRequests)) {
    u.incomingRequests = [];
    usersDirty = true;
  }
  if (!Array.isArray(u.outgoingRequests)) {
    u.outgoingRequests = [];
    usersDirty = true;
  }
}
if (usersDirty) saveUsers();

function saveUsers() {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
  } catch {
    // ignore write errors
  }
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const check = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(check, 'hex'));
}

function saveLeaderboard() {
  try {
    fs.writeFileSync(LEADERBOARD_FILE, JSON.stringify(leaderboard, null, 2));
  } catch {
    // ignore write errors
  }
}

function getSortedLeaderboard() {
  return Object.values(leaderboard)
    .sort((a, b) => b.wins - a.wins || a.bestDarts - b.bestDarts)
    .slice(0, 20);
}

function recordPlayerWin(playerName, dartsCount, avatar = 'crown', banner = 'obsidian') {
  const cleanName = (playerName || 'Royal Player').trim().slice(0, 18);
  if (!cleanName || cleanName.includes('(Bot)')) return;
  const key = cleanName.toLowerCase();
  const existing = leaderboard[key];
  if (existing) {
    existing.name = cleanName;
    existing.wins += 1;
    existing.bestDarts = Math.min(existing.bestDarts, dartsCount || 10);
    existing.lastWinAt = Date.now();
    existing.avatar = avatar;
    existing.banner = banner;
  } else {
    leaderboard[key] = {
      name: cleanName,
      wins: 1,
      bestDarts: dartsCount || 10,
      lastWinAt: Date.now(),
      avatar,
      banner,
    };
  }
  saveLeaderboard();
  broadcastLeaderboard();
}

function broadcastLeaderboard() {
  const msg = JSON.stringify({ type: 'leaderboard', entries: getSortedLeaderboard() });
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(msg);
    }
  }
}

function broadcastOnlineCount() {
  let count = 0;
  for (const client of wss.clients) {
    if (client.readyState === 1) count++;
  }
  const msg = JSON.stringify({ type: 'online_count', count });
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(msg);
    }
  }
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function serializeRoom(room, viewerPlayerId = null) {
  const drawer = room.players[room.currentTurnIndex];
  const isDrawer = viewerPlayerId && drawer && drawer.id === viewerPlayerId;
  const revealWord = room.status === 'finished' || room.drawPhase === 'round_end' || isDrawer;

  return {
    id: room.id,
    name: room.name,
    isPublic: room.isPublic,
    maxPlayers: room.maxPlayers,
    hostId: room.hostId,
    status: room.status,
    gameType: room.gameType || 'word',
    targetNumber: room.gameType === 'number' ? room.targetNumber : null,
    riddleId: room.gameType === 'riddle' ? room.riddleId : null,
    puzzleId: room.puzzleId,
    customWord: room.customWord || null,
    customCategory: room.customCategory || null,
    turnDeadline: room.turnDeadline || null,
    currentTurnIndex: room.currentTurnIndex,
    winnerId: room.winnerId,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      isBot: p.isBot,
      avatar: p.avatar || 'crown',
      banner: p.banner || 'obsidian',
    })),
    guesses: room.guesses,
    drawPhase: room.drawPhase || null,
    drawChoices: isDrawer && room.drawPhase === 'choosing' ? room.drawChoices || [] : [],
    drawCategory: room.drawCategory || null,
    drawMasked: room.drawSecret ? room.drawSecret.replace(/[a-z]/gi, '_ ').trim() : null,
    drawWord: revealWord ? room.drawSecret || null : null,
    drawStrokes: room.drawStrokes || [],
    scores: room.scores || {},
    guessedPlayerIds: room.guessedPlayerIds || [],
  };
}

function initDrawTurn(room) {
  room.drawPhase = 'choosing';
  room.drawChoices = [...DRAW_WORDS].sort(() => Math.random() - 0.5).slice(0, 3);
  room.drawSecret = null;
  room.drawCategory = null;
  room.drawStrokes = [];
  room.guessedPlayerIds = [];
  room.turnDeadline = Date.now() + DRAW_CHOOSE_MS;
  if (!room.scores) room.scores = {};
  for (const p of room.players) {
    if (room.scores[p.id] === undefined) room.scores[p.id] = 0;
  }
}

function finishDrawTurn(room) {
  room.drawPhase = 'round_end';
  room.turnDeadline = null;
  broadcastRoom(room);

  setTimeout(() => {
    if (!rooms.has(room.id) || room.status === 'finished') return;
    if (room.currentTurnIndex + 1 < room.players.length) {
      room.currentTurnIndex += 1;
      initDrawTurn(room);
      broadcastRoom(room);
    } else {
      let bestPlayer = room.players[0];
      let bestScore = -1;
      for (const p of room.players) {
        const sc = room.scores?.[p.id] || 0;
        if (sc > bestScore) {
          bestScore = sc;
          bestPlayer = p;
        }
      }
      room.status = 'finished';
      room.winnerId = bestPlayer?.id || null;
      if (bestPlayer) {
        recordPlayerWin(bestPlayer.name, 1, bestPlayer.avatar, bestPlayer.banner);
      }
      broadcastRoom(room);
    }
  }, 3200);
}

function broadcastRoom(room) {
  for (const p of room.players) {
    if (!p.isBot && p.ws && p.ws.readyState === 1) {
      p.ws.send(JSON.stringify({ type: 'room_state', room: serializeRoom(room, p.id) }));
    }
  }
}

function broadcastPublicRooms() {
  const list = [];
  for (const room of rooms.values()) {
    if (room.isPublic && room.status === 'waiting' && room.players.length < room.maxPlayers) {
      list.push({
        id: room.id,
        name: room.name,
        maxPlayers: room.maxPlayers,
        playerCount: room.players.length,
        hostName: room.players[0]?.name || 'Host',
      });
    }
  }
  const msg = JSON.stringify({ type: 'public_rooms', rooms: list });
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(msg);
    }
  }
}

function getFriendsStateFor(username) {
  const u = users[username];
  if (!u) return { friends: [], incomingRequests: [], outgoingRequests: [] };
  const friends = (u.friends || [])
    .map((fName) => {
      const f = users[fName];
      if (!f) return null;
      const isOnline = (onlineUsers.get(f.username)?.size || 0) > 0;
      const lb = leaderboard[f.username.toLowerCase()] || leaderboard[f.displayName.toLowerCase()];
      return {
        username: f.username,
        displayName: f.displayName,
        badgeId: f.badgeId,
        avatar: lb?.avatar || 'crown',
        online: isOnline,
      };
    })
    .filter(Boolean);

  return {
    friends,
    incomingRequests: u.incomingRequests || [],
    outgoingRequests: u.outgoingRequests || [],
  };
}

function pushFriendsState(username) {
  const sockets = onlineUsers.get(username);
  if (!sockets || sockets.size === 0) return;
  const payload = JSON.stringify({ type: 'friends_state', ...getFriendsStateFor(username) });
  for (const sock of sockets) {
    if (sock.readyState === 1) sock.send(payload);
  }
}

function notifyFriendsOnlineStatus(username) {
  const u = users[username];
  if (!u) return;
  for (const friendUsername of u.friends || []) {
    pushFriendsState(friendUsername);
  }
}

wss.on('connection', (ws) => {
  let currentRoomId = null;
  let currentPlayerId = null;
  let authUsername = null;
  broadcastOnlineCount();

  function attachUserSession(username) {
    if (authUsername && onlineUsers.has(authUsername)) {
      onlineUsers.get(authUsername).delete(ws);
    }
    authUsername = username;
    if (username) {
      if (!onlineUsers.has(username)) onlineUsers.set(username, new Set());
      onlineUsers.get(username).add(ws);
      pushFriendsState(username);
      notifyFriendsOnlineStatus(username);
    }
  }

  ws.on('message', (raw) => {
    let data;
    try {
      data = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (data.type === 'signup') {
      const username = (data.username || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
      const displayName = (data.displayName || '').trim().slice(0, 18);
      const password = data.password || '';

      if (username.length < 3) {
        ws.send(JSON.stringify({ type: 'auth_error', message: 'Username must be at least 3 characters (letters, numbers, _).' }));
        return;
      }
      if (displayName.length < 2) {
        ws.send(JSON.stringify({ type: 'auth_error', message: 'Please enter your Name (at least 2 characters).' }));
        return;
      }
      if (password.length < 4) {
        ws.send(JSON.stringify({ type: 'auth_error', message: 'Password must be at least 4 characters.' }));
        return;
      }
      if (users[username]) {
        ws.send(JSON.stringify({ type: 'auth_error', message: `Username "@${username}" is already taken. Try signing in!` }));
        return;
      }

      const badgeId = generateBadgeId();
      users[username] = {
        username,
        displayName,
        badgeId,
        passwordHash: hashPassword(password),
        friends: [],
        incomingRequests: [],
        outgoingRequests: [],
        createdAt: Date.now(),
      };
      saveUsers();
      ws.send(JSON.stringify({
        type: 'auth_success',
        user: { username, displayName, badgeId },
      }));
      attachUserSession(username);
      return;
    }

    if (data.type === 'login') {
      const username = (data.username || '').trim().toLowerCase();
      const password = data.password || '';
      const record = users[username];
      if (!record || !verifyPassword(password, record.passwordHash)) {
        ws.send(JSON.stringify({ type: 'auth_error', message: 'Invalid username or password.' }));
        return;
      }
      if (!record.badgeId) {
        record.badgeId = generateBadgeId();
        saveUsers();
      }
      ws.send(JSON.stringify({
        type: 'auth_success',
        user: { username: record.username, displayName: record.displayName, badgeId: record.badgeId },
      }));
      attachUserSession(record.username);
      return;
    }

    if (data.type === 'auth_sync') {
      const username = (data.username || '').trim().toLowerCase();
      const record = users[username];
      if (record) {
        ws.send(JSON.stringify({
          type: 'auth_success',
          user: { username: record.username, displayName: record.displayName, badgeId: record.badgeId },
        }));
        attachUserSession(record.username);
      }
      return;
    }

    if (data.type === 'logout') {
      if (authUsername && onlineUsers.has(authUsername)) {
        onlineUsers.get(authUsername).delete(ws);
        notifyFriendsOnlineStatus(authUsername);
      }
      authUsername = null;
      return;
    }

    if (data.type === 'send_friend_request') {
      if (!authUsername || !users[authUsername]) {
        ws.send(JSON.stringify({ type: 'friend_error', message: 'Please sign in first to add friends.' }));
        return;
      }
      const query = (data.query || '').trim().toUpperCase().replace(/^@/, '');
      if (!query) {
        ws.send(JSON.stringify({ type: 'friend_error', message: 'Enter a Badge Number (e.g. RD-4829) or username.' }));
        return;
      }
      const normalizedNum = /^\d{4}$/.test(query) ? `RD-${query}` : query;
      const target = Object.values(users).find(
        (u) => u.badgeId.toUpperCase() === normalizedNum || u.username.toUpperCase() === query
      );

      if (!target) {
        ws.send(JSON.stringify({ type: 'friend_error', message: `No player found with Badge or Username "${data.query}".` }));
        return;
      }
      if (target.username === authUsername) {
        ws.send(JSON.stringify({ type: 'friend_error', message: 'You cannot add yourself as a friend!' }));
        return;
      }
      const me = users[authUsername];
      if (me.friends.includes(target.username)) {
        ws.send(JSON.stringify({ type: 'friend_error', message: `${target.displayName} is already in your Friends List!` }));
        return;
      }
      if (target.incomingRequests.some((r) => r.fromUsername === authUsername)) {
        ws.send(JSON.stringify({ type: 'friend_error', message: `Friend request already sent to ${target.displayName}.` }));
        return;
      }

      const lb = leaderboard[me.username.toLowerCase()] || leaderboard[me.displayName.toLowerCase()];
      target.incomingRequests.push({
        fromUsername: me.username,
        fromDisplayName: me.displayName,
        fromBadgeId: me.badgeId,
        fromAvatar: lb?.avatar || 'crown',
        sentAt: Date.now(),
      });
      if (!me.outgoingRequests.includes(target.username)) {
        me.outgoingRequests.push(target.username);
      }
      saveUsers();
      pushFriendsState(me.username);
      pushFriendsState(target.username);
      ws.send(JSON.stringify({
        type: 'friend_notice',
        message: `Friend request sent to ${target.displayName} (#${target.badgeId})!`,
      }));
      return;
    }

    if (data.type === 'respond_friend_request') {
      if (!authUsername || !users[authUsername]) return;
      const me = users[authUsername];
      const fromUsername = (data.fromUsername || '').toLowerCase();
      const sender = users[fromUsername];

      me.incomingRequests = (me.incomingRequests || []).filter(
        (r) => r.fromUsername !== fromUsername
      );
      if (sender) {
        sender.outgoingRequests = (sender.outgoingRequests || []).filter(
          (u) => u !== authUsername
        );
        if (data.action === 'accept') {
          if (!me.friends.includes(sender.username)) me.friends.push(sender.username);
          if (!sender.friends.includes(me.username)) sender.friends.push(me.username);
        }
        pushFriendsState(sender.username);
      }
      saveUsers();
      pushFriendsState(me.username);
      return;
    }

    if (data.type === 'remove_friend') {
      if (!authUsername || !users[authUsername]) return;
      const me = users[authUsername];
      const friendUsername = (data.friendUsername || '').toLowerCase();
      me.friends = (me.friends || []).filter((u) => u !== friendUsername);
      if (users[friendUsername]) {
        users[friendUsername].friends = (users[friendUsername].friends || []).filter(
          (u) => u !== authUsername
        );
        pushFriendsState(friendUsername);
      }
      saveUsers();
      pushFriendsState(me.username);
      return;
    }

    if (data.type === 'list_public_rooms') {
      const list = [];
      for (const room of rooms.values()) {
        if (room.isPublic && room.status === 'waiting' && room.players.length < room.maxPlayers) {
          list.push({
            id: room.id,
            name: room.name,
            maxPlayers: room.maxPlayers,
            playerCount: room.players.length,
            hostName: room.players[0]?.name || 'Host',
          });
        }
      }
      ws.send(JSON.stringify({ type: 'public_rooms', rooms: list }));
      ws.send(JSON.stringify({ type: 'leaderboard', entries: getSortedLeaderboard() }));
      broadcastOnlineCount();
      return;
    }

    if (data.type === 'record_win') {
      recordPlayerWin(data.playerName, data.darts, data.avatar, data.banner);
      return;
    }

    if (data.type === 'update_cosmetics') {
      const key = (data.playerName || '').trim().toLowerCase();
      if (key && leaderboard[key]) {
        if (data.avatar) leaderboard[key].avatar = data.avatar;
        if (data.banner) leaderboard[key].banner = data.banner;
        saveLeaderboard();
        broadcastLeaderboard();
      }
      return;
    }

    if (data.type === 'room_chat') {
      if (!currentRoomId || !currentPlayerId) return;
      const room = rooms.get(currentRoomId);
      if (!room) return;
      const sender = room.players.find((p) => p.id === currentPlayerId);
      if (!sender) return;
      const text = (data.text || '').trim().slice(0, 100);
      if (!text) return;
      const chatPayload = JSON.stringify({
        type: 'room_chat',
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        senderName: sender.name,
        senderAvatar: sender.avatar || 'crown',
        senderColor: sender.color,
        text,
        ts: Date.now(),
      });
      for (const p of room.players) {
        if (!p.isBot && p.ws && p.ws.readyState === 1) {
          p.ws.send(chatPayload);
        }
      }
      return;
    }

    if (data.type === 'invite_friend') {
      if (!currentRoomId || !authUsername || !users[authUsername]) return;
      const room = rooms.get(currentRoomId);
      const friendUsername = (data.friendUsername || '').toLowerCase();
      if (!room || !users[friendUsername]) return;
      const targetSockets = onlineUsers.get(friendUsername);
      if (!targetSockets || targetSockets.size === 0) return;
      const me = users[authUsername];
      const lb = leaderboard[me.username.toLowerCase()] || leaderboard[me.displayName.toLowerCase()];
      const payload = JSON.stringify({
        type: 'room_invite',
        roomId: room.id,
        roomName: room.name,
        maxPlayers: room.maxPlayers,
        fromDisplayName: me.displayName,
        fromAvatar: lb?.avatar || 'crown',
      });
      for (const sock of targetSockets) {
        if (sock.readyState === 1) sock.send(payload);
      }
      return;
    }

    if (data.type === 'create_room' || data.type === 'quick_match') {
      const maxPlayers = data.maxPlayers === 4 ? 4 : 2;
      const playerName = (data.playerName || 'Royal Player').slice(0, 18);

      // Quick match: try to find an existing waiting public room with same maxPlayers
      const reqGameType =
        data.gameType === 'number'
          ? 'number'
          : data.gameType === 'riddle'
          ? 'riddle'
          : data.gameType === 'draw'
          ? 'draw'
          : 'word';
      if (data.type === 'quick_match') {
        for (const room of rooms.values()) {
          if (
            room.isPublic &&
            room.status === 'waiting' &&
            (room.gameType || 'word') === reqGameType &&
            room.maxPlayers === maxPlayers &&
            room.players.length < room.maxPlayers
          ) {
            const playerId = `p_${Math.random().toString(36).slice(2, 9)}`;
            const color = PLAYER_COLORS[room.players.length % PLAYER_COLORS.length];
            room.players.push({
              id: playerId,
              name: playerName,
              color,
              isBot: false,
              avatar: data.avatar || 'crown',
              banner: data.banner || 'obsidian',
              ws,
            });
            currentRoomId = room.id;
            currentPlayerId = playerId;

            if (room.players.length === room.maxPlayers) {
              room.status = 'playing';
              room.currentTurnIndex = 0;
              if (room.gameType === 'draw') {
                initDrawTurn(room);
              } else {
                room.turnDeadline = Date.now() + TURN_DURATION_MS;
              }
            }

            ws.send(JSON.stringify({ type: 'joined', playerId, room: serializeRoom(room, playerId) }));
            broadcastRoom(room);
            broadcastPublicRooms();
            return;
          }
        }
      }

      const id = generateRoomCode();
      const playerId = `p_${Math.random().toString(36).slice(2, 9)}`;
      const gameType = reqGameType;
      const customWord = (data.customWord || '').trim().toLowerCase().replace(/[^a-z-]/g, '');
      const room = {
        id,
        name:
          data.roomName?.trim() ||
          `${playerName}'s ${
            gameType === 'number'
              ? 'Number '
              : gameType === 'riddle'
              ? 'Riddle '
              : gameType === 'draw'
              ? 'Drawing '
              : ''
          }Arena`,
        isPublic: data.type === 'quick_match' ? true : Boolean(data.isPublic),
        maxPlayers,
        gameType,
        targetNumber: gameType === 'number' ? Math.floor(1 + Math.random() * 100) : null,
        riddleId: gameType === 'riddle' ? RIDDLE_IDS[Math.floor(Math.random() * RIDDLE_IDS.length)] : null,
        hostId: playerId,
        status: 'waiting',
        puzzleId: PUZZLE_IDS[Math.floor(Math.random() * PUZZLE_IDS.length)],
        customWord: customWord.length >= 2 ? customWord : null,
        customCategory: data.customCategory?.trim() || 'Custom Royal Duel',
        turnDeadline: null,
        currentTurnIndex: 0,
        winnerId: null,
        players: [{
          id: playerId,
          name: playerName,
          color: PLAYER_COLORS[0],
          isBot: false,
          avatar: data.avatar || 'crown',
          banner: data.banner || 'obsidian',
          ws,
        }],
        guesses: [],
      };
      rooms.set(id, room);
      currentRoomId = id;
      currentPlayerId = playerId;

      ws.send(JSON.stringify({ type: 'joined', playerId, room: serializeRoom(room, playerId) }));
      broadcastPublicRooms();
      return;
    }

    if (data.type === 'join_room') {
      const code = (data.roomId || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        ws.send(JSON.stringify({ type: 'error', message: `Room "${code}" not found.` }));
        return;
      }
      if (room.status !== 'waiting') {
        ws.send(JSON.stringify({ type: 'error', message: 'Game has already started in this room.' }));
        return;
      }
      if (room.players.length >= room.maxPlayers) {
        ws.send(JSON.stringify({ type: 'error', message: 'Room is already full.' }));
        return;
      }

      const playerName = (data.playerName || 'Challenger').slice(0, 18);
      const playerId = `p_${Math.random().toString(36).slice(2, 9)}`;
      const color = PLAYER_COLORS[room.players.length % PLAYER_COLORS.length];
      room.players.push({ id: playerId, name: playerName, color, isBot: false, ws });
      currentRoomId = room.id;
      currentPlayerId = playerId;

      if (room.players.length === room.maxPlayers) {
        room.status = 'playing';
        room.currentTurnIndex = 0;
        if (room.gameType === 'draw') {
          initDrawTurn(room);
        } else {
          room.turnDeadline = Date.now() + TURN_DURATION_MS;
        }
      }

      ws.send(JSON.stringify({ type: 'joined', playerId, room: serializeRoom(room, playerId) }));
      broadcastRoom(room);
      broadcastPublicRooms();
      return;
    }

    if (data.type === 'start_with_bots') {
      const room = rooms.get(currentRoomId);
      if (!room || room.hostId !== currentPlayerId) return;
      let botIdx = 0;
      while (room.players.length < room.maxPlayers) {
        const idx = room.players.length;
        room.players.push({
          id: `bot_${idx}_${Math.random().toString(36).slice(2, 6)}`,
          name: BOT_NAMES[botIdx % BOT_NAMES.length],
          color: PLAYER_COLORS[idx % PLAYER_COLORS.length],
          isBot: true,
          ws: null,
        });
        botIdx++;
      }
      room.status = 'playing';
      room.currentTurnIndex = 0;
      if (room.gameType === 'draw') {
        initDrawTurn(room);
      } else {
        room.turnDeadline = Date.now() + TURN_DURATION_MS;
      }
      broadcastRoom(room);
      broadcastPublicRooms();
      return;
    }

    if (data.type === 'draw_choose_word') {
      const room = rooms.get(currentRoomId);
      if (!room || room.gameType !== 'draw' || room.drawPhase !== 'choosing') return;
      const drawer = room.players[room.currentTurnIndex];
      const senderId = data.asBotId && room.hostId === currentPlayerId ? data.asBotId : currentPlayerId;
      if (!drawer || drawer.id !== senderId) return;

      const choice = (room.drawChoices || [])[Number(data.index) || 0] || room.drawChoices?.[0];
      if (!choice) return;
      room.drawSecret = choice.word;
      room.drawCategory = choice.category;
      room.drawPhase = 'drawing';
      room.turnDeadline = Date.now() + DRAW_ROUND_MS;
      broadcastRoom(room);
      return;
    }

    if (data.type === 'draw_stroke') {
      const room = rooms.get(currentRoomId);
      if (!room || room.gameType !== 'draw' || room.drawPhase !== 'drawing') return;
      const drawer = room.players[room.currentTurnIndex];
      const senderId = data.asBotId && room.hostId === currentPlayerId ? data.asBotId : currentPlayerId;
      if (!drawer || drawer.id !== senderId || !data.stroke) return;

      room.drawStrokes = room.drawStrokes || [];
      room.drawStrokes.push(data.stroke);
      const msg = JSON.stringify({ type: 'draw_stroke', stroke: data.stroke });
      for (const p of room.players) {
        if (!p.isBot && p.ws && p.ws.readyState === 1 && p.id !== currentPlayerId) {
          p.ws.send(msg);
        }
      }
      return;
    }

    if (data.type === 'draw_clear') {
      const room = rooms.get(currentRoomId);
      if (!room || room.gameType !== 'draw' || room.drawPhase !== 'drawing') return;
      const drawer = room.players[room.currentTurnIndex];
      if (!drawer || drawer.id !== currentPlayerId) return;
      room.drawStrokes = [];
      broadcastRoom(room);
      return;
    }

    if (data.type === 'draw_undo') {
      const room = rooms.get(currentRoomId);
      if (!room || room.gameType !== 'draw' || room.drawPhase !== 'drawing') return;
      const drawer = room.players[room.currentTurnIndex];
      if (!drawer || drawer.id !== currentPlayerId) return;
      if (room.drawStrokes && room.drawStrokes.length > 0) {
        room.drawStrokes.pop();
        broadcastRoom(room);
      }
      return;
    }

    if (data.type === 'draw_guess') {
      const room = rooms.get(currentRoomId);
      if (!room || room.gameType !== 'draw' || room.drawPhase !== 'drawing') return;
      const drawer = room.players[room.currentTurnIndex];
      const senderId = data.asBotId && room.hostId === currentPlayerId ? data.asBotId : currentPlayerId;
      const guesser = room.players.find((p) => p.id === senderId);
      if (!guesser || !drawer || guesser.id === drawer.id) return;

      const text = (data.text || '').trim().toLowerCase().replace(/[^a-z]/g, '');
      if (!text) return;

      if (text === room.drawSecret && !(room.guessedPlayerIds || []).includes(guesser.id)) {
        const order = (room.guessedPlayerIds || []).length;
        const ptsTable = [150, 110, 80, 60];
        const pts = ptsTable[Math.min(order, ptsTable.length - 1)];
        room.guessedPlayerIds = [...(room.guessedPlayerIds || []), guesser.id];
        room.scores[guesser.id] = (room.scores[guesser.id] || 0) + pts;
        room.scores[drawer.id] = (room.scores[drawer.id] || 0) + 50;

        const chatMsg = JSON.stringify({
          type: 'room_chat',
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          senderName: 'Sir Darty',
          senderAvatar: 'crown',
          senderColor: '#facc15',
          text: `🎉 ${guesser.name} guessed it! (+${pts} pts)`,
          ts: Date.now(),
        });
        for (const p of room.players) {
          if (!p.isBot && p.ws && p.ws.readyState === 1) p.ws.send(chatMsg);
        }

        const totalGuessers = room.players.length - 1;
        if (room.guessedPlayerIds.length >= totalGuessers) {
          finishDrawTurn(room);
        } else {
          broadcastRoom(room);
        }
      } else {
        const chatMsg = JSON.stringify({
          type: 'room_chat',
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          senderName: guesser.name,
          senderAvatar: guesser.avatar || 'crown',
          senderColor: guesser.color,
          text: data.text.trim().slice(0, 60),
          ts: Date.now(),
        });
        for (const p of room.players) {
          if (!p.isBot && p.ws && p.ws.readyState === 1) p.ws.send(chatMsg);
        }
      }
      return;
    }

    if (data.type === 'throw_dart') {
      const room = rooms.get(currentRoomId);
      if (!room || room.status !== 'playing') return;
      const activePlayer = room.players[room.currentTurnIndex];
      if (!activePlayer) return;

      // Allow human player to submit their own throw, or host to submit a bot's computed throw
      const senderId = data.asBotId && room.hostId === currentPlayerId ? data.asBotId : currentPlayerId;
      if (activePlayer.id !== senderId) return;

      const guess = {
        ...data.guess,
        playerId: activePlayer.id,
        playerName: activePlayer.name,
        playerColor: activePlayer.color,
      };
      room.guesses.push(guess);

      if (guess.closeness >= 100) {
        room.status = 'finished';
        room.winnerId = activePlayer.id;
        room.turnDeadline = null;
        recordPlayerWin(
          activePlayer.name,
          room.guesses.length,
          activePlayer.avatar,
          activePlayer.banner
        );
      } else {
        room.currentTurnIndex = (room.currentTurnIndex + 1) % room.players.length;
        room.turnDeadline = Date.now() + TURN_DURATION_MS;
      }
      broadcastRoom(room);
      return;
    }

    if (data.type === 'play_again') {
      const room = rooms.get(currentRoomId);
      if (!room || room.hostId !== currentPlayerId) return;
      room.guesses = [];
      room.winnerId = null;
      room.customWord = null;
      if (room.gameType === 'number') {
        room.targetNumber = Math.floor(1 + Math.random() * 100);
      }
      if (room.gameType === 'riddle') {
        room.riddleId = RIDDLE_IDS[Math.floor(Math.random() * RIDDLE_IDS.length)];
      }
      room.status = 'playing';
      room.currentTurnIndex = 0;
      if (room.gameType === 'draw') {
        room.scores = {};
        initDrawTurn(room);
      } else {
        room.turnDeadline = Date.now() + TURN_DURATION_MS;
      }
      const nextPuzzles = PUZZLE_IDS.filter((id) => id !== room.puzzleId);
      room.puzzleId = nextPuzzles[Math.floor(Math.random() * nextPuzzles.length)];
      broadcastRoom(room);
      return;
    }

    if (data.type === 'leave_room') {
      cleanupPlayer();
    }
  });

  function cleanupPlayer() {
    if (!currentRoomId || !currentPlayerId) return;
    const room = rooms.get(currentRoomId);
    if (room) {
      room.players = room.players.filter((p) => p.id !== currentPlayerId);
      const hasHumans = room.players.some((p) => !p.isBot);
      if (!hasHumans) {
        rooms.delete(currentRoomId);
      } else {
        if (room.hostId === currentPlayerId) {
          const nextHuman = room.players.find((p) => !p.isBot);
          if (nextHuman) room.hostId = nextHuman.id;
        }
        if (room.currentTurnIndex >= room.players.length) {
          room.currentTurnIndex = 0;
        }
        broadcastRoom(room);
      }
      broadcastPublicRooms();
    }
    currentRoomId = null;
    currentPlayerId = null;
  }

  ws.on('close', () => {
    cleanupPlayer();
    if (authUsername && onlineUsers.has(authUsername)) {
      onlineUsers.get(authUsername).delete(ws);
      notifyFriendsOnlineStatus(authUsername);
    }
    broadcastOnlineCount();
  });
});

// Auto-advance turn when timer expires
setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    if (room.status === 'playing' && room.turnDeadline && now >= room.turnDeadline) {
      if (room.gameType === 'draw') {
        if (room.drawPhase === 'choosing') {
          const choice = room.drawChoices?.[0];
          if (choice) {
            room.drawSecret = choice.word;
            room.drawCategory = choice.category;
            room.drawPhase = 'drawing';
            room.turnDeadline = now + DRAW_ROUND_MS;
            broadcastRoom(room);
          }
        } else if (room.drawPhase === 'drawing') {
          finishDrawTurn(room);
        }
      } else {
        room.currentTurnIndex = (room.currentTurnIndex + 1) % room.players.length;
        room.turnDeadline = now + TURN_DURATION_MS;
        broadcastRoom(room);
      }
    }
  }
}, 1000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Royal Dartwords HTTP + WS Server listening on http://0.0.0.0:${PORT}`);
});
