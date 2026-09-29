import React, { useState, useEffect } from 'react';
import Confetti from 'react-confetti';
import { X, Circle } from 'lucide-react';
import { audioSynth } from '../../utils/audio';

export default function TicTacToe({ roomCode, mySlot, myName, opponentName, socket, onExit }) {
  const [board, setBoard] = useState(Array(9).fill(null));
  const [currentTurn, setCurrentTurn] = useState('p1');
  const [winner, setWinner] = useState(null);
  const [isDraw, setIsDraw] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  // rematchState: null | 'requesting' (waiting for partner) | 'incoming' (partner wants rematch)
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

  useEffect(() => {
    if (!socket) return;

    // FIX: Only update board/turn — do NOT call checkWinner here.
    // checkWinner is only called by the player who made the move (in handleCellClick).
    // The result propagates via the 'game_ended' event which both players receive.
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

    const handleRematchRequested = () => {
      // If I'm the one who requested, stay in 'requesting' state.
      // If it's the opponent requesting, show the 'incoming' prompt.
      setRematchState(prev => {
        if (prev === 'requesting') return 'requesting'; // Server will auto-accept if I also click
        return 'incoming';
      });
    };

    const handleRematchAccepted = () => {
      // Both players reset simultaneously
      setBoard(Array(9).fill(null));
      setCurrentTurn('p1');
      setWinner(null);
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
      socket.off('rematch_requested', handleRematchRequested);
      socket.off('rematch_accepted', handleRematchAccepted);
    };
  }, [socket, roomCode, gameStarted]);

  // Only called by the player who made the move — prevents double end_game emission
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

    // Only the mover checks for winner — opponent learns via 'game_ended' broadcast
    checkWinner(newBoard);
  };

  const handleRequestRematch = () => {
    setRematchState('requesting');
    socket.emit('request_rematch', { code: roomCode });
  };

  const handleAcceptRematch = () => {
    // Emitting request_rematch a second time will make the server count = 2, triggering auto-accept
    socket.emit('request_rematch', { code: roomCode });
  };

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
          <h2 className="text-sm font-semibold uppercase tracking-wider">Tic-Tac-Toe</h2>
          <button
            onClick={onExit}
            className="text-xs text-white/60 hover:text-white transition-colors"
          >
            ← Back to Lobby
          </button>
        </div>
      </header>

      {/* Main game area */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        {/* Turn indicator or result */}
        {isGameOver ? (
          <div className="mb-8 text-center">
            <h3
              className="font-spicy text-4xl mb-2"
              style={{ color: winner === mySlot ? '#D6F24C' : '#CF005A' }}
            >
              {isDraw ? 'Draw!' : winner === mySlot ? 'You Win!' : 'You Lose'}
            </h3>
            <p className="text-sm text-white/70">
              {isDraw ? 'No one wins this round' : `${winner === mySlot ? myName : opponentName} wins`}
            </p>
          </div>
        ) : (
          <div className="mb-8 text-center">
            <p className="text-sm uppercase tracking-wider text-white/50">
              {isMyTurn ? 'Your turn' : `${opponentName}'s turn`}
            </p>
            <div className="mt-2 flex items-center justify-center">
              <div className={`h-2 w-2 rounded-full ${isMyTurn ? 'bg-dark-accent' : 'bg-white/30'}`} />
            </div>
          </div>
        )}

        {/* Board */}
        <div className="grid grid-cols-3 gap-3 w-full max-w-[360px] mb-8">
          {board.map((cell, index) => (
            <button
              key={index}
              onClick={() => handleCellClick(index)}
              disabled={!isMyTurn || cell !== null || !!winner || isDraw}
              className="aspect-square bg-dark-panel border-2 border-white/20 flex items-center justify-center transition-all hover:border-white/40 disabled:cursor-not-allowed disabled:hover:border-white/20"
            >
              {cell === 'p1' && <X size={48} className="text-brand-pink" strokeWidth={3} />}
              {cell === 'p2' && <Circle size={48} className="text-brand-blue" strokeWidth={3} />}
            </button>
          ))}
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
        <span className="font-mono text-xs text-white/40">
          You are {myName} ({mySlot === 'p1' ? 'X' : 'O'})
        </span>
      </footer>
    </div>
  );
}
