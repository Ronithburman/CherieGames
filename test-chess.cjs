const { Chess } = require('chess.js');

console.log('Testing Chess logic with chess.js');
console.log('---');

const chess = new Chess();

// 1) Can a pawn move forward one square?
let pawnMove = chess.move({ from: 'e2', to: 'e3' });
console.log('1. Pawn move (e2 to e3):', pawnMove ? 'SUCCESS' : 'FAILED');

// 2) Can a knight move in an L-shape?
let knightMove = chess.move({ from: 'g8', to: 'f6' }); // Black's turn
console.log('2. Knight move (g8 to f6):', knightMove ? 'SUCCESS' : 'FAILED');

// 3) Does the game correctly NOT end after the first move?
console.log('3. Game over after early moves?:', chess.isGameOver() ? 'FAILED (Yes)' : 'SUCCESS (No)');

// 4) Does it correctly detect checkmate only when a real checkmate position occurs?
const foolsMate = new Chess();
foolsMate.move('f3');
foolsMate.move('e5');
foolsMate.move('g4');
console.log('4a. Fools mate setup checkmate?:', foolsMate.isCheckmate() ? 'FAILED (Yes)' : 'SUCCESS (No)');
foolsMate.move('Qh4#');
console.log('4b. Fools mate checkmate?:', foolsMate.isCheckmate() ? 'SUCCESS (Yes)' : 'FAILED (No)');

console.log('---');
