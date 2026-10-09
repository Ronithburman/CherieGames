import React, { useState, useEffect, useRef, useCallback } from 'react';
import LeaveButton from '../ui/LeaveButton';
import Confetti from 'react-confetti';
import { audioSynth } from '../../utils/audio';
import { Info } from 'lucide-react';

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

  const [showInfo, setShowInfo] = useState(false);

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
  
  const p1Name = mySlot === 'p1' ? `${myName} (You)` : opponentName;
  const p2Name = mySlot === 'p2' ? `${myName} (You)` : opponentName;
  const p1Progress = mySlot === 'p1' ? myProgress : theirProgress;
  const p2Progress = mySlot === 'p2' ? myProgress : theirProgress;

  const activeValue =
    selectedCell && grid[selectedCell.row] ? grid[selectedCell.row][selectedCell.col] : null;

  return (
    <div className="flex min-h-dvh w-full flex-col bg-[#0F172A] bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:40px_40px] text-ink font-rubik relative overflow-hidden select-none">
      {winner === mySlot && (
        <div className="fixed inset-0 pointer-events-none z-50">
          <Confetti
            width={windowDim.width}
            height={windowDim.height}
            recycle={false}
            numberOfPieces={400}
            gravity={0.15}
            colors={['#FFCB47', '#FC4F49', '#FFFFFF', '#38BDF8']}
          />
        </div>
      )}

      {/* Header */}
      <header className="flex justify-between items-center px-6 relative z-10 shrink-0 w-full pt-6 pb-4 mx-auto max-w-5xl">
        <h2 className="font-black uppercase text-2xl tracking-tight text-cream drop-shadow-[2px_2px_0_var(--ink)]">
          Mini Sudoku
        </h2>
        <LeaveButton onClick={onExit} shadowColor="#FFFFFF" />
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto flex flex-col items-center justify-center px-4 pt-2 pb-20 sm:pb-24 gap-4 relative z-10">

        {/* Winner Banner */}
        {winner && (
          <div className="bg-cream border-[4px] border-ink p-4 rounded-xl shadow-[8px_8px_0_var(--ink)] text-center w-full max-w-[420px] mb-2 animate-in fade-in z-20">
            <h3
              className="font-black text-2xl uppercase mb-3 text-ink"
            >
              {winner === mySlot ? '🏆 You Solved It First!' : `Partner Won (${opponentName})`}
            </h3>

            {rematchState === null && (
              <button
                onClick={handleRequestRematch}
                className="w-full rounded-lg bg-yellow border-[3px] border-ink px-6 py-3 text-lg font-black uppercase tracking-wide text-ink transition-all shadow-[4px_4px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_var(--ink)] hover:bg-[#F6D56A]"
              >
                Play Again
              </button>
            )}

            {rematchState === 'requesting' && (
              <p className="text-sm font-bold text-ink/70 animate-pulse mt-2">
                ⏳ Waiting for partner to accept...
              </p>
            )}

            {rematchState === 'incoming' && (
              <div className="flex flex-col items-center gap-2 mt-2">
                <p className="text-sm font-black text-coral uppercase">
                  Partner wants to play again!
                </p>
                <button
                  onClick={handleRequestRematch}
                  className="w-full rounded-lg bg-coral border-[3px] border-ink px-6 py-3 text-lg font-black uppercase tracking-wide text-white transition-all shadow-[4px_4px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_var(--ink)] hover:bg-red-400"
                >
                  Accept ✓
                </button>
              </div>
            )}
          </div>
        )}

        {/* Player Pills with Progress Bars */}
        <div className="flex flex-col w-full max-w-[420px] gap-4 z-20 mx-auto">
          
          {/* Player 1 - CORAL */}
          <div className="flex flex-col w-full">
            <div className="flex items-center self-start gap-2 px-3 py-1.5 mb-2 rounded-full border-[3px] border-ink bg-cream text-ink shadow-[4px_4px_0_#FC4F49] relative z-10">
              <div className="flex items-center justify-center w-4 h-4 rounded-full bg-coral border-[2px] border-ink"></div>
              <span className="font-black uppercase text-[11px] sm:text-xs truncate flex-1">{p1Name}</span>
            </div>
            <div className="h-6 w-full bg-cream border-[3px] border-ink rounded-full overflow-hidden shadow-[4px_4px_0_#FC4F49] relative">
              <div className="h-full bg-coral transition-all duration-300 border-r-[3px] border-ink" style={{ width: `${p1Progress}%` }}></div>
              <span className="absolute inset-0 flex items-center justify-center text-[11px] font-black text-ink z-10 mix-blend-hard-light">
                {p1Progress}%
              </span>
            </div>
          </div>

          {/* Player 2 - YELLOW */}
          <div className="flex flex-col w-full">
            <div className="flex items-center self-start gap-2 px-3 py-1.5 mb-2 rounded-full border-[3px] border-ink bg-cream text-ink shadow-[4px_4px_0_#F6D56A] relative z-10">
              <div className="flex items-center justify-center w-4 h-4 rounded-full bg-yellow border-[2px] border-ink"></div>
              <span className="font-black uppercase text-[11px] sm:text-xs truncate flex-1">{p2Name}</span>
            </div>
            <div className="h-6 w-full bg-cream border-[3px] border-ink rounded-full overflow-hidden shadow-[4px_4px_0_#F6D56A] relative">
              <div className="h-full bg-yellow transition-all duration-300 border-r-[3px] border-ink" style={{ width: `${p2Progress}%` }}></div>
              <span className="absolute inset-0 flex items-center justify-center text-[11px] font-black text-ink z-10 mix-blend-hard-light">
                {p2Progress}%
              </span>
            </div>
          </div>

        </div>

        {/* Main Cream Panel for Game */}
        <div className="bg-cream border-[4px] border-ink p-4 sm:p-5 rounded-2xl shadow-[8px_8px_0_#38BDF8] w-full max-w-[420px] flex flex-col gap-5 relative z-10 mt-2">
          
          {/* Board Grid */}
          <div className="border-[3px] border-ink bg-ink rounded-lg overflow-hidden relative shadow-[4px_4px_0_var(--ink)]">
            <div className="grid grid-cols-6 gap-[2px]">
              {grid.map((row, r) =>
                row.map((cell, c) => {
                  const isGiven = puzzle[r][c] !== 0;
                  const key = `${r}-${c}`;
                  const isError = errors[key];
                  const isSelected = selectedCell?.row === r && selectedCell?.col === c;

                  const isSameRow = selectedCell?.row === r;
                  const isSameCol = selectedCell?.col === c;
                  const isSameBlock = selectedCell &&
                    Math.floor(r / 2) === Math.floor(selectedCell.row / 2) &&
                    Math.floor(c / 3) === Math.floor(selectedCell.col / 3);
                  const isRelated = (isSameRow || isSameCol || isSameBlock) && !isSelected;

                  const isSameDigit = activeValue && cell !== 0 && cell === activeValue && !isSelected;

                  const addBorderRight = (c + 1) % 3 === 0 && c < 5;
                  const addBorderBottom = (r + 1) % 2 === 0 && r < 5;

                  let bgClass = 'bg-white';
                  if (isSelected) bgClass = 'bg-yellow';
                  else if (isError) bgClass = 'bg-coral';
                  else if (isSameDigit) bgClass = 'bg-[#7DD3FC]';
                  else if (isRelated) bgClass = 'bg-[#FFF8EA]'; // lighter cream
                  else if (isGiven) bgClass = 'bg-[#EAEAEA]'; // subtle gray

                  let textClass = 'text-ink font-rubik';
                  if (isError || isSelected || isSameDigit) {
                    textClass = 'text-ink font-black';
                  } else if (!isGiven) {
                    textClass = 'text-[#38BDF8] font-black'; // user entered text is blue
                  } else {
                    textClass = 'text-ink/60 font-bold'; // given numbers are muted
                  }

                  return (
                    <div
                      key={key}
                      onClick={() => handleCellClick(r, c)}
                      className={`w-full aspect-square flex items-center justify-center cursor-pointer text-2xl sm:text-3xl transition-colors ${bgClass} ${textClass} ${addBorderRight ? 'border-r-[4px] border-ink' : ''} ${addBorderBottom ? 'border-b-[4px] border-ink' : ''}`}
                    >
                      {cell !== 0 ? cell : ''}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Chunky Numpad */}
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-6 gap-2">
              {[1, 2, 3, 4, 5, 6].map(num => (
                <button
                  key={num}
                  disabled={!selectedCell || puzzle[selectedCell.row][selectedCell.col] !== 0 || !!winner}
                  onClick={() => handleNumberPadClick(num)}
                  className="h-12 sm:h-14 bg-white border-[3px] border-ink rounded-lg shadow-[4px_4px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_var(--ink)] hover:bg-yellow flex items-center justify-center font-rubik font-black text-xl text-ink disabled:shadow-none disabled:translate-x-[4px] disabled:translate-y-[4px] disabled:bg-zinc-300 disabled:text-zinc-500 disabled:border-ink disabled:cursor-not-allowed transition-all"
                >
                  {num}
                </button>
              ))}
            </div>
            <button
              disabled={!selectedCell || puzzle[selectedCell.row][selectedCell.col] !== 0 || !!winner}
              onClick={() => handleNumberPadClick(0)}
              className="w-full h-12 sm:h-14 bg-coral border-[3px] border-ink rounded-lg shadow-[4px_4px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_var(--ink)] hover:bg-red-400 flex items-center justify-center font-rubik font-black text-lg text-white disabled:shadow-none disabled:translate-x-[4px] disabled:translate-y-[4px] disabled:bg-zinc-300 disabled:text-zinc-500 disabled:border-ink disabled:cursor-not-allowed transition-all uppercase tracking-widest"
            >
              ERASE
            </button>
          </div>
        </div>

      </main>

      {/* Info Button - Bottom Left */}
      <button
        onClick={() => setShowInfo(true)}
        className="fixed bottom-6 left-6 z-50 w-12 h-12 rounded-full bg-yellow border-[3px] border-ink flex items-center justify-center shadow-[4px_4px_0_#F6D56A] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#F6D56A] transition-all cursor-pointer"
        aria-label="How to play"
      >
        <span className="font-black text-2xl text-ink drop-shadow-[1px_1px_0_rgba(0,0,0,0.1)]">?</span>
      </button>

      {/* Info Modal */}
      {showInfo && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-ink/70 backdrop-blur-sm">
          <div className="bg-cream border-[4px] border-ink rounded-2xl p-6 max-w-sm w-full shadow-[8px_8px_0_var(--ink)] relative transform rotate-1">
            <button
              onClick={() => setShowInfo(false)}
              className="absolute -top-4 -right-4 w-10 h-10 bg-brand-pink border-[3px] border-ink rounded-full flex items-center justify-center text-white font-black hover:bg-red-500 shadow-[2px_2px_0_var(--ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer z-10 transition-all"
            >
              <span className="font-black text-xl text-white leading-none mb-1">x</span>
            </button>
            <h3 className="font-black text-3xl uppercase mb-4 text-ink tracking-tight">How to Play</h3>
            <ul className="space-y-4 font-rubik font-bold text-ink/80 text-lg">
              <li className="flex items-start gap-3">
                <span className="text-pink-500 font-black text-2xl leading-none">1.</span>
                <span>Select a cell and use the numpad or your keyboard to enter a digit (1-6).</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-pink-500 font-black text-2xl leading-none">2.</span>
                <span>Each row, column, and 2x3 block must contain the digits 1-6 exactly once.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-pink-500 font-black text-2xl leading-none">3.</span>
                <span>Race against your opponent to fill the board correctly!</span>
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
