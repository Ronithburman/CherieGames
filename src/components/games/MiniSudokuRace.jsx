import React, { useState, useEffect, useRef, useCallback } from 'react';
import Confetti from 'react-confetti';
import { audioSynth } from '../../utils/audio';
import './MiniSudokuRace.css';

// ─── 6x6 Mini Sudoku Puzzle Generator ──────────────────────────────────────────

const BASE_SOLUTIONS = [
  [
    [1, 2, 3, 4, 5, 6],
    [4, 5, 6, 1, 2, 3],
    [2, 3, 1, 5, 6, 4],
    [5, 6, 4, 2, 3, 1],
    [3, 1, 2, 6, 4, 5],
    [6, 4, 5, 3, 1, 2],
  ],
  [
    [3, 4, 5, 6, 1, 2],
    [6, 1, 2, 3, 4, 5],
    [1, 2, 3, 4, 5, 6],
    [4, 5, 6, 1, 2, 3],
    [2, 3, 4, 5, 6, 1],
    [5, 6, 1, 2, 3, 4],
  ],
  [
    [5, 2, 4, 3, 6, 1],
    [3, 6, 1, 2, 5, 4],
    [1, 5, 2, 4, 3, 6],
    [4, 3, 6, 5, 1, 2],
    [6, 4, 3, 1, 2, 5],
    [2, 1, 5, 6, 4, 3],
  ],
];

function makeRng(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

function solve6(board) {
  let count = 0;
  let firstSol = null;

  function isValid(b, r, c, val) {
    for (let i = 0; i < 6; i++) {
      if (b[r][i] === val || b[i][c] === val) return false;
    }
    const br = Math.floor(r / 2) * 2;
    const bc = Math.floor(c / 3) * 3;
    for (let dr = 0; dr < 2; dr++) {
      for (let dc = 0; dc < 3; dc++) {
        if (b[br + dr][bc + dc] === val) return false;
      }
    }
    return true;
  }

  function backtrack(b) {
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        if (b[r][c] === 0) {
          for (let v = 1; v <= 6; v++) {
            if (isValid(b, r, c, v)) {
              b[r][c] = v;
              backtrack(b);
              b[r][c] = 0;
              if (count > 1) return;
            }
          }
          return;
        }
      }
    }
    count++;
    if (!firstSol) firstSol = b.map(row => [...row]);
  }

  backtrack(board.map(r => [...r]));
  return { count, firstSol };
}

function generateMiniSudoku(seed = 12345) {
  const rand = makeRng(seed);
  const baseSol = BASE_SOLUTIONS[Math.floor(rand() * BASE_SOLUTIONS.length)];
  let sol = baseSol.map(r => [...r]);

  // 1. Permute digits 1-6
  const digits = [1, 2, 3, 4, 5, 6];
  for (let i = digits.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [digits[i], digits[j]] = [digits[j], digits[i]];
  }
  const digitMap = {};
  for (let i = 1; i <= 6; i++) digitMap[i] = digits[i - 1];
  sol = sol.map(row => row.map(v => digitMap[v]));

  // 2. Swap rows within 2-row bands
  for (let band = 0; band < 3; band++) {
    if (rand() > 0.5) {
      const r1 = band * 2;
      const r2 = band * 2 + 1;
      const temp = sol[r1];
      sol[r1] = sol[r2];
      sol[r2] = temp;
    }
  }

  // 3. Swap cols within 3-col bands
  for (let band = 0; band < 2; band++) {
    const cols = [0, 1, 2];
    for (let i = cols.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [cols[i], cols[j]] = [cols[j], cols[i]];
    }
    const oldSol = sol.map(r => [...r]);
    for (let r = 0; r < 6; r++) {
      for (let i = 0; i < 3; i++) {
        sol[r][band * 3 + i] = oldSol[r][band * 3 + cols[i]];
      }
    }
  }

  // 4. Create puzzle by digging cells down to target clues (~15)
  let p = sol.map(r => [...r]);
  let cells = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      cells.push([r, c]);
    }
  }

  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }

  let clues = 36;
  const targetClues = 15;
  for (const [r, c] of cells) {
    if (clues <= targetClues) break;
    const temp = p[r][c];
    p[r][c] = 0;
    if (solve6(p).count === 1) {
      clues--;
    } else {
      p[r][c] = temp;
    }
  }

  return { puzzle: p, solution: sol };
}

function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function MiniSudokuRace({
  roomCode,
  mySlot,
  clientId,
  myName,
  opponentName,
  socket,
  onExit,
  initialGameState,
}) {
  // Shared seed to ensure both players get identical boards
  const [seed, setSeed] = useState(() => initialGameState?.seed || 12345);
  const [{ puzzle, solution }, setGameData] = useState(() =>
    initialGameState?.puzzle && initialGameState?.solution
      ? { puzzle: initialGameState.puzzle, solution: initialGameState.solution }
      : generateMiniSudoku(initialGameState?.seed || 12345)
  );

  const [grid, setGrid] = useState(() => puzzle.map(row => [...row]));
  const [selectedCell, setSelectedCell] = useState(null); // { row, col }
  const [errors, setErrors] = useState({});
  const [progress, setProgress] = useState({ [clientId]: 0 });
  const [winner, setWinner] = useState(null);
  const [rematchState, setRematchState] = useState(null); // null | 'requesting' | 'incoming'
  const [startTime, setStartTime] = useState(Date.now());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const hasStartedRef = useRef(false);
  const [windowDim, setWindowDim] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 0,
    height: typeof window !== 'undefined' ? window.innerHeight : 0,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () =>
      setWindowDim({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Timer: increment while game is active
  useEffect(() => {
    if (winner) return;
    const timer = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [startTime, winner]);

  const totalCells = 36;
  const filledCells = puzzle.flat().filter(v => v !== 0).length;
  const emptyCells = Math.max(1, totalCells - filledCells);

  const calcProgress = useCallback(
    currentGrid => {
      let correct = 0;
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 6; c++) {
          if (puzzle[r][c] === 0 && currentGrid[r][c] === solution[r][c]) {
            correct++;
          }
        }
      }
      return Math.round((correct / emptyCells) * 100);
    },
    [puzzle, solution, emptyCells]
  );

  // Apply value to cell
  const handleCellValue = useCallback(
    (row, col, value) => {
      if (puzzle[row][col] !== 0 || winner) return;

      const num = parseInt(value, 10);
      if (value !== 0 && value !== '' && (isNaN(num) || num < 1 || num > 6)) return;

      const newGrid = grid.map(r => [...r]);
      const nextVal = num || 0;
      newGrid[row][col] = nextVal;

      const newErrors = { ...errors };
      const key = `${row}-${col}`;
      if (nextVal !== 0 && solution[row][col] !== nextVal) {
        newErrors[key] = true;
      } else {
        delete newErrors[key];
      }

      setGrid(newGrid);
      setErrors(newErrors);

      if (nextVal !== 0) {
        audioSynth.playPlaceSound();
      }

      const myProgress = calcProgress(newGrid);
      setProgress(prev => ({ ...prev, [clientId]: myProgress }));

      socket?.emit('race_progress', {
        code: roomCode,
        clientId,
        progress: myProgress,
      });

      // Victory condition
      if (myProgress === 100) {
        setWinner(mySlot);
        audioSynth.playMatchSound();
        socket?.emit('end_game', { code: roomCode, winner: mySlot, draw: false });
      }
    },
    [puzzle, winner, grid, errors, solution, calcProgress, clientId, socket, roomCode, mySlot]
  );

  // Keyboard navigation & inputs
  useEffect(() => {
    const handleKeyDown = e => {
      if (winner) return;

      if (!selectedCell) {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', '1', '2', '3', '4', '5', '6'].includes(e.key)) {
          // Find first open cell to select
          for (let r = 0; r < 6; r++) {
            for (let c = 0; c < 6; c++) {
              if (puzzle[r][c] === 0) {
                setSelectedCell({ row: r, col: c });
                return;
              }
            }
          }
        }
        return;
      }

      const { row, col } = selectedCell;

      if (e.key >= '1' && e.key <= '6') {
        e.preventDefault();
        handleCellValue(row, col, parseInt(e.key, 10));
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault();
        handleCellValue(row, col, 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedCell(prev => ({ row: (prev.row + 5) % 6, col: prev.col }));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedCell(prev => ({ row: (prev.row + 1) % 6, col: prev.col }));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSelectedCell(prev => ({ row: prev.row, col: (prev.col + 5) % 6 }));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSelectedCell(prev => ({ row: prev.row, col: (prev.col + 1) % 6 }));
      } else if (e.key === 'Escape') {
        setSelectedCell(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCell, winner, puzzle, handleCellValue]);

  // Socket communication
  useEffect(() => {
    if (!socket) return;

    const handleRaceProgressUpdate = ({ clientId: updaterId, progress: p }) => {
      setProgress(prev => ({ ...prev, [updaterId]: p }));
    };

    const handleGameEnded = ({ winner: gameWinner }) => {
      setWinner(gameWinner);
    };

    const handleRematchRequested = () => {
      setRematchState(prev => (prev === 'requesting' ? 'requesting' : 'incoming'));
    };

    const handleRematchAccepted = ({ seed: newSeed }) => {
      const effectiveSeed = newSeed || Date.now();
      const freshData = generateMiniSudoku(effectiveSeed);
      setSeed(effectiveSeed);
      setGameData(freshData);
      setGrid(freshData.puzzle.map(row => [...row]));
      setSelectedCell(null);
      setErrors({});
      setProgress({ [clientId]: 0 });
      setWinner(null);
      setRematchState(null);
      setStartTime(Date.now());
      setElapsedSeconds(0);

      if (mySlot === 'p1') {
        socket.emit('start_game', {
          code: roomCode,
          gameType: 'mini_sudoku',
          initialGameState: {
            seed: effectiveSeed,
            puzzle: freshData.puzzle,
            solution: freshData.solution,
            progress: {},
          },
        });
      }
    };

    socket.on('race_progress_update', handleRaceProgressUpdate);
    socket.on('game_ended', handleGameEnded);
    socket.on('rematch_requested', handleRematchRequested);
    socket.on('rematch_accepted', handleRematchAccepted);

    // Initial game launch sync
    if (!hasStartedRef.current) {
      hasStartedRef.current = true;
      const initialSeed = initialGameState?.seed || Date.now();
      const fresh = initialGameState?.puzzle && initialGameState?.solution
        ? { puzzle: initialGameState.puzzle, solution: initialGameState.solution }
        : generateMiniSudoku(initialSeed);

      if (!initialGameState?.puzzle) {
        setSeed(initialSeed);
        setGameData(fresh);
        setGrid(fresh.puzzle.map(row => [...row]));
      }

      if (mySlot === 'p1') {
        socket.emit('start_game', {
          code: roomCode,
          gameType: 'mini_sudoku',
          initialGameState: {
            seed: initialSeed,
            puzzle: fresh.puzzle,
            solution: fresh.solution,
            progress: {},
          },
        });
      }
    }

    return () => {
      socket.off('race_progress_update', handleRaceProgressUpdate);
      socket.off('game_ended', handleGameEnded);
      socket.off('rematch_requested', handleRematchRequested);
      socket.off('rematch_accepted', handleRematchAccepted);
    };
  }, [socket, roomCode, clientId, mySlot, initialGameState]);

  const handleRequestRematch = () => {
    setRematchState('requesting');
    socket?.emit('request_rematch', { code: roomCode });
  };

  const handleCellClick = (r, c) => {
    if (winner) return;
    setSelectedCell({ row: r, col: c });
  };

  const handleNumberPadClick = num => {
    if (!selectedCell || winner) return;
    const { row, col } = selectedCell;
    handleCellValue(row, col, num);
  };

  const myProgress = progress[clientId] || 0;
  const theirClientId = Object.keys(progress).find(id => id !== clientId);
  const theirProgress = theirClientId ? progress[theirClientId] || 0 : 0;

  const activeValue =
    selectedCell && grid[selectedCell.row] ? grid[selectedCell.row][selectedCell.col] : null;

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
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-pink flex items-center gap-1.5">
              <span>⚡</span> Mini Sudoku (6x6)
            </h2>
            <span className="text-xs bg-white/10 text-white/70 px-2 py-0.5 rounded font-mono">
              ⏱️ {formatTime(elapsedSeconds)}
            </span>
          </div>
          <button
            onClick={onExit}
            className="text-xs text-white/60 hover:text-white transition-colors"
          >
            ← Back to Lobby
          </button>
        </div>
      </header>

      {/* Dual Progress Bars */}
      <div className="bg-dark-panel border-b border-white/10 px-4 py-3">
        <div className="max-w-2xl mx-auto space-y-2.5">
          <div>
            <div className="flex justify-between text-xs text-white/70 mb-1">
              <span className="font-semibold text-brand-pink">You ({myName})</span>
              <span>{myProgress}%</span>
            </div>
            <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-brand-pink transition-all duration-300"
                style={{ width: `${myProgress}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs text-white/70 mb-1">
              <span className="font-semibold text-dark-accent">Partner ({opponentName})</span>
              <span>{theirProgress}%</span>
            </div>
            <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-dark-accent transition-all duration-300"
                style={{ width: `${theirProgress}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Winner Banner */}
      {winner && (
        <div className="bg-dark-panel border-b border-white/10 px-4 py-4 text-center animate-in fade-in">
          <h3
            className="font-spicy text-3xl mb-1"
            style={{ color: winner === mySlot ? '#D6F24C' : '#CF005A' }}
          >
            {winner === mySlot ? '🏆 You Solved It First!' : `Partner Won (${opponentName})`}
          </h3>
          <p className="text-xs text-white/60 mb-3">
            Completed in <span className="text-white font-bold">{formatTime(elapsedSeconds)}</span>
          </p>

          {rematchState === null && (
            <button
              onClick={handleRequestRematch}
              className="rounded-lg bg-brand-pink px-6 py-2 text-sm font-semibold uppercase tracking-wide text-white transition-all hover:opacity-90 shadow-md"
            >
              Play Again
            </button>
          )}

          {rematchState === 'requesting' && (
            <p className="text-sm text-white/60 animate-pulse">
              ⏳ Waiting for partner to accept...
            </p>
          )}

          {rematchState === 'incoming' && (
            <div className="flex flex-col items-center gap-2">
              <p className="text-sm font-semibold text-dark-accent">
                Partner wants to play again!
              </p>
              <button
                onClick={handleRequestRematch}
                className="rounded-lg px-6 py-2 text-sm font-semibold uppercase tracking-wide text-dark-base transition-all hover:opacity-90 shadow-md"
                style={{ backgroundColor: '#D6F24C' }}
              >
                Accept ✓ Play Again
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Grid Area */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-5 gap-5">
        <div className="mini-sudoku-board">
          {grid.map((row, r) =>
            row.map((cell, c) => {
              const isGiven = puzzle[r][c] !== 0;
              const key = `${r}-${c}`;
              const isError = errors[key];
              const isSelected = selectedCell?.row === r && selectedCell?.col === c;

              // Related highlight: same row, col, or 2x3 block
              const isSameRow = selectedCell?.row === r;
              const isSameCol = selectedCell?.col === c;
              const isSameBlock =
                selectedCell &&
                Math.floor(r / 2) === Math.floor(selectedCell.row / 2) &&
                Math.floor(c / 3) === Math.floor(selectedCell.col / 3);
              const isRelated = (isSameRow || isSameCol || isSameBlock) && !isSelected;

              // Same digit highlight
              const isSameDigit =
                activeValue && cell !== 0 && cell === activeValue && !isSelected;

              // 2x3 block dividers
              const borderRClass =
                (c + 1) % 3 === 0 && c < 5
                  ? 'border-r-block'
                  : c === 5
                  ? 'border-r-none'
                  : '';
              const borderBClass =
                (r + 1) % 2 === 0 && r < 5
                  ? 'border-b-block'
                  : r === 5
                  ? 'border-b-none'
                  : '';

              let cellClass = `mini-sudoku-cell ${borderRClass} ${borderBClass}`;
              if (isGiven) cellClass += ' is-given';
              else cellClass += ' is-player';

              if (isSelected) cellClass += ' is-selected';
              else if (isError) cellClass += ' is-error';
              else if (isSameDigit) cellClass += ' is-same-digit';
              else if (isRelated) cellClass += ' is-related';

              return (
                <div
                  key={key}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleCellClick(r, c)}
                  className={cellClass}
                  aria-label={`Row ${r + 1} Column ${c + 1}, Value ${cell || 'Empty'}`}
                >
                  {cell !== 0 ? cell : ''}
                </div>
              );
            })
          )}
        </div>

        {/* Number Pad (1–6 + Erase) */}
        <div className="mini-numpad">
          {[1, 2, 3, 4, 5, 6].map(num => (
            <button
              key={num}
              type="button"
              disabled={!selectedCell || puzzle[selectedCell.row][selectedCell.col] !== 0 || !!winner}
              onClick={() => handleNumberPadClick(num)}
              className="mini-numpad-btn"
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            disabled={!selectedCell || puzzle[selectedCell.row][selectedCell.col] !== 0 || !!winner}
            onClick={() => handleNumberPadClick(0)}
            className="mini-numpad-btn erase-btn"
            title="Erase cell"
          >
            ⌫
          </button>
        </div>

        {/* Tip / helper notice */}
        <div className="text-[11px] text-white/40 text-center max-w-xs">
          Tap a cell then press <span className="text-white/70">1–6</span> or use your keyboard. Solve first to win!
        </div>
      </main>

      {/* Footer */}
      <footer className="flex h-11 items-center justify-center bg-dark-panel border-t border-white/10">
        <span className="text-xs text-white/40">
          Playing as {myName} — race against {opponentName}!
        </span>
      </footer>
    </div>
  );
}
