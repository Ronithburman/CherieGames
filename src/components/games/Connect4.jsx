import React, { useState, useEffect } from 'react';
import LeaveButton from '../ui/LeaveButton';
import Confetti from 'react-confetti';
import { Circle } from 'lucide-react';
import { audioSynth } from '../../utils/audio';
import { gameAudio } from '../../utils/gameAudio';
import { useRematch } from '../../hooks/useRematch';
import GameOverlay from '../ui/GameOverlay';

const ROWS = 6;
const COLS = 7;
const emptyBoard = () => Array(ROWS).fill(null).map(() => Array(COLS).fill(null));

export default function Connect4({ roomCode, mySlot, myName, opponentName, socket, onExit }) {
  const [board, setBoard] = useState(emptyBoard);
  const [currentTurn, setCurrentTurn] = useState('p1');
  const [winner, setWinner] = useState(null);
  const [winningCells, setWinningCells] = useState([]);
  const [isDraw, setIsDraw] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const { rematchState, requestRematch, acceptRematch } = useRematch(socket, roomCode, () => {
    setBoard(emptyBoard());
    setCurrentTurn('p1');
    setWinner(null);
    setWinningCells([]);
    setIsDraw(false);
    setGameStarted(false);
  });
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

  const isMyTurn = currentTurn === mySlot;
  const isGameOver = winner || isDraw;

  const findWinningCells = (currentBoard, winnerSlot) => {
    if (!winnerSlot) return [];
    // Horizontal
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col <= COLS - 4; col++) {
        if (currentBoard[row][col] === winnerSlot && currentBoard[row][col+1] === winnerSlot && currentBoard[row][col+2] === winnerSlot && currentBoard[row][col+3] === winnerSlot) {
          return [[row, col], [row, col+1], [row, col+2], [row, col+3]];
        }
      }
    }
    // Vertical
    for (let col = 0; col < COLS; col++) {
      for (let row = 0; row <= ROWS - 4; row++) {
        if (currentBoard[row][col] === winnerSlot && currentBoard[row+1][col] === winnerSlot && currentBoard[row+2][col] === winnerSlot && currentBoard[row+3][col] === winnerSlot) {
          return [[row, col], [row+1, col], [row+2, col], [row+3, col]];
        }
      }
    }
    // Diagonal down-right
    for (let row = 0; row <= ROWS - 4; row++) {
      for (let col = 0; col <= COLS - 4; col++) {
        if (currentBoard[row][col] === winnerSlot && currentBoard[row+1][col+1] === winnerSlot && currentBoard[row+2][col+2] === winnerSlot && currentBoard[row+3][col+3] === winnerSlot) {
          return [[row, col], [row+1, col+1], [row+2, col+2], [row+3, col+3]];
        }
      }
    }
    // Diagonal down-left
    for (let row = 0; row <= ROWS - 4; row++) {
      for (let col = 3; col < COLS; col++) {
        if (currentBoard[row][col] === winnerSlot && currentBoard[row+1][col-1] === winnerSlot && currentBoard[row+2][col-2] === winnerSlot && currentBoard[row+3][col-3] === winnerSlot) {
          return [[row, col], [row+1, col-1], [row+2, col-2], [row+3, col-3]];
        }
      }
    }
    return [];
  };

  useEffect(() => {
    if (winner && !isDraw) {
      setWinningCells(findWinningCells(board, winner));
      if (winner === mySlot) gameAudio.win();
      else gameAudio.lose();
    } else if (isDraw) {
      gameAudio.lose(); // Draw uses lose sound for now
    }
  }, [winner, board, mySlot, isDraw]);

  useEffect(() => {
    if (!socket) return;

    // FIX: only update board/turn — do NOT check winner here.
    // Opponent learns about game end via the 'game_ended' broadcast.
    const handleGameStateUpdate = ({ gameState }) => {
      setBoard(gameState.board);
      setCurrentTurn(gameState.currentTurn);
    };

    const handleGameEnded = ({ winner: gameWinner, draw }) => {
      if (draw) setIsDraw(true);
      else setWinner(gameWinner);
    };

    socket.on('game_state_update', handleGameStateUpdate);
    socket.on('game_ended', handleGameEnded);

    if (!gameStarted) {
      socket.emit('start_game', {
        code: roomCode,
        gameType: 'connect4',
        initialGameState: {
          board: emptyBoard(),
          currentTurn: 'p1',
        },
      });
      setGameStarted(true);
    }

    return () => {
      socket.off('game_state_update', handleGameStateUpdate);
      socket.off('game_ended', handleGameEnded);
    };
  }, [socket, roomCode, gameStarted]);

  // Only called by the player who made the move — prevents double end_game emission
  const checkWinner = (currentBoard) => {
    // Horizontal
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col <= COLS - 4; col++) {
        const s = [currentBoard[row][col], currentBoard[row][col + 1], currentBoard[row][col + 2], currentBoard[row][col + 3]];
        if (s[0] && s.every(c => c === s[0])) { endGame(s[0]); return; }
      }
    }
    // Vertical
    for (let col = 0; col < COLS; col++) {
      for (let row = 0; row <= ROWS - 4; row++) {
        const s = [currentBoard[row][col], currentBoard[row + 1][col], currentBoard[row + 2][col], currentBoard[row + 3][col]];
        if (s[0] && s.every(c => c === s[0])) { endGame(s[0]); return; }
      }
    }
    // Diagonal down-right
    for (let row = 0; row <= ROWS - 4; row++) {
      for (let col = 0; col <= COLS - 4; col++) {
        const s = [currentBoard[row][col], currentBoard[row + 1][col + 1], currentBoard[row + 2][col + 2], currentBoard[row + 3][col + 3]];
        if (s[0] && s.every(c => c === s[0])) { endGame(s[0]); return; }
      }
    }
    // Diagonal down-left
    for (let row = 0; row <= ROWS - 4; row++) {
      for (let col = 3; col < COLS; col++) {
        const s = [currentBoard[row][col], currentBoard[row + 1][col - 1], currentBoard[row + 2][col - 2], currentBoard[row + 3][col - 3]];
        if (s[0] && s.every(c => c === s[0])) { endGame(s[0]); return; }
      }
    }
    // Draw
    if (currentBoard.every(row => row.every(cell => cell !== null))) {
      setIsDraw(true);
      socket.emit('end_game', { code: roomCode, winner: null, draw: true });
    }
  };

  const endGame = (winnerSlot) => {
    setWinner(winnerSlot);
    socket.emit('end_game', { code: roomCode, winner: winnerSlot, draw: false });
  };

  const handleColumnClick = (col) => {
    if (!isMyTurn || winner || isDraw) return;

    // Find the lowest empty row in this column
    let row = ROWS - 1;
    while (row >= 0 && board[row][col] !== null) row--;
    if (row < 0) return; // Column full

    const newBoard = board.map(r => [...r]);
    newBoard[row][col] = mySlot;
    const nextTurn = currentTurn === 'p1' ? 'p2' : 'p1';

    setBoard(newBoard);
    setCurrentTurn(nextTurn);
    gameAudio.drop();

    socket.emit('game_move', {
      code: roomCode,
      move: { row, col, player: mySlot },
      newGameState: { board: newBoard, currentTurn: nextTurn },
    });

    // Only the mover checks for winner
    checkWinner(newBoard);
  };

  return (
    <div className="flex min-h-dvh w-full flex-col bg-[#7DD3FC] text-ink font-rubik relative overflow-hidden">
      {winner === mySlot && (
        <div className="fixed inset-0 pointer-events-none z-50">
          <Confetti 
            width={windowDim.width} 
            height={windowDim.height} 
            recycle={false} 
            numberOfPieces={400} 
            gravity={0.15}
            colors={['#FC4F49', '#38BDF8', '#ffffff', '#222222']}
          />
        </div>
      )}
      
      <GameOverlay 
        winner={winner}
        mySlot={mySlot}
        myName={myName}
        opponentName={opponentName}
        isDraw={isDraw}
        rematchState={rematchState}
        onRequestRematch={requestRematch}
        onAcceptRematch={acceptRematch}
        onExit={onExit}
      />

      {/* Header */}
      <header className="flex justify-between items-center px-6 relative z-10 shrink-0 w-full pt-4 pb-2 mx-auto max-w-5xl">
        <h2 className="font-black uppercase text-2xl tracking-tight text-ink">Connect 4</h2>
        <LeaveButton onClick={onExit} />
      </header>

      {/* Main game area */}
      <main className="flex-1 w-full max-w-5xl mx-auto flex flex-col lg:flex-row items-center justify-center p-4 gap-8 lg:gap-12 relative z-10">
        
        {/* Player 2 (Top/Right in desktop) - YELLOW */}
        <div className={`flex items-center gap-3 shrink-0 order-1 lg:order-3 z-20 px-4 py-2 rounded-full border-[3px] border-ink bg-yellow text-ink shadow-[4px_4px_0_var(--ink)] transition-all duration-200 ease-out relative ${currentTurn === 'p2' && !isGameOver ? '-translate-y-2 shadow-[8px_8px_0_var(--ink)]' : 'opacity-80 grayscale-[20%]'}`}>
          <div className="flex items-center justify-center w-8 h-8 rounded-full border-2 border-ink bg-cream">
             <Circle size={16} className="text-yellow fill-yellow" strokeWidth={2} />
          </div>
          <span className="font-black uppercase text-sm">{mySlot === 'p2' ? myName : opponentName}</span>
          
          {/* Turn Sticker for P2 */}
          {currentTurn === 'p2' && !isGameOver && (
            <div className="absolute -top-3 -right-2 bg-coral text-ink font-black text-[10px] uppercase px-2 py-0.5 border-2 border-ink shadow-[2px_2px_0_var(--ink)] rotate-[8deg] z-10">
              {mySlot === 'p2' ? 'YOUR TURN' : 'TURN'}
            </div>
          )}
        </div>

        {/* Board Container */}
        <div className="order-2 relative z-10 w-full max-w-[420px] mx-auto bg-[#1E3A8A] border-[4px] border-ink p-4 rounded-xl shadow-[12px_12px_0_var(--ink)]">
          <div className="flex justify-center min-w-max">
            <div className="grid grid-cols-7 gap-1 sm:gap-2 relative">
              {board[0].map((_, colIndex) => {
                const col = board.map(row => row[colIndex]);
                const isColFull = col[0] !== null;
                return (
                  <div key={colIndex} className="flex flex-col gap-1 sm:gap-2 relative">
                    {/* The Cells */}
                    {col.map((cell, rowIndex) => {
                      const isWinningCell = winningCells.some(c => c[0] === rowIndex && c[1] === colIndex);
                      const dimPiece = isGameOver && !isDraw && !isWinningCell;
                      
                      return (
                        <div 
                          key={`${rowIndex}-${colIndex}`} 
                          className="w-10 h-10 sm:w-12 sm:h-12 bg-[#7DD3FC] rounded-full border-[3px] border-ink flex items-center justify-center shadow-[inset_0_4px_4px_rgba(0,0,0,0.2)]"
                        >
                          {/* The Chip */}
                          {cell && (
                            <div 
                              className={`w-[80%] h-[80%] rounded-full border-[3px] border-ink shadow-[0_2px_0_var(--ink)] transition-all duration-300 ${dimPiece ? 'opacity-40 grayscale-[50%]' : 'opacity-100'} ${isWinningCell ? 'z-20 scale-110' : 'z-10'}`}
                              style={{
                                backgroundColor: cell === 'p1' ? '#FC4F49' : '#FDE047'
                              }}
                            />
                          )}
                        </div>
                      );
                    })}
                    
                    {/* Hover column hit-area */}
                    <button
                      className={`absolute inset-[-4px] z-40 cursor-pointer rounded-2xl transition-colors duration-200 ${
                        isGameOver || isColFull || !isMyTurn ? 'disabled:cursor-not-allowed' : 'hover:bg-ink/10'
                      }`}
                      onClick={() => handleColumnClick(colIndex)}
                      disabled={!isMyTurn || isGameOver || isColFull}
                      onMouseEnter={() => { if(isMyTurn && !isGameOver && !isColFull) gameAudio.hover(); }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Player 1 (Bottom/Left in desktop) - CORAL / RED */}
        <div className={`flex items-center gap-3 shrink-0 order-3 lg:order-1 z-20 px-4 py-2 mt-6 lg:mt-8 rounded-full border-[3px] border-ink bg-coral text-ink shadow-[4px_4px_0_var(--ink)] transition-all duration-200 ease-out relative ${currentTurn === 'p1' && !isGameOver ? '-translate-y-2 shadow-[8px_8px_0_var(--ink)]' : 'opacity-80 grayscale-[20%]'}`}>
          <div className="flex items-center justify-center w-8 h-8 rounded-full border-2 border-ink bg-cream">
             <Circle size={16} className="text-coral fill-coral" strokeWidth={2} />
          </div>
          <span className="font-black uppercase text-sm">{mySlot === 'p1' ? myName : opponentName}</span>
          
          {/* Turn Sticker for P1 */}
          {currentTurn === 'p1' && !isGameOver && (
            <div className="absolute -top-3 -right-2 bg-yellow text-ink font-black text-[10px] uppercase px-2 py-0.5 border-2 border-ink shadow-[2px_2px_0_var(--ink)] rotate-[8deg] z-10">
              {mySlot === 'p1' ? 'YOUR TURN' : 'TURN'}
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
            <p className="text-sm font-medium text-ink/80 leading-relaxed">
              Drop your colored chips into the columns. The first player to connect 4 of their chips in a row (horizontally, vertically, or diagonally) wins!
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
