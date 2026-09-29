import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Confetti from 'react-confetti';
import {
  Bomb,
  Flag,
  Pickaxe,
  RotateCcw,
  Trophy,
  Users,
  Timer,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { audioSynth } from '../../utils/audio';
import './Minesweeper.css';

const GRID_SIZE = 10;
const TOTAL_CELLS = 100;
const MINE_COUNT = 15;
const SAFE_CELLS_COUNT = TOTAL_CELLS - MINE_COUNT; // 85

const NUMBER_COLORS = {
  1: '#5B8DEF', // cyan-blue
  2: '#38BDF8', // emerald
  3: '#F87171', // coral-red
  4: '#C084FC', // purple
  5: '#FBBF24', // amber
  6: '#2DD4BF', // teal
  7: '#F472B6', // pink
  8: '#E2E8F0', // light-gray
};

// Create empty 10x10 board structure
function createInitialBoard() {
  const grid = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    const row = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      row.push({
        r,
        c,
        isMine: false,
        adjacentMines: 0,
        revealed: false,
        flagged: false,
        revealedBy: null,
      });
    }
    grid.push(row);
  }
  return grid;
}

// Get all valid 8 neighbors of a cell
function getNeighbors(r, c) {
  const neighbors = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
        neighbors.push({ r: nr, c: nc });
      }
    }
  }
  return neighbors;
}

// Seed 15 mines guaranteeing first tapped cell is safe and opens a 0-cell cluster
function seedMinesOnFirstTap(board, safeR, safeC) {
  const newBoard = board.map((row) => row.map((cell) => ({ ...cell })));

  // Exclude the clicked cell and its 8 neighbors from having mines
  const protectedCoords = new Set();
  protectedCoords.add(`${safeR},${safeC}`);
  for (const n of getNeighbors(safeR, safeC)) {
    protectedCoords.add(`${n.r},${n.c}`);
  }

  // Candidate cells for mines
  const candidates = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (!protectedCoords.has(`${r},${c}`)) {
        candidates.push({ r, c });
      }
    }
  }

  // Shuffle candidates (Fisher-Yates)
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  // Place 15 mines
  for (let i = 0; i < MINE_COUNT && i < candidates.length; i++) {
    const { r, c } = candidates[i];
    newBoard[r][c].isMine = true;
  }

  // If candidate count was less than MINE_COUNT (rare/fallback), place remaining mines anywhere not safeR,safeC
  let currentMineCount = newBoard.flat().filter((cell) => cell.isMine).length;
  if (currentMineCount < MINE_COUNT) {
    for (const n of getNeighbors(safeR, safeC)) {
      if (currentMineCount >= MINE_COUNT) break;
      newBoard[n.r][n.c].isMine = true;
      currentMineCount++;
    }
  }

  // Compute adjacent mines count for each cell
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (newBoard[r][c].isMine) continue;
      let count = 0;
      for (const n of getNeighbors(r, c)) {
        if (newBoard[n.r][n.c].isMine) count++;
      }
      newBoard[r][c].adjacentMines = count;
    }
  }

  return newBoard;
}

export default function Minesweeper({
  roomCode,
  mySlot,
  myName,
  opponentName,
  socket,
  onExit,
  mode = 'turn', // 'turn' | 'coop'
  initialGameState = null,
}) {
  const isCoop = mode === 'coop';

  // Board state
  const [board, setBoard] = useState(() => initialGameState?.board || createInitialBoard());
  const [minesSeeded, setMinesSeeded] = useState(() => Boolean(initialGameState?.minesSeeded));
  const [currentTurn, setCurrentTurn] = useState(() => initialGameState?.currentTurn || 'p1');
  const [gameStatus, setGameStatus] = useState(() => initialGameState?.gameStatus || 'playing'); // 'playing' | 'won' | 'lost' | 'draw'
  const [winner, setWinner] = useState(() => initialGameState?.winner || null);
  const [trippedMine, setTrippedMine] = useState(() => initialGameState?.trippedMine || null);

  // Local interaction mode: 'dig' | 'flag'
  const [inputMode, setInputMode] = useState('dig');
  const [gameStarted, setGameStarted] = useState(false);
  const [rematchState, setRematchState] = useState(null); // null | 'requesting' | 'incoming'

  // Long press timer for mobile flagging
  const longPressTimerRef = useRef(null);
  const longPressTriggeredRef = useRef(false);

  // Co-op timer
  const [startTime, setStartTime] = useState(Date.now());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Confetti window dimensions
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

  // Co-op timer effect
  useEffect(() => {
    if (!isCoop || gameStatus !== 'playing') return;
    const timer = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [isCoop, gameStatus, startTime]);

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const isMyTurn = isCoop || currentTurn === mySlot;
  const isGameOver = gameStatus !== 'playing';

  // Statistics
  const stats = useMemo(() => {
    let revealedSafe = 0;
    let flagsCount = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = board[r][c];
        if (cell.revealed && !cell.isMine) revealedSafe++;
        if (cell.flagged && !cell.revealed) flagsCount++;
      }
    }
    return {
      revealedSafe,
      flagsCount,
      remainingMines: Math.max(0, MINE_COUNT - flagsCount),
      completionPercent: Math.round((revealedSafe / SAFE_CELLS_COUNT) * 100),
    };
  }, [board]);

  // Socket communication
  useEffect(() => {
    if (!socket) return;

    const handleGameStateUpdate = ({ move: _m, gameState }) => {
      if (!gameState) return;
      setBoard(gameState.board);
      setMinesSeeded(gameState.minesSeeded);
      setCurrentTurn(gameState.currentTurn);
      setGameStatus(gameState.gameStatus);
      setWinner(gameState.winner);
      setTrippedMine(gameState.trippedMine);

      if (gameState.action === 'dig') {
        if (gameState.gameStatus === 'lost') {
          audioSynth.playPlaceSound();
        } else {
          audioSynth.playPlaceSound();
        }
      } else if (gameState.action === 'flag') {
        audioSynth.playPlaceSound();
      }
    };

    const handleGameEnded = ({ winner: gameWinner, draw }) => {
      if (draw) {
        setGameStatus('draw');
        setWinner(null);
      } else if (isCoop && gameWinner === 'coop') {
        setGameStatus('won');
        setWinner('coop');
      } else if (isCoop && !gameWinner) {
        setGameStatus('lost');
        setWinner(null);
      } else {
        setGameStatus('won');
        setWinner(gameWinner);
      }
    };

    const handleRematchRequested = () => {
      setRematchState((prev) => (prev === 'requesting' ? 'requesting' : 'incoming'));
    };

    const handleRematchAccepted = () => {
      const freshBoard = createInitialBoard();
      setBoard(freshBoard);
      setMinesSeeded(false);
      setCurrentTurn('p1');
      setGameStatus('playing');
      setWinner(null);
      setTrippedMine(null);
      setStartTime(Date.now());
      setElapsedSeconds(0);
      setGameStarted(false);
      setRematchState(null);
    };

    socket.on('game_state_update', handleGameStateUpdate);
    socket.on('game_ended', handleGameEnded);
    socket.on('rematch_requested', handleRematchRequested);
    socket.on('rematch_accepted', handleRematchAccepted);

    if (!gameStarted) {
      const emptyBoard = createInitialBoard();
      socket.emit('start_game', {
        code: roomCode,
        gameType: isCoop ? 'minesweeper_coop' : 'minesweeper_turn',
        initialGameState: {
          board: emptyBoard,
          minesSeeded: false,
          currentTurn: 'p1',
          gameStatus: 'playing',
          winner: null,
          trippedMine: null,
          mode,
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
  }, [socket, roomCode, gameStarted, isCoop, mode]);

  // Execute flood-fill when revealing a 0-cell
  const floodFill = useCallback((workingBoard, startR, startC, moverSlot) => {
    const queue = [{ r: startR, c: startC }];
    const visited = new Set();
    visited.add(`${startR},${startC}`);

    workingBoard[startR][startC].revealed = true;
    workingBoard[startR][startC].revealedBy = moverSlot;
    workingBoard[startR][startC].flagged = false;

    while (queue.length > 0) {
      const { r, c } = queue.shift();
      const currentCell = workingBoard[r][c];

      // If current cell is 0, reveal all valid unrevealed neighbors
      if (currentCell.adjacentMines === 0 && !currentCell.isMine) {
        for (const n of getNeighbors(r, c)) {
          const key = `${n.r},${n.c}`;
          if (!visited.has(key)) {
            visited.add(key);
            const neighbor = workingBoard[n.r][n.c];
            if (!neighbor.isMine && !neighbor.revealed) {
              neighbor.revealed = true;
              neighbor.revealedBy = moverSlot;
              neighbor.flagged = false;
              if (neighbor.adjacentMines === 0) {
                queue.push({ r: n.r, c: n.c });
              }
            }
          }
        }
      }
    }
  }, []);

  // Handle revealing a cell (Dig)
  const handleDig = (r, c) => {
    if (isGameOver) return;
    if (!isCoop && !isMyTurn) return;

    const target = board[r][c];
    if (target.revealed || target.flagged) return;

    let workingBoard = board;
    let seededNow = minesSeeded;

    // Seed mines dynamically on the very first tap of the game
    if (!minesSeeded) {
      workingBoard = seedMinesOnFirstTap(board, r, c);
      seededNow = true;
      setMinesSeeded(true);
    } else {
      workingBoard = board.map((row) => row.map((cell) => ({ ...cell })));
    }

    const clicked = workingBoard[r][c];

    // CASE 1: TRIPPED A MINE!
    if (clicked.isMine) {
      clicked.revealed = true;
      clicked.revealedBy = mySlot;
      setTrippedMine({ r, c });

      // Reveal all mines on the board
      for (let row = 0; row < GRID_SIZE; row++) {
        for (let col = 0; col < GRID_SIZE; col++) {
          if (workingBoard[row][col].isMine) {
            workingBoard[row][col].revealed = true;
          }
        }
      }

      setBoard(workingBoard);
      audioSynth.playPlaceSound();

      if (isCoop) {
        // Co-op mode: shared loss
        setGameStatus('lost');
        setWinner(null);

        socket.emit('game_move', {
          code: roomCode,
          move: { type: 'dig', r, c, player: mySlot, isMine: true },
          newGameState: {
            board: workingBoard,
            minesSeeded: seededNow,
            currentTurn,
            gameStatus: 'lost',
            winner: null,
            trippedMine: { r, c },
            action: 'dig',
          },
        });

        socket.emit('end_game', { code: roomCode, winner: null, draw: false });
      } else {
        // Turn-based mode: current player loses, opponent wins!
        const winningPlayer = mySlot === 'p1' ? 'p2' : 'p1';
        setGameStatus('lost');
        setWinner(winningPlayer);

        socket.emit('game_move', {
          code: roomCode,
          move: { type: 'dig', r, c, player: mySlot, isMine: true },
          newGameState: {
            board: workingBoard,
            minesSeeded: seededNow,
            currentTurn,
            gameStatus: 'lost',
            winner: winningPlayer,
            trippedMine: { r, c },
            action: 'dig',
          },
        });

        socket.emit('end_game', { code: roomCode, winner: winningPlayer, draw: false });
      }
      return;
    }

    // CASE 2: SAFE CELL REVEAL
    floodFill(workingBoard, r, c, mySlot);
    audioSynth.playPlaceSound();

    // Count how many safe cells are now revealed
    let revealedSafeCount = 0;
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        if (workingBoard[row][col].revealed && !workingBoard[row][col].isMine) {
          revealedSafeCount++;
        }
      }
    }

    const isBoardCleared = revealedSafeCount === SAFE_CELLS_COUNT;
    let nextStatus = 'playing';
    let nextWinner = null;
    let nextTurn = currentTurn;

    if (isBoardCleared) {
      if (isCoop) {
        nextStatus = 'won';
        nextWinner = 'coop';
        setGameStatus('won');
        setWinner('coop');
        audioSynth.playFlipSound();
        socket.emit('end_game', { code: roomCode, winner: 'coop', draw: false });
      } else {
        nextStatus = 'draw';
        nextWinner = null;
        setGameStatus('draw');
        setWinner(null);
        audioSynth.playFlipSound();
        socket.emit('end_game', { code: roomCode, winner: null, draw: true });
      }
    } else if (!isCoop) {
      // In Turn-Based mode, turn passes to the other player
      nextTurn = currentTurn === 'p1' ? 'p2' : 'p1';
      setCurrentTurn(nextTurn);
    }

    setBoard(workingBoard);

    socket.emit('game_move', {
      code: roomCode,
      move: { type: 'dig', r, c, player: mySlot, isMine: false },
      newGameState: {
        board: workingBoard,
        minesSeeded: seededNow,
        currentTurn: nextTurn,
        gameStatus: nextStatus,
        winner: nextWinner,
        trippedMine: null,
        action: 'dig',
      },
    });
  };

  // Handle flagging/unflagging a cell (Allowed anytime by either player)
  const handleToggleFlag = (r, c) => {
    if (isGameOver) return;
    const target = board[r][c];
    if (target.revealed) return;

    const workingBoard = board.map((row) => row.map((cell) => ({ ...cell })));
    workingBoard[r][c].flagged = !workingBoard[r][c].flagged;

    setBoard(workingBoard);
    audioSynth.playPlaceSound();

    socket.emit('game_move', {
      code: roomCode,
      move: { type: 'flag', r, c, player: mySlot, flagged: workingBoard[r][c].flagged },
      newGameState: {
        board: workingBoard,
        minesSeeded,
        currentTurn,
        gameStatus,
        winner,
        trippedMine,
        action: 'flag',
      },
    });
  };

  // Main cell click handler
  const handleCellClick = (r, c) => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }

    if (inputMode === 'flag') {
      handleToggleFlag(r, c);
    } else {
      handleDig(r, c);
    }
  };

  // Touch start for mobile long-press flag
  const handleTouchStart = (r, c) => {
    longPressTriggeredRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      longPressTriggeredRef.current = true;
      handleToggleFlag(r, c);
      if (navigator.vibrate) {
        navigator.vibrate(40);
      }
    }, 380);
  };

  const handleTouchEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  // Rematch request/accept
  const handleRequestRematch = () => {
    setRematchState('requesting');
    socket.emit('request_rematch', { code: roomCode });
  };

  const handleAcceptRematch = () => {
    socket.emit('request_rematch', { code: roomCode });
  };

  // Player display names (properly fixed so P2's screen displays 007 for P1 and Babe (You) for P2)
  const p1DisplayName = mySlot === 'p1' ? `${myName} (You)` : opponentName;
  const p2DisplayName = mySlot === 'p2' ? `${myName} (You)` : opponentName;

  const showCelebration =
    (isCoop && winner === 'coop') ||
    (!isCoop && winner === mySlot) ||
    (!isCoop && gameStatus === 'draw');

  return (
    <div className="flex min-h-dvh flex-col bg-dark-base text-white font-mono select-none">
      {/* Confetti celebration */}
      {showCelebration && (
        <div className="fixed inset-0 pointer-events-none z-50">
          <Confetti
            width={windowDim.width}
            height={windowDim.height}
            recycle={false}
            numberOfPieces={350}
            gravity={0.16}
          />
        </div>
      )}

      {/* Top Header */}
      <header className="bg-dark-panel border-b border-white/10 px-4 py-3 shrink-0">
        <div className="flex items-center justify-between max-w-xl mx-auto">
          <div className="flex items-center gap-2">
            <span className="text-base">💣</span>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">Minesweeper</h2>
            <span
              className={`text-[10px] uppercase tracking-widest px-2 py-0.5 rounded font-bold ${
                isCoop
                  ? 'bg-dark-accent/20 text-dark-accent border border-dark-accent/40'
                  : 'bg-brand-pink/20 text-brand-pink border border-brand-pink/40'
              }`}
            >
              {isCoop ? 'Co-op' : 'Turn-Based'}
            </span>
          </div>
          <button
            onClick={onExit}
            className="text-xs text-white/60 hover:text-white transition-colors cursor-pointer"
          >
            ← Back to Lobby
          </button>
        </div>
      </header>

      {/* Main Game Content */}
      <main className="flex-1 flex flex-col items-center justify-between px-3 py-3 max-w-xl w-full mx-auto">
        {/* Status and Info Panel */}
        <section className="w-full flex flex-col items-center gap-2.5">
          {/* Top Stat Counters: Mines Remaining, Cleared %, Timer */}
          <div className="grid grid-cols-3 gap-2 w-full max-w-[380px]">
            {/* Mines Count */}
            <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-dark-panel border border-white/10 text-center">
              <span className="text-[10px] text-white/50 uppercase tracking-wider flex items-center gap-1">
                <Flag size={10} className="text-brand-pink" />
                Mines
              </span>
              <span className="text-sm sm:text-base font-bold text-white mt-0.5">
                {stats.remainingMines}
              </span>
            </div>

            {/* Cleared % */}
            <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-dark-panel border border-white/10 text-center">
              <span className="text-[10px] text-white/50 uppercase tracking-wider flex items-center gap-1">
                <Sparkles size={10} className="text-dark-accent" />
                Cleared
              </span>
              <span className="text-sm sm:text-base font-bold text-dark-accent mt-0.5">
                {stats.completionPercent}%
              </span>
            </div>

            {/* Timer / Turn Info */}
            <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-dark-panel border border-white/10 text-center">
              <span className="text-[10px] text-white/50 uppercase tracking-wider flex items-center gap-1">
                {isCoop ? <Timer size={10} className="text-brand-blue" /> : <Users size={10} />}
                {isCoop ? 'Time' : 'Turn'}
              </span>
              <span className="text-sm sm:text-base font-bold text-white mt-0.5 truncate max-w-full px-1">
                {isCoop ? formatTime(elapsedSeconds) : currentTurn === mySlot ? 'You' : opponentName}
              </span>
            </div>
          </div>

          {/* Player Cards (In Turn-Based Mode) */}
          {!isCoop && (
            <div className="grid grid-cols-2 gap-2.5 w-full max-w-[380px]">
              <div
                className={`flex items-center justify-between p-2 rounded-xl border transition-all ${
                  currentTurn === 'p1' && !isGameOver
                    ? 'border-brand-pink bg-brand-pink/10 shadow-[0_0_10px_rgba(207,0,90,0.25)]'
                    : 'border-white/10 bg-dark-panel'
                }`}
              >
                <div className="truncate">
                  <p className="text-xs font-semibold truncate text-white">{p1DisplayName}</p>
                  <p className="text-[10px] text-white/40 uppercase">P1 • Pink</p>
                </div>
                {currentTurn === 'p1' && !isGameOver && (
                  <span className="h-2 w-2 rounded-full bg-brand-pink animate-ping shrink-0 ml-1" />
                )}
              </div>

              <div
                className={`flex items-center justify-between p-2 rounded-xl border transition-all ${
                  currentTurn === 'p2' && !isGameOver
                    ? 'border-brand-blue bg-brand-blue/10 shadow-[0_0_10px_rgba(162,171,115,0.25)]'
                    : 'border-white/10 bg-dark-panel'
                }`}
              >
                <div className="truncate">
                  <p className="text-xs font-semibold truncate text-white">{p2DisplayName}</p>
                  <p className="text-[10px] text-white/40 uppercase">P2 • Blue</p>
                </div>
                {currentTurn === 'p2' && !isGameOver && (
                  <span className="h-2 w-2 rounded-full bg-brand-blue animate-ping shrink-0 ml-1" />
                )}
              </div>
            </div>
          )}

          {/* Status Message Banner */}
          <div className="min-h-[40px] flex flex-col items-center justify-center text-center">
            {isGameOver ? (
              <div className="animate-in fade-in">
                {isCoop ? (
                  gameStatus === 'won' ? (
                    <div>
                      <h3 className="font-spicy text-2xl font-bold text-dark-accent">
                        Board 100% Cleared! 🎉
                      </h3>
                      <p className="text-xs text-white/70">
                        Incredible teamwork! You both cleared all 85 safe tiles in {formatTime(elapsedSeconds)}!
                      </p>
                    </div>
                  ) : (
                    <div>
                      <h3 className="font-spicy text-2xl font-bold text-brand-pink flex items-center justify-center gap-1.5">
                        <AlertTriangle size={20} />
                        Mine Exploded! 💥
                      </h3>
                      <p className="text-xs text-white/70">
                        A mine was tripped! You both lose this round.
                      </p>
                    </div>
                  )
                ) : gameStatus === 'draw' ? (
                  <div>
                    <h3 className="font-spicy text-2xl font-bold text-cream">
                      Board Safely Cleared! 🤝
                    </h3>
                    <p className="text-xs text-white/70">
                      Both players survived without tripping a mine! Shared win.
                    </p>
                  </div>
                ) : winner === mySlot ? (
                  <div>
                    <h3 className="font-spicy text-2xl font-bold text-dark-accent">
                      You Won! 🎉
                    </h3>
                    <p className="text-xs text-white/70">
                      {opponentName} hit a mine!
                    </p>
                  </div>
                ) : (
                  <div>
                    <h3 className="font-spicy text-2xl font-bold text-brand-pink">
                      You Hit A Mine! 💥
                    </h3>
                    <p className="text-xs text-white/70">
                      {opponentName} wins this round!
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    isMyTurn ? 'bg-dark-accent animate-ping' : 'bg-white/30'
                  }`}
                />
                <p className="text-xs uppercase tracking-wider font-semibold text-white/80">
                  {isCoop
                    ? 'Both players can tap freely — work together!'
                    : isMyTurn
                    ? 'Your Turn — choose a tile carefully!'
                    : `${opponentName}'s Turn...`}
                </p>
              </div>
            )}
          </div>

          {/* Action Tool Toggle: Dig vs Flag (Crucial for mobile ergonomics) */}
          {!isGameOver && (
            <div className="flex items-center justify-center gap-2 w-full max-w-[300px]">
              <button
                type="button"
                onClick={() => setInputMode('dig')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  inputMode === 'dig'
                    ? 'bg-dark-accent text-dark-base shadow-[2px_2px_0px_0px_rgba(255,255,255,0.2)]'
                    : 'bg-dark-panel text-white/60 hover:text-white border border-white/10'
                }`}
              >
                <Pickaxe size={14} />
                <span>Dig</span>
              </button>

              <button
                type="button"
                onClick={() => setInputMode('flag')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  inputMode === 'flag'
                    ? 'bg-brand-pink text-white shadow-[2px_2px_0px_0px_rgba(255,255,255,0.2)]'
                    : 'bg-dark-panel text-white/60 hover:text-white border border-white/10'
                }`}
              >
                <Flag size={14} />
                <span>Flag</span>
              </button>
            </div>
          )}
        </section>

        {/* 10x10 Grid Board */}
        <div className="w-full flex items-center justify-center my-auto py-2">
          <div className="w-full max-w-[360px] sm:max-w-[400px] aspect-square rounded-2xl bg-[#1c1917] p-2 sm:p-2.5 border-2 border-white/10 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.6)] flex items-center justify-center">
            <div className="grid grid-cols-10 gap-1 w-full h-full">
              {board.map((row, r) =>
                row.map((cell, c) => {
                  const isTripped = trippedMine && trippedMine.r === r && trippedMine.c === c;

                  // 1. Cell is revealed
                  if (cell.revealed) {
                    if (cell.isMine) {
                      return (
                        <div
                          key={`cell-${r}-${c}`}
                          className={`aspect-square rounded-md sm:rounded-lg flex items-center justify-center text-xs sm:text-sm font-bold select-none ${
                            isTripped
                              ? 'bg-brand-pink text-white border-2 border-white shadow-[0_0_12px_rgba(207,0,90,0.8)] bomb-shake-anim z-10'
                              : 'bg-brand-pink/20 text-brand-pink border border-brand-pink/30'
                          }`}
                        >
                          <Bomb size={15} className={isTripped ? 'animate-bounce' : ''} />
                        </div>
                      );
                    }

                    // Safe revealed cell
                    return (
                      <div
                        key={`cell-${r}-${c}`}
                        className="aspect-square rounded-md sm:rounded-lg bg-dark-base/80 border border-white/5 flex items-center justify-center font-mono font-bold text-xs sm:text-sm select-none tile-reveal-anim"
                        style={{
                          color: NUMBER_COLORS[cell.adjacentMines] || 'transparent',
                        }}
                      >
                        {cell.adjacentMines > 0 ? cell.adjacentMines : ''}
                      </div>
                    );
                  }

                  // 2. Cell is unrevealed & flagged
                  if (cell.flagged) {
                    return (
                      <button
                        key={`cell-${r}-${c}`}
                        type="button"
                        onClick={() => handleCellClick(r, c)}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          handleToggleFlag(r, c);
                        }}
                        onTouchStart={() => handleTouchStart(r, c)}
                        onTouchEnd={handleTouchEnd}
                        className="aspect-square rounded-md sm:rounded-lg bg-dark-panel border border-dark-accent/40 flex items-center justify-center text-dark-accent shadow-[1px_1px_0px_0px_rgba(0,0,0,0.4)] cursor-pointer hover:border-dark-accent transition-all active:scale-95"
                      >
                        <Flag size={14} className="flag-pop-anim text-dark-accent" />
                      </button>
                    );
                  }

                  // 3. Cell is unrevealed & unflagged
                  return (
                    <button
                      key={`cell-${r}-${c}`}
                      type="button"
                      disabled={isGameOver || (!isCoop && !isMyTurn && inputMode !== 'flag')}
                      onClick={() => handleCellClick(r, c)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        handleToggleFlag(r, c);
                      }}
                      onTouchStart={() => handleTouchStart(r, c)}
                      onTouchEnd={handleTouchEnd}
                      className={`aspect-square rounded-md sm:rounded-lg bg-[#27231f] border border-white/15 flex items-center justify-center shadow-[1px_1px_0px_0px_rgba(0,0,0,0.5)] transition-all ${
                        isGameOver
                          ? 'opacity-60 cursor-not-allowed'
                          : !isCoop && !isMyTurn && inputMode !== 'flag'
                          ? 'opacity-80 cursor-not-allowed'
                          : 'cursor-pointer hover:border-white/40 hover:bg-[#2f2b26] active:scale-95'
                      }`}
                    />
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Rematch Controls or Mobile Hint */}
        <section className="w-full flex flex-col items-center gap-2.5 pt-1">
          {isGameOver ? (
            <div className="flex flex-col items-center gap-2.5 w-full max-w-xs animate-in fade-in">
              {rematchState === null && (
                <button
                  type="button"
                  onClick={handleRequestRematch}
                  className="w-full py-3 px-4 rounded-xl bg-brand-pink hover:bg-brand-pink/90 text-white font-semibold text-xs uppercase tracking-wider transition-all shadow-[3px_3px_0px_0px_rgba(0,0,0,0.5)] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer flex items-center justify-center gap-2"
                >
                  <RotateCcw size={14} />
                  <span>Request Rematch</span>
                </button>
              )}

              {rematchState === 'requesting' && (
                <div className="flex items-center gap-2 text-xs text-white/70 animate-pulse py-2">
                  <RotateCcw size={14} className="animate-spin" />
                  <span>Waiting for {opponentName} to accept...</span>
                </div>
              )}

              {rematchState === 'incoming' && (
                <div className="flex flex-col items-center gap-2 w-full">
                  <p className="text-xs font-semibold text-dark-accent">
                    {opponentName} requested a rematch!
                  </p>
                  <button
                    type="button"
                    onClick={handleAcceptRematch}
                    className="w-full py-3 px-4 rounded-xl bg-dark-accent hover:bg-dark-accent/90 text-dark-base font-bold text-xs uppercase tracking-wider transition-all shadow-[3px_3px_0px_0px_rgba(0,0,0,0.5)] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
                  >
                    Accept Rematch ✓
                  </button>
                </div>
              )}
            </div>
          ) : (
            <p className="text-[11px] text-white/40 text-center max-w-xs">
              {inputMode === 'dig'
                ? 'Tap to dig tiles. Long-press or switch to Flag mode to mark suspected mines.'
                : 'Flag mode active: tap any tile to place or remove a flag.'}
            </p>
          )}
        </section>
      </main>

      {/* Footer Identity Bar */}
      <footer className="flex h-11 items-center justify-between px-4 bg-dark-panel border-t border-white/10 shrink-0 text-xs text-white/50">
        <span className="flex items-center gap-1.5">
          <span
            className={`inline-block w-2.5 h-2.5 rounded-full ${
              mySlot === 'p1' ? 'bg-brand-pink' : 'bg-brand-blue'
            }`}
          />
          <span>
            You: <strong className="text-white font-medium">{myName}</strong> ({mySlot.toUpperCase()})
          </span>
        </span>
        <span className="text-white/40 font-mono">
          {stats.revealedSafe}/{SAFE_CELLS_COUNT} safe
        </span>
      </footer>
    </div>
  );
}
