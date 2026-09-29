import React, { useState, useEffect, useRef } from 'react';
import Confetti from 'react-confetti';
import { Heart, RotateCcw, AlertTriangle, Send } from 'lucide-react';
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

  return (
    <div className="flex min-h-dvh flex-col bg-dark-base text-white font-mono select-none">
      {/* Confetti celebration */}
      {winner === mySlot && (
        <div className="fixed inset-0 pointer-events-none z-50">
          <Confetti recycle={false} numberOfPieces={300} gravity={0.16} />
        </div>
      )}

      {/* Top Header Bar */}
      <header className="bg-dark-panel border-b border-white/10 px-4 py-3 shrink-0">
        <div className="flex items-center justify-between max-w-xl mx-auto">
          <div className="flex items-center gap-2">
            <span className="text-base">💣</span>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">Bomb Party</h2>
            <span className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded font-bold bg-brand-pink/20 text-brand-pink border border-brand-pink/40">
              Fast Word Duel
            </span>
          </div>
          <button
            onClick={onExit}
            className="text-xs text-white/60 hover:text-white transition-colors cursor-pointer"
          >
            ← Back to Lobby
          </button>
        </div>
      </header>

      {/* Main Game Content */}
      <main className="flex-1 flex flex-col items-center justify-start gap-3 px-3 py-3 max-w-xl w-full mx-auto pb-20">
        {/* Status & Player Badges */}
        <section className="w-full flex flex-col items-center gap-2">
          {/* Player Cards (Cherie Games standard P1 Pink / P2 Green) */}
          <div className="grid grid-cols-2 gap-2.5 w-full max-w-[420px]">
            {/* P1 Card */}
            <div
              className={`flex items-center justify-between p-2.5 rounded-xl border-2 transition-all ${
                currentTurn === 'p1' && !isGameOver
                  ? 'border-brand-pink bg-brand-pink/10 shadow-[3px_3px_0px_0px_rgba(0,0,0,0.6)]'
                  : 'border-white/10 bg-dark-panel shadow-[2px_2px_0px_0px_rgba(0,0,0,0.4)]'
              }`}
            >
              <div className="truncate min-w-0">
                <p className="text-xs font-semibold truncate text-white">{p1DisplayName}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] text-white/40 uppercase">P1 • Pink</span>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3].map((h) => {
                      const isAlive = h <= (lives.p1 ?? 3);
                      const isPopping = explodedSlot === 'p1' && h === (lives.p1 ?? 3) + 1;
                      return (
                        <Heart
                          key={h}
                          size={11}
                          className={`transition-all ${
                            isAlive
                              ? 'text-brand-pink fill-brand-pink'
                              : isPopping
                              ? 'text-brand-red bp-heart-popping'
                              : 'text-white/20'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
              {currentTurn === 'p1' && !isGameOver && (
                <span className="h-2 w-2 rounded-full bg-brand-pink animate-ping shrink-0 ml-1" />
              )}
            </div>

            {/* P2 Card */}
            <div
              className={`flex items-center justify-between p-2.5 rounded-xl border-2 transition-all ${
                currentTurn === 'p2' && !isGameOver
                  ? 'border-brand-blue bg-brand-blue/10 shadow-[3px_3px_0px_0px_rgba(0,0,0,0.6)]'
                  : 'border-white/10 bg-dark-panel shadow-[2px_2px_0px_0px_rgba(0,0,0,0.4)]'
              }`}
            >
              <div className="truncate min-w-0">
                <p className="text-xs font-semibold truncate text-white">{p2DisplayName}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] text-white/40 uppercase">P2 • Blue</span>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3].map((h) => {
                      const isAlive = h <= (lives.p2 ?? 3);
                      const isPopping = explodedSlot === 'p2' && h === (lives.p2 ?? 3) + 1;
                      return (
                        <Heart
                          key={h}
                          size={11}
                          className={`transition-all ${
                            isAlive
                              ? 'text-brand-blue fill-brand-blue'
                              : isPopping
                              ? 'text-brand-red bp-heart-popping'
                              : 'text-white/20'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
              {currentTurn === 'p2' && !isGameOver && (
                <span className="h-2 w-2 rounded-full bg-brand-blue animate-ping shrink-0 ml-1" />
              )}
            </div>
          </div>

          {/* Turn / GameOver Status Indicator */}
          <div className="min-h-[28px] flex items-center justify-center text-center">
            {isGameOver ? (
              <div className="text-center">
                <h3
                  className="text-base font-bold tracking-wider uppercase font-mono"
                  style={{ color: winner === mySlot ? '#D6F24C' : '#CF005A' }}
                >
                  {winner === mySlot ? 'You Won! 🎉' : `${opponentName} Won!`}
                </h3>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/80">
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    isMyTurn ? 'bg-dark-accent animate-ping' : 'bg-white/30'
                  }`}
                />
                <span>{isMyTurn ? 'Your Turn — Type Fast!' : `${opponentName}'s Turn`}</span>
              </div>
            )}
          </div>
        </section>

        {/* Grace Period / Reconnection Pause Banner */}
        {status === 'paused' && (
          <div className="w-full max-w-[420px] bg-dark-panel border-2 border-dark-accent/40 rounded-xl p-3 text-center shadow-[3px_3px_0px_0px_rgba(0,0,0,0.6)] flex items-center justify-center gap-2">
            <AlertTriangle size={16} className="text-dark-accent shrink-0" />
            <span className="text-xs text-dark-accent font-semibold uppercase">
              Partner reconnecting... Paused ({Math.ceil((pauseInfo?.graceMs || 15000) / 1000)}s grace)
            </span>
          </div>
        )}

        {/* Arena Card: Bomb Graphic, Timer, & Letter Combo */}
        <div className="w-full max-w-[420px] rounded-2xl border-2 border-white/10 bg-dark-panel p-4 sm:p-5 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.6)] flex flex-col items-center gap-3">
          {/* Bomb Graphic & Countdown */}
          <div className="relative flex flex-col items-center justify-center pt-2">
            {/* Fuse & Spark */}
            <div className="w-4 h-2.5 bg-white/20 rounded-t border-t border-x border-white/30" />
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 flex items-center justify-center">
              <span className="text-lg bp-spark-anim">💥</span>
            </div>

            {/* Flat Bomb Body */}
            <div
              className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full border-2 flex flex-col items-center justify-center transition-all ${
                isUrgent
                  ? 'bg-blackbar border-brand-red'
                  : 'bg-blackbar border-white/20'
              }`}
            >
              <span
                className={`text-xl sm:text-2xl font-black font-mono tracking-tight ${
                  isUrgent ? 'text-brand-red' : 'text-cream'
                }`}
              >
                {secondsLeft}s
              </span>
              <span className="text-[9px] uppercase font-bold tracking-widest text-white/40 mt-0.5">
                {isMyTurn ? 'YOUR BOMB' : 'PARTNER'}
              </span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2 rounded bg-dark-base border border-white/10 overflow-hidden">
            <div
              className={`h-full transition-all duration-100 ${
                isUrgent ? 'bg-brand-red' : isWarning ? 'bg-brand-pink' : 'bg-dark-accent'
              }`}
              style={{ width: `${timerPercentage}%` }}
            />
          </div>

          {/* Letter Prompt Card */}
          <div className="w-full bg-dark-base border-2 border-white/10 rounded-xl p-3 text-center shadow-[2px_2px_0px_0px_rgba(0,0,0,0.4)]">
            <div className="text-[10px] font-bold uppercase tracking-wider text-white/40 mb-0.5">
              Must Contain Letters
            </div>
            <div className="text-3xl sm:text-4xl font-black tracking-widest text-cream font-mono">
              {currentPrompt}
            </div>
          </div>

          {/* Used Words Row */}
          {usedWords.length > 0 && (
            <div className="w-full pt-0.5">
              <div className="text-[10px] uppercase tracking-wider font-bold text-white/40 mb-1 flex items-center justify-between">
                <span>Used Words</span>
                <span>({usedWords.length})</span>
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                {usedWords.slice(-6).reverse().map((word, idx) => (
                  <span
                    key={idx}
                    className="shrink-0 px-2 py-0.5 rounded bg-dark-base border border-white/10 text-[11px] font-mono text-white/70 font-semibold uppercase"
                  >
                    {word}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Input & Action Area — Placed directly below Arena Card */}
        <section className="w-full max-w-[420px] flex flex-col items-center gap-1.5">
          {/* Error Feedback Toast */}
          <div className="text-brand-red font-mono font-semibold text-xs tracking-wide min-h-[1.25rem] text-center">
            {errorFeedback && <span>⚠️ {errorFeedback}</span>}
          </div>

          {isMyTurn && !isGameOver ? (
            <form onSubmit={handleSubmit} className="w-full flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={myInput}
                onChange={handleInputChange}
                placeholder={`WORD WITH "${currentPrompt}"...`}
                disabled={status === 'paused'}
                autoComplete="off"
                autoCorrect="off"
                spellCheck="false"
                className={`flex-1 min-w-0 bg-dark-base border-2 border-white/20 rounded-xl px-3.5 py-2.5 sm:py-3 font-mono font-bold text-sm sm:text-base text-cream placeholder:text-white/30 uppercase outline-none focus:border-brand-pink shadow-[3px_3px_0px_0px_rgba(0,0,0,0.6)] ${
                  shakeInput ? 'bp-shake' : ''
                }`}
              />
              <button
                type="submit"
                disabled={!myInput.trim() || status === 'paused'}
                className="bg-brand-pink hover:bg-brand-pink/90 text-white font-mono font-bold text-xs uppercase tracking-wider px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl border-2 border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0 flex items-center justify-center gap-1.5 min-w-[76px]"
              >
                <Send size={15} />
                <span>Send</span>
              </button>
            </form>
          ) : !isGameOver ? (
            <div className="w-full bg-dark-panel border-2 border-dashed border-white/20 rounded-xl p-3 text-center shadow-[3px_3px_0px_0px_rgba(0,0,0,0.5)]">
              <span className="text-[10px] font-mono uppercase tracking-widest text-white/50 block mb-0.5">
                {opponentName} is typing:
              </span>
              <div className="font-mono text-lg font-bold text-dark-accent tracking-wider min-h-[1.5rem] flex items-center justify-center">
                {partnerInput || <span className="text-white/25 italic font-normal text-xs">Waiting for input...</span>}
                <span className="inline-block w-2 h-4 bg-dark-accent ml-1 bp-cursor-blink" />
              </div>
            </div>
          ) : null}

          {/* Game Over Card */}
          {isGameOver && (
            <div className="w-full bg-dark-panel border-2 border-white/15 rounded-2xl p-5 text-center shadow-[6px_6px_0px_0px_rgba(0,0,0,0.8)] mt-1">
              <div className="text-3xl mb-1.5">{winner === mySlot ? '🏆' : '💥'}</div>
              <h3 className="text-base font-bold text-white uppercase font-mono tracking-wider mb-1">
                {winner === mySlot ? 'VICTORY!' : 'GAME OVER'}
              </h3>
              <p className="text-xs text-white/60 mb-4 font-mono">
                {winner === mySlot ? `You won against ${opponentName}!` : `${opponentName} won the match!`}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={handleRequestRematch}
                  disabled={rematchState === 'requesting'}
                  className="flex-1 py-3 px-4 rounded-xl bg-brand-pink text-white font-mono font-bold text-xs uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <RotateCcw size={14} />
                  <span>
                    {rematchState === 'requesting'
                      ? 'Waiting...'
                      : rematchState === 'incoming'
                      ? 'Accept Rematch!'
                      : 'Rematch'}
                  </span>
                </button>
                <button
                  onClick={onExit}
                  className="py-3 px-4 rounded-xl bg-dark-base hover:bg-dark-base/80 text-white/80 font-mono font-bold text-xs uppercase tracking-wider border-2 border-white/10 shadow-[3px_3px_0px_0px_rgba(0,0,0,0.6)] cursor-pointer"
                >
                  Lobby
                </button>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
