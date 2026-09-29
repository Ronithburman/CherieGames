/**
 * Solvability and logic helpers for a 4x4 Sliding Tile Puzzle.
 * Tiles are numbered 1..15, with 0 representing the empty/blank space.
 * Solved state: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0]
 */

export const GRID_SIZE = 4;
export const TOTAL_TILES = 16;
export const SOLVED_BOARD = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0];

/**
 * Counts the number of inversions in the board (ignoring the blank tile 0).
 * An inversion is any pair (i, j) where i < j and board[i] > board[j].
 */
export function countInversions(board) {
  let inversions = 0;
  const filtered = board.filter(tile => tile !== 0);
  for (let i = 0; i < filtered.length - 1; i++) {
    for (let j = i + 1; j < filtered.length; j++) {
      if (filtered[i] > filtered[j]) {
        inversions++;
      }
    }
  }
  return inversions;
}

/**
 * Solvability check for an N x N puzzle where N is EVEN (4x4):
 * A puzzle is solvable if and only if:
 * (inversions + row_from_bottom) % 2 === 1
 * where row_from_bottom is 1-indexed from the bottom:
 * - Row index 3 (bottom) -> row_from_bottom = 1
 * - Row index 2 -> row_from_bottom = 2
 * - Row index 1 -> row_from_bottom = 3
 * - Row index 0 (top) -> row_from_bottom = 4
 */
export function isSolvable(board) {
  const inversions = countInversions(board);
  const blankIndex = board.indexOf(0);
  if (blankIndex === -1) return false;
  
  const blankRowFromTop = Math.floor(blankIndex / GRID_SIZE); // 0, 1, 2, 3
  const blankRowFromBottom = GRID_SIZE - blankRowFromTop; // 4, 3, 2, 1

  return (inversions + blankRowFromBottom) % 2 === 1;
}

/**
 * Checks if the board is in the completely solved state.
 */
export function checkSolved(board) {
  if (!board || board.length !== TOTAL_TILES) return false;
  for (let i = 0; i < 15; i++) {
    if (board[i] !== i + 1) return false;
  }
  return board[15] === 0;
}

/**
 * Calculates current progress percentage (0 - 100) and number of correctly placed tiles.
 */
export function calcProgress(board) {
  if (!board || board.length !== TOTAL_TILES) return { solvedCount: 0, percent: 0 };
  let solvedCount = 0;
  for (let i = 0; i < 15; i++) {
    if (board[i] === i + 1) {
      solvedCount++;
    }
  }
  const percent = Math.round((solvedCount / 15) * 100);
  return { solvedCount, percent };
}

/**
 * Checks if a tile at tileIndex can legally slide into the blank space.
 */
export function canMove(tileIndex, blankIndex) {
  if (tileIndex < 0 || tileIndex >= TOTAL_TILES || blankIndex < 0 || blankIndex >= TOTAL_TILES) {
    return false;
  }
  const r1 = Math.floor(tileIndex / GRID_SIZE);
  const c1 = tileIndex % GRID_SIZE;
  const r2 = Math.floor(blankIndex / GRID_SIZE);
  const c2 = blankIndex % GRID_SIZE;

  return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;
}

/**
 * Attempts to slide tile at tileIndex into the empty space.
 * Returns new board array if legal, or null if move is invalid.
 */
export function moveTile(board, tileIndex) {
  const blankIndex = board.indexOf(0);
  if (blankIndex === -1 || !canMove(tileIndex, blankIndex)) {
    return null;
  }
  const newBoard = [...board];
  newBoard[blankIndex] = newBoard[tileIndex];
  newBoard[tileIndex] = 0;
  return newBoard;
}

/**
 * Linear Congruential Generator for seeded pseudo-randomness
 */
function createPRNG(seed) {
  let s = (seed ? seed : Date.now()) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Generates a verified solvable 4x4 sliding puzzle board.
 * Supports optional random seed for reproducible or synchronized shuffles.
 */
export function generateSolvableBoard(seed = null) {
  const rand = createPRNG(seed);
  const board = [...SOLVED_BOARD];

  // Fisher-Yates shuffle
  for (let i = board.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [board[i], board[j]] = [board[j], board[i]];
  }

  // Ensure it is solvable. If unsolvable, swap two non-blank elements to invert parity.
  if (!isSolvable(board)) {
    // Find two adjacent non-blank elements to swap
    let i1 = 0;
    let i2 = 1;
    if (board[i1] === 0) i1 = 2;
    if (board[i2] === 0) i2 = 2;
    if (i1 === i2) i2 = (i1 + 1) % TOTAL_TILES;
    
    [board[i1], board[i2]] = [board[i2], board[i1]];
  }

  // Extremely rare edge case: if shuffle accidentally matches solved state,
  // perform 2 legal random moves with the blank space to make it an active puzzle.
  if (checkSolved(board)) {
    const blankIdx = board.indexOf(0);
    const neighbors = [];
    const r = Math.floor(blankIdx / GRID_SIZE);
    const c = blankIdx % GRID_SIZE;
    if (r > 0) neighbors.push(blankIdx - GRID_SIZE);
    if (r < GRID_SIZE - 1) neighbors.push(blankIdx + GRID_SIZE);
    if (c > 0) neighbors.push(blankIdx - 1);
    if (c < GRID_SIZE - 1) neighbors.push(blankIdx + 1);
    const pick = neighbors[Math.floor(rand() * neighbors.length)];
    board[blankIdx] = board[pick];
    board[pick] = 0;
  }

  return board;
}
