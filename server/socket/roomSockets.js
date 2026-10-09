import { roomStore } from '../store/roomStore.js';
import { bombPartyService } from '../games/bombPartyService.js';
import { battleshipService } from '../games/battleshipService.js';
import { wordleService } from '../games/wordleService.js';

export function setupSocketHandlers(io) {

  const lastChatAt = new Map();
  const CHAT_COOLDOWN_MS = 500;

  // Active Bomb Party server-side timers per room
  const bombPartyTimers = new Map();
  const BOMB_PARTY_TURN_MS = 10000;

  function clearBombPartyTimers(roomCode) {
    if (!roomCode) return;
    const timerInfo = bombPartyTimers.get(roomCode);
    if (timerInfo) {
      if (timerInfo.turnTimeout) clearTimeout(timerInfo.turnTimeout);
      if (timerInfo.graceTimeout) clearTimeout(timerInfo.graceTimeout);
      bombPartyTimers.delete(roomCode);
    }
  }

  function handleBombPartyTimeout(room, roomCode) {
    const activeGame = room?.activeGame;
    if (!activeGame || activeGame.gameType !== 'bomb_party') return;
    const gameState = activeGame.gameState;
    if (gameState.status !== 'playing') return;

    const failedSlot = gameState.currentTurn;
    gameState.lives[failedSlot] -= 1;

    // Check if game over (either player's lives reach 0)
    if (gameState.lives[failedSlot] <= 0) {
      const winner = failedSlot === 'p1' ? 'p2' : 'p1';
      gameState.status = 'game_over';
      gameState.winner = winner;
      clearBombPartyTimers(roomCode);
      roomStore.endGame(room, winner, false);

      io.to(roomCode).emit('bp_game_over', {
        winner,
        lives: gameState.lives,
        failedSlot,
        reason: 'timeout',
      });
      io.to(roomCode).emit('game_ended', { winner, draw: false });
      return;
    }

    // Pass bomb to the partner with a fresh letter combo and reset timer
    const nextTurn = failedSlot === 'p1' ? 'p2' : 'p1';
    gameState.currentTurn = nextTurn;
    gameState.currentPrompt = bombPartyService.getRandomCombo(gameState.usedWords);
    gameState.activeInput = '';

    io.to(roomCode).emit('bp_bomb_exploded', {
      explodedSlot: failedSlot,
      lives: gameState.lives,
      nextTurn: gameState.currentTurn,
      nextPrompt: gameState.currentPrompt,
      turnStartTime: Date.now(),
      turnDurationMs: BOMB_PARTY_TURN_MS,
    });

    startBombPartyTurnTimer(room, roomCode, BOMB_PARTY_TURN_MS);
  }

  function startBombPartyTurnTimer(room, roomCode, customDurationMs = BOMB_PARTY_TURN_MS) {
    clearBombPartyTimers(roomCode);
    const activeGame = room?.activeGame;
    if (!activeGame || activeGame.gameType !== 'bomb_party') return;
    const gameState = activeGame.gameState;
    if (gameState.status !== 'playing') return;

    const durationMs = customDurationMs;
    gameState.turnStartTime = Date.now();
    gameState.turnDurationMs = durationMs;

    const turnTimeout = setTimeout(() => {
      handleBombPartyTimeout(room, roomCode);
    }, durationMs);

    bombPartyTimers.set(roomCode, {
      turnTimeout,
      turnStartTime: Date.now(),
      durationMs,
      remainingMs: durationMs,
      graceTimeout: null,
    });
  }

  io.on('connection', (socket) => {
    console.log(`[Socket] Connected: ${socket.id}`);

    // ─── Room Management ─────────────────────────────────────────────────────

    // Client requests to join a room
    socket.on('join_room', ({ code, clientId, name }, callback) => {
      if (!code || typeof code !== 'string' || !clientId || typeof clientId !== 'string') {
        if (callback) callback({ error: 'invalid_params' });
        return;
      }

      let sanitizedName = null;
      if (name !== undefined && name !== null) {
        if (typeof name !== 'string') return;
        sanitizedName = name.replace(/[\x00-\x1F\x7F-\x9F]/g, '').trim().slice(0, 20);
        if (sanitizedName.length === 0) sanitizedName = null;
      }

      const formattedCode = code.toUpperCase().trim();
      const room = roomStore.getRoom(formattedCode);

      if (!room) {
        if (callback) callback({ error: 'invalid_code' });
        return;
      }

      const result = roomStore.addOrReconnectParticipant(room, clientId, socket.id, sanitizedName);

      if (!result.ok) {
        if (callback) callback({ error: result.error });
        return;
      }

      // Join socket.io channel
      socket.join(formattedCode);
      socket.data.roomCode = formattedCode;
      socket.data.clientId = clientId;

      const presence = roomStore.getRoomPresence(room);
      const activeGame = roomStore.getActiveGame(room);

      // If bomb party was paused due to temporary disconnect and both are back, resume!
      if (activeGame && activeGame.gameType === 'bomb_party') {
        const timerInfo = bombPartyTimers.get(formattedCode);
        if (timerInfo && timerInfo.graceTimeout) {
          clearTimeout(timerInfo.graceTimeout);
          timerInfo.graceTimeout = null;
        }
        if (presence.bothConnected && activeGame.gameState.status === 'paused') {
          activeGame.gameState.status = 'playing';
          const remainingMs = timerInfo ? timerInfo.remainingMs : BOMB_PARTY_TURN_MS;
          io.to(formattedCode).emit('bp_game_resumed', {
            currentTurn: activeGame.gameState.currentTurn,
            currentPrompt: activeGame.gameState.currentPrompt,
            remainingTurnMs: remainingMs,
            lives: activeGame.gameState.lives,
          });
          startBombPartyTurnTimer(room, formattedCode, remainingMs);
        }
      }

      // Acknowledge to joining client (includes activeGame so they can rejoin mid-game)
      if (callback) callback({ ok: true, presence, participant: result.participant, activeGame });

      // Broadcast updated presence to all participants in this room
      io.to(formattedCode).emit('room_presence_update', presence);
    });

    // Client explicitly leaves a room
    socket.on('leave_room', ({ code, clientId } = {}) => {
      const found = roomStore.findRoomBySocketId(socket.id);
      const targetClientId = clientId || socket.data.clientId || found?.participant?.clientId || socket.handshake.query?.clientId;
      const formattedCode = (code || socket.data.roomCode || found?.room?.code)?.toUpperCase().trim();

      if (formattedCode) {
        const room = roomStore.getRoom(formattedCode);
        if (room && targetClientId) {
          const participant = room.participants.get(targetClientId);
          const partnerName = participant?.name || 'Your partner';
          const slot = participant?.slot;

          // Remove leaving participant to free the slot
          roomStore.removeParticipant(room, targetClientId);

          if (room.activeGame) {
            if (room.activeGame.gameType === 'bomb_party') {
              clearBombPartyTimers(formattedCode);
            }
            room.activeGame = null;
            socket.broadcast.to(formattedCode).emit('partner_left_game', { reason: 'left', name: partnerName });
          }

          // Broadcast departure and presence to room lobby BEFORE socket leaves
          socket.broadcast.to(formattedCode).emit('partner_left_room', {
            reason: 'left',
            name: partnerName,
            slot,
          });

          io.to(formattedCode).emit('room_presence_update', roomStore.getRoomPresence(room));
        }

        socket.leave(formattedCode);
        socket.data.roomCode = null;
      }
    });

    // Client explicitly leaves a game mid-game (returns to lobby)
    socket.on('leave_game', ({ code }) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      if (!roomCode) return;
      const room = roomStore.getRoom(roomCode);
      if (room) {
        if (room.activeGame?.gameType === 'bomb_party') {
          clearBombPartyTimers(roomCode);
        }
        room.activeGame = null;
        socket.broadcast.to(roomCode).emit('partner_left_game', { reason: 'left' });
      }
    });

    // ─── Game Lifecycle ───────────────────────────────────────────────────────

    // Start a game (called by a client when entering a game screen)
    socket.on('start_game', ({ code, gameType, initialGameState }, callback) => {
      const room = roomStore.getRoom(code);
      if (!room) {
        if (callback) callback({ ok: false, error: 'room_not_found' });
        return;
      }

      // If a game of this type is already active (e.g. started by the first player who entered),
      // do not overwrite the synchronized state (such as puzzle image or shared co-op board)
      const existingGame = roomStore.getActiveGame(room);
      if (existingGame && existingGame.gameType === gameType) {
        if (callback) callback({ ok: true, activeGame: existingGame, alreadyActive: true });
        return;
      }

      const activeGame = roomStore.startGame(room, gameType, initialGameState);

      if (callback) callback({ ok: true, activeGame, alreadyActive: false });

      // Broadcast to all participants so everyone initialises the game
      io.to(code).emit('game_started', { gameType, gameState: activeGame.gameState });
    });

    // Get current active game state (used by clients rejoining mid-game)
    socket.on('get_active_game', ({ code }, callback) => {
      const room = roomStore.getRoom(code);
      if (!room) {
        if (callback) callback({ ok: false, error: 'room_not_found' });
        return;
      }
      const activeGame = roomStore.getActiveGame(room);
      if (callback) callback({ ok: true, activeGame });
    });

    // Make a move (turn-based games)
    socket.on('game_move', ({ code, move, newGameState }, callback) => {
      const room = roomStore.getRoom(code);
      if (!room) {
        if (callback) callback({ ok: false, error: 'room_not_found' });
        return;
      }

      const result = roomStore.updateGameState(room, newGameState);
      if (!result.ok) {
        if (callback) callback(result);
        return;
      }

      if (callback) callback({ ok: true, gameState: result.gameState });

      // Broadcast move to all participants in the room
      io.to(code).emit('game_state_update', { move, gameState: result.gameState });
    });

    // ─── Takeback Coordination ────────────────────────────────────────────────

    socket.on('request_takeback', ({ code }) => {
      socket.broadcast.to(code).emit('takeback_requested');
    });

    socket.on('takeback_accepted', ({ code }) => {
      socket.broadcast.to(code).emit('takeback_accepted');
    });

    socket.on('takeback_declined', ({ code }) => {
      socket.broadcast.to(code).emit('takeback_declined');
    });

    // ─── Thinking / Hover ─────────────────────────────────────────────────────

    socket.on('partner_thinking', ({ code, item }) => {
      socket.broadcast.to(code).emit('partner_thinking', { item });
    });

    // ─── Game Chat ────────────────────────────────────────────────────────────
    socket.on('game_chat', ({ code, text }) => {
      if (code && typeof code !== 'string') return;
      
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      if (!roomCode || typeof text !== 'string') return;

      const room = roomStore.getRoom(roomCode);
      const clientId = socket.data.clientId;
      if (!room || !clientId) return;

      const trimmedText = text.trim().slice(0, 300);
      if (!trimmedText) return;

      const last = lastChatAt.get(clientId) || 0;
      const now = Date.now();
      if (now - last < CHAT_COOLDOWN_MS) {
        return; // Guard against accidental double-sends or flooding
      }
      lastChatAt.set(clientId, now);

      const participant = room.participants.get(clientId);
      const fromName = participant ? participant.name : 'Partner';

      socket.broadcast.to(roomCode).emit('game_chat', { text: trimmedText, fromName });
    });

    // ─── Race Progress ────────────────────────────────────────────────────────
    socket.on('race_progress', ({ code, clientId, progress }, callback) => {
      const room = roomStore.getRoom(code);
      if (!room) {
        if (callback) callback({ ok: false, error: 'room_not_found' });
        return;
      }

      const activeGame = roomStore.getActiveGame(room);
      if (!activeGame) {
        if (callback) callback({ ok: false, error: 'no_active_game' });
        return;
      }

      if (!activeGame.gameState.progress) {
        activeGame.gameState.progress = {};
      }
      activeGame.gameState.progress[clientId] = progress;

      roomStore.updateGameState(room, activeGame.gameState);
      if (callback) callback({ ok: true });

      // Broadcast progress update to all participants
      io.to(code).emit('race_progress_update', { clientId, progress });
    });

    // End game
    socket.on('end_game', ({ code, winner, draw }, callback) => {
      const room = roomStore.getRoom(code);
      if (!room) {
        if (callback) callback({ ok: false, error: 'room_not_found' });
        return;
      }

      const result = roomStore.endGame(room, winner, draw);
      if (!result.ok) {
        if (callback) callback(result);
        return;
      }

      if (callback) callback({ ok: true, match: result.match });

      // Broadcast game end to all participants
      io.to(code).emit('game_ended', { winner, draw, match: result.match });
    });

    // ─── This or That Game ──────────────────────────────────────────────────

    socket.on('tot_update_settings', ({ code, categories, roundLimit }) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room) return;

      if (!room.totSettings) {
        room.totSettings = {
          categories: ['fun', 'deep', 'spicy', 'random'],
          roundLimit: 10,
        };
      }
      if (Array.isArray(categories) && categories.length > 0) {
        room.totSettings.categories = categories;
      }
      if (roundLimit !== undefined) {
        room.totSettings.roundLimit = roundLimit;
      }

      // Broadcast synced settings in real-time to all players in the room
      io.to(roomCode).emit('tot_settings_updated', {
        categories: room.totSettings.categories,
        roundLimit: room.totSettings.roundLimit,
      });
    });

    socket.on('tot_return_to_setup', ({ code }) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room) return;

      if (room.activeGame && room.activeGame.gameType === 'this_or_that') {
        room.activeGame.gameState.status = 'setup';
      }
      io.to(roomCode).emit('tot_stage_changed', { stage: 'setup' });
    });

    socket.on('tot_start', ({ code, config }) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room) return;

      const seed = config?.seed || Date.now();
      const categories = config?.categories || room.totSettings?.categories || ['fun', 'deep', 'spicy', 'random'];
      const roundLimit = config?.roundLimit !== undefined ? config.roundLimit : (room.totSettings?.roundLimit ?? 10);

      // Persist shared settings on the room
      room.totSettings = { categories, roundLimit };

      const initialGameState = {
        config: { categories, roundLimit, seed },
        roundIndex: 0,
        secretPicks: { p1: null, p2: null },
        locked: { p1: false, p2: false },
        matches: 0,
        totalAnswered: 0,
        history: [],
        status: 'playing',
      };

      roomStore.startGame(room, 'this_or_that', initialGameState);

      io.to(roomCode).emit('game_started', {
        gameType: 'this_or_that',
        gameState: {
          config: initialGameState.config,
          roundIndex: 0,
          locked: { p1: false, p2: false },
          matches: 0,
          totalAnswered: 0,
          status: 'playing',
        },
      });

      io.to(roomCode).emit('tot_game_started', {
        config: initialGameState.config,
        roundIndex: 0,
        locked: { p1: false, p2: false },
        matches: 0,
        totalAnswered: 0,
        status: 'playing',
      });
    });

    socket.on('tot_submit_pick', ({ code, roundIndex, pick }) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room || !room.activeGame || room.activeGame.gameType !== 'this_or_that') return;

      const activeGame = room.activeGame;
      const gameState = activeGame.gameState;
      const participant = room.participants.get(socket.data.clientId);
      if (!participant || !participant.slot) return;

      const slot = participant.slot; // 'p1' or 'p2'

      // Ignore if round doesn't match or player already locked in
      if (gameState.roundIndex !== roundIndex) return;
      if (gameState.locked[slot]) return;

      // Store pick securely on server
      if (!gameState.secretPicks) gameState.secretPicks = { p1: null, p2: null };
      gameState.secretPicks[slot] = pick;
      gameState.locked[slot] = true;

      // If only one player has locked in, notify partner WITHOUT revealing the choice
      if (!gameState.locked.p1 || !gameState.locked.p2) {
        io.to(roomCode).emit('tot_locked_update', { slot, locked: true });
        return;
      }

      // Both players have locked in! Simultaneously reveal
      const p1Pick = gameState.secretPicks.p1;
      const p2Pick = gameState.secretPicks.p2;
      const matched = Boolean(p1Pick && p2Pick && p1Pick === p2Pick);

      if (matched) {
        gameState.matches = (gameState.matches || 0) + 1;
      }
      gameState.totalAnswered = (gameState.totalAnswered || 0) + 1;
      gameState.status = 'revealed';

      const roundResult = {
        roundIndex,
        p1Pick,
        p2Pick,
        matched,
      };
      if (!gameState.history) gameState.history = [];
      gameState.history.push(roundResult);

      io.to(roomCode).emit('tot_reveal', {
        roundIndex,
        p1Pick,
        p2Pick,
        matched,
        matches: gameState.matches,
        totalAnswered: gameState.totalAnswered,
      });
    });

    socket.on('tot_next_round', ({ code, fromRoundIndex }) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room || !room.activeGame || room.activeGame.gameType !== 'this_or_that') return;

      const gameState = room.activeGame.gameState;

      // CRITICAL RACE CONDITION GUARD:
      // Only advance if the current round is actually in 'revealed' status!
      // If one player's client (or auto-advance) already triggered this,
      // gameState.status has already flipped to 'playing' or 'ended'.
      // Any subsequent or concurrent client events will be safely ignored here.
      if (gameState.status !== 'revealed') return;

      // Ensure the client event matches the current round index (guards against stale packets)
      if (typeof fromRoundIndex === 'number' && gameState.roundIndex !== fromRoundIndex) {
        return;
      }

      const roundLimit = gameState.config?.roundLimit;

      // Check if session finished
      if (typeof roundLimit === 'number' && gameState.roundIndex + 1 >= roundLimit) {
        gameState.status = 'ended';
        roomStore.endGame(room, 'coop', false);
        io.to(roomCode).emit('tot_session_ended', {
          matches: gameState.matches,
          totalAnswered: gameState.totalAnswered,
          history: gameState.history,
        });
        return;
      }

      // Advance authoritatively to next round
      gameState.roundIndex += 1;
      gameState.secretPicks = { p1: null, p2: null };
      gameState.locked = { p1: false, p2: false };
      gameState.status = 'playing';

      io.to(roomCode).emit('tot_next_round', {
        roundIndex: gameState.roundIndex,
        matches: gameState.matches,
        totalAnswered: gameState.totalAnswered,
      });
    });

    socket.on('tot_get_state', ({ code }, callback) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room) {
        if (callback) callback({ ok: false });
        return;
      }

      // If game is not active yet (e.g. in setup phase), return room.totSettings
      if (!room.activeGame || room.activeGame.gameType !== 'this_or_that') {
        if (callback) {
          callback({
            ok: true,
            state: {
              status: 'setup',
              config: room.totSettings || {
                categories: ['fun', 'deep', 'spicy', 'random'],
                roundLimit: 10,
              },
            },
          });
        }
        return;
      }

      const participant = room.participants.get(socket.data.clientId);
      const mySlot = participant?.slot;
      const gameState = room.activeGame.gameState;

      // Mask other player's pick if not revealed yet
      const sanitized = {
        config: gameState.config,
        roundIndex: gameState.roundIndex,
        locked: gameState.locked,
        matches: gameState.matches,
        totalAnswered: gameState.totalAnswered,
        history: gameState.history,
        status: gameState.status,
        myPick: gameState.secretPicks ? gameState.secretPicks[mySlot] : null,
        revealedPicks: gameState.status === 'revealed' ? gameState.secretPicks : null,
      };
      if (callback) callback({ ok: true, state: sanitized });
    });

    // ─── Who Knows Who Better Game ──────────────────────────────────────────

    socket.on('wkw_update_settings', ({ code, categories, roundLimit }) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room) return;

      if (!room.wkwSettings) {
        room.wkwSettings = {
          categories: ['habits', 'memories', 'favorites', 'dreams', 'silly', 'deep'],
          roundLimit: 10,
        };
      }
      if (Array.isArray(categories) && categories.length > 0) {
        room.wkwSettings.categories = categories;
      }
      if (roundLimit !== undefined) {
        room.wkwSettings.roundLimit = roundLimit;
      }

      // Broadcast synced settings in real-time to all players in the room
      io.to(roomCode).emit('wkw_settings_updated', {
        categories: room.wkwSettings.categories,
        roundLimit: room.wkwSettings.roundLimit,
      });
    });

    socket.on('wkw_return_to_setup', ({ code }) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room) return;

      if (room.activeGame && room.activeGame.gameType === 'who_knows_better') {
        room.activeGame.gameState.status = 'setup';
      }
      io.to(roomCode).emit('wkw_stage_changed', { stage: 'setup' });
    });

    socket.on('wkw_start', ({ code, config }) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room) return;

      const seed = config?.seed || Date.now();
      const categories = config?.categories || room.wkwSettings?.categories || ['habits', 'memories', 'favorites', 'dreams', 'silly', 'deep'];
      const roundLimit = config?.roundLimit !== undefined ? config.roundLimit : (room.wkwSettings?.roundLimit ?? 10);

      // Persist shared settings on room
      room.wkwSettings = { categories, roundLimit };

      const initialGameState = {
        config: { categories, roundLimit, seed },
        roundIndex: 0,
        secretPicks: { answer: null, guess: null },
        locked: { answerer: false, guesser: false },
        scores: {
          p1GuessesCorrect: 0,
          p2GuessesCorrect: 0,
          totalAnswered: 0,
        },
        history: [],
        status: 'playing',
      };

      roomStore.startGame(room, 'who_knows_better', initialGameState);

      io.to(roomCode).emit('game_started', {
        gameType: 'who_knows_better',
        gameState: {
          config: initialGameState.config,
          roundIndex: 0,
          locked: { answerer: false, guesser: false },
          scores: initialGameState.scores,
          status: 'playing',
        },
      });

      io.to(roomCode).emit('wkw_game_started', {
        config: initialGameState.config,
        roundIndex: 0,
        locked: { answerer: false, guesser: false },
        scores: initialGameState.scores,
        status: 'playing',
      });
    });

    socket.on('wkw_submit_choice', ({ code, roundIndex, role, optionIndex }) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room || !room.activeGame || room.activeGame.gameType !== 'who_knows_better') return;

      const activeGame = room.activeGame;
      const gameState = activeGame.gameState;
      const participant = room.participants.get(socket.data.clientId);
      if (!participant || !participant.slot) return;

      const slot = participant.slot; // 'p1' or 'p2'

      // Ignore if round doesn't match or game is not in 'playing' status
      if (gameState.roundIndex !== roundIndex || gameState.status !== 'playing') return;

      const currentAnswererSlot = gameState.roundIndex % 2 === 0 ? 'p1' : 'p2';
      const currentGuesserSlot = currentAnswererSlot === 'p1' ? 'p2' : 'p1';

      if (role === 'answerer') {
        if (slot !== currentAnswererSlot || gameState.locked.answerer) return;
        gameState.secretPicks.answer = optionIndex;
        gameState.locked.answerer = true;
      } else if (role === 'guesser') {
        if (slot !== currentGuesserSlot || gameState.locked.guesser) return;
        gameState.secretPicks.guess = optionIndex;
        gameState.locked.guesser = true;
      } else {
        return;
      }

      // If only one player has locked in, notify partner WITHOUT revealing choice
      if (!gameState.locked.answerer || !gameState.locked.guesser) {
        io.to(roomCode).emit('wkw_locked_update', {
          role,
          slot,
          locked: true,
        });
        return;
      }

      // Both locked in! Simultaneously reveal
      const answer = gameState.secretPicks.answer;
      const guess = gameState.secretPicks.guess;
      const correct = Boolean(answer !== null && guess !== null && answer === guess);

      if (correct) {
        if (currentGuesserSlot === 'p1') {
          gameState.scores.p1GuessesCorrect = (gameState.scores.p1GuessesCorrect || 0) + 1;
        } else {
          gameState.scores.p2GuessesCorrect = (gameState.scores.p2GuessesCorrect || 0) + 1;
        }
      }
      gameState.scores.totalAnswered = (gameState.scores.totalAnswered || 0) + 1;
      gameState.status = 'revealed';

      const roundResult = {
        roundIndex,
        answererSlot: currentAnswererSlot,
        guesserSlot: currentGuesserSlot,
        answer,
        guess,
        correct,
      };
      if (!gameState.history) gameState.history = [];
      gameState.history.push(roundResult);

      io.to(roomCode).emit('wkw_reveal', {
        roundIndex,
        answer,
        guess,
        correct,
        scores: gameState.scores,
        answererSlot: currentAnswererSlot,
        guesserSlot: currentGuesserSlot,
      });
    });

    socket.on('wkw_next_round', ({ code, fromRoundIndex }) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room || !room.activeGame || room.activeGame.gameType !== 'who_knows_better') return;

      const gameState = room.activeGame.gameState;

      // Only advance if currently revealed and matching round index
      if (gameState.status !== 'revealed') return;
      if (typeof fromRoundIndex === 'number' && gameState.roundIndex !== fromRoundIndex) return;

      const roundLimit = gameState.config?.roundLimit;

      // Check if session finished
      if (typeof roundLimit === 'number' && gameState.roundIndex + 1 >= roundLimit) {
        gameState.status = 'ended';
        roomStore.endGame(room, 'coop', false);
        io.to(roomCode).emit('wkw_session_ended', {
          scores: gameState.scores,
          history: gameState.history,
        });
        return;
      }

      // Advance to next round
      gameState.roundIndex += 1;
      gameState.secretPicks = { answer: null, guess: null };
      gameState.locked = { answerer: false, guesser: false };
      gameState.status = 'playing';

      io.to(roomCode).emit('wkw_next_round', {
        roundIndex: gameState.roundIndex,
        scores: gameState.scores,
        answererSlot: gameState.roundIndex % 2 === 0 ? 'p1' : 'p2',
        guesserSlot: gameState.roundIndex % 2 === 0 ? 'p2' : 'p1',
      });
    });

    socket.on('wkw_finish_session', ({ code }) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room || !room.activeGame || room.activeGame.gameType !== 'who_knows_better') return;

      const gameState = room.activeGame.gameState;
      gameState.status = 'ended';
      roomStore.endGame(room, 'coop', false);
      io.to(roomCode).emit('wkw_session_ended', {
        scores: gameState.scores,
        history: gameState.history,
      });
    });

    socket.on('wkw_get_state', ({ code }, callback) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room) {
        if (callback) callback({ ok: false });
        return;
      }

      if (!room.activeGame || room.activeGame.gameType !== 'who_knows_better') {
        if (callback) {
          callback({
            ok: true,
            state: {
              status: 'setup',
              config: room.wkwSettings || {
                categories: ['habits', 'memories', 'favorites', 'dreams', 'silly', 'deep'],
                roundLimit: 10,
              },
            },
          });
        }
        return;
      }

      const participant = room.participants.get(socket.data.clientId);
      const mySlot = participant?.slot;
      const gameState = room.activeGame.gameState;
      const currentAnswererSlot = gameState.roundIndex % 2 === 0 ? 'p1' : 'p2';
      const myRole = mySlot === currentAnswererSlot ? 'answerer' : 'guesser';

      // Secret enforcement: only give player their own choice, never partner's until revealed
      const myPick = myRole === 'answerer' ? gameState.secretPicks?.answer : gameState.secretPicks?.guess;

      const sanitized = {
        config: gameState.config,
        roundIndex: gameState.roundIndex,
        locked: gameState.locked,
        scores: gameState.scores,
        history: gameState.history,
        status: gameState.status,
        myRole,
        myPick,
        revealedPicks: gameState.status === 'revealed' ? gameState.secretPicks : null,
      };
      if (callback) callback({ ok: true, state: sanitized });
    });

    // ─── Bomb Party Game ────────────────────────────────────────────────────

    socket.on('bp_start_game', ({ code }) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room) return;

      const firstPrompt = bombPartyService.getRandomCombo();
      const initialGameState = {
        currentTurn: 'p1',
        lives: { p1: 3, p2: 3 },
        currentPrompt: firstPrompt,
        usedWords: [],
        status: 'playing',
        turnStartTime: Date.now(),
        turnDurationMs: BOMB_PARTY_TURN_MS,
        activeInput: '',
        winner: null,
      };

      roomStore.startGame(room, 'bomb_party', initialGameState);

      io.to(roomCode).emit('game_started', {
        gameType: 'bomb_party',
        gameState: initialGameState,
      });

      io.to(roomCode).emit('bp_game_started', initialGameState);

      startBombPartyTurnTimer(room, roomCode, BOMB_PARTY_TURN_MS);
    });

    socket.on('bp_get_state', ({ code }, callback) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room || !room.activeGame || room.activeGame.gameType !== 'bomb_party') {
        if (callback) callback({ ok: false, error: 'no_bomb_party_game' });
        return;
      }
      const timerInfo = bombPartyTimers.get(roomCode);
      const remainingMs = timerInfo
        ? Math.max(0, timerInfo.durationMs - (Date.now() - timerInfo.turnStartTime))
        : BOMB_PARTY_TURN_MS;

      if (callback) {
        callback({
          ok: true,
          gameState: room.activeGame.gameState,
          remainingMs,
        });
      }
    });

    socket.on('bp_typing', ({ code, text }) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room || !room.activeGame || room.activeGame.gameType !== 'bomb_party') return;

      const participant = room.participants.get(socket.data.clientId);
      if (!participant || participant.slot !== room.activeGame.gameState.currentTurn) return;

      const cleanText = (typeof text === 'string' ? text : '').slice(0, 30);
      room.activeGame.gameState.activeInput = cleanText;

      socket.broadcast.to(roomCode).emit('bp_partner_typing', { text: cleanText });
    });

    socket.on('bp_submit_word', ({ code, word }) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room || !room.activeGame || room.activeGame.gameType !== 'bomb_party') return;

      const gameState = room.activeGame.gameState;
      if (gameState.status !== 'playing') return;

      const participant = room.participants.get(socket.data.clientId);
      if (!participant || participant.slot !== gameState.currentTurn) return;

      const slot = participant.slot;
      const validation = bombPartyService.validateWord(word, gameState.currentPrompt, gameState.usedWords);

      if (!validation.valid) {
        // Option B: Reject with error feedback, do not lose a life, allow player to retry!
        socket.emit('bp_word_rejected', {
          reason: validation.reason,
          message: validation.message,
          word: (word || '').trim(),
        });
        return;
      }

      // Valid word submitted! Pass bomb
      clearBombPartyTimers(roomCode);

      const acceptedWord = validation.word;
      gameState.usedWords.push(acceptedWord);

      const nextTurn = slot === 'p1' ? 'p2' : 'p1';
      gameState.currentTurn = nextTurn;
      gameState.currentPrompt = bombPartyService.getRandomCombo(gameState.usedWords);
      gameState.activeInput = '';

      io.to(roomCode).emit('bp_turn_passed', {
        acceptedWord,
        passedBy: slot,
        nextTurn: gameState.currentTurn,
        nextPrompt: gameState.currentPrompt,
        usedWords: gameState.usedWords,
        lives: gameState.lives,
        turnStartTime: Date.now(),
        turnDurationMs: BOMB_PARTY_TURN_MS,
      });

      startBombPartyTurnTimer(room, roomCode, BOMB_PARTY_TURN_MS);
    });

    // ─── Battleship Game ────────────────────────────────────────────────────

    function emitBattleshipState(room, roomCode, eventName = 'bs_state_update') {
      if (!room || !room.activeGame || room.activeGame.gameType !== 'battleship') return;
      const gameState = room.activeGame.gameState;
      for (const [, participant] of room.participants.entries()) {
        if (!participant.socketId || !participant.slot) continue;
        const sanitized = battleshipService.getSanitizedState(gameState, participant.slot);
        io.to(participant.socketId).emit(eventName, sanitized);
      }
    }

    socket.on('bs_start_game', ({ code }) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room) return;

      const initialGameState = battleshipService.createInitialGameState();
      roomStore.startGame(room, 'battleship', initialGameState);

      io.to(roomCode).emit('game_started', {
        gameType: 'battleship',
        gameState: null,
      });

      emitBattleshipState(room, roomCode, 'bs_game_started');
    });

    socket.on('bs_fire_shot', ({ code, r, c }, callback) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room || !room.activeGame || room.activeGame.gameType !== 'battleship') {
        if (callback) callback({ ok: false, error: 'no_active_game' });
        return;
      }

      const participant = room.participants.get(socket.data.clientId);
      if (!participant || !participant.slot) {
        if (callback) callback({ ok: false, error: 'invalid_participant' });
        return;
      }

      const result = battleshipService.processShot(room.activeGame.gameState, participant.slot, r, c);
      if (!result.valid) {
        if (callback) callback({ ok: false, error: result.error });
        return;
      }

      if (callback) callback({ ok: true, hit: result.hit, sunkShip: result.sunkShip });

      // Broadcast updated sanitized state to both players
      emitBattleshipState(room, roomCode, 'bs_state_update');

      if (result.isGameOver) {
        roomStore.endGame(room, result.winner, false);
        io.to(roomCode).emit('game_ended', { winner: result.winner, draw: false });
        io.to(roomCode).emit('bs_game_over', {
          winner: result.winner,
        });
      }
    });

    socket.on('bs_get_state', ({ code }, callback) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room || !room.activeGame || room.activeGame.gameType !== 'battleship') {
        if (callback) callback({ ok: false, error: 'no_battleship_game' });
        return;
      }
      const participant = room.participants.get(socket.data.clientId);
      if (!participant || !participant.slot) {
        if (callback) callback({ ok: false, error: 'invalid_participant' });
        return;
      }
      const sanitized = battleshipService.getSanitizedState(room.activeGame.gameState, participant.slot);
      if (callback) callback({ ok: true, state: sanitized });
    });

    socket.on('bs_rearrange_fleet', ({ code }, callback) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room || !room.activeGame || room.activeGame.gameType !== 'battleship') {
        if (callback) callback({ ok: false, error: 'no_battleship_game' });
        return;
      }
      const participant = room.participants.get(socket.data.clientId);
      if (!participant || !participant.slot) {
        if (callback) callback({ ok: false, error: 'invalid_participant' });
        return;
      }
      const result = battleshipService.rearrangePlayerFleet(room.activeGame.gameState, participant.slot);
      if (!result.ok) {
        if (callback) callback(result);
        return;
      }
      const sanitized = battleshipService.getSanitizedState(room.activeGame.gameState, participant.slot);
      socket.emit('bs_state_update', sanitized);
      if (callback) callback({ ok: true, state: sanitized });
    });

    // ─── Wordle Duel Game ───────────────────────────────────────────────────

    function emitWordleState(room, roomCode, eventName = 'wordle_state_update') {
      if (!room || !room.activeGame || room.activeGame.gameType !== 'wordle') return;
      const gameState = room.activeGame.gameState;
      for (const [, participant] of room.participants.entries()) {
        if (!participant.socketId || !participant.slot) continue;
        const sanitized = wordleService.getSanitizedState(gameState, participant.slot);
        io.to(participant.socketId).emit(eventName, sanitized);
      }
    }

    socket.on('wordle_start_game', ({ code }) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room) return;

      const initialGameState = wordleService.createInitialGameState();
      roomStore.startGame(room, 'wordle', initialGameState);

      io.to(roomCode).emit('game_started', {
        gameType: 'wordle',
        gameState: null,
      });

      emitWordleState(room, roomCode, 'wordle_game_started');
    });

    socket.on('wordle_submit_guess', ({ code, word }, callback) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room || !room.activeGame || room.activeGame.gameType !== 'wordle') {
        if (callback) callback({ ok: false, error: 'no_active_game' });
        return;
      }

      const participant = room.participants.get(socket.data.clientId);
      if (!participant || !participant.slot) {
        if (callback) callback({ ok: false, error: 'invalid_participant' });
        return;
      }

      const result = wordleService.processGuess(room.activeGame.gameState, participant.slot, word);
      if (!result.ok) {
        if (callback) callback(result);
        return;
      }

      if (callback) callback({ ok: true, feedback: result.feedback, isCorrect: result.isCorrect });

      // Broadcast updated sanitized state to both players
      emitWordleState(room, roomCode, 'wordle_state_update');

      if (result.isGameOver) {
        const winner = result.winner;
        roomStore.endGame(room, winner, winner === 'draw');
        io.to(roomCode).emit('game_ended', { winner, draw: winner === 'draw' });
        io.to(roomCode).emit('wordle_game_over', { winner });
      }
    });

    socket.on('wordle_get_state', ({ code }, callback) => {
      const roomCode = (code || socket.data.roomCode)?.toUpperCase().trim();
      const room = roomStore.getRoom(roomCode);
      if (!room || !room.activeGame || room.activeGame.gameType !== 'wordle') {
        if (callback) callback({ ok: false, error: 'no_wordle_game' });
        return;
      }
      const participant = room.participants.get(socket.data.clientId);
      if (!participant || !participant.slot) {
        if (callback) callback({ ok: false, error: 'invalid_participant' });
        return;
      }
      const sanitized = wordleService.getSanitizedState(room.activeGame.gameState, participant.slot);
      if (callback) callback({ ok: true, state: sanitized });
    });

    // ─── Rematch Coordination ─────────────────────────────────────────────────

    /**
     * Either player clicks "Request Rematch" — this emits request_rematch.
     * Server tracks who has requested. When BOTH players have requested, it
     * auto-broadcasts rematch_accepted to everyone in the room.
     * This handles the race condition where both click simultaneously.
     */
    socket.on('request_rematch', ({ code }, callback) => {
      const room = roomStore.getRoom(code);
      if (!room) {
        if (callback) callback({ ok: false, error: 'room_not_found' });
        return;
      }

      const clientId = socket.data.clientId;
      console.log(`[Rematch] request_rematch received from clientId: ${clientId} in room: ${code}`);
      const requestCount = roomStore.requestRematch(room, clientId);
      console.log(`[Rematch] requestCount: ${requestCount} / 2. activeGame:`, room.activeGame ? room.activeGame.gameType : 'NULL');

      if (callback) callback({ ok: true });

      // Notify everyone in the room that someone wants a rematch
      io.to(code).emit('rematch_requested', { requesterId: clientId });

      // If both players have now requested, auto-accept for everyone.
      if (requestCount >= 2) {
        console.log(`[Rematch] Both players requested! Emitting rematch_accepted to room: ${code}`);
        roomStore.clearRematchRequests(room);
        io.to(code).emit('rematch_accepted', { seed: Date.now() });

        const lastMatch = room.matchHistory?.[room.matchHistory.length - 1];
        const lastGameType = room.activeGame?.gameType || lastMatch?.gameType;

        console.log(`[Rematch] Resolved lastGameType:`, lastGameType);

        // If rematch was in Bomb Party, restart game automatically
        if (lastGameType === 'bomb_party') {
          console.log(`[Rematch] Automatically restarting Bomb Party game on server`);
          const firstPrompt = bombPartyService.getRandomCombo();
          const initialGameState = {
            currentTurn: 'p1',
            lives: { p1: 3, p2: 3 },
            currentPrompt: firstPrompt,
            usedWords: [],
            status: 'playing',
            turnStartTime: Date.now(),
            turnDurationMs: BOMB_PARTY_TURN_MS,
            activeInput: '',
            winner: null,
          };
          roomStore.startGame(room, 'bomb_party', initialGameState);
          io.to(code).emit('game_started', {
            gameType: 'bomb_party',
            gameState: initialGameState,
          });
          io.to(code).emit('bp_game_started', initialGameState);
          startBombPartyTurnTimer(room, code, BOMB_PARTY_TURN_MS);
        } else if (lastGameType === 'battleship') {
          console.log(`[Rematch] Automatically restarting Battleship game on server`);
          const initialGameState = battleshipService.createInitialGameState();
          roomStore.startGame(room, 'battleship', initialGameState);
          io.to(code).emit('game_started', {
            gameType: 'battleship',
            gameState: null,
          });
          emitBattleshipState(room, code, 'bs_game_started');
        } else if (lastGameType === 'wordle') {
          console.log(`[Rematch] Automatically restarting Wordle game on server`);
          const initialGameState = wordleService.createInitialGameState();
          roomStore.startGame(room, 'wordle', initialGameState);
          io.to(code).emit('game_started', {
            gameType: 'wordle',
            gameState: null,
          });
          emitWordleState(room, code, 'wordle_game_started');
        } else if (lastGameType === 'who_knows_better') {
          console.log(`[Rematch] Automatically restarting Who Knows Who Better game on server`);
          const categories = room.wkwSettings?.categories || ['habits', 'memories', 'favorites', 'dreams', 'silly', 'deep'];
          const roundLimit = room.wkwSettings?.roundLimit ?? 10;
          const seed = Date.now();
          const initialGameState = {
            config: { categories, roundLimit, seed },
            roundIndex: 0,
            secretPicks: { answer: null, guess: null },
            locked: { answerer: false, guesser: false },
            scores: {
              p1GuessesCorrect: 0,
              p2GuessesCorrect: 0,
              totalAnswered: 0,
            },
            history: [],
            status: 'playing',
          };
          roomStore.startGame(room, 'who_knows_better', initialGameState);
          io.to(code).emit('game_started', {
            gameType: 'who_knows_better',
            gameState: {
              config: initialGameState.config,
              roundIndex: 0,
              locked: { answerer: false, guesser: false },
              scores: initialGameState.scores,
              status: 'playing',
            },
          });
          io.to(code).emit('wkw_game_started', {
            config: initialGameState.config,
            roundIndex: 0,
            locked: { answerer: false, guesser: false },
            scores: initialGameState.scores,
            status: 'playing',
          });
        } else {
          console.log(`[Rematch] Skipped game server restart because lastGameType is:`, lastGameType);
        }
      }
    });

    // ─── History ─────────────────────────────────────────────────────────────

    socket.on('get_match_history', ({ code }, callback) => {
      const room = roomStore.getRoom(code);
      if (!room) {
        if (callback) callback({ ok: false, error: 'room_not_found' });
        return;
      }

      const history = roomStore.getMatchHistory(room);
      const scoreboard = roomStore.getScoreboard(room);

      if (callback) callback({ ok: true, history, scoreboard });
    });

    // ─── Disconnect ──────────────────────────────────────────────────────────

    socket.on('disconnect', (reason) => {
      console.log(`[Socket] Disconnected: ${socket.id} (${reason})`);
      const found = roomStore.findRoomBySocketId(socket.id);
      const targetClientId = socket.data.clientId || found?.participant?.clientId || socket.handshake.query?.clientId;
      const targetRoomCode = socket.data.roomCode || found?.room?.code;

      if (targetClientId && targetRoomCode) {
        const result = roomStore.setParticipantDisconnected(targetClientId);
        if (result && result.room) {
          io.to(targetRoomCode).emit('room_presence_update', roomStore.getRoomPresence(result.room));

          // Option A: If Bomb Party is in progress, gracefully pause the 8s turn with 15s grace period
          if (
            result.room.activeGame &&
            result.room.activeGame.gameType === 'bomb_party' &&
            result.room.activeGame.gameState.status === 'playing'
          ) {
            const timerInfo = bombPartyTimers.get(targetRoomCode);
            if (timerInfo) {
              if (timerInfo.turnTimeout) clearTimeout(timerInfo.turnTimeout);
              const elapsed = Date.now() - timerInfo.turnStartTime;
              const remainingMs = Math.max(1000, timerInfo.durationMs - elapsed);
              timerInfo.remainingMs = remainingMs;

              result.room.activeGame.gameState.status = 'paused';
              result.room.activeGame.gameState.pauseReason = 'reconnecting';

              io.to(targetRoomCode).emit('bp_game_paused', {
                graceMs: 15000,
                disconnectedSlot: result.participant.slot,
                remainingTurnMs: remainingMs,
                currentTurn: result.room.activeGame.gameState.currentTurn,
              });

              timerInfo.graceTimeout = setTimeout(() => {
                if (
                  result.room.activeGame &&
                  result.room.activeGame.gameType === 'bomb_party' &&
                  result.room.activeGame.gameState.status === 'paused'
                ) {
                  result.room.activeGame.gameState.status = 'playing';
                  handleBombPartyTimeout(result.room, targetRoomCode);
                }
              }, 15000);
            }
          }

          // If a game was in progress, notify partner that this player disconnected
          if (result.room.activeGame) {
            socket.broadcast.to(targetRoomCode).emit('partner_left_game', { reason: 'disconnected' });
          }

          // Always notify the room (including lobby) that this partner disconnected
          socket.broadcast.to(targetRoomCode).emit('partner_left_room', {
            reason: 'disconnected',
            name: result.participant.name || 'Your partner',
            slot: result.participant.slot,
          });
        }
      }
    });
  });
}
