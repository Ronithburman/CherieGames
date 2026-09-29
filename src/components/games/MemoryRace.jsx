import React, { useState, useEffect, useRef, useCallback } from 'react';
import Confetti from 'react-confetti';
import { audioSynth } from '../../utils/audio';

// ─── Card Helpers ─────────────────────────────────────────────────────────────

const EMOJIS = ['💖', '🌙', '⭐', '🌸', '🦋', '🍀', '🌈', '🔥', '💎', '🎵'];

/**
 * Seeded shuffle using a simple LCG so both players get the SAME board
 * when the server provides a shared seed.
 */
function seededShuffle(seed) {
  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };

  const cards = [...EMOJIS, ...EMOJIS].map((emoji, index) => ({
    id: index,
    emoji,
    isFlipped: false,
    isMatched: false,
  }));

  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

function freshCards() {
  return seededShuffle(Date.now());
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function MemoryRace({ roomCode, mySlot, clientId, myName, opponentName, socket, onExit }) {
  const [cards, setCards] = useState(() => freshCards());
  const [flipped, setFlipped] = useState([]);
  const [isChecking, setIsChecking] = useState(false);
  const [scores, setScores] = useState({ [clientId]: 0 });
  const [winner, setWinner] = useState(null);
  // rematchState: null | 'requesting' (I clicked, waiting) | 'incoming' (partner clicked, I haven't)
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

  // Use a ref to track whether we've emitted start_game for this session
  // so we don't re-emit it every time the effect re-runs.
  const hasStartedRef = useRef(false);

  const totalPairs = EMOJIS.length;
  const myScore = scores[clientId] || 0;
  const theirClientId = Object.keys(scores).find(id => id !== clientId);
  const theirScore = theirClientId ? (scores[theirClientId] || 0) : 0;

  useEffect(() => {
    if (!socket) return;

    const handleRaceProgressUpdate = ({ clientId: updaterId, progress: p }) => {
      setScores(prev => ({ ...prev, [updaterId]: p }));
    };

    const handleGameEnded = ({ winner: gameWinner }) => {
      setWinner(gameWinner);
    };

    // FIX: listen to rematch_requested so we know the partner clicked Play Again
    const handleRematchRequested = () => {
      setRematchState(prev => {
        // If I was already the one who requested, stay in 'requesting' state
        if (prev === 'requesting') return 'requesting';
        // Otherwise the partner clicked first — show them the accept prompt
        return 'incoming';
      });
    };

    // FIX: rematch_accepted now properly resets everything without toggling
    // gameStarted (which was destroying socket listeners mid-reset).
    const handleRematchAccepted = ({ seed }) => {
      // Use shared seed so both players get IDENTICAL card layout
      setCards(seededShuffle(seed));
      setFlipped([]);
      setIsChecking(false);
      setScores({ [clientId]: 0 });
      setWinner(null);
      setRematchState(null);
      // Mark ready to start next game
      hasStartedRef.current = false;
      // Emit start_game for the new round (only one player needs to, but both
      // emitting is harmless — server just overwrites the state)
      socket.emit('start_game', {
        code: roomCode,
        gameType: 'memory',
        initialGameState: { totalPairs, seed, progress: {} },
      });
      hasStartedRef.current = true;
    };

    socket.on('race_progress_update', handleRaceProgressUpdate);
    socket.on('game_ended', handleGameEnded);
    socket.on('rematch_requested', handleRematchRequested);
    socket.on('rematch_accepted', handleRematchAccepted);

    // Only emit start_game once per game session
    if (!hasStartedRef.current) {
      const seed = Date.now();
      socket.emit('start_game', {
        code: roomCode,
        gameType: 'memory',
        initialGameState: { totalPairs, seed, progress: {} },
      });
      hasStartedRef.current = true;
    }

    return () => {
      socket.off('race_progress_update', handleRaceProgressUpdate);
      socket.off('game_ended', handleGameEnded);
      socket.off('rematch_requested', handleRematchRequested);
      socket.off('rematch_accepted', handleRematchAccepted);
    };
    // NOTE: intentionally NOT including hasStartedRef in deps — refs don't cause re-renders
  }, [socket, roomCode, clientId, totalPairs]);

  const handleCardClick = useCallback((cardId) => {
    if (isChecking || winner) return;
    if (flipped.length >= 2) return;

    const card = cards.find(c => c.id === cardId);
    if (!card || card.isMatched || flipped.includes(cardId)) return;

    const newFlipped = [...flipped, cardId];
    setCards(prev => prev.map(c => c.id === cardId ? { ...c, isFlipped: true } : c));
    setFlipped(newFlipped);
    audioSynth.playFlipSound();

    if (newFlipped.length === 2) {
      setIsChecking(true);
      const [firstId, secondId] = newFlipped;
      const first = cards.find(c => c.id === firstId);
      const second = cards.find(c => c.id === secondId);

      if (first.emoji === second.emoji) {
        const newCards = cards.map(c =>
          c.id === firstId || c.id === secondId
            ? { ...c, isFlipped: true, isMatched: true }
            : c
        );
        const newScore = myScore + 1;

        setCards(newCards);
        setFlipped([]);
        setIsChecking(false);
        setScores(prev => ({ ...prev, [clientId]: newScore }));
        audioSynth.playMatchSound();

        socket.emit('race_progress', {
          code: roomCode,
          clientId,
          progress: newScore,
        });

        const totalMatchedPairs = newCards.filter(c => c.isMatched).length / 2;
        if (totalMatchedPairs >= totalPairs) {
          setWinner(mySlot);
          socket.emit('end_game', { code: roomCode, winner: mySlot, draw: false });
        }
      } else {
        setTimeout(() => {
          setCards(prev => prev.map(c =>
            c.id === firstId || c.id === secondId
              ? { ...c, isFlipped: false }
              : c
          ));
          setFlipped([]);
          setIsChecking(false);
        }, 1000);
      }
    }
  }, [cards, flipped, isChecking, winner, myScore, clientId, mySlot, roomCode, totalPairs, socket]);

  const handleRequestRematch = () => {
    setRematchState('requesting');
    socket.emit('request_rematch', { code: roomCode });
  };

  const handleAcceptRematch = () => {
    // Emitting a second request_rematch triggers the server's auto-accept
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
          <h2 className="text-sm font-semibold uppercase tracking-wider">Memory Race</h2>
          <button onClick={onExit} className="text-xs text-white/60 hover:text-white transition-colors">
            ← Back to Lobby
          </button>
        </div>
      </header>

      {/* Score bar */}
      <div className="bg-dark-panel border-b border-white/10 px-4 py-3">
        <div className="max-w-2xl mx-auto flex justify-between">
          <div className="text-center">
            <p className="text-xs text-white/60 uppercase tracking-wider mb-0.5">You ({myName})</p>
            <p className="text-2xl font-bold text-brand-pink">{myScore}</p>
          </div>
          <div className="text-center self-center">
            <p className="text-white/30 text-xs">{totalPairs} pairs</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-white/60 uppercase tracking-wider mb-0.5">Partner ({opponentName})</p>
            <p className="text-2xl font-bold text-dark-accent">{theirScore}</p>
          </div>
        </div>
      </div>

      {/* Winner banner + rematch controls */}
      {winner && (
        <div className="bg-dark-panel border-b border-white/10 px-4 py-4 text-center">
          <h3
            className="font-spicy text-3xl mb-3"
            style={{ color: winner === mySlot ? '#D6F24C' : '#CF005A' }}
          >
            {winner === mySlot ? '🏆 You Win!' : 'Partner Wins!'}
          </h3>

          {/* FIX: three distinct rematch states so both sides have clear feedback */}
          {rematchState === null && (
            <button
              onClick={handleRequestRematch}
              className="rounded-lg bg-brand-pink px-6 py-2 text-sm font-semibold uppercase tracking-wide text-white transition-all hover:opacity-90"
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
            <div className="flex flex-col items-center gap-3">
              <p className="text-sm font-semibold" style={{ color: '#D6F24C' }}>
                Partner wants to play again!
              </p>
              <button
                onClick={handleAcceptRematch}
                className="rounded-lg px-6 py-2 text-sm font-semibold uppercase tracking-wide text-dark-base transition-all hover:opacity-90"
                style={{ backgroundColor: '#D6F24C' }}
              >
                Accept ✓ Play Again
              </button>
            </div>
          )}
        </div>
      )}

      {/* Card grid */}
      <main className="flex-1 flex items-center justify-center px-4 py-6">
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 sm:gap-3 max-w-sm sm:max-w-md w-full">
          {cards.map(card => (
            <button
              key={card.id}
              onClick={() => handleCardClick(card.id)}
              disabled={card.isMatched || card.isFlipped || isChecking || !!winner}
              className="aspect-square w-full h-full rounded-xl flex items-center justify-center text-2xl sm:text-3xl font-bold transition-all duration-300 select-none border-2"
              style={{
                backgroundColor: card.isMatched
                  ? 'rgba(214, 242, 76, 0.15)'
                  : card.isFlipped
                  ? 'rgba(255,255,255,0.1)'
                  : 'rgba(255,255,255,0.07)',
                borderColor: card.isMatched
                  ? '#D6F24C'
                  : card.isFlipped
                  ? 'rgba(255,255,255,0.3)'
                  : 'rgba(255,255,255,0.15)',
                transform: card.isFlipped ? 'scale(1.05)' : 'scale(1)',
              }}
            >
              {(card.isFlipped || card.isMatched) ? card.emoji : '?'}
            </button>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="flex h-12 items-center justify-center bg-dark-panel border-t border-white/10">
        <span className="text-xs text-white/40">
          Find matching pairs — whoever matches the most wins!
        </span>
      </footer>
    </div>
  );
}
