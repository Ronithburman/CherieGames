import React, { useState, useEffect } from 'react';
import LeaveButton from '../ui/LeaveButton';
import { X, Circle } from 'lucide-react';
import { audioSynth } from '../../utils/audio';
import { useRematch } from '../../hooks/useRematch';
import GameOverlay from '../ui/GameOverlay';
import starCreamSvg from '../../assets/home/whitestar-v3.svg';
import starYellowSvg from '../../assets/home/yellowstar-v3.svg';

export default function TicTacToe({ roomCode, mySlot, myName, opponentName, socket, onExit }) {
  const [board, setBoard] = useState(Array(9).fill(null));
  const [currentTurn, setCurrentTurn] = useState('p1');
  const [winner, setWinner] = useState(null);
  const [isDraw, setIsDraw] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  const { rematchState, requestRematch, acceptRematch } = useRematch(socket, roomCode, () => {
    // Both players reset simultaneously on accept
    setBoard(Array(9).fill(null));
    setCurrentTurn('p1');
    setWinner(null);
    setIsDraw(false);
    setGameStarted(false);
  });

  const isMyTurn = currentTurn === mySlot;
  const isGameOver = !!winner || isDraw;

  useEffect(() => {
    if (!socket) return;

    const handleGameStateUpdate = ({ gameState }) => {
      setBoard(gameState.board);
      setCurrentTurn(gameState.currentTurn);
    };

    const handleGameEnded = ({ winner: gameWinner, draw }) => {
      if (draw) {
        setIsDraw(true);
      } else {
        setWinner(gameWinner);
      }
    };

    socket.on('game_state_update', handleGameStateUpdate);
    socket.on('game_ended', handleGameEnded);

    if (!gameStarted) {
      socket.emit('start_game', {
        code: roomCode,
        gameType: 'tictactoe',
        initialGameState: {
          board: Array(9).fill(null),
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

  const checkWinner = (currentBoard) => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
      [0, 3, 6], [1, 4, 7], [2, 5, 8], // cols
      [0, 4, 8], [2, 4, 6],             // diagonals
    ];

    for (const [a, b, c] of lines) {
      if (currentBoard[a] && currentBoard[a] === currentBoard[b] && currentBoard[a] === currentBoard[c]) {
        const winnerSlot = currentBoard[a];
        setWinner(winnerSlot);
        socket.emit('end_game', { code: roomCode, winner: winnerSlot, draw: false });
        return;
      }
    }

    if (currentBoard.every(cell => cell !== null)) {
      setIsDraw(true);
      socket.emit('end_game', { code: roomCode, winner: null, draw: true });
    }
  };

  const handleCellClick = (index) => {
    if (!isMyTurn || board[index] || winner || isDraw) return;

    const newBoard = [...board];
    newBoard[index] = mySlot;
    const nextTurn = currentTurn === 'p1' ? 'p2' : 'p1';

    setBoard(newBoard);
    setCurrentTurn(nextTurn);
    audioSynth.playPlaceSound();

    socket.emit('game_move', {
      code: roomCode,
      move: { index, player: mySlot },
      newGameState: { board: newBoard, currentTurn: nextTurn },
    });

    checkWinner(newBoard);
  };

  return (
    <div className="flex min-h-dvh w-full flex-col bg-ink text-cream font-rubik relative overflow-hidden">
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
        <h2 className="font-black uppercase text-2xl tracking-tight text-cream">Tic-Tac-Toe</h2>
        <LeaveButton onClick={onExit} shadowColor="#FFFFFF" />
      </header>

      {/* Main game area */}
      <main className="flex-1 w-full max-w-5xl mx-auto flex flex-col lg:flex-row items-center justify-center p-4 gap-8 lg:gap-12 relative z-10">
        
        {/* Player 2 (Top/Right in desktop) - HOT MAGENTA */}
        <div className={`flex items-center gap-3 shrink-0 order-1 lg:order-3 z-20 px-4 py-2 rounded-full border-[3px] border-cream bg-[#D946EF] text-ink shadow-[4px_4px_0_var(--cream)] transition-all duration-200 ease-out relative ${currentTurn === 'p2' && !isGameOver ? '-translate-y-2 shadow-[8px_8px_0_var(--cream)]' : 'opacity-80 grayscale-[20%]'}`}>
          <div className="flex items-center justify-center w-8 h-8 rounded-full border-2 border-ink bg-cream">
             <Circle size={16} className="text-ink" strokeWidth={4} />
          </div>
          <span className="font-black uppercase text-sm">{mySlot === 'p2' ? myName : opponentName}</span>
          
          {/* Turn Sticker for P2 */}
          {currentTurn === 'p2' && !isGameOver && (
            <div className="absolute -top-3 -right-2 bg-ink text-cream font-black text-[10px] uppercase px-2 py-0.5 border-2 border-cream shadow-[2px_2px_0_var(--cream)] rotate-[8deg] z-10">
              {mySlot === 'p2' ? 'YOUR TURN' : 'TURN'}
            </div>
          )}
        </div>

        {/* Board Container */}
        <div className="order-2 relative z-10 w-full max-w-[360px] mx-auto bg-cream border-[4px] border-cream p-4 rounded-xl shadow-[10px_10px_0_#D946EF]">
          <div className="grid grid-cols-3 gap-3 w-full bg-ink p-3 rounded-lg border-[3px] border-ink">
            {board.map((cell, index) => (
              <button
                key={index}
                onClick={() => handleCellClick(index)}
                disabled={!isMyTurn || cell !== null || !!winner || isDraw}
                className={`aspect-square bg-cream rounded-md flex items-center justify-center transition-all ${
                  (!cell && isMyTurn && !winner && !isDraw) 
                    ? 'hover:bg-[#EAE0CD] cursor-pointer' 
                    : ''
                }`}
              >
                {cell === 'p1' && <X size={64} className="text-[#4ADE80]" strokeWidth={4} />}
                {cell === 'p2' && <Circle size={52} className="text-[#D946EF]" strokeWidth={4} />}
              </button>
            ))}
          </div>
        </div>

        {/* Player 1 (Bottom/Left in desktop) - NEON GREEN */}
        <div className={`flex items-center gap-3 shrink-0 order-3 lg:order-1 z-20 px-4 py-2 mt-6 lg:mt-8 rounded-full border-[3px] border-cream bg-[#4ADE80] text-ink shadow-[4px_4px_0_var(--cream)] transition-all duration-200 ease-out relative ${currentTurn === 'p1' && !isGameOver ? '-translate-y-2 shadow-[8px_8px_0_var(--cream)]' : 'opacity-80 grayscale-[20%]'}`}>
          <div className="flex items-center justify-center w-8 h-8 rounded-full border-2 border-ink bg-cream">
             <X size={16} className="text-ink" strokeWidth={4} />
          </div>
          <span className="font-black uppercase text-sm">{mySlot === 'p1' ? myName : opponentName}</span>
          
          {/* Turn Sticker for P1 - Moved back to top-right to avoid shadow overlap */}
          {currentTurn === 'p1' && !isGameOver && (
            <div className="absolute -top-3 -right-2 bg-ink text-cream font-black text-[10px] uppercase px-2 py-0.5 border-2 border-cream shadow-[2px_2px_0_var(--cream)] rotate-[8deg] z-10">
              {mySlot === 'p1' ? 'YOUR TURN' : 'TURN'}
            </div>
          )}
        </div>
      </main>

      {/* Info Button - Bottom Left */}
      <button
        onClick={() => setShowInfo(true)}
        className="fixed bottom-6 left-6 z-50 w-12 h-12 rounded-full bg-cream border-[3px] border-ink flex items-center justify-center shadow-[4px_4px_0_var(--cream)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--cream)] transition-all cursor-pointer"
        aria-label="How to play"
      >
        <span className="font-black text-2xl text-ink">?</span>
      </button>

      {/* Info Modal */}
      {showInfo && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/70 backdrop-blur-sm p-4">
          <div className="bg-cream border-[4px] border-ink p-6 rounded-xl shadow-[8px_8px_0_var(--cream)] max-w-sm w-full relative">
            <button 
              onClick={() => setShowInfo(false)}
              className="absolute -top-4 -right-4 w-10 h-10 bg-brand-pink border-[3px] border-ink rounded-full flex items-center justify-center text-white font-black hover:bg-red-500 shadow-[2px_2px_0_var(--cream)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
              aria-label="Close"
            >
              X
            </button>
            <h3 className="font-black text-xl uppercase mb-3 text-ink">How to Play</h3>
            <p className="text-sm font-medium text-ink/80 leading-relaxed">
              Take turns placing your mark (X or O) on the 3x3 grid. The first player to get 3 of their marks in a row (horizontally, vertically, or diagonally) wins the game!
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
