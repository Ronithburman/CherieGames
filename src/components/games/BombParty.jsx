import React, { useState, useEffect, useRef } from 'react';
import LeaveButton from '../ui/LeaveButton';
import Confetti from 'react-confetti';
import { Heart, RotateCcw, AlertTriangle, Send, X, Info } from 'lucide-react';
import { audioSynth } from '../../utils/audio';
import './BombParty.css';

const BOMB_PARTY_TURN_MS = 10000;

export default function BombParty({
  roomCode,
  mySlot,
  myName,
  opponentName,
  socket,
  onExit,
  initialGameState,
}) {
  const [lives, setLives] = useState(() => initialGameState?.lives || { p1: 3, p2: 3 });
  const [currentTurn, setCurrentTurn] = useState(() => initialGameState?.currentTurn || 'p1');
  const [currentPrompt, setCurrentPrompt] = useState(() => initialGameState?.currentPrompt || 'ENT');
  const [usedWords, setUsedWords] = useState(() => initialGameState?.usedWords || []);
  const [status, setStatus] = useState(() => initialGameState?.status || 'playing');
  const [winner, setWinner] = useState(() => initialGameState?.winner || null);

  // Turn timing
  const [turnStartTime, setTurnStartTime] = useState(() => initialGameState?.turnStartTime || Date.now());
  const [turnDurationMs, setTurnDurationMs] = useState(() => initialGameState?.turnDurationMs || BOMB_PARTY_TURN_MS);
  const [remainingMs, setRemainingMs] = useState(BOMB_PARTY_TURN_MS);

  // Live typing & spectator state
  const [myInput, setMyInput] = useState('');
  const [partnerInput, setPartnerInput] = useState('');
  const [errorFeedback, setErrorFeedback] = useState(null);
  const [shakeInput, setShakeInput] = useState(false);
  const [explodedSlot, setExplodedSlot] = useState(null);

  // Rematch & pause state
  const [rematchState, setRematchState] = useState(null); // null | 'requesting' | 'incoming'
  const [pauseInfo, setPauseInfo] = useState(null); // { graceMs, remainingTurnMs, disconnectedSlot } | null

  const [showInfo, setShowInfo] = useState(false);
  const inputRef = useRef(null);
  const lastTickSecondRef = useRef(null);
  const isMyTurn = currentTurn === mySlot;
  const isGameOver = status === 'game_over' || Boolean(winner);

  // Focus input on active turn
  useEffect(() => {
    if (isMyTurn && !isGameOver && status === 'playing') {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isMyTurn, isGameOver, status, currentPrompt]);

  // Request initial sync if game was already running on server
  useEffect(() => {
    if (!socket || !roomCode) return;

    socket.emit('bp_get_state', { code: roomCode }, (res) => {
      if (res?.ok && res.gameState) {
        const gs = res.gameState;
        setLives(gs.lives || { p1: 3, p2: 3 });
        setCurrentTurn(gs.currentTurn || 'p1');
        setCurrentPrompt(gs.currentPrompt || 'ENT');
        setUsedWords(gs.usedWords || []);
        setStatus(gs.status || 'playing');
        setWinner(gs.winner || null);
        setTurnStartTime(gs.turnStartTime || Date.now());
        setTurnDurationMs(gs.turnDurationMs || BOMB_PARTY_TURN_MS);
        if (res.remainingMs !== undefined) {
          setRemainingMs(res.remainingMs);
        }
      } else if (!initialGameState) {
        // Start fresh match
        socket.emit('bp_start_game', { code: roomCode });
      }
    });
  }, [socket, roomCode, initialGameState]);

  // Client-side countdown timer loop
  useEffect(() => {
    if (status !== 'playing' || isGameOver) return;

    let animFrame;
    const updateCountdown = () => {
      const now = Date.now();
      const elapsed = now - turnStartTime;
      const left = Math.max(0, turnDurationMs - elapsed);
      setRemainingMs(left);

      // Play audio tick on whole seconds (urgent when <= 3s)
      const currentSec = Math.ceil(left / 1000);
      if (currentSec !== lastTickSecondRef.current && left > 0 && left <= 9000) {
        lastTickSecondRef.current = currentSec;
        audioSynth.playTickSound(left <= 3000);
      }

      if (left > 0 && status === 'playing') {
        animFrame = requestAnimationFrame(updateCountdown);
      }
    };

    animFrame = requestAnimationFrame(updateCountdown);
    return () => cancelAnimationFrame(animFrame);
  }, [status, isGameOver, turnStartTime, turnDurationMs]);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    const handleGameStarted = (gameState) => {
      console.log('[BombParty Client] bp_game_started received! Resetting full game state:', gameState);
      setLives(gameState.lives || { p1: 3, p2: 3 });
      setCurrentTurn(gameState.currentTurn || 'p1');
      setCurrentPrompt(gameState.currentPrompt || 'ENT');
      setUsedWords(gameState.usedWords || []);
      setStatus('playing');
      setWinner(null);
      setTurnStartTime(gameState.turnStartTime || Date.now());
      setTurnDurationMs(gameState.turnDurationMs || BOMB_PARTY_TURN_MS);
      setRemainingMs(BOMB_PARTY_TURN_MS);
      setMyInput('');
      setPartnerInput('');
      setErrorFeedback(null);
      setExplodedSlot(null);
      setRematchState(null);
      setPauseInfo(null);
    };

    const handleTurnPassed = (data) => {
      audioSynth.playPassSound();
      setCurrentTurn(data.nextTurn);
      setCurrentPrompt(data.nextPrompt);
      setUsedWords(data.usedWords || []);
      setLives(data.lives);
      setTurnStartTime(data.turnStartTime || Date.now());
      setTurnDurationMs(data.turnDurationMs || BOMB_PARTY_TURN_MS);
      setRemainingMs(data.turnDurationMs || BOMB_PARTY_TURN_MS);
      setMyInput('');
      setPartnerInput('');
      setErrorFeedback(null);
      setExplodedSlot(null);
    };

    const handleBombExploded = (data) => {
      audioSynth.playExplosionSound();
      setExplodedSlot(data.explodedSlot);
      setLives(data.lives);
      setCurrentTurn(data.nextTurn);
      setCurrentPrompt(data.nextPrompt);
      setTurnStartTime(data.turnStartTime || Date.now());
      setTurnDurationMs(data.turnDurationMs || BOMB_PARTY_TURN_MS);
      setRemainingMs(data.turnDurationMs || BOMB_PARTY_TURN_MS);
      setMyInput('');
      setPartnerInput('');
      setErrorFeedback(null);

      setTimeout(() => {
        setExplodedSlot(null);
      }, 600);
    };

    const handleWordRejected = ({ message }) => {
      setErrorFeedback(message || 'Invalid word');
      setShakeInput(true);
      setTimeout(() => setShakeInput(false), 450);
    };

    const handlePartnerTyping = ({ text }) => {
      setPartnerInput(text || '');
    };

    const handleGameOver = ({ winner: matchWinner, lives: finalLives }) => {
      audioSynth.playExplosionSound();
      setStatus('game_over');
      setWinner(matchWinner);
      if (finalLives) setLives(finalLives);
    };

    const handleGamePaused = (data) => {
      setStatus('paused');
      setPauseInfo(data);
    };

    const handleGameResumed = (data) => {
      setStatus('playing');
      setPauseInfo(null);
      setCurrentTurn(data.currentTurn);
      setCurrentPrompt(data.currentPrompt);
      if (data.lives) setLives(data.lives);
      setTurnStartTime(Date.now());
      setTurnDurationMs(data.remainingTurnMs || BOMB_PARTY_TURN_MS);
      setRemainingMs(data.remainingTurnMs || BOMB_PARTY_TURN_MS);
    };

    const handleRematchRequested = (data) => {
      console.log('[BombParty Client] rematch_requested received:', data);
      setRematchState((prev) => (prev === 'requesting' ? 'requesting' : 'incoming'));
    };

    const handleRematchAccepted = (data) => {
      console.log('[BombParty Client] rematch_accepted received:', data);
      setRematchState(null);
      setErrorFeedback(null);
      setShakeInput(false);
      setExplodedSlot(null);
      setPauseInfo(null);
    };

    socket.on('bp_game_started', handleGameStarted);
    socket.on('bp_turn_passed', handleTurnPassed);
    socket.on('bp_bomb_exploded', handleBombExploded);
    socket.on('bp_word_rejected', handleWordRejected);
    socket.on('bp_partner_typing', handlePartnerTyping);
    socket.on('bp_game_over', handleGameOver);
    socket.on('bp_game_paused', handleGamePaused);
    socket.on('bp_game_resumed', handleGameResumed);
    socket.on('rematch_requested', handleRematchRequested);
    socket.on('rematch_accepted', handleRematchAccepted);

    return () => {
      socket.off('bp_game_started', handleGameStarted);
      socket.off('bp_turn_passed', handleTurnPassed);
      socket.off('bp_bomb_exploded', handleBombExploded);
      socket.off('bp_word_rejected', handleWordRejected);
      socket.off('bp_partner_typing', handlePartnerTyping);
      socket.off('bp_game_over', handleGameOver);
      socket.off('bp_game_paused', handleGamePaused);
      socket.off('bp_game_resumed', handleGameResumed);
      socket.off('rematch_requested', handleRematchRequested);
      socket.off('rematch_accepted', handleRematchAccepted);
    };
  }, [socket]);

  // Handle typing & live keystroke sync
  const handleInputChange = (e) => {
    if (!isMyTurn || isGameOver || status !== 'playing') return;
    const val = e.target.value.toUpperCase();
    setMyInput(val);
    setErrorFeedback(null);

    socket?.emit('bp_typing', { code: roomCode, text: val });
  };

  // Submit word
  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!isMyTurn || isGameOver || status !== 'playing') return;
    const trimmed = myInput.trim();
    if (!trimmed) return;

    socket?.emit('bp_submit_word', { code: roomCode, word: trimmed });
  };

  // Rematch request
  const handleRequestRematch = () => {
    console.log('[BombParty Client] handleRequestRematch: emitting request_rematch for room:', roomCode);
    setRematchState('requesting');
    socket?.emit('request_rematch', { code: roomCode });
  };

  // Player display names matching other games in Close 4.0
  const p1DisplayName = mySlot === 'p1' ? `${myName} (You)` : opponentName;
  const p2DisplayName = mySlot === 'p2' ? `${myName} (You)` : opponentName;

  // Countdown & urgency calculations
  const secondsLeft = (remainingMs / 1000).toFixed(1);
  const timerPercentage = Math.min(100, Math.max(0, (remainingMs / turnDurationMs) * 100));
  const isUrgent = remainingMs <= 3000;
  const isWarning = remainingMs <= 6000 && !isUrgent;

  const opponentSlot = mySlot === 'p1' ? 'p2' : 'p1';

  return (
    <div className="w-full h-full min-h-[100dvh] bg-purple-500 bg-[linear-gradient(to_right,#00000015_1px,transparent_1px),linear-gradient(to_bottom,#00000015_1px,transparent_1px)] bg-[size:40px_40px] flex flex-col font-rubik relative overflow-hidden select-none">

      {/* HEADER */}
      <header className="w-full p-4 sm:p-6 flex items-center justify-between z-20 shrink-0">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-ink tracking-tighter uppercase drop-shadow-md">
          Bomb Party
        </h1>
        <LeaveButton onClick={onExit} />
      </header>

      {/* MAIN PLAY AREA */}
      <main className="flex-1 w-full max-w-3xl mx-auto flex flex-col items-center justify-center p-4 sm:p-6 pb-24 sm:pb-32 gap-6 sm:gap-8 relative z-10">

        {/* TOP ROW: BOTH PILLS SIDE BY SIDE */}
        <div className="w-full flex items-center justify-center gap-4 sm:gap-8 mt-2 sm:mt-6 z-30">

          {/* MY PILL (You) */}
          <div className="relative">
            {currentTurn === mySlot && status === 'playing' && !isGameOver && (
              <div className="absolute -top-4 -right-2 bg-yellow text-ink text-[10px] sm:text-xs font-black px-2 py-0.5 rounded-md border-2 border-ink shadow-[2px_2px_0_var(--ink)] rotate-[12deg] z-40">
                YOUR TURN
              </div>
            )}
            <div className={`flex items-center gap-2 ${currentTurn === mySlot ? 'bg-cream' : 'bg-cream/80'} border-[3px] border-ink rounded-full py-1.5 px-4 sm:py-2 sm:px-6 shadow-[4px_4px_0_var(--ink)] transition-all transform ${currentTurn === mySlot ? 'scale-105' : 'scale-100'}`}>
              <div className="flex flex-col min-w-[80px] sm:min-w-[100px] items-center">
                <span className="font-black text-xs sm:text-sm text-ink uppercase truncate max-w-[80px] sm:max-w-[120px]">
                  {myName.split(' ')[0]} <span className="text-ink/50 text-[10px] sm:text-xs">(YOU)</span>
                </span>
                <div className="flex gap-1 mt-0.5">
                  {[...Array(3)].map((_, i) => (
                    <Heart
                      key={i}
                      size={12}
                      className={`${i < (lives[mySlot] ?? 3) ? 'fill-pink-500 text-pink-500' : 'fill-transparent text-ink/30'} stroke-[3]`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* OPPONENT PILL */}
          <div className="relative">
            {currentTurn === opponentSlot && status === 'playing' && !isGameOver && (
              <div className="absolute -top-4 -left-2 bg-yellow text-ink text-[10px] sm:text-xs font-black px-2 py-0.5 rounded-md border-2 border-ink shadow-[2px_2px_0_var(--ink)] -rotate-[12deg] z-40">
                THEIR TURN
              </div>
            )}
            <div className={`flex items-center gap-2 ${currentTurn === opponentSlot ? 'bg-cream' : 'bg-cream/80'} border-[3px] border-ink rounded-full py-1.5 px-4 sm:py-2 sm:px-6 shadow-[4px_4px_0_var(--ink)] transition-all transform ${currentTurn === opponentSlot ? 'scale-105' : 'scale-100'}`}>
              <div className="flex flex-col min-w-[80px] sm:min-w-[100px] items-center">
                <span className="font-black text-xs sm:text-sm text-ink uppercase truncate max-w-[80px] sm:max-w-[120px]">
                  {opponentName.split(' ')[0]}
                </span>
                <div className="flex gap-1 mt-0.5">
                  {[...Array(3)].map((_, i) => (
                    <Heart
                      key={i}
                      size={12}
                      className={`${i < (lives[opponentSlot] ?? 3) ? 'fill-blue-500 text-blue-500' : 'fill-transparent text-ink/30'} stroke-[3]`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BOMB CENTERPIECE */}
        <div className="relative flex flex-col items-center justify-center my-6 sm:my-10 gap-6 sm:gap-10">

          {/* Physical Bomb Graphic */}
          <div className="relative">

            {/* The Spark (Fuse) Animation Container */}
            {status === 'playing' && !isGameOver && (
              <div
                className="absolute inset-[-15px] sm:inset-[-20px] rounded-full z-10 pointer-events-none"
                style={{
                  animation: `spin ${turnDurationMs}ms linear infinite`,
                  animationPlayState: (isGameOver || status !== 'playing') ? 'paused' : 'running'
                }}
              >
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-6 sm:w-8 sm:h-8 bg-[#FACC15] rounded-full border-[3px] border-ink shadow-[2px_2px_0_var(--ink)] bp-spark-flicker" />
              </div>
            )}

            {/* The Bomb Itself */}
            <div
              className={`relative w-40 h-40 sm:w-56 sm:h-56 rounded-full border-[8px] border-ink flex items-center justify-center ${isUrgent ? 'bg-red-500 bp-bomb-shake' : 'bg-ink'
                } transition-all duration-150 z-20`}
            >
              <div className={`font-rubik text-5xl sm:text-7xl font-black z-30 tracking-widest ${isUrgent ? 'text-ink' : 'text-cream'}`}>
                {Math.ceil(remainingMs / 1000)}
              </div>
            </div>
          </div>

          {/* Sticky Note Prompt */}
          <div className="relative bg-yellow border-[4px] border-ink rounded-xl p-4 sm:p-6 shadow-[6px_6px_0_var(--ink)] -rotate-3 min-w-[160px] flex flex-col items-center justify-center transform hover:rotate-0 transition-transform z-30">
            {/* Red Thumbtack */}
            <div className="absolute -top-3 w-5 h-5 bg-red-500 rounded-full border-[3px] border-ink shadow-[2px_2px_0_var(--ink)] z-40" />
            <span className="text-6xl sm:text-7xl font-black tracking-widest text-ink font-rubik uppercase text-center break-words max-w-full">
              {currentPrompt}
            </span>
          </div>

        </div>

        {/* INPUT AREA */}
        <div className="w-full max-w-md mx-auto flex flex-col items-center justify-center gap-3 z-40 mt-4 sm:mt-8 min-h-[72px] sm:min-h-[84px]">
          {status === 'playing' && !isGameOver ? (
            isMyTurn ? (
              <form onSubmit={handleSubmit} className="w-full flex gap-3 sm:gap-4 relative">
                <input
                  ref={inputRef}
                  type="text"
                  value={myInput}
                  onChange={handleInputChange}
                  placeholder="TYPE WORD..."
                  maxLength={30}
                  className={`flex-1 min-w-0 bg-cream border-[4px] border-ink rounded-xl px-4 py-3 sm:py-4 font-space font-black text-xl sm:text-2xl text-ink placeholder:text-ink/30 uppercase outline-none transition-all ${shakeInput ? 'bp-shake !border-red-500 !bg-red-500/10 !text-red-500' : 'focus:shadow-[2px_2px_0_var(--ink)] focus:translate-y-1 focus:translate-x-1 shadow-[6px_6px_0_var(--ink)]'
                    }`}
                />

                <button
                  type="submit"
                  disabled={!myInput.trim()}
                  className={`font-rubik font-black shrink-0 w-14 sm:w-16 flex items-center justify-center rounded-xl border-[4px] border-ink transition-all ${myInput.trim()
                      ? 'bg-green-400 hover:bg-green-300 text-ink shadow-[6px_6px_0_var(--ink)] active:translate-x-1 active:translate-y-1 active:shadow-[2px_2px_0_var(--ink)]'
                      : 'bg-zinc-300 text-ink/30 shadow-none translate-x-1 translate-y-1 cursor-not-allowed'
                    }`}
                >
                  <Send size={28} strokeWidth={3} className={myInput.trim() ? "animate-pulse" : ""} />
                </button>
              </form>
            ) : (
              <div className="w-full flex items-center justify-center bg-cream border-[4px] border-ink rounded-xl px-4 py-3 sm:py-4 shadow-[4px_4px_0_var(--ink)] transform -rotate-1">
                <span className="font-rubik font-black text-xl sm:text-2xl text-ink/50 uppercase tracking-tight animate-pulse">
                  {opponentName.split(' ')[0]} IS TYPING...
                </span>
              </div>
            )
          ) : (
            <div className="h-16"></div>
          )}
        </div>

      </main>

      {/* ABSOLUTE OVERLAYS (Errors, Game Over, Tooltips) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-50">
        {errorFeedback && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-red-500 text-ink px-6 py-3 rounded-xl border-[4px] border-ink shadow-[6px_6px_0_var(--ink)] font-rubik font-black text-lg sm:text-xl uppercase rotate-[-5deg] animate-bounce whitespace-nowrap">
            {errorFeedback}
          </div>
        )}

        {isGameOver && (
          <div className="absolute inset-0 bg-ink/80 flex items-center justify-center p-4 backdrop-blur-sm pointer-events-auto">
            <div className="bg-cream border-[8px] border-ink rounded-3xl p-8 sm:p-12 shadow-[16px_16px_0_var(--ink)] flex flex-col items-center max-w-lg w-full transform -rotate-2">
              <h2 className="text-5xl sm:text-6xl font-black text-ink uppercase mb-2 text-center drop-shadow-sm">Game Over!</h2>
              <div className="text-2xl sm:text-3xl font-black text-purple-600 uppercase mb-8 text-center bg-yellow px-4 py-2 border-4 border-ink shadow-[4px_4px_0_var(--ink)] -rotate-2 mt-4">
                {winner === mySlot ? 'You Won!' : 'You Lost!'}
              </div>
              <button
                onClick={onExit}
                className="w-full font-rubik font-black text-xl sm:text-2xl uppercase tracking-tighter px-8 py-4 sm:py-5 bg-green-400 text-ink border-[4px] border-ink rounded-2xl shadow-[8px_8px_0_var(--ink)] hover:translate-y-2 hover:translate-x-2 hover:shadow-[0_0_0_var(--ink)] transition-all active:scale-95"
              >
                Back to Lobby
              </button>
            </div>
          </div>
        )}

        {/* Global How to Play Modal */}
        {showInfo && (
          <div className="absolute inset-0 bg-ink/80 flex items-center justify-center p-4 backdrop-blur-sm z-50 pointer-events-auto">
            <div className="bg-cream border-[6px] sm:border-[8px] border-ink rounded-3xl p-6 sm:p-10 shadow-[12px_12px_0_var(--ink)] flex flex-col max-w-md w-full transform rotate-1">
              <div className="flex justify-between items-start mb-6">
                <h2 className="text-3xl sm:text-4xl font-black text-ink uppercase tracking-tight">How to Play</h2>
                <button
                  onClick={() => setShowInfo(false)}
                  className="bg-red-500 w-10 h-10 border-[3px] border-ink rounded-full flex items-center justify-center text-ink hover:bg-red-400 hover:scale-110 active:scale-90 transition-all shadow-[4px_4px_0_var(--ink)]"
                >
                  <X size={24} strokeWidth={4} />
                </button>
              </div>

              <ul className="space-y-4 font-rubik font-bold text-lg sm:text-xl text-ink/80">
                <li className="flex gap-3 items-start">
                  <span className="text-pink-500 font-black text-2xl leading-none">1.</span>
                  When it&apos;s your turn, type a word containing the syllable shown on the sticky note.
                </li>
                <li className="flex gap-3 items-start">
                  <span className="text-pink-500 font-black text-2xl leading-none">2.</span>
                  Type fast! The bomb ticks down. If it explodes, you lose a life.
                </li>
                <li className="flex gap-3 items-start">
                  <span className="text-pink-500 font-black text-2xl leading-none">3.</span>
                  Valid words must be real English words (4 letters min).
                </li>
                <li className="flex gap-3 items-start">
                  <span className="text-pink-500 font-black text-2xl leading-none">4.</span>
                  Don&apos;t reuse words that have already been played.
                </li>
                <li className="flex gap-3 items-start">
                  <span className="text-pink-500 font-black text-2xl leading-none">5.</span>
                  Lose all 3 lives and it&apos;s GAME OVER!
                </li>
              </ul>

              <button
                onClick={() => setShowInfo(false)}
                className="mt-8 font-rubik font-black text-xl uppercase tracking-tighter px-6 py-4 bg-yellow text-ink border-[4px] border-ink rounded-xl shadow-[6px_6px_0_var(--ink)] hover:translate-y-1 hover:translate-x-1 hover:shadow-[2px_2px_0_var(--ink)] transition-all active:scale-95"
              >
                GOT IT
              </button>
            </div>
          </div>
        )}
      </div>

      {/* HOW TO PLAY BUTTON (Bottom Left) */}
      <button
        onClick={() => setShowInfo(true)}
        className="absolute bottom-6 left-6 z-40 bg-cream border-[4px] border-ink rounded-full p-2 sm:p-3 shadow-[4px_4px_0_var(--ink)] hover:translate-y-1 hover:translate-x-1 hover:shadow-[0_0_0_var(--ink)] transition-all active:scale-95 group"
        title="How to play"
      >
        <Info size={28} strokeWidth={3} className="text-ink group-hover:scale-110 transition-transform" />
      </button>

    </div>
  );
}
