import React, { useState, useEffect } from 'react';
import Confetti from 'react-confetti';
import { audioSynth } from '../../utils/audio';
import { gameAudio } from '../../utils/gameAudio';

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
  const [hoveredCol, setHoveredCol] = useState(null);
  // rematchState: null | 'requesting' | 'incoming'
  const [rematchState, setRematchState] = useState(null);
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

    const handleRematchRequested = () => {
      setRematchState(prev => {
        if (prev === 'requesting') return 'requesting';
        return 'incoming';
      });
    };

    const handleRematchAccepted = () => {
      setBoard(emptyBoard());
      setCurrentTurn('p1');
      setWinner(null);
      setWinningCells([]);
      setIsDraw(false);
      setGameStarted(false);
      setRematchState(null);
    };

    socket.on('game_state_update', handleGameStateUpdate);
    socket.on('game_ended', handleGameEnded);
    socket.on('rematch_requested', handleRematchRequested);
    socket.on('rematch_accepted', handleRematchAccepted);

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
      socket.off('rematch_requested', handleRematchRequested);
      socket.off('rematch_accepted', handleRematchAccepted);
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

  const handleRequestRematch = () => {
    setRematchState('requesting');
    socket.emit('request_rematch', { code: roomCode });
  };

  const handleAcceptRematch = () => {
    socket.emit('request_rematch', { code: roomCode });
  };

  return (
    <div className="flex min-h-dvh flex-col bg-dark-base text-white font-space selection:bg-brand-pink/30">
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
      {/* Header */}
      <header className="bg-dark-panel border-b border-white/5 px-4 py-3 shadow-md relative z-10">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <h2 className="text-2xl font-baloo tracking-wide text-brand-pink drop-shadow-sm pt-1">Connect 4</h2>
          <button
            onClick={() => { gameAudio.pop(); onExit(); }}
            className="text-sm font-space text-white/60 hover:text-white transition-colors"
          >
            ← Back to Lobby
          </button>
        </div>
      </header>

      {/* Main game area */}
      <main className="flex-1 flex flex-col items-center justify-center px-2 py-6 relative overflow-hidden">
        {/* Background Ambient Glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/4 h-3/4 rounded-full bg-brand-pink/5 blur-3xl pointer-events-none" />

        {/* Turn indicator or result */}
        {isGameOver ? (
          <div className="mb-6 text-center z-10 animate-fade-in-up">
            <h3
              className="font-baloo text-5xl mb-2 drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)] pt-2"
              style={{ color: winner === mySlot ? '#D6F24C' : '#FC4F49' }}
            >
              {isDraw ? 'Draw!' : winner === mySlot ? 'You Win!' : 'You Lose'}
            </h3>
            <p className="text-lg font-space text-white/70">
              {isDraw ? 'No one wins this round' : `${winner === mySlot ? myName : opponentName} wins`}
            </p>
          </div>
        ) : (
          <div className="mb-6 text-center z-10">
            <p className="text-xl font-baloo tracking-widest text-white/90">
              {isMyTurn ? 'Your turn' : `${opponentName}'s turn`}
            </p>
            <div className="mt-2 flex items-center justify-center gap-2">
              <div 
                className={`h-4 w-4 rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)] ${isMyTurn ? (mySlot === 'p1' ? 'bg-[#FC4F49]' : 'bg-[#38BDF8]') : 'bg-white/20'}`} 
              />
            </div>
          </div>
        )}

        {/* Board Area */}
        <div className="mb-10 overflow-x-auto max-w-full pb-10 px-4 z-10">
          <div className="flex justify-center min-w-max">
            {/* The 3D Tactile Board container - True 3D Beige */}
            <div className="grid grid-cols-7 gap-2 sm:gap-3 bg-[#D1BE9C] p-4 sm:p-5 rounded-3xl border-t-[3px] border-l-[3px] border-[#FFF8ED] shadow-[0_16px_0_#938367,_0_32px_40px_rgba(0,0,0,0.8),_inset_0_4px_15px_rgba(255,255,255,0.6)] relative mt-2">

              {board[0].map((_, colIndex) => {
                const col = board.map(row => row[colIndex]);
                const isColFull = col[0] !== null;
                return (
                  <div key={colIndex} className="flex flex-col gap-2 sm:gap-3 relative">
                    {/* The Cells */}
                    {col.map((cell, rowIndex) => {
                      const isWinningCell = winningCells.some(c => c[0] === rowIndex && c[1] === colIndex);
                      const dimPiece = isGameOver && !isDraw && !isWinningCell;
                      
                      return (
                        <div 
                          key={`${rowIndex}-${colIndex}`} 
                          // Holes match the dark-base background, highlighted bottom edge shows board thickness
                          className="w-12 h-12 sm:w-16 sm:h-16 bg-dark-base rounded-full shadow-[0_2px_0_rgba(255,255,255,0.7),_0_3px_5px_rgba(0,0,0,0.2)] relative flex items-center justify-center"
                        >
                          {/* The Chip */}
                          {cell && (
                            <div 
                              className={`absolute inset-0 w-full h-full rounded-full animate-drop-bounce transition-all duration-300 ${dimPiece ? 'opacity-40 grayscale-[50%]' : 'opacity-100'} ${isWinningCell ? 'z-20 scale-105' : 'z-10'}`}
                              style={{
                                background: cell === 'p1' 
                                  ? 'linear-gradient(135deg, #ff6b6b 0%, #c92a2a 100%)' 
                                  : 'linear-gradient(135deg, #4dabf7 0%, #1864ab 100%)',
                                boxShadow: isWinningCell 
                                  ? `0 0 25px 8px ${cell === 'p1' ? '#FC4F49' : '#38BDF8'}, inset 0 4px 4px rgba(255,255,255,0.5), inset 0 -4px 6px rgba(0,0,0,0.5)`
                                  : 'inset 0 4px 4px rgba(255,255,255,0.4), inset 0 -4px 6px rgba(0,0,0,0.5), 0 4px 8px rgba(0,0,0,0.4)',
                                border: isWinningCell ? `2px solid ${cell === 'p1' ? '#fff' : '#fff'}` : 'none'
                              }}
                            >
                              {/* Inner ring for physical chip look */}
                              <div 
                                className="absolute inset-2 sm:inset-2.5 rounded-full border border-black/30"
                                style={{
                                  boxShadow: 'inset 0 2px 5px rgba(0,0,0,0.4), 0 1px 3px rgba(255,255,255,0.4)'
                                }}
                              />
                            </div>
                          )}

                          {/* True 3D Depth Overlay (shadow falls OVER the chip so it looks deep inside the hole) */}
                          <div 
                            className="absolute inset-0 rounded-full pointer-events-none z-30"
                            style={{
                              boxShadow: 'inset 0 12px 16px -4px rgba(0,0,0,0.9), inset 0 2px 4px rgba(0,0,0,0.6)'
                            }}
                          />

                          {/* Winning cell glow pulse overlay */}
                          {isWinningCell && (
                            <div 
                              className="absolute inset-0 rounded-full animate-pulse z-40 pointer-events-none"
                              style={{ boxShadow: `inset 0 0 20px 5px ${cell === 'p1' ? '#FC4F49' : '#38BDF8'}` }}
                            />
                          )}
                        </div>
                      );
                    })}
                    
                    {/* Hover column hit-area */}
                    <button
                      className={`absolute inset-[-4px] z-40 cursor-pointer rounded-2xl transition-colors duration-200 ${
                        isGameOver || isColFull || !isMyTurn ? 'disabled:cursor-not-allowed' : 'hover:bg-black/5'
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

        {/* Rematch controls */}
        {isGameOver && (
          <div className="flex flex-col items-center gap-4 z-10 animate-fade-in-up">
            {rematchState === null && (
              <button
                onClick={() => { gameAudio.pop(); handleRequestRematch(); }}
                className="btn-tactile bg-brand-pink text-white px-8 py-3 text-lg font-baloo tracking-wide"
              >
                Request Rematch
              </button>
            )}
            {rematchState === 'requesting' && (
              <p className="text-white/60 font-baloo text-xl tracking-wider animate-pulse">Waiting for partner...</p>
            )}
            {rematchState === 'incoming' && (
              <div className="flex flex-col items-center gap-3">
                <p className="text-brand-pink font-baloo text-2xl tracking-wide">Partner wants a rematch!</p>
                <button
                  onClick={() => { gameAudio.pop(); handleAcceptRematch(); }}
                  className="btn-tactile bg-brand-blue text-dark-base px-8 py-3 text-lg font-baloo tracking-wide"
                >
                  Accept Rematch
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="flex h-14 items-center justify-center bg-dark-panel border-t border-white/10 relative z-10">
        <span className="font-space font-semibold tracking-wide text-sm text-white/50 flex items-center gap-3">
          You are {myName}
          <span
            className="inline-block w-5 h-5 rounded-full shadow-[inset_0_2px_4px_rgba(255,255,255,0.3),_0_2px_4px_rgba(0,0,0,0.5)] border border-black/20"
            style={{ 
              background: mySlot === 'p1' 
                ? 'linear-gradient(135deg, #ff6b6b 0%, #c92a2a 100%)' 
                : 'linear-gradient(135deg, #4dabf7 0%, #1864ab 100%)'
            }}
          >
            <div className="absolute inset-1 rounded-full border border-black/20 shadow-[inset_0_1px_2px_rgba(0,0,0,0.1)]" />
          </span>
        </span>
      </footer>
    </div>
  );
}
