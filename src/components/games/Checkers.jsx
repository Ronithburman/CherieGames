import React, { useState, useEffect, useCallback } from 'react';
import Confetti from 'react-confetti';
import { audioSynth } from '../../utils/audio';
import './Checkers.css';

// ─── Constants ────────────────────────────────────────────────────────────────

const SIZE = 8;

// Create initial board: p1 (pink) at rows 5-7, p2 (blue) at rows 0-2
function createInitialBoard() {
  const board = Array(SIZE)
    .fill(null)
    .map(() => Array(SIZE).fill(null));

  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      // Pieces only go on dark squares (r+c is odd)
      if ((r + c) % 2 === 1) {
        if (r < 3) board[r][c] = 'p2';      // blue at top
        else if (r > 4) board[r][c] = 'p1';  // pink at bottom
      }
    }
  }
  return board;
}

// ─── Game Logic Helpers ───────────────────────────────────────────────────────

function owner(cell) {
  if (!cell) return null;
  return cell.startsWith('p1') ? 'p1' : 'p2';
}

function isKing(cell) {
  return cell === 'p1K' || cell === 'p2K';
}

function promote(cell, row) {
  if (!cell) return cell;
  const o = owner(cell);
  if (o === 'p1' && row === 0) return 'p1K';
  if (o === 'p2' && row === SIZE - 1) return 'p2K';
  return cell;
}

/** Get all possible capture moves for a single piece at (r,c) */
function getCapturesForPiece(board, r, c) {
  const piece = board[r][c];
  if (!piece) return [];
  const o = owner(piece);
  const king = isKing(piece);
  const captures = [];

  // Directions this piece can capture in
  const dirs = king
    ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
    : o === 'p1'
      ? [[-1, -1], [-1, 1]]   // p1 moves up (decreasing row)
      : [[1, -1], [1, 1]];    // p2 moves down (increasing row)

  for (const [dr, dc] of dirs) {
    const mr = r + dr;
    const mc = c + dc;
    const lr = r + 2 * dr;
    const lc = c + 2 * dc;
    if (
      lr >= 0 && lr < SIZE && lc >= 0 && lc < SIZE &&
      board[mr][mc] && owner(board[mr][mc]) !== o &&
      !board[lr][lc]
    ) {
      captures.push({ from: [r, c], to: [lr, lc], captured: [mr, mc] });
    }
  }
  return captures;
}

/** Get all simple (non-capture) moves for a piece at (r,c) */
function getSimpleMovesForPiece(board, r, c) {
  const piece = board[r][c];
  if (!piece) return [];
  const king = isKing(piece);
  const o = owner(piece);
  const moves = [];

  const dirs = king
    ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
    : o === 'p1'
      ? [[-1, -1], [-1, 1]]
      : [[1, -1], [1, 1]];

  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && !board[nr][nc]) {
      moves.push({ from: [r, c], to: [nr, nc] });
    }
  }
  return moves;
}

/** Get all captures available to a player */
function getAllCaptures(board, player) {
  const captures = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (owner(board[r][c]) === player) {
        captures.push(...getCapturesForPiece(board, r, c));
      }
    }
  }
  return captures;
}

/** Get all legal moves for a player (captures are mandatory) */
function getAllMoves(board, player) {
  const captures = getAllCaptures(board, player);
  if (captures.length > 0) return { moves: captures, mustCapture: true };

  const simple = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (owner(board[r][c]) === player) {
        simple.push(...getSimpleMovesForPiece(board, r, c));
      }
    }
  }
  return { moves: simple, mustCapture: false };
}

/** Apply a move to the board and return the new board */
function applyMove(board, move) {
  const newBoard = board.map(row => [...row]);
  const [fr, fc] = move.from;
  const [tr, tc] = move.to;
  let piece = newBoard[fr][fc];
  newBoard[fr][fc] = null;

  if (move.captured) {
    const [cr, cc] = move.captured;
    newBoard[cr][cc] = null;
  }

  // Promote if reaching back row
  piece = promote(piece, tr);
  newBoard[tr][tc] = piece;
  return newBoard;
}

/** Count pieces for a player */
function countPieces(board, player) {
  let count = 0;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (owner(board[r][c]) === player) count++;
    }
  }
  return count;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function Checkers({ roomCode, mySlot, myName, opponentName, socket, onExit }) {
  const [board, setBoard] = useState(createInitialBoard);
  const [currentTurn, setCurrentTurn] = useState('p1');
  const [winner, setWinner] = useState(null);
  const [isDraw, setIsDraw] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);

  // Selection & multi-jump state
  const [selectedPiece, setSelectedPiece] = useState(null);     // [r, c] or null
  const [legalTargets, setLegalTargets] = useState([]);          // array of move objects
  const [multiJumpPiece, setMultiJumpPiece] = useState(null);   // [r, c] during chain capture
  const [lastMove, setLastMove] = useState(null);                // { from, to }

  // Rematch
  const [rematchState, setRematchState] = useState(null);

  // Confetti window size
  const [windowDim, setWindowDim] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 0,
    height: typeof window !== 'undefined' ? window.innerHeight : 0,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () => setWindowDim({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isMyTurn = currentTurn === mySlot;
  const isGameOver = winner || isDraw;

  // ─── Derived: which pieces must capture (for pulse effect) ─────────────────

  const mustCapturePieces = React.useMemo(() => {
    if (isGameOver || !isMyTurn) return new Set();
    const captures = getAllCaptures(board, mySlot);
    if (captures.length === 0) return new Set();
    const set = new Set();
    for (const cap of captures) {
      set.add(`${cap.from[0]},${cap.from[1]}`);
    }
    return set;
  }, [board, mySlot, isMyTurn, isGameOver]);

  // ─── Check win/draw (only called by the player who moved) ──────────────────

  const checkGameEnd = useCallback((currentBoard, nextPlayer) => {
    // Check if the next player has any pieces
    if (countPieces(currentBoard, nextPlayer) === 0) {
      const winnerSlot = nextPlayer === 'p1' ? 'p2' : 'p1';
      setWinner(winnerSlot);
      socket.emit('end_game', { code: roomCode, winner: winnerSlot, draw: false });
      return true;
    }

    // Check if the next player has any legal moves
    const { moves } = getAllMoves(currentBoard, nextPlayer);
    if (moves.length === 0) {
      // No moves — the player who blocked them wins
      const winnerSlot = nextPlayer === 'p1' ? 'p2' : 'p1';
      setWinner(winnerSlot);
      socket.emit('end_game', { code: roomCode, winner: winnerSlot, draw: false });
      return true;
    }

    return false;
  }, [roomCode, socket]);

  // ─── Socket listeners ──────────────────────────────────────────────────────

  useEffect(() => {
    if (!socket) return;

    const handleGameStateUpdate = ({ gameState }) => {
      setBoard(gameState.board);
      setCurrentTurn(gameState.currentTurn);
      if (gameState.lastMove) setLastMove(gameState.lastMove);
      // Clear local selection state when opponent moves
      setSelectedPiece(null);
      setLegalTargets([]);
      setMultiJumpPiece(null);
    };

    const handleGameEnded = ({ winner: gameWinner, draw }) => {
      if (draw) setIsDraw(true);
      else setWinner(gameWinner);
    };

    const handleRematchRequested = () => {
      setRematchState(prev => (prev === 'requesting' ? 'requesting' : 'incoming'));
    };

    const handleRematchAccepted = () => {
      setBoard(createInitialBoard());
      setCurrentTurn('p1');
      setWinner(null);
      setIsDraw(false);
      setGameStarted(false);
      setRematchState(null);
      setSelectedPiece(null);
      setLegalTargets([]);
      setMultiJumpPiece(null);
      setLastMove(null);
    };

    socket.on('game_state_update', handleGameStateUpdate);
    socket.on('game_ended', handleGameEnded);
    socket.on('rematch_requested', handleRematchRequested);
    socket.on('rematch_accepted', handleRematchAccepted);

    if (!gameStarted) {
      socket.emit('start_game', {
        code: roomCode,
        gameType: 'checkers',
        initialGameState: {
          board: createInitialBoard(),
          currentTurn: 'p1',
        },
      });
      setGameStarted(true);
    }

    return () => {
      socket.off('game_state_update', handleGameStateUpdate);
      socket.off('game_ended', handleGameEnded);
      socket.off('rematch_requested', handleRematchRequested);
      socket.off('rematch_accepted', handleRematchAccepted);
    };
  }, [socket, roomCode, gameStarted]);

  // ─── Click handler ─────────────────────────────────────────────────────────

  const handleSquareClick = (r, c) => {
    if (!isMyTurn || isGameOver) return;

    const clickedPiece = board[r][c];
    const clickedOwner = owner(clickedPiece);

    // If we're in the middle of a multi-jump, only allow clicking valid jump targets
    if (multiJumpPiece) {
      const target = legalTargets.find(m => m.to[0] === r && m.to[1] === c);
      if (target) {
        executeMove(target, true);
      }
      // Can't select a different piece during multi-jump
      return;
    }

    // If clicking own piece → select it
    if (clickedOwner === mySlot) {
      // If mandatory captures exist, only allow selecting pieces that can capture
      const allCaptures = getAllCaptures(board, mySlot);
      const hasMandatoryCaptures = allCaptures.length > 0;

      if (hasMandatoryCaptures) {
        const pieceCaps = allCaptures.filter(m => m.from[0] === r && m.from[1] === c);
        if (pieceCaps.length === 0) return; // Can't select this piece — it has no captures
        setSelectedPiece([r, c]);
        setLegalTargets(pieceCaps);
      } else {
        const pieceMoves = getSimpleMovesForPiece(board, r, c);
        if (pieceMoves.length === 0) return;
        setSelectedPiece([r, c]);
        setLegalTargets(pieceMoves);
      }
      return;
    }

    // If clicking a legal target → make the move
    if (selectedPiece) {
      const target = legalTargets.find(m => m.to[0] === r && m.to[1] === c);
      if (target) {
        executeMove(target, false);
        return;
      }
    }

    // Click on empty non-target square → deselect
    setSelectedPiece(null);
    setLegalTargets([]);
  };

  const executeMove = (move, isChainJump) => {
    const newBoard = applyMove(board, move);
    const [tr, tc] = move.to;

    // Check for chain captures (multi-jump)
    if (move.captured) {
      const furtherCaptures = getCapturesForPiece(newBoard, tr, tc);
      if (furtherCaptures.length > 0) {
        // Continue the multi-jump — don't switch turns yet
        setBoard(newBoard);
        setSelectedPiece([tr, tc]);
        setLegalTargets(furtherCaptures);
        setMultiJumpPiece([tr, tc]);
        setLastMove({ from: move.from, to: move.to });
        audioSynth.playPlaceSound();

        // Sync intermediate state (still same player's turn)
        socket.emit('game_move', {
          code: roomCode,
          move: { from: move.from, to: move.to, captured: move.captured, player: mySlot, chainContinues: true },
          newGameState: { board: newBoard, currentTurn: currentTurn, lastMove: { from: move.from, to: move.to } },
        });
        return;
      }
    }

    // Move complete — switch turns
    const nextTurn = currentTurn === 'p1' ? 'p2' : 'p1';
    setBoard(newBoard);
    setCurrentTurn(nextTurn);
    setSelectedPiece(null);
    setLegalTargets([]);
    setMultiJumpPiece(null);
    setLastMove({ from: move.from, to: move.to });
    audioSynth.playPlaceSound();

    socket.emit('game_move', {
      code: roomCode,
      move: { from: move.from, to: move.to, captured: move.captured || null, player: mySlot, chainContinues: false },
      newGameState: { board: newBoard, currentTurn: nextTurn, lastMove: { from: move.from, to: move.to } },
    });

    // Only the mover checks for game end
    checkGameEnd(newBoard, nextTurn);
  };

  // ─── Rematch handlers ──────────────────────────────────────────────────────

  const handleRequestRematch = () => {
    setRematchState('requesting');
    socket.emit('request_rematch', { code: roomCode });
  };

  const handleAcceptRematch = () => {
    socket.emit('request_rematch', { code: roomCode });
  };

  // ─── Board rendering helpers ───────────────────────────────────────────────

  // Flip board for p2 so their pieces are at the bottom
  const isFlipped = mySlot === 'p2';

  const getDisplayCoords = (r, c) => {
    if (isFlipped) return [SIZE - 1 - r, SIZE - 1 - c];
    return [r, c];
  };

  // Build the set of legal target coords for highlighting
  const legalTargetSet = new Set(legalTargets.map(m => `${m.to[0]},${m.to[1]}`));
  const legalCaptureSet = new Set(
    legalTargets.filter(m => m.captured).map(m => `${m.to[0]},${m.to[1]}`)
  );

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex min-h-dvh flex-col bg-dark-base text-white font-mono">
      {winner === mySlot && (
        <div className="fixed inset-0 pointer-events-none z-50">
          <Confetti
            width={windowDim.width}
            height={windowDim.height}
            recycle={false}
            numberOfPieces={400}
            gravity={0.15}
          />
        </div>
      )}

      {/* Header */}
      <header className="bg-dark-panel border-b border-white/10 px-4 py-3">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <h2 className="text-sm font-semibold uppercase tracking-wider">Checkers</h2>
          <button
            onClick={onExit}
            className="text-xs text-white/60 hover:text-white transition-colors"
          >
            ← Back to Lobby
          </button>
        </div>
      </header>

      {/* Main game area */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-6">
        {/* Turn indicator or result */}
        {isGameOver ? (
          <div className="mb-6 text-center">
            <h3
              className="font-spicy text-4xl mb-2"
              style={{ color: winner === mySlot ? '#D6F24C' : isDraw ? '#38BDF8' : '#CF005A' }}
            >
              {isDraw ? 'Draw!' : winner === mySlot ? 'You Win!' : 'You Lose'}
            </h3>
            <p className="text-sm text-white/70">
              {isDraw ? 'No one wins this round' : `${winner === mySlot ? myName : opponentName} wins`}
            </p>
          </div>
        ) : (
          <div className="mb-6 text-center">
            <p className="text-sm uppercase tracking-wider text-white/50">
              {isMyTurn ? 'Your turn' : `${opponentName}'s turn`}
            </p>
            {isMyTurn && mustCapturePieces.size > 0 && (
              <p className="mt-1 text-xs text-brand-pink font-semibold animate-pulse">
                You must capture!
              </p>
            )}
            <div className="mt-2 flex items-center justify-center">
              <div className={`h-2 w-2 rounded-full ${isMyTurn ? 'bg-dark-accent' : 'bg-white/30'}`} />
            </div>
          </div>
        )}

        {/* Piece counts */}
        <div className="flex items-center gap-6 mb-4 text-xs text-white/60">
          <div className="flex items-center gap-2">
            <span
              className="inline-block w-3 h-3 rounded-full"
              style={{ backgroundColor: '#CF005A' }}
            />
            <span>{countPieces(board, 'p1')}</span>
          </div>
          <span className="text-white/30">vs</span>
          <div className="flex items-center gap-2">
            <span
              className="inline-block w-3 h-3 rounded-full"
              style={{ backgroundColor: '#38BDF8' }}
            />
            <span>{countPieces(board, 'p2')}</span>
          </div>
        </div>

        {/* Board */}
        <div className="ck-board-wrapper mb-10">
          <div className="ck-board">
            {Array.from({ length: SIZE * SIZE }, (_, idx) => {
              const domR = Math.floor(idx / SIZE);
              const domC = idx % SIZE;
              const [r, c] = getDisplayCoords(domR, domC);
              const isLightSquare = (r + c) % 2 === 0;
              const cell = board[r][c];
              const cellOwner = owner(cell);

              const isSelected = selectedPiece && selectedPiece[0] === r && selectedPiece[1] === c;
              const isTarget = legalTargetSet.has(`${r},${c}`);
              const isCaptureTarget = legalCaptureSet.has(`${r},${c}`);
              const isLastMoveSquare = lastMove &&
                ((lastMove.from[0] === r && lastMove.from[1] === c) ||
                  (lastMove.to[0] === r && lastMove.to[1] === c));
              const isMustCapture = mustCapturePieces.has(`${r},${c}`);

              const squareClasses = [
                'ck-square',
                isLightSquare ? 'light' : 'dark',
                isSelected ? 'selected' : '',
                isLastMoveSquare && !isSelected ? 'last-move' : '',
              ].filter(Boolean).join(' ');

              return (
                <div
                  key={`${domR}-${domC}`}
                  className={squareClasses}
                  onClick={() => !isLightSquare && handleSquareClick(r, c)}
                >
                  {/* Coordinate labels */}
                  {domC === 0 && (
                    <span className="ck-coord rank">{SIZE - r}</span>
                  )}
                  {domR === SIZE - 1 && (
                    <span className="ck-coord file">{String.fromCharCode(97 + c)}</span>
                  )}

                  {/* Legal move dot */}
                  {isTarget && !cell && (
                    <div className={`ck-dot${isCaptureTarget ? ' capture' : ''}`} />
                  )}

                  {/* Piece */}
                  {cell && (
                    <div className={`ck-piece ${cellOwner}${isMustCapture ? ' ck-must-capture' : ''}`}>
                      {isKing(cell) && <span className="ck-crown">♛</span>}
                    </div>
                  )}

                  {/* Capture ring on occupied target square */}
                  {isTarget && cell && (
                    <div className="ck-dot capture" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Rematch controls */}
        {isGameOver && (
          <div className="flex flex-col items-center gap-3">
            {rematchState === null && (
              <button
                onClick={handleRequestRematch}
                className="rounded-lg bg-brand-pink px-6 py-3 text-sm font-semibold uppercase tracking-wide text-white transition-all hover:bg-opacity-90"
              >
                Request Rematch
              </button>
            )}
            {rematchState === 'requesting' && (
              <p className="text-sm text-white/60 animate-pulse">Waiting for partner...</p>
            )}
            {rematchState === 'incoming' && (
              <div className="flex flex-col items-center gap-3">
                <p className="text-sm font-semibold text-dark-accent">Partner wants a rematch!</p>
                <button
                  onClick={handleAcceptRematch}
                  className="rounded-lg bg-dark-accent px-6 py-3 text-sm font-semibold uppercase tracking-wide text-dark-base transition-all hover:bg-opacity-90"
                >
                  Accept Rematch ✓
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="flex h-12 items-center justify-center bg-dark-panel border-t border-white/10">
        <span className="font-mono text-xs text-white/40 flex items-center gap-2">
          You are {myName}
          <span
            className="inline-block w-3 h-3 rounded-full"
            style={{ backgroundColor: mySlot === 'p1' ? '#CF005A' : '#38BDF8' }}
          />
        </span>
      </footer>
    </div>
  );
}
