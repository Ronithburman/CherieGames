import React, { useState, useEffect, useRef, useCallback } from 'react';
import LeaveButton from '../ui/LeaveButton';
import Confetti from 'react-confetti';
import { audioSynth } from '../../utils/audio';
import starCreamSvg from '../../assets/home/whitestar-v3.svg';
import starYellowSvg from '../../assets/home/yellowstar-v3.svg';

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
  const [showInfo, setShowInfo] = useState(false);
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

  const p1Name = mySlot === 'p1' ? myName : opponentName;
  const p2Name = mySlot === 'p2' ? myName : opponentName;
  const p1Score = mySlot === 'p1' ? myScore : theirScore;
  const p2Score = mySlot === 'p2' ? myScore : theirScore;
  const p1Progress = Math.round((p1Score / totalPairs) * 100) || 0;
  const p2Progress = Math.round((p2Score / totalPairs) * 100) || 0;

  return (
    <div className="flex min-h-dvh flex-col bg-[#0F172A] text-ink font-rubik relative overflow-hidden">
      
      {/* Global Background Stars */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <img src={starCreamSvg} alt="" className="absolute" style={{ left: '18%', top: '85%', width: '16px', transform: 'rotate(-15deg)' }} />
        <img src={starCreamSvg} alt="" className="absolute hidden lg:block" style={{ left: '82%', top: '15%', width: '16px', transform: 'rotate(-15deg)' }} />
        <img src={starCreamSvg} alt="" className="absolute" style={{ left: '5%', top: '65%', width: '16px', transform: 'rotate(-15deg)' }} />
        <img src={starCreamSvg} alt="" className="absolute hidden lg:block" style={{ left: '45%', top: '75%', width: '16px', transform: 'rotate(-15deg)' }} />
        <img src={starCreamSvg} alt="" className="absolute" style={{ left: '92%', top: '60%', width: '16px', transform: 'rotate(-15deg)' }} />
        <img src={starCreamSvg} alt="" className="absolute" style={{ left: '12%', top: '8%', width: '16px', transform: 'rotate(-15deg)' }} />
        <img src={starYellowSvg} alt="" className="absolute" style={{ left: '8%', top: '30%', width: '22px', transform: 'rotate(20deg)' }} />
        <img src={starYellowSvg} alt="" className="absolute" style={{ left: '75%', top: '35%', width: '22px', transform: 'rotate(20deg)' }} />
        <img src={starYellowSvg} alt="" className="absolute" style={{ left: '60%', top: '90%', width: '22px', transform: 'rotate(20deg)' }} />
        <img src={starYellowSvg} alt="" className="absolute hidden lg:block" style={{ left: '80%', top: '5%', width: '22px', transform: 'rotate(20deg)' }} />
        <img src={starYellowSvg} alt="" className="absolute hidden lg:block" style={{ left: '40%', top: '12%', width: '22px', transform: 'rotate(20deg)' }} />
      </div>

      {/* Confetti for Winner */}
      {winner === mySlot && (
        <div className="fixed inset-0 pointer-events-none z-50">
          <Confetti 
            width={windowDim.width} 
            height={windowDim.height} 
            recycle={false} 
            numberOfPieces={400} 
            gravity={0.15} 
            colors={['#FC4F49', '#F6D56A', '#38BDF8', '#D6F24C']}
          />
        </div>
      )}

      {/* Header */}
      <header className="p-4 sm:p-6 flex items-center justify-between z-10 relative">
        <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-cream drop-shadow-[2px_2px_0_var(--ink)]">
          Memory Race
        </h2>
        <LeaveButton onClick={onExit} shadowColor="#FFFFFF" />
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 pt-2 pb-20 sm:pb-24 gap-4 w-full max-w-2xl mx-auto relative z-10">
        
        {/* Winner Banner Modal */}
        {winner && (
          <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-sm">
            <div className="bg-cream border-[4px] border-ink p-8 rounded-2xl shadow-[12px_12px_0_#F6D56A] max-w-md w-full text-center transform animate-in fade-in zoom-in duration-300">
              <h3 className="font-black text-4xl sm:text-5xl uppercase tracking-widest mb-6" style={{ color: winner === mySlot ? '#38BDF8' : '#FC4F49', textShadow: '3px 3px 0 var(--ink)' }}>
                {winner === mySlot ? 'YOU WIN!' : 'PARTNER WINS!'}
              </h3>

              {rematchState === null && (
                <button
                  onClick={handleRequestRematch}
                  className="w-full rounded-xl bg-coral border-[3px] border-ink px-6 py-4 text-xl font-black uppercase tracking-wide text-ink transition-all shadow-[6px_6px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_var(--ink)] hover:bg-red-400"
                >
                  Play Again
                </button>
              )}

              {rematchState === 'requesting' && (
                <div className="w-full rounded-xl bg-cream border-[3px] border-ink px-6 py-4 text-xl font-black uppercase tracking-wide text-ink border-dashed">
                  <span className="animate-pulse">Waiting for partner...</span>
                </div>
              )}

              {rematchState === 'incoming' && (
                <div className="flex flex-col gap-4">
                  <p className="text-lg font-black uppercase text-ink">Partner wants a rematch!</p>
                  <button
                    onClick={handleAcceptRematch}
                    className="w-full rounded-xl bg-yellow border-[3px] border-ink px-6 py-4 text-xl font-black uppercase tracking-wide text-ink transition-all shadow-[6px_6px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_var(--ink)] hover:bg-yellow/80"
                  >
                    Accept Rematch
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Player Pills with Progress Bars */}
        <div className="flex flex-col w-full max-w-[420px] gap-4 z-20 mx-auto">
          
          {/* Player 1 - CORAL */}
          <div className="flex flex-col w-full">
            <div className="flex items-center self-start gap-2 px-3 py-1.5 mb-2 rounded-full border-[3px] border-ink bg-cream text-ink shadow-[4px_4px_0_#FC4F49] relative z-10">
              <div className="flex items-center justify-center w-4 h-4 rounded-full bg-coral border-[2px] border-ink"></div>
              <span className="font-black uppercase text-[11px] sm:text-xs truncate flex-1">{p1Name} {mySlot === 'p1' ? '(YOU)' : ''}</span>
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
              <span className="font-black uppercase text-[11px] sm:text-xs truncate flex-1">{p2Name} {mySlot === 'p2' ? '(YOU)' : ''}</span>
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
        <div className="bg-cream border-[4px] border-ink p-4 sm:p-5 rounded-2xl shadow-[8px_8px_0_#38BDF8] w-full max-w-[420px] flex flex-col items-center relative z-10">
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 sm:gap-3 w-full">
            {cards.map(card => (
              <button
                key={card.id}
                onClick={() => handleCardClick(card.id)}
                disabled={card.isMatched || card.isFlipped || isChecking || !!winner}
                className="group w-full aspect-square bg-transparent [perspective:1000px] outline-none disabled:cursor-default"
              >
                <div
                  className={`relative w-full h-full transition-transform duration-[500ms] [transform-style:preserve-3d] ${
                    card.isFlipped || card.isMatched ? '[transform:rotateY(180deg)]' : ''
                  }`}
                  style={{
                    transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)'
                  }}
                >
                  {/* Front Face (Question Mark) */}
                  <div 
                    className="absolute inset-0 w-full h-full rounded-xl border-[3px] border-ink bg-[#38BDF8] group-hover:bg-[#25A9E8] group-active:translate-x-[2px] group-active:translate-y-[2px] shadow-[4px_4px_0_var(--ink)] group-active:shadow-[1px_1px_0_var(--ink)] transition-all flex items-center justify-center [backface-visibility:hidden]"
                  >
                    <span className="font-black text-ink text-3xl sm:text-4xl drop-shadow-[2px_2px_0_rgba(255,255,255,0.4)] select-none">?</span>
                  </div>

                  {/* Back Face (Emoji) */}
                  <div 
                    className={`absolute inset-0 w-full h-full rounded-xl border-[3px] border-ink bg-cream flex items-center justify-center [backface-visibility:hidden] [transform:rotateY(180deg)] transition-all duration-300 select-none ${
                      card.isMatched 
                        ? 'opacity-50 shadow-[2px_2px_0_var(--ink)]' 
                        : 'shadow-[4px_4px_0_var(--ink)]'
                    }`}
                  >
                    <span className="text-3xl sm:text-4xl pointer-events-none">
                      {card.emoji}
                    </span>
                  </div>
                </div>
              </button>
            ))}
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
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-ink/50 backdrop-blur-sm">
          <div className="bg-cream border-[4px] border-ink p-6 rounded-2xl w-full max-w-sm relative shadow-[8px_8px_0_#38BDF8] animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setShowInfo(false)}
              className="absolute -top-4 -right-4 w-10 h-10 bg-coral border-[3px] border-ink rounded-full flex items-center justify-center text-white font-black text-xl shadow-[2px_2px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none z-10"
            >
              ×
            </button>
            <h3 className="font-black text-2xl uppercase text-ink mb-4">How to Play</h3>
            <ul className="space-y-3 font-bold text-ink/80 text-sm">
              <li className="flex items-start gap-2">
                <span className="text-coral">1.</span> Find matching pairs of cards.
              </li>
              <li className="flex items-start gap-2">
                <span className="text-yellow">2.</span> It&apos;s a race! You don&apos;t have to wait for your partner.
              </li>
              <li className="flex items-start gap-2">
                <span className="text-coral">3.</span> Whoever matches the most pairs wins!
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
