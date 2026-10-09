const fs = require('fs');
const file = 'src/components/games/ThisOrThat.jsx';

const content = `import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Confetti from 'react-confetti';
import {
  Heart,
  MessageCircle,
  ArrowRight,
  RotateCcw,
  Sparkles,
  Lock,
  Flame,
  Check,
  Info,
  X
} from 'lucide-react';
import { audioSynth } from '../../utils/audio';
import { CATEGORIES, QUESTIONS } from '../../data/thisOrThatQuestions';

/**
 * Seeded shuffle to ensure both partners see the exact same randomized questions
 * in the exact same order for a given game session seed.
 */
function getSeededQuestions(categories, seed) {
  const pool = QUESTIONS.filter((q) => categories.includes(q.category));
  if (pool.length === 0) return QUESTIONS;

  let s = seed || 1234567;
  const rand = () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };

  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default function ThisOrThat({
  roomCode,
  mySlot,
  myName: _myName,
  opponentName,
  socket,
  onExit,
  initialGameState,
}) {
  const [selectedCategories, setSelectedCategories] = useState(() => {
    return initialGameState?.config?.categories || ['fun', 'deep', 'spicy', 'random'];
  });
  const [roundLimit, setRoundLimit] = useState(() => {
    return initialGameState?.config?.roundLimit ?? 10;
  });

  const [stage, setStage] = useState(() => {
    if (initialGameState?.status) return initialGameState.status;
    return 'setup'; // 'setup' | 'playing' | 'revealed' | 'ended'
  });

  const [seed, setSeed] = useState(() => initialGameState?.config?.seed || Date.now());
  const [roundIndex, setRoundIndex] = useState(() => initialGameState?.roundIndex || 0);

  const [partnerLocked, setPartnerLocked] = useState(
    () => (mySlot === 'p1' ? initialGameState?.locked?.p2 : initialGameState?.locked?.p1) || false
  );
  const [myPick, setMyPick] = useState(null);
  const [revealedResult, setRevealedResult] = useState(null); 

  const [matches, setMatches] = useState(() => initialGameState?.matches || 0);
  const [totalAnswered, setTotalAnswered] = useState(() => initialGameState?.totalAnswered || 0);
  const [_history, setHistory] = useState(() => initialGameState?.history || []);

  const [isAdvancing, setIsAdvancing] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);

  const [windowDim, setWindowDim] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 0,
    height: typeof window !== 'undefined' ? window.innerHeight : 0,
  });

  const [showConfetti, setShowConfetti] = useState(false);
  const confettiTimeoutRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () =>
      setWindowDim({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const sessionQuestions = useMemo(() => {
    return getSeededQuestions(selectedCategories, seed);
  }, [selectedCategories, seed]);

  const currentQuestion = sessionQuestions[roundIndex % sessionQuestions.length];
  const isLastQuestion = typeof roundLimit === 'number' && roundIndex + 1 >= roundLimit;

  useEffect(() => {
    if (!socket || !roomCode) return;

    socket.emit('tot_get_state', { code: roomCode }, (res) => {
      if (res?.ok && res.state) {
        const s = res.state;
        if (s.config) {
          if (s.config.categories) setSelectedCategories(s.config.categories);
          if (s.config.roundLimit !== undefined) setRoundLimit(s.config.roundLimit);
          if (s.config.seed) setSeed(s.config.seed);
        }
        setRoundIndex(s.roundIndex || 0);
        setMatches(s.matches || 0);
        setTotalAnswered(s.totalAnswered || 0);
        setHistory(s.history || []);
        setStage(s.status || 'playing');

        if (s.myPick) setMyPick(s.myPick);

        const oppSlot = mySlot === 'p1' ? 'p2' : 'p1';
        setPartnerLocked(Boolean(s.locked?.[oppSlot]));

        if (s.status === 'revealed' && s.revealedPicks) {
          const p1Pick = s.revealedPicks.p1;
          const p2Pick = s.revealedPicks.p2;
          setRevealedResult({
            p1Pick,
            p2Pick,
            matched: p1Pick === p2Pick,
          });
        }
      }
    });

    const handleSettingsUpdated = ({ categories: newCats, roundLimit: newLimit }) => {
      if (Array.isArray(newCats) && newCats.length > 0) setSelectedCategories(newCats);
      if (newLimit !== undefined) setRoundLimit(newLimit);
    };

    const handleStageChanged = ({ stage: newStage }) => {
      if (newStage) {
        setStage(newStage);
        if (newStage === 'setup') {
          setMyPick(null);
          setPartnerLocked(false);
          setRevealedResult(null);
          setShowConfetti(false);
          setIsAdvancing(false);
          if (confettiTimeoutRef.current) clearTimeout(confettiTimeoutRef.current);
        }
      }
    };

    const handleGameStarted = ({ config, roundIndex: idx }) => {
      setShowConfetti(false);
      if (confettiTimeoutRef.current) clearTimeout(confettiTimeoutRef.current);
      if (config) {
        setSelectedCategories(config.categories);
        setRoundLimit(config.roundLimit);
        setSeed(config.seed);
      }
      setRoundIndex(idx || 0);
      setMyPick(null);
      setPartnerLocked(false);
      setRevealedResult(null);
      setMatches(0);
      setTotalAnswered(0);
      setHistory([]);
      setIsAdvancing(false);
      setStage('playing');
    };

    const handleLockedUpdate = ({ slot }) => {
      const oppSlot = mySlot === 'p1' ? 'p2' : 'p1';
      if (slot === oppSlot) {
        setPartnerLocked(true);
        audioSynth.playPlaceSound();
      }
    };

    const handleReveal = ({ roundIndex: _rIdx, p1Pick, p2Pick, matched, matches: m, totalAnswered: t }) => {
      setRevealedResult({ p1Pick, p2Pick, matched });
      setMatches(m);
      setTotalAnswered(t);
      setStage('revealed');
      setIsAdvancing(false);

      if (matched) {
        audioSynth.playMatchSound();
        setShowConfetti(true);
        if (confettiTimeoutRef.current) clearTimeout(confettiTimeoutRef.current);
        confettiTimeoutRef.current = setTimeout(() => setShowConfetti(false), 3000);
      } else {
        audioSynth.playFlipSound();
        setShowConfetti(false);
        if (confettiTimeoutRef.current) clearTimeout(confettiTimeoutRef.current);
      }
    };

    const handleNextRound = ({ roundIndex: nextIdx, matches: m, totalAnswered: t }) => {
      setShowConfetti(false);
      if (confettiTimeoutRef.current) clearTimeout(confettiTimeoutRef.current);
      setRoundIndex(nextIdx);
      setMatches(m);
      setTotalAnswered(t);
      setMyPick(null);
      setPartnerLocked(false);
      setRevealedResult(null);
      setIsAdvancing(false);
      setStage('playing');
    };

    const handleSessionEnded = ({ matches: m, totalAnswered: t, history: h }) => {
      setMatches(m);
      setTotalAnswered(t);
      if (h) setHistory(h);
      setStage('ended');
      setIsAdvancing(false);
      audioSynth.playMatchSound();
      setShowConfetti(true);
      if (confettiTimeoutRef.current) clearTimeout(confettiTimeoutRef.current);
      confettiTimeoutRef.current = setTimeout(() => setShowConfetti(false), 6000);
    };

    socket.on('tot_settings_updated', handleSettingsUpdated);
    socket.on('tot_stage_changed', handleStageChanged);
    socket.on('tot_game_started', handleGameStarted);
    socket.on('tot_locked_update', handleLockedUpdate);
    socket.on('tot_reveal', handleReveal);
    socket.on('tot_next_round', handleNextRound);
    socket.on('tot_session_ended', handleSessionEnded);

    return () => {
      socket.off('tot_settings_updated', handleSettingsUpdated);
      socket.off('tot_stage_changed', handleStageChanged);
      socket.off('tot_game_started', handleGameStarted);
      socket.off('tot_locked_update', handleLockedUpdate);
      socket.off('tot_reveal', handleReveal);
      socket.off('tot_next_round', handleNextRound);
      socket.off('tot_session_ended', handleSessionEnded);
      if (confettiTimeoutRef.current) clearTimeout(confettiTimeoutRef.current);
    };
  }, [socket, roomCode, mySlot]);

  const handleToggleCategory = (catId) => {
    let nextCats;
    if (selectedCategories.includes(catId)) {
      if (selectedCategories.length === 1) return;
      nextCats = selectedCategories.filter((id) => id !== catId);
    } else {
      nextCats = [...selectedCategories, catId];
    }
    setSelectedCategories(nextCats);
    if (socket && roomCode) {
      socket.emit('tot_update_settings', {
        code: roomCode,
        categories: nextCats,
        roundLimit,
      });
    }
  };

  const handleSelectRoundLimit = (val) => {
    setRoundLimit(val);
    if (socket && roomCode) {
      socket.emit('tot_update_settings', {
        code: roomCode,
        categories: selectedCategories,
        roundLimit: val,
      });
    }
  };

  const handleReturnToSetup = () => {
    setStage('setup');
    if (socket && roomCode) {
      socket.emit('tot_return_to_setup', { code: roomCode });
    }
  };

  const handleStartSession = () => {
    if (!socket || !roomCode) return;
    const newSeed = Date.now();
    setSeed(newSeed);
    socket.emit('tot_start', {
      code: roomCode,
      config: {
        categories: selectedCategories,
        roundLimit,
        seed: newSeed,
      },
    });
  };

  const handlePickOption = (optionKey) => {
    if (stage !== 'playing' || myPick !== null || !socket || !roomCode) return;
    setMyPick(optionKey);
    audioSynth.playFlipSound();
    socket.emit('tot_submit_pick', {
      code: roomCode,
      roundIndex,
      pick: optionKey,
    });
  };

  const handleNextQuestion = useCallback(() => {
    if (!socket || !roomCode || isAdvancing) return;
    setIsAdvancing(true);
    socket.emit('tot_next_round', {
      code: roomCode,
      fromRoundIndex: roundIndex,
    });
  }, [socket, roomCode, isAdvancing, roundIndex]);

  useEffect(() => {
    if (stage === 'revealed' && isLastQuestion) {
      const timer = setTimeout(() => {
        handleNextQuestion();
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [stage, isLastQuestion, handleNextQuestion]);

  const handleOpenChat = () => {
    window.dispatchEvent(new CustomEvent('open_game_chat'));
  };

  const matchPercentage =
    totalAnswered > 0 ? Math.round((matches / totalAnswered) * 100) : 0;

  const currentCatInfo = CATEGORIES.find((c) => c.id === currentQuestion?.category) || {
    label: 'Question',
    emoji: '💖',
  };

  const myPickOption =
    revealedResult ? (mySlot === 'p1' ? revealedResult.p1Pick : revealedResult.p2Pick) : myPick;
  const oppPickOption =
    revealedResult ? (mySlot === 'p1' ? revealedResult.p2Pick : revealedResult.p1Pick) : null;

  const isRevealed = stage === 'revealed';
  const hasBothAnswered = isRevealed && revealedResult !== null;
  const isMatched = hasBothAnswered && revealedResult.matched;
  const isMismatch = hasBothAnswered && !revealedResult.matched;

  return (
    <div className="flex min-h-dvh flex-col bg-cyan-200 text-ink font-rubik select-none relative overflow-x-hidden">
      
      {/* Background Grid Pattern Overlay */}
      <div className="absolute inset-0 z-0 opacity-40 pointer-events-none" style={{ backgroundImage: 'var(--grid-pattern)' }}></div>
      
      {/* Confetti */}
      {showConfetti && (
        <div className="fixed inset-0 z-50 pointer-events-none">
          <Confetti width={windowDim.width} height={windowDim.height} recycle={false} numberOfPieces={160} />
        </div>
      )}

      {/* Info Button */}
      <button
        onClick={() => setShowInfoModal(true)}
        className="absolute bottom-4 left-4 w-12 h-12 bg-yellow border-[3px] border-ink rounded-full flex items-center justify-center shadow-[4px_4px_0_var(--ink)] hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[6px_6px_0_var(--ink)] active:translate-y-1 active:translate-x-1 active:shadow-none transition-all z-40 cursor-pointer"
        aria-label="How to play"
      >
        <Info size={24} className="text-ink" strokeWidth={2.5} />
      </button>

      {/* Info Modal */}
      {showInfoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-xl bg-cream border-[4px] border-ink p-6 shadow-[8px_8px_0_var(--ink)] font-rubik relative">
            <button
              onClick={() => setShowInfoModal(false)}
              className="absolute -top-4 -right-4 w-10 h-10 bg-brand-pink border-[3px] border-ink rounded-full flex items-center justify-center text-white font-black hover:bg-coral shadow-[2px_2px_0_var(--ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer z-10"
              aria-label="Close"
            >
              <X size={20} strokeWidth={3} />
            </button>
            <h3 className="font-black uppercase text-2xl text-ink mb-4 tracking-tight">How to Play</h3>
            <div className="space-y-3 text-sm font-bold text-ink/80">
              <p>🔥 <strong className="text-ink">Pick your favorite:</strong> Choose between two fun options secretly.</p>
              <p>💖 <strong className="text-ink">Reveal & Match:</strong> Once you both pick, choices are revealed! Did you match?</p>
              <p>💬 <strong className="text-ink">Debate time:</strong> Use the chat if you picked differently to explain your tastes!</p>
            </div>
            <button
              onClick={() => setShowInfoModal(false)}
              className="mt-6 w-full py-3 bg-yellow border-[3px] border-ink text-ink font-black uppercase tracking-wider rounded-xl shadow-[4px_4px_0_var(--ink)] hover:bg-cream hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[6px_6px_0_var(--ink)] active:translate-y-1 active:translate-x-1 active:shadow-none transition-all cursor-pointer"
            >
              Got it!
            </button>
          </div>
        </div>
      )}

      {/* ========================================= */}
      {/* 1. SETUP STAGE */}
      {/* ========================================= */}
      {stage === 'setup' && (
        <div className="flex-1 flex flex-col items-center justify-center p-4 z-10">
          <div className="w-full max-w-md space-y-6">
            
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-pink border-[3px] border-ink text-white font-black uppercase tracking-wider shadow-[2px_2px_0_var(--ink)]">
                <Sparkles size={16} />
                Couples Game
              </div>
              <h1 className="text-4xl sm:text-5xl font-black text-ink uppercase tracking-tighter drop-shadow-sm mt-4">
                This or That <span className="text-brand-pink">💖</span>
              </h1>
              <p className="text-sm font-bold text-ink/70 max-w-xs mx-auto leading-relaxed">
                Pick secretly, reveal together, and find out how in sync you really are!
              </p>
            </div>

            <div className="bg-cream border-[4px] border-ink p-5 shadow-[8px_8px_0_var(--ink)] rounded-2xl space-y-4">
              <div className="flex items-center justify-between border-b-[3px] border-ink/10 pb-3">
                <span className="text-sm font-black text-ink uppercase tracking-widest">
                  Categories
                </span>
                <span className="text-[10px] text-white font-black uppercase tracking-widest bg-brand-pink border-2 border-ink px-2 py-0.5 rounded shadow-[1px_1px_0_var(--ink)] flex items-center gap-1.5">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  Synced with {opponentName}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CATEGORIES.map((cat) => {
                  const isSelected = selectedCategories.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleToggleCategory(cat.id)}
                      className={\`flex items-center justify-between p-3 rounded-xl border-[3px] border-ink transition-all cursor-pointer \${
                        isSelected
                          ? 'bg-brand-pink text-white shadow-[4px_4px_0_var(--ink)] translate-x-[-2px] translate-y-[-2px]'
                          : 'bg-white text-ink hover:bg-yellow shadow-[2px_2px_0_var(--ink)]'
                      }\`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{cat.emoji}</span>
                        <div className="text-left leading-tight">
                          <div className={\`text-xs font-black uppercase tracking-tight \${isSelected ? 'text-white' : 'text-ink'}\`}>
                            {cat.label}
                          </div>
                        </div>
                      </div>
                      <div className={\`h-6 w-6 rounded flex items-center justify-center border-2 transition-colors \${
                        isSelected ? 'border-white bg-transparent text-white' : 'border-ink bg-transparent'
                      }\`}>
                        {isSelected && <Check size={16} strokeWidth={3} />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-cream border-[4px] border-ink p-5 shadow-[8px_8px_0_var(--ink)] rounded-2xl space-y-4">
              <span className="text-sm font-black text-ink uppercase tracking-widest block border-b-[3px] border-ink/10 pb-3">
                Session Length
              </span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: '10 Qs', val: 10 },
                  { label: '20 Qs', val: 20 },
                  { label: 'Endless', val: 'endless' },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => handleSelectRoundLimit(opt.val)}
                    className={\`py-3 px-1 rounded-xl border-[3px] border-ink text-center transition-all cursor-pointer \${
                      roundLimit === opt.val
                        ? 'bg-yellow text-ink font-black shadow-[4px_4px_0_var(--ink)] translate-x-[-2px] translate-y-[-2px]'
                        : 'bg-white text-ink font-bold hover:bg-cream shadow-[2px_2px_0_var(--ink)]'
                    }\`}
                  >
                    <div className="text-xs uppercase tracking-tight">{opt.label}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              <button
                onClick={handleStartSession}
                disabled={selectedCategories.length === 0}
                className="w-full py-4 rounded-xl bg-brand-pink border-[4px] border-ink text-white font-black text-lg transition-all shadow-[6px_6px_0_var(--ink)] hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[8px_8px_0_var(--ink)] hover:bg-coral active:translate-y-1 active:translate-x-1 active:shadow-none uppercase tracking-widest cursor-pointer disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2"
              >
                <Heart size={20} fill="currentColor" />
                <span>Start Session</span>
              </button>
              <button
                onClick={onExit}
                className="py-2 text-sm font-bold text-ink/60 hover:text-ink transition-colors text-center uppercase tracking-wider cursor-pointer"
              >
                ← Back to Lobby
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================= */}
      {/* 2. IN-GAME STAGES (PLAYING & REVEALED) */}
      {/* ========================================= */}
      {(stage === 'playing' || stage === 'revealed') && (
        <div className="flex-1 flex flex-col max-w-lg mx-auto w-full z-10 relative">
          
          <header className="bg-cream border-b-[4px] border-ink px-4 py-3 sticky top-0 z-20 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-xs font-black text-ink uppercase tracking-widest bg-yellow border-[2px] border-ink px-2 py-1 rounded shadow-[2px_2px_0_var(--ink)]">
                {roundLimit === 'endless' ? \`Q \${roundIndex + 1}\` : \`Q \${roundIndex + 1} / \${roundLimit}\`}
              </span>
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-pink border-[2px] border-ink text-xs text-white font-black shadow-[2px_2px_0_var(--ink)]">
                <Heart size={14} fill="currentColor" />
                <span>{matches}/{totalAnswered} matched</span>
              </div>
            </div>
            <button onClick={onExit} className="text-xs font-black uppercase text-ink/50 hover:text-ink transition-colors cursor-pointer p-2">
              Exit
            </button>
          </header>

          <main className="flex-1 flex flex-col justify-center p-4 sm:p-6 w-full pb-20">
            
            <div className="mb-6 flex flex-col items-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border-[3px] border-ink text-xs font-black text-ink uppercase tracking-widest shadow-[2px_2px_0_var(--ink)] mb-4 rotate-[-2deg]">
                <span>{currentCatInfo.emoji}</span>
                <span>{currentCatInfo.label}</span>
              </div>
              
              <div className="bg-cream border-[4px] border-ink p-5 sm:p-6 shadow-[8px_8px_0_var(--ink)] rounded-2xl w-full text-center relative rotate-[1deg]">
                {/* Speech bubble tail fake */}
                <div className="absolute -bottom-[20px] left-1/2 -translate-x-1/2 w-8 h-8 bg-cream border-r-[4px] border-b-[4px] border-ink rotate-45"></div>
                <h2 className="text-xl sm:text-2xl font-black text-ink tracking-tight leading-snug">
                  {currentQuestion?.question}
                </h2>
              </div>
            </div>

            <div className="flex flex-col gap-4 w-full relative z-10 mt-4">
              
              <button
                type="button"
                disabled={myPick !== null}
                onClick={() => handlePickOption('optionA')}
                className={\`w-full text-left p-5 sm:p-6 rounded-2xl border-[4px] border-ink transition-all cursor-pointer relative overflow-hidden flex flex-col justify-center min-h-[110px] group \${
                  myPick === 'optionA' && !isRevealed
                    ? 'bg-yellow text-ink shadow-[4px_4px_0_var(--ink)] translate-x-[2px] translate-y-[2px]'
                    : isRevealed
                    ? revealedResult?.p1Pick === 'optionA' || revealedResult?.p2Pick === 'optionA'
                      ? isMatched
                        ? 'bg-[#4ade80] text-ink shadow-[4px_4px_0_var(--ink)]'
                        : 'bg-white text-ink shadow-[4px_4px_0_var(--ink)]'
                      : 'bg-white/40 border-ink/40 text-ink/40 shadow-none'
                    : 'bg-white hover:bg-yellow text-ink shadow-[8px_8px_0_var(--ink)] hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[10px_10px_0_var(--ink)] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none'
                }\`}
              >
                <div className="flex items-center justify-between gap-3 w-full relative z-10">
                  <div className="text-lg sm:text-xl font-black uppercase tracking-tight leading-tight">
                    {currentQuestion?.optionA}
                  </div>
                  {myPick === 'optionA' && !isRevealed && (
                    <div className="flex items-center gap-1 text-[10px] font-black uppercase bg-cream border-[2px] border-ink px-2 py-1 rounded shadow-[2px_2px_0_var(--ink)] rotate-[4deg]">
                      <Lock size={12} /> Locked
                    </div>
                  )}
                </div>
                {isRevealed && (
                  <div className="flex flex-wrap items-center gap-2 mt-4">
                    {revealedResult?.p1Pick === 'optionA' && (
                      <span className="text-[10px] uppercase px-2 py-1 rounded bg-brand-pink border-[2px] border-ink text-white font-black shadow-[2px_2px_0_var(--ink)]">
                        {mySlot === 'p1' ? 'You' : opponentName}
                      </span>
                    )}
                    {revealedResult?.p2Pick === 'optionA' && (
                      <span className="text-[10px] uppercase px-2 py-1 rounded bg-brand-blue border-[2px] border-ink text-ink font-black shadow-[2px_2px_0_var(--ink)]">
                        {mySlot === 'p2' ? 'You' : opponentName}
                      </span>
                    )}
                  </div>
                )}
              </button>

              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 bg-white border-[4px] border-ink rounded-full w-12 h-12 flex items-center justify-center font-black text-ink shadow-[4px_4px_0_var(--ink)] -rotate-[10deg]">
                OR
              </div>

              <button
                type="button"
                disabled={myPick !== null}
                onClick={() => handlePickOption('optionB')}
                className={\`w-full text-left p-5 sm:p-6 rounded-2xl border-[4px] border-ink transition-all cursor-pointer relative overflow-hidden flex flex-col justify-center min-h-[110px] group \${
                  myPick === 'optionB' && !isRevealed
                    ? 'bg-coral text-ink shadow-[4px_4px_0_var(--ink)] translate-x-[2px] translate-y-[2px]'
                    : isRevealed
                    ? revealedResult?.p1Pick === 'optionB' || revealedResult?.p2Pick === 'optionB'
                      ? isMatched
                        ? 'bg-[#4ade80] text-ink shadow-[4px_4px_0_var(--ink)]'
                        : 'bg-white text-ink shadow-[4px_4px_0_var(--ink)]'
                      : 'bg-white/40 border-ink/40 text-ink/40 shadow-none'
                    : 'bg-white hover:bg-coral text-ink shadow-[8px_8px_0_var(--ink)] hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[10px_10px_0_var(--ink)] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none'
                }\`}
              >
                <div className="flex items-center justify-between gap-3 w-full relative z-10">
                  <div className="text-lg sm:text-xl font-black uppercase tracking-tight leading-tight">
                    {currentQuestion?.optionB}
                  </div>
                  {myPick === 'optionB' && !isRevealed && (
                    <div className="flex items-center gap-1 text-[10px] font-black uppercase bg-cream border-[2px] border-ink px-2 py-1 rounded shadow-[2px_2px_0_var(--ink)] rotate-[-4deg]">
                      <Lock size={12} /> Locked
                    </div>
                  )}
                </div>
                {isRevealed && (
                  <div className="flex flex-wrap items-center gap-2 mt-4">
                    {revealedResult?.p1Pick === 'optionB' && (
                      <span className="text-[10px] uppercase px-2 py-1 rounded bg-brand-pink border-[2px] border-ink text-white font-black shadow-[2px_2px_0_var(--ink)]">
                        {mySlot === 'p1' ? 'You' : opponentName}
                      </span>
                    )}
                    {revealedResult?.p2Pick === 'optionB' && (
                      <span className="text-[10px] uppercase px-2 py-1 rounded bg-brand-blue border-[2px] border-ink text-ink font-black shadow-[2px_2px_0_var(--ink)]">
                        {mySlot === 'p2' ? 'You' : opponentName}
                      </span>
                    )}
                  </div>
                )}
              </button>
            </div>

            <div className="mt-8 space-y-4">
              
              {!isRevealed && (
                <div className="bg-cream border-[4px] border-ink p-4 rounded-xl shadow-[4px_4px_0_var(--ink)] flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide">
                    <span className="text-ink/60">Your Pick:</span>
                    {myPick ? (
                      <span className="text-brand-pink font-black flex items-center gap-1"><CheckCircle2 size={16} strokeWidth={3} /> Locked in</span>
                    ) : (
                      <span className="text-yellow-600 animate-pulse">Thinking...</span>
                    )}
                  </div>
                  <div className="h-[2px] w-full bg-ink/10"></div>
                  <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide">
                    <span className="text-ink/60">{opponentName}:</span>
                    {partnerLocked ? (
                      <span className="text-brand-blue font-black flex items-center gap-1"><CheckCircle2 size={16} strokeWidth={3} /> Locked in</span>
                    ) : (
                      <span className="text-yellow-600 animate-pulse">Thinking...</span>
                    )}
                  </div>
                </div>
              )}

              {isMatched && (
                <div className="bg-[#4ade80] border-[4px] border-ink p-5 rounded-2xl text-center shadow-[6px_6px_0_var(--ink)] animate-in zoom-in spin-in-2 duration-300">
                  <div className="flex items-center justify-center gap-2 text-xl font-black text-ink uppercase tracking-tight mb-2">
                    <Heart size={24} className="fill-ink text-ink animate-bounce" />
                    <span>You Matched!</span>
                  </div>
                  <p className="text-sm font-bold text-ink/80">
                    You both chose <strong className="text-ink underline decoration-2">{myPickOption === 'optionA' ? currentQuestion?.optionA : currentQuestion?.optionB}</strong>
                  </p>
                </div>
              )}

              {isMismatch && (
                <div className="bg-coral border-[4px] border-ink p-5 rounded-2xl shadow-[6px_6px_0_var(--ink)] animate-in slide-in-from-bottom-2 duration-300">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-black text-ink uppercase tracking-tight flex items-center gap-2 text-lg">
                      <Flame size={20} className="text-ink fill-ink" /> Different Tastes!
                    </span>
                  </div>
                  <p className="text-sm font-bold text-ink/90 leading-relaxed bg-white/40 p-3 rounded-lg border-2 border-ink">
                    You picked <span className="font-black underline decoration-brand-pink decoration-4">{myPickOption === 'optionA' ? currentQuestion?.optionA : currentQuestion?.optionB}</span>, and {opponentName} picked <span className="font-black underline decoration-brand-blue decoration-4">{oppPickOption === 'optionA' ? currentQuestion?.optionA : currentQuestion?.optionB}</span>.
                  </p>
                  
                  <button
                    type="button"
                    onClick={handleOpenChat}
                    className="mt-4 w-full py-3 rounded-xl bg-white border-[3px] border-ink text-ink font-black uppercase text-xs flex items-center justify-center gap-2 shadow-[4px_4px_0_var(--ink)] hover:bg-yellow hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[6px_6px_0_var(--ink)] active:translate-y-1 active:translate-x-1 active:shadow-none transition-all cursor-pointer"
                  >
                    <MessageCircle size={16} strokeWidth={3} /> Talk about it in chat
                  </button>
                </div>
              )}

              {isRevealed && (
                <button
                  type="button"
                  disabled={isAdvancing}
                  onClick={handleNextQuestion}
                  className={\`w-full py-4 rounded-xl border-[4px] border-ink font-black text-lg uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-[6px_6px_0_var(--ink)] cursor-pointer \${
                    isAdvancing
                      ? 'bg-ink text-white shadow-none translate-x-[4px] translate-y-[4px]'
                      : 'bg-brand-pink text-white hover:bg-coral hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[8px_8px_0_var(--ink)] active:translate-y-1 active:translate-x-1 active:shadow-none'
                  }\`}
                >
                  {isAdvancing ? 'Loading...' : isLastQuestion ? <><Sparkles size={20} /> See Results</> : <>Next Question <ArrowRight size={20} strokeWidth={3} /></>}
                </button>
              )}
            </div>

          </main>
        </div>
      )}

      {/* ========================================= */}
      {/* 3. ENDED STAGE (RESULTS) */}
      {/* ========================================= */}
      {stage === 'ended' && (
        <div className="flex-1 flex flex-col items-center justify-center p-4 z-10 relative">
          
          <div className="w-full max-w-sm bg-cream border-[4px] border-ink p-8 rounded-2xl shadow-[12px_12px_0_var(--ink)] text-center space-y-6">
            
            <div className="w-20 h-20 mx-auto bg-brand-pink border-[4px] border-ink rounded-full flex items-center justify-center text-4xl shadow-[6px_6px_0_var(--ink)] -rotate-[10deg]">
              {matchPercentage >= 90 ? '🌟' : matchPercentage >= 70 ? '💖' : matchPercentage >= 50 ? '🔥' : '🥂'}
            </div>

            <div>
              <h2 className="text-3xl font-black text-ink uppercase tracking-tighter mb-2">Session Complete!</h2>
              <p className="text-sm font-bold text-ink/70">
                {matchPercentage >= 90 ? 'True soulmates on the exact same wavelength!' : matchPercentage >= 70 ? 'Deeply aligned with romantic sparks flying!' : matchPercentage >= 50 ? 'Opposites attract — keeping love fun!' : 'Endless playful debates ahead!'}
              </p>
            </div>

            <div className="bg-white border-[4px] border-ink p-5 rounded-xl shadow-[6px_6px_0_var(--ink)] rotate-[2deg]">
              <div className="text-6xl font-black text-brand-pink tracking-tighter drop-shadow-sm mb-1">{matchPercentage}%</div>
              <div className="text-xs font-black text-ink uppercase tracking-widest mb-3">
                {matches} of {totalAnswered} Matched
              </div>
              <div className="w-full bg-cream border-[3px] border-ink h-6 rounded-full overflow-hidden shadow-inner p-0.5">
                <div
                  className="bg-brand-pink h-full rounded-full transition-all duration-1000 border-r-[3px] border-ink"
                  style={{ width: \`\${matchPercentage}%\` }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 pt-4">
              <button
                onClick={handleStartSession}
                className="w-full py-4 rounded-xl bg-yellow border-[4px] border-ink text-ink font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-[4px_4px_0_var(--ink)] hover:bg-cream hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[6px_6px_0_var(--ink)] active:translate-y-1 active:translate-x-1 active:shadow-none cursor-pointer"
              >
                <RotateCcw size={18} strokeWidth={3} /> Play Again
              </button>
              <button
                onClick={handleReturnToSetup}
                className="w-full py-3 rounded-xl bg-white border-[3px] border-ink text-ink font-black text-xs uppercase tracking-widest transition-all shadow-[2px_2px_0_var(--ink)] hover:bg-cream hover:-translate-y-[1px] hover:-translate-x-[1px] hover:shadow-[4px_4px_0_var(--ink)] active:translate-y-[1px] active:translate-x-[1px] active:shadow-none cursor-pointer"
              >
                Change Settings
              </button>
              <button
                onClick={onExit}
                className="py-2 mt-2 text-xs font-bold text-ink/60 hover:text-ink transition-colors uppercase tracking-widest cursor-pointer"
              >
                ← Back to Lobby
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
`;

fs.writeFileSync(file, content);
console.log("Successfully rewrote ThisOrThat.jsx to Neo-Brutalist design");
