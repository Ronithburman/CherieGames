import React, { useEffect, useState } from 'react';
import Confetti from 'react-confetti';
import Button from './Button';
import LeaveButton from './LeaveButton';

export default function GameOverlay({
  winner,
  mySlot,
  myName,
  opponentName,
  isDraw,
  rematchState,
  onRequestRematch,
  onAcceptRematch,
  onExit
}) {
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

  const isGameOver = !!winner || isDraw;
  const isCoopWin = winner === 'coop';
  const amIWinner = winner === mySlot || isCoopWin;

  if (!isGameOver) return null;

  return (
    <>
      {amIWinner && (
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
      
      <div className="fixed inset-0 z-40 bg-black/40 flex flex-col items-center justify-center p-6 backdrop-blur-sm">
        <div className="bg-bg border-4 border-ink shadow-[8px_8px_0_var(--ink)] rounded-2xl p-8 max-w-sm w-full text-center flex flex-col gap-6">
          
          <div>
            <h3 className="font-black uppercase text-4xl mb-2 text-ink" style={{ color: amIWinner ? 'var(--yellow)' : 'var(--coral)', textShadow: '2px 2px 0 var(--ink)' }}>
              {isDraw ? 'Draw!' : isCoopWin ? 'We Did It!' : amIWinner ? 'You Win!' : 'You Lose'}
            </h3>
            <p className="text-sm uppercase tracking-wider text-ink font-bold">
              {isDraw ? 'No one wins this round' : isCoopWin ? 'Puzzle solved together!' : `${amIWinner ? myName : opponentName} wins`}
            </p>
          </div>

          <div className="flex flex-col gap-4">
            {rematchState === null && (
              <Button variant="coral" onClick={onRequestRematch}>
                Request Rematch
              </Button>
            )}
            
            {rematchState === 'requesting' && (
              <Button variant="cream" disabled>
                Waiting...
              </Button>
            )}
            
            {rematchState === 'incoming' && (
              <div className="flex flex-col gap-2">
                <p className="text-sm font-bold text-ink uppercase">Partner wants a rematch!</p>
                <Button variant="yellow" onClick={onAcceptRematch}>
                  Accept Rematch
                </Button>
              </div>
            )}

            <LeaveButton onClick={onExit} className="w-full">
              Exit to Lobby
            </LeaveButton>
          </div>

        </div>
      </div>
    </>
  );
}
