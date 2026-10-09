import React, { useState, useEffect, useCallback } from 'react';
import LeaveButton from '../ui/LeaveButton';
import { useRematch } from '../../hooks/useRematch';
import GameOverlay from '../ui/GameOverlay';
import { audioSynth } from '../../utils/audio';
import { Info } from 'lucide-react';

// ─── Sudoku Puzzle Generator ───────────────────────────────────────────────────

function generateSudoku() {
  const base = [
    [5, 3, 0, 0, 7, 0, 0, 0, 0],
    [6, 0, 0, 1, 9, 5, 0, 0, 0],
    [0, 9, 8, 0, 0, 0, 0, 6, 0],
    [8, 0, 0, 0, 6, 0, 0, 0, 3],
    [4, 0, 0, 8, 0, 3, 0, 0, 1],
    [7, 0, 0, 0, 2, 0, 0, 0, 6],
    [0, 6, 0, 0, 0, 0, 2, 8, 0],
    [0, 0, 0, 4, 1, 9, 0, 0, 5],
    [0, 0, 0, 0, 8, 0, 0, 7, 9],
  ];
  const solution = [
    [5, 3, 4, 6, 7, 8, 9, 1, 2],
    [6, 7, 2, 1, 9, 5, 3, 4, 8],
    [1, 9, 8, 3, 4, 2, 5, 6, 7],
    [8, 5, 9, 7, 6, 1, 4, 2, 3],
    [4, 2, 6, 8, 5, 3, 7, 9, 1],
    [7, 1, 3, 9, 2, 4, 8, 5, 6],
    [9, 6, 1, 5, 3, 7, 2, 8, 4],
    [2, 8, 7, 4, 1, 9, 6, 3, 5],
    [3, 4, 5, 2, 8, 6, 1, 7, 9],
  ];
  return { puzzle: base, solution };
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function SudokuRace({ roomCode, mySlot, clientId, myName, opponentName, socket, onExit }) {
  const { puzzle, solution } = generateSudoku();

  const [grid, setGrid] = useState(puzzle.map(row => [...row]));
  const [selectedCell, setSelectedCell] = useState(null);
  const [errors, setErrors] = useState({});
  const [progress, setProgress] = useState({ [clientId]: 0 });
  const [gameStarted, setGameStarted] = useState(false);
  const [winner, setWinner] = useState(null);
  const [showInfo, setShowInfo] = useState(false);

  const { rematchState, requestRematch, acceptRematch } = useRematch(socket, roomCode, () => {
    setGrid(puzzle.map(row => [...row]));
    setErrors({});
    setProgress({ [clientId]: 0 });
    setWinner(null);
    setSelectedCell(null);
  });

  const totalCells = 81;
  const filledCells = puzzle.flat().filter(v => v !== 0).length;
  const emptyCells = totalCells - filledCells;

  const calcProgress = useCallback((currentGrid) => {
    let correct = 0;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (puzzle[r][c] === 0 && currentGrid[r][c] === solution[r][c]) {
          correct++;
        }
      }
    }
    return Math.round((correct / emptyCells) * 100);
  }, [puzzle, solution, emptyCells]);

  useEffect(() => {
    if (!socket) return;

    const handleRaceProgressUpdate = ({ clientId: updaterId, progress: p }) => {
      setProgress(prev => ({ ...prev, [updaterId]: p }));
    };

    const handleGameEnded = ({ winner: gameWinner }) => {
      setWinner(gameWinner);
    };

    socket.on('race_progress_update', handleRaceProgressUpdate);
    socket.on('game_ended', handleGameEnded);

    if (!gameStarted) {
      socket.emit('start_game', {
        code: roomCode,
        gameType: 'sudoku',
        initialGameState: {
          puzzle,
          progress: {},
        },
      });
      setGameStarted(true);
    }

    return () => {
      socket.off('race_progress_update', handleRaceProgressUpdate);
      socket.off('game_ended', handleGameEnded);
    };
  }, [socket, roomCode, gameStarted, clientId, puzzle]);

  const handleCellValue = useCallback((row, col, value) => {
    if (puzzle[row][col] !== 0 || winner) return;

    const num = parseInt(value, 10);
    if (value !== 0 && value !== '' && (isNaN(num) || num < 1 || num > 9)) return;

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

    socket.emit('race_progress', {
      code: roomCode,
      clientId,
      progress: myProgress,
    });

    if (myProgress === 100) {
      setWinner(mySlot);
      audioSynth.playMatchSound();
      socket.emit('end_game', { code: roomCode, winner: mySlot, draw: false });
    }
  }, [grid, errors, puzzle, solution, winner, calcProgress, clientId, roomCode, socket, mySlot]);

  // Keyboard Navigation
  useEffect(() => {
    const handleKeyDown = e => {
      if (winner) return;

      if (!selectedCell) {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', '1', '2', '3', '4', '5', '6', '7', '8', '9'].includes(e.key)) {
          for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 9; c++) {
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

      if (e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        handleCellValue(row, col, parseInt(e.key, 10));
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault();
        handleCellValue(row, col, 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedCell(prev => ({ row: (prev.row + 8) % 9, col: prev.col }));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedCell(prev => ({ row: (prev.row + 1) % 9, col: prev.col }));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSelectedCell(prev => ({ row: prev.row, col: (prev.col + 8) % 9 }));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSelectedCell(prev => ({ row: prev.row, col: (prev.col + 1) % 9 }));
      } else if (e.key === 'Escape') {
        setSelectedCell(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCell, winner, puzzle, handleCellValue]);

  const handleCellClick = (r, c) => {
    if (winner) return;
    setSelectedCell({ row: r, col: c });
  };

  const handleNumberPadClick = num => {
    if (!selectedCell || winner) return;
    handleCellValue(selectedCell.row, selectedCell.col, num);
  };

  const myProgress = progress[clientId] || 0;
  const theirClientId = Object.keys(progress).find(id => id !== clientId);
  const theirProgress = theirClientId ? (progress[theirClientId] || 0) : 0;
  
  const activeValue = selectedCell && grid[selectedCell.row] ? grid[selectedCell.row][selectedCell.col] : null;

  return (
    <div className="flex min-h-dvh w-full flex-col bg-brand-blue text-ink font-rubik relative overflow-hidden">
      
      <GameOverlay 
        winner={winner}
        mySlot={mySlot}
        myName={myName}
        opponentName={opponentName}
        isDraw={false}
        rematchState={rematchState}
        onRequestRematch={requestRematch}
        onAcceptRematch={acceptRematch}
        onExit={onExit}
      />

      <header className="flex justify-between items-center px-6 relative z-10 shrink-0 w-full pt-4 pb-2 mx-auto max-w-5xl">
        <h2 className="font-black uppercase text-2xl tracking-tight text-cream drop-shadow-[2px_2px_0_var(--ink)]">Sudoku</h2>
        <LeaveButton onClick={onExit} />
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto flex flex-col items-center justify-center px-4 pt-2 pb-20 sm:pb-24 gap-4 sm:gap-6 relative z-10">
        
        {/* Pills Header with Progress Bars */}
        <div className="flex flex-col w-full max-w-[320px] gap-4 z-20 mx-auto">
          
          {/* Player 1 Pill */}
          <div className="flex flex-col w-full relative">
            <div className={`flex items-center self-start gap-2 px-2 py-1 mb-1 rounded-full border-[3px] border-ink bg-coral text-ink shadow-[2px_2px_0_var(--ink)] relative z-10 transition-all ${mySlot === 'p1' ? '-translate-y-0.5 shadow-[4px_4px_0_var(--ink)]' : 'opacity-90'}`}>
              <div className="flex items-center justify-center w-3 h-3 rounded-full bg-cream border-2 border-ink"></div>
              <span className="font-black uppercase text-xs truncate max-w-[120px]">{mySlot === 'p1' ? myName : opponentName}</span>
            </div>
            <div className="h-6 w-full bg-cream border-[3px] border-ink rounded-full overflow-hidden shadow-[3px_3px_0_var(--ink)] relative">
              <div 
                className="h-full bg-coral transition-all duration-300 border-r-[3px] border-ink" 
                style={{ width: `${mySlot === 'p1' ? myProgress : theirProgress}%` }}
              ></div>
              <span className="absolute inset-0 flex items-center justify-center text-[12px] font-black text-ink z-10">
                {mySlot === 'p1' ? myProgress : theirProgress}%
              </span>
            </div>
          </div>

          {/* Player 2 Pill */}
          <div className="flex flex-col w-full relative">
            <div className={`flex items-center self-start gap-2 px-2 py-1 mb-1 rounded-full border-[3px] border-ink bg-yellow text-ink shadow-[2px_2px_0_var(--ink)] relative z-10 transition-all ${mySlot === 'p2' ? '-translate-y-0.5 shadow-[4px_4px_0_var(--ink)]' : 'opacity-90'}`}>
              <div className="flex items-center justify-center w-3 h-3 rounded-full bg-cream border-2 border-ink"></div>
              <span className="font-black uppercase text-xs truncate max-w-[120px]">{mySlot === 'p2' ? myName : opponentName}</span>
            </div>
            <div className="h-6 w-full bg-cream border-[3px] border-ink rounded-full overflow-hidden shadow-[3px_3px_0_var(--ink)] relative">
              <div 
                className="h-full bg-yellow transition-all duration-300 border-r-[3px] border-ink" 
                style={{ width: `${mySlot === 'p2' ? myProgress : theirProgress}%` }}
              ></div>
              <span className="absolute inset-0 flex items-center justify-center text-[12px] font-black text-ink z-10">
                {mySlot === 'p2' ? myProgress : theirProgress}%
              </span>
            </div>
          </div>
        </div>

        {/* Board Container */}
        <div className="bg-cream border-[4px] border-ink p-1.5 sm:p-2 rounded-xl shadow-[12px_12px_0_var(--ink)] w-full max-w-[420px] relative z-10">
          <div className="grid grid-cols-9 bg-ink gap-[2px] border-[4px] border-ink rounded-sm">
            {grid.map((row, r) =>
              row.map((cell, c) => {
                const isGiven = puzzle[r][c] !== 0;
                const key = `${r}-${c}`;
                const isError = errors[key];
                const isSelected = selectedCell?.row === r && selectedCell?.col === c;

                const isSameRow = selectedCell?.row === r;
                const isSameCol = selectedCell?.col === c;
                const isSameBlock = selectedCell &&
                  Math.floor(r / 3) === Math.floor(selectedCell.row / 3) &&
                  Math.floor(c / 3) === Math.floor(selectedCell.col / 3);
                const isRelated = (isSameRow || isSameCol || isSameBlock) && !isSelected;

                const isSameDigit = activeValue && cell !== 0 && cell === activeValue && !isSelected;

                const addBorderRight = (c + 1) % 3 === 0 && c < 8;
                const addBorderBottom = (r + 1) % 3 === 0 && r < 8;

                let bgClass = 'bg-cream';
                if (isSelected) bgClass = 'bg-yellow';
                else if (isError) bgClass = 'bg-[#FC4F49]';
                else if (isSameDigit) bgClass = 'bg-brand-blue'; 
                else if (isRelated) bgClass = 'bg-[#FFF9C4]';
                else if (isGiven) bgClass = 'bg-[#F2EFE9]';

                let textClass = 'text-ink font-rubik';
                if (isError) {
                  textClass = 'text-white font-space font-bold';
                } else if (isSameDigit && !isSelected) {
                  textClass = 'text-white font-rubik';
                } else if (!isGiven) {
                  textClass = 'text-[#FC4F49] font-space font-bold';
                }

                return (
                  <div
                    key={key}
                    onClick={() => handleCellClick(r, c)}
                    className={`w-full aspect-square flex items-center justify-center cursor-pointer text-xl sm:text-2xl transition-colors ${bgClass} ${textClass} ${addBorderRight ? 'border-r-[4px] border-r-ink' : ''} ${addBorderBottom ? 'border-b-[4px] border-b-ink' : ''}`}
                  >
                    {cell !== 0 ? cell : ''}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Chunky Numpad */}
        <div className="flex flex-wrap justify-center gap-2 max-w-[420px] w-full z-10 px-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
            <button
              key={num}
              disabled={!selectedCell || puzzle[selectedCell.row][selectedCell.col] !== 0 || !!winner}
              onClick={() => handleNumberPadClick(num)}
              className="w-[18%] sm:w-[10%] min-w-[40px] h-12 sm:h-14 bg-cream border-[3px] border-ink rounded-lg shadow-[3px_3px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)] flex items-center justify-center font-rubik font-black text-xl text-ink disabled:opacity-100 disabled:shadow-none disabled:translate-x-[3px] disabled:translate-y-[3px] disabled:bg-[#EAE6DA] disabled:text-ink/30 transition-all"
            >
              {num}
            </button>
          ))}
          <button
            disabled={!selectedCell || puzzle[selectedCell.row][selectedCell.col] !== 0 || !!winner}
            onClick={() => handleNumberPadClick(0)}
            className="flex-1 min-w-[60px] h-12 sm:h-14 bg-coral border-[3px] border-ink rounded-lg shadow-[3px_3px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)] flex items-center justify-center font-rubik font-black text-lg text-ink disabled:opacity-100 disabled:shadow-none disabled:translate-x-[3px] disabled:translate-y-[3px] disabled:bg-[#EAA9A9] disabled:text-ink/30 transition-all"
          >
            ERASE
          </button>
        </div>

      </main>

      {/* Info Button - Bottom Left */}
      <button
        onClick={() => setShowInfo(true)}
        className="fixed bottom-6 left-6 z-50 w-12 h-12 rounded-full bg-yellow border-[3px] border-ink flex items-center justify-center shadow-[4px_4px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)] transition-all cursor-pointer"
        aria-label="How to play"
      >
        <Info className="w-6 h-6 text-ink" strokeWidth={3} />
      </button>

      {/* Info Modal */}
      {showInfo && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-ink/50 backdrop-blur-sm">
          <div className="bg-cream border-[4px] border-ink rounded-2xl p-6 max-w-sm w-full shadow-[8px_8px_0_var(--ink)] relative">
            <button 
              onClick={() => setShowInfo(false)}
              className="absolute -top-3 -right-3 w-10 h-10 bg-coral border-[3px] border-ink rounded-full flex items-center justify-center shadow-[4px_4px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_var(--ink)] cursor-pointer z-10"
            >
              <span className="font-black text-xl text-ink leading-none mb-1">x</span>
            </button>
            <h3 className="font-black text-2xl uppercase mb-4 text-ink">How to Play</h3>
            <ul className="space-y-3 font-rubik font-medium text-ink">
              <li className="flex items-start gap-2">
                <span className="text-coral font-black mt-0.5">•</span>
                <span>Select a cell and use the numpad or your keyboard to enter a digit (1-9).</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-yellow font-black mt-0.5">•</span>
                <span>Each row, column, and 3x3 block must contain the digits 1-9 exactly once.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-coral font-black mt-0.5">•</span>
                <span>Race against your opponent to fill the board correctly!</span>
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
