/**
 * Battleship Game Service — Server-Authoritative Logic
 *
 * Handles fleet configuration, random collision-free placement,
 * turn enforcement (Option A: strict alternation), hit/sunk detection,
 * win conditions, and strict state sanitization to prevent client cheating.
 */

const GRID_SIZE = 10; // 10x10 (rows 0-9, cols 0-9 -> A-J, 1-10)

const FLEET_CONFIG = [
  { id: 'carrier', name: 'Carrier', size: 5, icon: '🛳️' },
  { id: 'battleship', name: 'Battleship', size: 4, icon: '⚔️' },
  { id: 'cruiser', name: 'Cruiser', size: 3, icon: '🚤' },
  { id: 'submarine', name: 'Submarine', size: 3, icon: '🌊' },
  { id: 'destroyer', name: 'Destroyer', size: 2, icon: '⚓' },
];

/**
 * Generate valid, non-overlapping random ship placements on a 10x10 grid.
 */
function generateRandomPlacement() {
  const occupied = new Set();
  const ships = [];

  for (const template of FLEET_CONFIG) {
    let placed = false;
    let attempts = 0;

    while (!placed && attempts < 500) {
      attempts++;
      const isHorizontal = Math.random() < 0.5;
      const maxR = isHorizontal ? GRID_SIZE : GRID_SIZE - template.size;
      const maxC = isHorizontal ? GRID_SIZE - template.size : GRID_SIZE;

      const r = Math.floor(Math.random() * maxR);
      const c = Math.floor(Math.random() * maxC);

      const candidateCells = [];
      let collision = false;

      for (let i = 0; i < template.size; i++) {
        const cellR = isHorizontal ? r : r + i;
        const cellC = isHorizontal ? c + i : c;
        const key = `${cellR},${cellC}`;

        if (occupied.has(key)) {
          collision = true;
          break;
        }
        candidateCells.push({ r: cellR, c: cellC, hit: false });
      }

      if (!collision) {
        candidateCells.forEach((cell) => occupied.add(`${cell.r},${cell.c}`));
        ships.push({
          id: template.id,
          name: template.name,
          size: template.size,
          icon: template.icon,
          isHorizontal,
          cells: candidateCells,
        });
        placed = true;
      }
    }

    if (!placed) {
      // Fallback: restart entire placement if random clustering gets stuck
      return generateRandomPlacement();
    }
  }

  return ships;
}

/**
 * Create fresh initial game state.
 */
function createInitialGameState() {
  return {
    ships: {
      p1: generateRandomPlacement(),
      p2: generateRandomPlacement(),
    },
    shots: {
      p1: [], // shots fired by p1 against p2's grid
      p2: [], // shots fired by p2 against p1's grid
    },
    sunkShips: {
      p1: [], // p1's ships that have been sunk by p2
      p2: [], // p2's ships that have been sunk by p1
    },
    currentTurn: 'p1',
    status: 'playing', // 'playing' | 'game_over'
    winner: null,      // 'p1' | 'p2' | null
    lastShot: null,
    createdAt: Date.now(),
  };
}

/**
 * Process a shot fired by shooterSlot at coordinate (r, c).
 * Turn rule: Option A (strict alternation) — one shot per turn regardless of hit or miss.
 */
function processShot(gameState, shooterSlot, r, c) {
  if (gameState.status !== 'playing') {
    return { valid: false, error: 'game_not_active' };
  }

  if (gameState.currentTurn !== shooterSlot) {
    return { valid: false, error: 'not_your_turn' };
  }

  const row = Number(r);
  const col = Number(c);

  if (isNaN(row) || isNaN(col) || row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) {
    return { valid: false, error: 'out_of_bounds' };
  }

  // Check if coordinate already targeted
  const existingShots = gameState.shots[shooterSlot];
  if (existingShots.some((s) => s.r === row && s.c === col)) {
    return { valid: false, error: 'already_targeted' };
  }

  const targetSlot = shooterSlot === 'p1' ? 'p2' : 'p1';
  const targetShips = gameState.ships[targetSlot];

  let hitShip = null;
  let isHit = false;

  for (const ship of targetShips) {
    const matchedCell = ship.cells.find((cell) => cell.r === row && cell.c === col);
    if (matchedCell) {
      matchedCell.hit = true;
      hitShip = ship;
      isHit = true;
      break;
    }
  }

  let sunkShipInfo = null;

  if (isHit && hitShip) {
    const allHit = hitShip.cells.every((cell) => cell.hit);
    if (allHit) {
      sunkShipInfo = {
        id: hitShip.id,
        name: hitShip.name,
        size: hitShip.size,
        icon: hitShip.icon,
        cells: hitShip.cells.map((c) => ({ r: c.r, c: c.c })),
      };

      // Add to sunk ships for targetSlot if not already recorded
      if (!gameState.sunkShips[targetSlot].some((s) => s.id === hitShip.id)) {
        gameState.sunkShips[targetSlot].push(sunkShipInfo);
      }

      // Check win condition: all 5 ships sunk
      if (gameState.sunkShips[targetSlot].length >= targetShips.length) {
        gameState.status = 'game_over';
        gameState.winner = shooterSlot;
      }
    }
  }

  const shotRecord = {
    r: row,
    c: col,
    hit: isHit,
    shipId: hitShip ? hitShip.id : null,
    sunkShip: sunkShipInfo,
    timestamp: Date.now(),
  };

  gameState.shots[shooterSlot].push(shotRecord);
  gameState.lastShot = {
    shooter: shooterSlot,
    r: row,
    c: col,
    hit: isHit,
    sunkShip: sunkShipInfo,
  };

  // Option A (Strict Alternation): Next turn switches to targetSlot if game is not over
  if (gameState.status === 'playing') {
    gameState.currentTurn = targetSlot;
  }

  return {
    valid: true,
    shot: shotRecord,
    hit: isHit,
    sunkShip: sunkShipInfo,
    isGameOver: gameState.status === 'game_over',
    winner: gameState.winner,
    nextTurn: gameState.currentTurn,
  };
}

/**
 * Return strict sanitized view for playerSlot.
 * ABSOLUTE SECRECY: Unhit opponent ship coordinates are NEVER returned.
 */
function getSanitizedState(gameState, playerSlot) {
  if (!gameState) return null;

  const opponentSlot = playerSlot === 'p1' ? 'p2' : 'p1';

  // 1. My ships: full visibility with hit status
  const myShips = gameState.ships[playerSlot].map((ship) => ({
    id: ship.id,
    name: ship.name,
    size: ship.size,
    icon: ship.icon,
    isHorizontal: ship.isHorizontal,
    cells: ship.cells.map((c) => ({ r: c.r, c: c.c, hit: c.hit })),
    isSunk: ship.cells.every((c) => c.hit),
  }));

  // 2. Incoming shots fired by opponent at my grid
  const incomingShots = (gameState.shots[opponentSlot] || []).map((s) => ({
    r: s.r,
    c: s.c,
    hit: s.hit,
    shipId: s.shipId,
  }));

  // 3. My shots fired at opponent's grid
  const myShots = (gameState.shots[playerSlot] || []).map((s) => ({
    r: s.r,
    c: s.c,
    hit: s.hit,
    sunkShip: s.sunkShip,
  }));

  // 4. Opponent ships that have been sunk (their full cells are revealed once sunk)
  const sunkOpponentShips = gameState.sunkShips[opponentSlot] || [];

  // 5. Opponent fleet status overview (afloat vs sunk, without coordinates)
  const opponentFleetStatus = FLEET_CONFIG.map((template) => {
    const isSunk = sunkOpponentShips.some((s) => s.id === template.id);
    return {
      id: template.id,
      name: template.name,
      size: template.size,
      icon: template.icon,
      isSunk,
    };
  });

  return {
    gridSize: GRID_SIZE,
    mySlot: playerSlot,
    currentTurn: gameState.currentTurn,
    status: gameState.status,
    winner: gameState.winner,
    myShips,
    incomingShots,
    myShots,
    sunkOpponentShips,
    opponentFleetStatus,
    lastShot: gameState.lastShot,
  };
}

/**
 * Regenerate random ship placement for playerSlot if no shots have been fired.
 */
function rearrangePlayerFleet(gameState, playerSlot) {
  if (!gameState || gameState.status !== 'playing') {
    return { ok: false, error: 'game_not_active' };
  }
  const hasFiredShots =
    (gameState.shots.p1 && gameState.shots.p1.length > 0) ||
    (gameState.shots.p2 && gameState.shots.p2.length > 0);
  if (hasFiredShots) {
    return { ok: false, error: 'game_already_started' };
  }
  if (!gameState.ships[playerSlot]) {
    return { ok: false, error: 'invalid_slot' };
  }

  gameState.ships[playerSlot] = generateRandomPlacement();
  return { ok: true };
}

export const battleshipService = {
  GRID_SIZE,
  FLEET_CONFIG,
  generateRandomPlacement,
  createInitialGameState,
  processShot,
  getSanitizedState,
  rearrangePlayerFleet,
};

