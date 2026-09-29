import { generateSolvableBoard, isSolvable, checkSolved, canMove, moveTile, calcProgress, SOLVED_BOARD } from '../src/utils/puzzleSolvability.js';

console.log('Testing 4x4 sliding puzzle solvability...');

// Test 1: Solved board is solvable and checkSolved is true
console.assert(isSolvable(SOLVED_BOARD), 'Solved board must be solvable');
console.assert(checkSolved(SOLVED_BOARD), 'checkSolved must be true for SOLVED_BOARD');
const solvedProgress = calcProgress(SOLVED_BOARD);
console.assert(solvedProgress.percent === 100 && solvedProgress.solvedCount === 15, 'Solved progress should be 100%');

// Test 2: Generate 10,000 boards and ensure 100% are solvable and not initially solved
const TOTAL_TESTS = 10000;
let solvableCount = 0;
for (let i = 0; i < TOTAL_TESTS; i++) {
  const board = generateSolvableBoard(i * 997 + 13);
  if (isSolvable(board)) {
    solvableCount++;
  }
  if (checkSolved(board)) {
    throw new Error(`Board at iteration ${i} was generated in solved state!`);
  }
}
console.log(`Solvability test: ${solvableCount}/${TOTAL_TESTS} solvable (100%)`);
if (solvableCount !== TOTAL_TESTS) {
  throw new Error(`Failed! Only ${solvableCount} out of ${TOTAL_TESTS} were solvable`);
}

// Test 3: Can move and moveTile
const blankIdx = SOLVED_BOARD.indexOf(0); // 15
console.assert(canMove(14, blankIdx), 'Tile 14 can move into 15');
console.assert(canMove(11, blankIdx), 'Tile 11 can move into 15');
console.assert(!canMove(10, blankIdx), 'Tile 10 cannot move into 15');
const moved = moveTile(SOLVED_BOARD, 14);
console.assert(moved[15] === 15 && moved[14] === 0, 'Tile 14 moved to 15, 14 became blank');

console.log('All solvability tests passed successfully!');
