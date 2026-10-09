import React, { useState, useEffect, useCallback } from 'react';
import LeaveButton from '../ui/LeaveButton';
import { audioSynth } from '../../utils/audio';
import GameOverlay from '../ui/GameOverlay';
import './Checkers.css';
import starCreamSvg from '../../assets/home/whitestar-v3.svg';
import starYellowSvg from '../../assets/home/yellowstar-v3.svg';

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
  const [showInfo, setShowInfo] = useState(false);

  // Selection & multi-jump state
  const [selectedPiece, setSelectedPiece] = useState(null);     // [r, c] or null
  const [legalTargets, setLegalTargets] = useState([]);          // array of move objects
  const [multiJumpPiece, setMultiJumpPiece] = useState(null);   // [r, c] during chain capture
  const [lastMove, setLastMove] = useState(null);                // { from, to }

  // Rematch
  const [rematchState, setRematchState] = useState(null);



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
    <div className="flex min-h-dvh w-full flex-col bg-cream text-ink font-rubik relative overflow-hidden">
      <GameOverlay
        winner={winner}
        mySlot={mySlot}
        myName={myName}
        opponentName={opponentName}
        isDraw={isDraw}
        rematchState={rematchState}
        onRequestRematch={handleRequestRematch}
        onAcceptRematch={handleAcceptRematch}
        onExit={onExit}
      />

      {/* Global Background Stars */}
      <div className="absolute inset-0 pointer-events-none z-0">
        {/* Existing stars */}
        <img src={starCreamSvg} alt="" className="absolute" style={{ left: '18%', top: '85%', width: '16px', transform: 'rotate(-15deg)' }} />
        <img src={starCreamSvg} alt="" className="absolute hidden lg:block" style={{ left: '82%', top: '15%', width: '16px', transform: 'rotate(-15deg)' }} />
        <img src={starCreamSvg} alt="" className="absolute" style={{ left: '5%', top: '65%', width: '16px', transform: 'rotate(-15deg)' }} />
        <img src={starCreamSvg} alt="" className="absolute hidden lg:block" style={{ left: '45%', top: '75%', width: '16px', transform: 'rotate(-15deg)' }} />
        <img src={starCreamSvg} alt="" className="absolute" style={{ left: '92%', top: '60%', width: '16px', transform: 'rotate(-15deg)' }} />
        <img src={starCreamSvg} alt="" className="absolute" style={{ left: '12%', top: '8%', width: '16px', transform: 'rotate(-15deg)' }} />
        <img src={starYellowSvg} alt="" className="absolute" style={{ left: '8%', top: '30%', width: '22px', transform: 'rotate(20deg)' }} />
        <img src={starYellowSvg} alt="" className="absolute" style={{ left: '75%', top: '35%', width: '22px', transform: 'rotate(20deg)' }} />
        <img src={starYellowSvg} alt="" className="absolute" style={{ left: '60%', top: '90%', width: '22px', transform: 'rotate(20deg)' }} />
        
        {/* New added stars */}
        <img src={starCreamSvg} alt="" className="absolute" style={{ left: '85%', top: '82%', width: '14px', transform: 'rotate(45deg)' }} />
        <img src={starCreamSvg} alt="" className="absolute" style={{ left: '25%', top: '22%', width: '18px', transform: 'rotate(-30deg)' }} />
        <img src={starYellowSvg} alt="" className="absolute hidden lg:block" style={{ left: '35%', top: '12%', width: '20px', transform: 'rotate(10deg)' }} />
        <img src={starYellowSvg} alt="" className="absolute" style={{ left: '88%', top: '45%', width: '24px', transform: 'rotate(-25deg)' }} />
        <img src={starCreamSvg} alt="" className="absolute" style={{ left: '50%', top: '5%', width: '15px', transform: 'rotate(60deg)' }} />
      </div>

      {/* Header */}
      <header className="flex justify-between items-center px-6 relative z-10 shrink-0 w-full pt-4 pb-2 mx-auto max-w-5xl">
        <h2 className="font-black uppercase text-2xl tracking-tight">Checkers</h2>
        <LeaveButton onClick={onExit} />
      </header>

      {/* Main game area */}
      <main className="flex-1 w-full max-w-5xl mx-auto flex flex-col lg:flex-row items-center justify-center p-4 gap-8 relative z-10">
        
        {/* Player 2 (Top/Right in desktop) */}
        <div className={`flex items-center gap-3 shrink-0 order-1 lg:order-3 z-20 px-4 py-2 lg:ml-2 rounded-full border-[3px] border-ink bg-cream shadow-[4px_4px_0_var(--ink)] transition-all duration-200 ease-out relative ${currentTurn === 'p2' && !isGameOver ? '-translate-y-2 shadow-[8px_8px_0_var(--ink)]' : 'opacity-80 grayscale-[20%]'}`}>
          <div className="flex items-center justify-center w-8 h-8 rounded-full border-2 border-ink bg-[#38BDF8]">
             <span className="w-3 h-3 bg-ink rounded-full" />
          </div>
          <span className="font-black uppercase text-sm">{mySlot === 'p2' ? myName : opponentName}</span>
          <span className="font-bold text-xs bg-[#38BDF8] text-ink px-2 py-0.5 rounded-md border-2 border-ink">{countPieces(board, 'p2')} left</span>
          
          {/* Turn Sticker for P2 */}
          {currentTurn === 'p2' && !isGameOver && (
            <div 
              className={`absolute -top-3 -right-2 ${mustCapturePieces.size > 0 && mySlot === 'p2' ? 'bg-coral text-cream' : 'bg-yellow text-ink'} font-black text-[10px] uppercase px-2 py-0.5 border-2 border-ink shadow-[2px_2px_0_var(--ink)] rotate-[8deg] z-10`} 
            >
              {mustCapturePieces.size > 0 && mySlot === 'p2' ? '! MUST CAPTURE' : mySlot === 'p2' ? 'YOUR TURN' : 'TURN'}
            </div>
          )}
        </div>

        {/* Board Container */}
        <div className="ck-board-wrapper order-2 relative z-10 lg:mt-0">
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
                  {domC === 0 && (
                    <span className="ck-coord rank">{SIZE - r}</span>
                  )}
                  {domR === SIZE - 1 && (
                    <span className="ck-coord file">{String.fromCharCode(97 + c)}</span>
                  )}

                  {isTarget && !cell && (
                    <div className={`ck-dot${isCaptureTarget ? ' capture' : ''}`} />
                  )}

                  {cell && (
                    <div className={`ck-piece ${cellOwner}${isMustCapture ? ' ck-must-capture' : ''}`}>
                      {isKing(cell) && (
                        <svg className="ck-crown" viewBox="0 0 24 24" fill="currentColor" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round">
                          <path d="M2 20h20M4 17l2-11 4 4 2-8 2 8 4-4 2 11H4z" />
                        </svg>
                      )}
                    </div>
                  )}

                  {isTarget && cell && (
                    <div className="ck-dot capture" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Player 1 (Bottom/Left in desktop) */}
        <div className={`flex items-center gap-3 shrink-0 order-3 lg:order-1 z-20 px-4 py-2 mt-2 lg:mt-0 rounded-full border-[3px] border-ink bg-cream shadow-[4px_4px_0_var(--ink)] transition-all duration-200 ease-out relative ${currentTurn === 'p1' && !isGameOver ? '-translate-y-2 shadow-[8px_8px_0_var(--ink)]' : 'opacity-80 grayscale-[20%]'}`}>
          <div className="flex items-center justify-center w-8 h-8 rounded-full border-2 border-ink bg-coral">
             <span className="w-3 h-3 bg-ink rounded-full" />
          </div>
          <span className="font-black uppercase text-sm">{mySlot === 'p1' ? myName : opponentName}</span>
          <span className="font-bold text-xs bg-coral text-ink px-2 py-0.5 rounded-md border-2 border-ink">{countPieces(board, 'p1')} left</span>
          
          {/* Turn Sticker for P1 */}
          {currentTurn === 'p1' && !isGameOver && (
            <div 
              className={`absolute -top-3 -right-2 ${mustCapturePieces.size > 0 && mySlot === 'p1' ? 'bg-coral text-cream' : 'bg-yellow text-ink'} font-black text-[10px] uppercase px-2 py-0.5 border-2 border-ink shadow-[2px_2px_0_var(--ink)] rotate-[8deg] z-10`} 
            >
              {mustCapturePieces.size > 0 && mySlot === 'p1' ? '! MUST CAPTURE' : mySlot === 'p1' ? 'YOUR TURN' : 'TURN'}
            </div>
          )}
        </div>
      </main>

      {/* Info Button - Bottom Left */}
      <button
        onClick={() => setShowInfo(true)}
        className="fixed bottom-6 left-6 z-50 w-12 h-12 rounded-full bg-yellow border-[3px] border-ink flex items-center justify-center shadow-[4px_4px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)] transition-all cursor-pointer"
        aria-label="How to play"
      >
        <span className="font-black text-2xl text-ink">?</span>
      </button>

      {/* Info Modal */}
      {showInfo && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/70 backdrop-blur-sm p-4">
          <div className="bg-cream border-[4px] border-ink p-6 rounded-xl shadow-[8px_8px_0_var(--ink)] max-w-sm w-full relative">
            <button 
              onClick={() => setShowInfo(false)}
              className="absolute -top-4 -right-4 w-10 h-10 bg-brand-pink border-[3px] border-ink rounded-full flex items-center justify-center text-white font-black hover:bg-red-500 shadow-[2px_2px_0_var(--ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
              aria-label="Close"
            >
              X
            </button>
            <h3 className="font-black text-xl uppercase mb-3 text-ink">How to Play</h3>
            <p className="text-sm font-medium text-ink/80 leading-relaxed space-y-2">
              <span className="block mb-2">Move your pieces diagonally forward to dark squares. Jump over opponent&apos;s pieces to capture them.</span>
              <span className="block mb-2">If a capture is available, you <strong>must</strong> take it (!).</span>
              <span className="block">Reach the opposite end of the board to be crowned a King, which can move and capture diagonally in both directions!</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
