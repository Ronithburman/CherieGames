---
name: websocket-multiplayer-patterns
description: Real-time 2-player WebSockets architecture, reconnection recovery, race-condition prevention, and session state synchronization.
---

# WebSocket Multiplayer Patterns Skill

**Purpose:** Build rock-solid, low-latency, and resilient 2-player real-time web applications with Socket.io / WebSockets, handling mobile app backgrounding, packet races, authoritative state management, and seamless rematches.

---

## 1. Core Principles

```
┌─────────────────────────────────────────────────────────────────┐
│               AUTHORITATIVE STATE ENGINE                        │
├─────────────────────────────────────────────────────────────────┤
│ 1. Server is the Single Source of Truth                         │
│    Clients render derived views; server validates legal moves.   │
│                                                                 │
│ 2. Secret Enforcement (Server-Side Masking)                     │
│    Hidden picks (Wordle word, secret cards, battleship grids)   │
│    MUST never be emitted to opponent before authorized reveal.   │
│                                                                 │
│ 3. Idempotent Action Handling                                   │
│    Every action carries sequence/round identifiers to prevent   │
│    stale or duplicated execution.                               │
│                                                                 │
│ 4. Reconnect State Reconstruction                               │
│    Reconnecting clients receive complete sanitized snapshot     │
│    to immediately resume without breaking game flow.            │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Reconnection & Visibility State Patterns

Mobile devices frequently suspend backgrounded tabs, cutting WebSocket connections.

### Client-Side Connection Resiliency
```javascript
// Monitor socket lifecycle + mobile browser wake-up
useEffect(() => {
  if (!socket) return;

  const handleDisconnect = () => setIsReconnecting(true);
  const handleConnect = () => {
    setIsReconnecting(false);
    // Request authoritative state recovery on reconnect
    socket.emit('game_get_state', { code: roomCode });
  };

  socket.on('disconnect', handleDisconnect);
  socket.on('connect', handleConnect);

  // Mobile backgrounding/wake-up handler
  const handleVisibility = () => {
    if (document.visibilityState === 'visible' && !socket.connected) {
      setIsReconnecting(true);
      socket.connect();
    }
  };

  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('online', () => socket.connect());

  return () => {
    socket.off('disconnect', handleDisconnect);
    socket.off('connect', handleConnect);
    document.removeEventListener('visibilitychange', handleVisibility);
  };
}, [socket, roomCode]);
```

### Server-Side Participant Slot Persistence
- Map players by persistent `clientId` (stored in `localStorage` or `sessionStorage`), **not** transient `socket.id`.
- When `socket.id` reconnects with the same `clientId`, re-associate them with their room and slot (`p1` or `p2`).
- Grace period before marking a disconnected player as abandoned (e.g., 10–15 seconds).

---

## 3. Race Condition & Concurrency Guards

### Guarding Turn Transitions
When both players trigger actions at nearly the exact same millisecond:

```javascript
// Server Authoritative Lock Example
socket.on('submit_turn', ({ code, roundIndex, action }) => {
  const room = roomStore.getRoom(code);
  if (!room || !room.activeGame) return;

  const state = room.activeGame.gameState;

  // 1. Guard against stale packet from previous round
  if (state.roundIndex !== roundIndex) return;

  // 2. Guard against duplicate submission
  if (state.locked[playerSlot]) return;

  // 3. Mutate state authoritatively
  state.locked[playerSlot] = true;
  state.picks[playerSlot] = action;

  // 4. Check if condition triggers state progression
  if (state.locked.p1 && state.locked.p2) {
    state.status = 'revealed';
    io.to(code).emit('turn_revealed', { ... });
  } else {
    // Notify partner of lock without leaking secret content
    io.to(code).emit('player_locked', { slot: playerSlot });
  }
});
```

---

## 4. Complete Rematch & Clean Reset Architecture

**Common Bug:** Rematch starts with residual locks, dirty timer handles, or lingering scores.

### 2-Phase Rematch Agreement Pattern
1. Either player requests rematch $\rightarrow$ broadcast `rematch_requested`.
2. Both players requested $\rightarrow$ server executes atomic reset:
   - Clear all active timeouts (`clearTimeout`) and intervals.
   - Generate fresh deterministic seed (`Date.now()`).
   - Reset scores, moves, round indexes, and secret picks.
   - Broadcast `rematch_accepted` with the fresh initial state.
   - Clear pending rematch requests.
