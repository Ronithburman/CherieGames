import React, { useState, useEffect, useCallback } from 'react';
import Confetti from 'react-confetti';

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
  const [errors, setErrors] = useState({});
  const [progress, setProgress] = useState({ [clientId]: 0 }); // FIX: use clientId, not socket.id
  const [gameStarted, setGameStarted] = useState(false);
  const [winner, setWinner] = useState(null);
  const [windowDim, setWindowDim] = useState({ 
    width: typeof window !== 'undefined' ? window.innerWidth : 0, 
    height: typeof window !== 'undefined' ? window.innerHeight : 0 
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () => setWindowDim({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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

    // FIX: race_progress_update uses clientId as key (not socket.id)
    const handleRaceProgressUpdate = ({ clientId: updaterId, progress: p }) => {
      setProgress(prev => ({ ...prev, [updaterId]: p }));
    };

    const handleGameEnded = ({ winner: gameWinner }) => {
      setWinner(gameWinner);
    };

    const handleRematchAccepted = () => {
      setGrid(puzzle.map(row => [...row]));
      setErrors({});
      setProgress({ [clientId]: 0 });
      setGameStarted(false);
      setWinner(null);
    };

    socket.on('race_progress_update', handleRaceProgressUpdate);
    socket.on('game_ended', handleGameEnded);
    socket.on('rematch_accepted', handleRematchAccepted);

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
      socket.off('rematch_accepted', handleRematchAccepted);
    };
  }, [socket, roomCode, gameStarted, clientId, puzzle]);

  const handleCellChange = (row, col, value) => {
    if (puzzle[row][col] !== 0 || winner) return;

    const num = parseInt(value, 10);
    if (value !== '' && (isNaN(num) || num < 1 || num > 9)) return;

    const newGrid = grid.map(r => [...r]);
    newGrid[row][col] = num || 0;

    const newErrors = { ...errors };
    const key = `${row}-${col}`;
    if (num && solution[row][col] !== num) {
      newErrors[key] = true;
    } else {
      delete newErrors[key];
    }

    setGrid(newGrid);
    setErrors(newErrors);

    const myProgress = calcProgress(newGrid);
    setProgress(prev => ({ ...prev, [clientId]: myProgress }));

    // FIX: emit race_progress with clientId (not socket.id)
    socket.emit('race_progress', {
      code: roomCode,
      clientId,  // persistent identity
      progress: myProgress,
    });

    // Check if I finished first
    if (myProgress === 100) {
      setWinner(mySlot);
      socket.emit('end_game', { code: roomCode, winner: mySlot, draw: false });
    }
  };

  const handleRequestRematch = () => {
    socket.emit('request_rematch', { code: roomCode });
  };

  const myProgress = progress[clientId] || 0;
  const theirClientId = Object.keys(progress).find(id => id !== clientId);
  const theirProgress = theirClientId ? (progress[theirClientId] || 0) : 0;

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
          <h2 className="text-sm font-semibold uppercase tracking-wider">Sudoku Race</h2>
          <button onClick={onExit} className="text-xs text-white/60 hover:text-white transition-colors">
            ← Back to Lobby
          </button>
        </div>
      </header>

      {/* Progress bars */}
      <div className="bg-dark-panel border-b border-white/10 px-4 py-3">
        <div className="max-w-2xl mx-auto space-y-2">
          <div>
            <div className="flex justify-between text-xs text-white/60 mb-1">
              <span>You ({myName})</span>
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
            <div className="flex justify-between text-xs text-white/60 mb-1">
              <span>Partner ({opponentName})</span>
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

      {/* Winner banner */}
      {winner && (
        <div className="bg-dark-panel border-b border-white/10 px-4 py-4 text-center">
          <h3
            className="font-spicy text-3xl"
            style={{ color: winner === mySlot ? '#D6F24C' : '#CF005A' }}
          >
            {winner === mySlot ? '🏆 You Win!' : 'Partner Wins!'}
          </h3>
          <button
            onClick={handleRequestRematch}
            className="mt-3 rounded-lg bg-brand-pink px-6 py-2 text-sm font-semibold uppercase tracking-wide text-white"
          >
            Play Again
          </button>
        </div>
      )}

      {/* Sudoku grid */}
      <main className="flex-1 flex flex-col items-center justify-center px-2 py-6">
        <div className="overflow-x-auto max-w-full">
          <div className="inline-grid grid-cols-9 border-2 border-white/40 gap-0">
            {grid.map((row, rowIndex) =>
              row.map((cell, colIndex) => {
                const isGiven = puzzle[rowIndex][colIndex] !== 0;
                const key = `${rowIndex}-${colIndex}`;
                const isError = errors[key];
                const borderRight = (colIndex + 1) % 3 === 0 && colIndex < 8 ? '2px solid rgba(255,255,255,0.4)' : '1px solid rgba(255,255,255,0.15)';
                const borderBottom = (rowIndex + 1) % 3 === 0 && rowIndex < 8 ? '2px solid rgba(255,255,255,0.4)' : '1px solid rgba(255,255,255,0.15)';

                return (
                  <input
                    key={key}
                    type="text"
                    inputMode="numeric"
                    pattern="[1-9]"
                    maxLength={1}
                    value={cell !== 0 ? cell : ''}
                    readOnly={isGiven || !!winner}
                    onChange={(e) => handleCellChange(rowIndex, colIndex, e.target.value)}
                    className="w-8 h-8 sm:w-10 sm:h-10 text-center text-sm sm:text-base font-mono outline-none"
                    style={{
                      backgroundColor: isGiven ? 'rgba(255,255,255,0.05)' : 'transparent',
                      color: isError ? '#CF005A' : isGiven ? 'rgba(255,255,255,0.8)' : '#D6F24C',
                      borderRight,
                      borderBottom,
                      cursor: isGiven ? 'default' : 'text',
                    }}
                  />
                );
              })
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="flex h-12 items-center justify-center bg-dark-panel border-t border-white/10">
        <span className="text-xs text-white/40">
          Playing as {myName} — complete it first to win!
        </span>
      </footer>
    </div>
  );
}
