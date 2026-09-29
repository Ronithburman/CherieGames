/**
 * RoomStore — persistence layer for CLOSE rooms.
 * Handles participant management, game state, match history, and rematch coordination.
 */

const ROOMS = new Map();

function now() {
  return Date.now();
}

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // excludes ambiguous 0,O,1,I
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function createRoom() {
  let code = generateCode();
  while (ROOMS.has(code)) {
    code = generateCode();
  }
  const room = {
    code,
    createdAt: now(),
    lastActivityAt: now(),
    emptySince: now(),       // Tracks when room had no active socket connections
    participants: new Map(), // clientId -> Participant
    activeGame: null,        // { gameType, gameState, createdAt, lastMoveAt }
    matchHistory: [],        // { gameType, winner, timestamp, duration }
    rematchRequests: new Set(), // clientIds who have requested rematch
  };
  ROOMS.set(code, room);
  return room;
}

function getRoom(code) {
  if (!code) return null;
  return ROOMS.get(code.toUpperCase().trim()) || null;
}

function participantCount(room) {
  return room.participants.size;
}

function addOrReconnectParticipant(room, clientId, socketId, name) {
  const existing = room.participants.get(clientId);

  if (existing) {
    // Reconnecting participant — update socket and mark connected
    existing.socketId = socketId;
    existing.connected = true;
    existing.lastSeen = now();
    // Update name if provided (they may have changed it)
    if (name) existing.name = name;
    room.lastActivityAt = now();
    room.emptySince = null; // Active connection restored
    return { ok: true, participant: existing, isReconnect: true };
  }

  if (room.participants.size >= 2) {
    return { ok: false, error: 'room_full' };
  }

  // Assign slot p1 or p2 dynamically (ensuring empty slot is filled if one partner left)
  let slot = 'p1';
  if (room.participants.size > 0) {
    const existingSlots = new Set(Array.from(room.participants.values()).map(p => p.slot));
    slot = existingSlots.has('p1') ? 'p2' : 'p1';
  }

  const participant = {
    clientId,
    socketId,
    slot,
    name: name || null,
    connected: true,
    joinedAt: now(),
    lastSeen: now(),
  };

  room.participants.set(clientId, participant);
  room.lastActivityAt = now();
  room.emptySince = null; // Active connection present
  return { ok: true, participant, isReconnect: false };
}

function removeParticipant(room, clientId) {
  if (!room || !clientId) return null;
  const p = room.participants.get(clientId);
  if (!p) return null;

  room.participants.delete(clientId);
  room.lastActivityAt = now();

  // Check if room now has 0 active connections
  let hasActive = false;
  for (const part of room.participants.values()) {
    if (part.connected) {
      hasActive = true;
      break;
    }
  }
  if (!hasActive && !room.emptySince) {
    room.emptySince = now();
  }

  return p;
}

function setParticipantDisconnected(clientId) {
  for (const room of ROOMS.values()) {
    const p = room.participants.get(clientId);
    if (p) {
      p.connected = false;
      p.lastSeen = now();
      room.lastActivityAt = now();

      // Check if room now has 0 active connections
      let hasActive = false;
      for (const part of room.participants.values()) {
        if (part.connected) {
          hasActive = true;
          break;
        }
      }
      if (!hasActive && !room.emptySince) {
        room.emptySince = now();
      }

      return { room, participant: p };
    }
  }
  return null;
}

function findRoomBySocketId(socketId) {
  for (const room of ROOMS.values()) {
    for (const p of room.participants.values()) {
      if (p.socketId === socketId) {
        return { room, participant: p };
      }
    }
  }
  return null;
}

function getRoomPresence(room) {
  const participants = Array.from(room.participants.values()).map(p => ({
    clientId: p.clientId,
    slot: p.slot,
    name: p.name || null,
    connected: p.connected,
    joinedAt: p.joinedAt,
  }));

  const p1 = participants.find(p => p.slot === 'p1') || null;
  const p2 = participants.find(p => p.slot === 'p2') || null;

  const bothAreConnected = participants.length === 2 && Boolean(p1?.connected && p2?.connected);

  return {
    code: room.code,
    totalCount: participants.length,
    p1,
    p2,
    isPaired: bothAreConnected,
    bothConnected: bothAreConnected,
  };
}

// ─── Game State ──────────────────────────────────────────────────────────────

function startGame(room, gameType, initialGameState) {
  room.activeGame = {
    gameType,
    gameState: initialGameState,
    createdAt: now(),
    lastMoveAt: now(),
  };
  // Clear any pending rematch requests when a new game starts
  room.rematchRequests = new Set();
  room.lastActivityAt = now();
  return room.activeGame;
}

function updateGameState(room, newGameState) {
  if (!room.activeGame) {
    return { ok: false, error: 'no_active_game' };
  }
  room.activeGame.gameState = newGameState;
  room.activeGame.lastMoveAt = now();
  room.lastActivityAt = now();
  return { ok: true, gameState: newGameState };
}

function getActiveGame(room) {
  return room.activeGame || null;
}

function endGame(room, winner, draw = false) {
  if (!room.activeGame) {
    return { ok: false, error: 'no_active_game' };
  }

  const match = {
    gameType: room.activeGame.gameType,
    winner: draw ? 'draw' : winner, // 'p1', 'p2', or 'draw'
    timestamp: now(),
    duration: now() - room.activeGame.createdAt,
  };

  room.matchHistory.push(match);
  room.activeGame = null;
  room.rematchRequests = new Set();
  room.lastActivityAt = now();

  return { ok: true, match };
}

// ─── Rematch Coordination ────────────────────────────────────────────────────

/**
 * Record a rematch request from a client.
 * Returns the total number of unique rematch requests for this room.
 */
function requestRematch(room, clientId) {
  if (!room.rematchRequests) room.rematchRequests = new Set();
  room.rematchRequests.add(clientId);
  return room.rematchRequests.size;
}

function clearRematchRequests(room) {
  room.rematchRequests = new Set();
}

// ─── History & Scoreboard ────────────────────────────────────────────────────

function getMatchHistory(room) {
  return room.matchHistory || [];
}

function getScoreboard(room) {
  const history = room.matchHistory || [];
  const games = ['tictactoe', 'connect4', 'dots_and_boxes', 'minesweeper_turn', 'minesweeper_coop', 'chess', 'checkers', 'sudoku', 'mini_sudoku', 'memory', 'sliding_race', 'sliding_coop', 'this_or_that', 'bomb_party'];

  return games.map(gameType => {
    const matches = history.filter(m => m.gameType === gameType);
    const p1Wins = matches.filter(m => m.winner === 'p1').length;
    const p2Wins = matches.filter(m => m.winner === 'p2').length;
    const draws = matches.filter(m => m.winner === 'draw').length;
    const coopWins = matches.filter(m => m.winner === 'coop').length;

    return {
      gameType,
      p1Wins,
      p2Wins,
      draws,
      coopWins,
      totalMatches: matches.length,
    };
  });
}

// ─── Room Cleanup & Automatic Expiry ─────────────────────────────────────────

const ROOM_INACTIVE_EXPIRY_MS = 30 * 60 * 1000; // 30 minutes with no active socket connections
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;      // Check every 5 minutes

function hasActiveSocketConnections(room) {
  if (!room || !room.participants) return false;
  for (const p of room.participants.values()) {
    if (p.connected) return true;
  }
  return false;
}

function cleanupExpiredRooms() {
  const currentTime = now();
  let cleaned = 0;

  for (const [code, room] of ROOMS.entries()) {
    const hasActive = hasActiveSocketConnections(room);

    if (hasActive) {
      // Room has at least one connected socket — reset emptySince
      room.emptySince = null;
      continue;
    }

    // Room has no active connections
    if (!room.emptySince) {
      room.emptySince = room.lastActivityAt || room.createdAt || currentTime;
    }

    // Check if room has had no active connections for >= 30 minutes
    if (currentTime - room.emptySince >= ROOM_INACTIVE_EXPIRY_MS) {
      ROOMS.delete(code);
      cleaned++;
      const inactiveMinutes = Math.round((currentTime - room.emptySince) / (60 * 1000));
      console.log(`[RoomStore] Cleaned up room ${code} (no active connections for ${inactiveMinutes}m). Active rooms remaining: ${ROOMS.size}`);
    }
  }
}

// Run cleanup every 5 minutes
const cleanupTimer = setInterval(cleanupExpiredRooms, CLEANUP_INTERVAL_MS);
if (cleanupTimer.unref) cleanupTimer.unref();

// ─── Exports ─────────────────────────────────────────────────────────────────

export const roomStore = {
  createRoom,
  getRoom,
  participantCount,
  addOrReconnectParticipant,
  removeParticipant,
  setParticipantDisconnected,
  findRoomBySocketId,
  getRoomPresence,
  startGame,
  updateGameState,
  getActiveGame,
  endGame,
  requestRematch,
  clearRematchRequests,
  getMatchHistory,
  getScoreboard,
  cleanupExpiredRooms,
};
