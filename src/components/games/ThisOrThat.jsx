import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Confetti from 'react-confetti';
import {
  Heart,
  MessageCircle,
  ArrowRight,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  Lock,
  Flame,
  Check,
} from 'lucide-react';
import { audioSynth } from '../../utils/audio';
import { CATEGORIES, QUESTIONS } from '../../data/thisOrThatQuestions';
import './ThisOrThat.css';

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
  // ─── Setup State (Categories & Round Count) ──────────────────────────────
  // ─── Setup State (Categories & Round Count) ──────────────────────────────
  const [selectedCategories, setSelectedCategories] = useState(() => {
    return initialGameState?.config?.categories || ['fun', 'deep', 'spicy', 'random'];
  });
  const [roundLimit, setRoundLimit] = useState(() => {
    return initialGameState?.config?.roundLimit ?? 10;
  });

  // ─── Game Session State ──────────────────────────────────────────────────
  const [stage, setStage] = useState(() => {
    if (initialGameState?.status) return initialGameState.status;
    return 'setup'; // 'setup' | 'playing' | 'revealed' | 'ended'
  });

  const [seed, setSeed] = useState(() => initialGameState?.config?.seed || Date.now());
  const [roundIndex, setRoundIndex] = useState(() => initialGameState?.roundIndex || 0);

  // Locked flags for current round
  const [partnerLocked, setPartnerLocked] = useState(
    () => (mySlot === 'p1' ? initialGameState?.locked?.p2 : initialGameState?.locked?.p1) || false
  );
  const [myPick, setMyPick] = useState(null);

  // Reveal data for current round
  const [revealedResult, setRevealedResult] = useState(null); // { p1Pick, p2Pick, matched }

  // Running match stats
  const [matches, setMatches] = useState(() => initialGameState?.matches || 0);
  const [totalAnswered, setTotalAnswered] = useState(() => initialGameState?.totalAnswered || 0);
  const [_history, setHistory] = useState(() => initialGameState?.history || []);

  // Guard against multiple clicks advancing a round
  const [isAdvancing, setIsAdvancing] = useState(false);

  // Window dimensions for Confetti
  const [windowDim, setWindowDim] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 0,
    height: typeof window !== 'undefined' ? window.innerHeight : 0,
  });

  // Confetti trigger
  const [showConfetti, setShowConfetti] = useState(false);
  const confettiTimeoutRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () =>
      setWindowDim({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Shuffled questions list based on active categories and seed
  const sessionQuestions = useMemo(() => {
    return getSeededQuestions(selectedCategories, seed);
  }, [selectedCategories, seed]);

  const currentQuestion = sessionQuestions[roundIndex % sessionQuestions.length];
  const isLastQuestion = typeof roundLimit === 'number' && roundIndex + 1 >= roundLimit;

  // ─── Socket Synchronization ──────────────────────────────────────────────
  useEffect(() => {
    if (!socket || !roomCode) return;

    // Check if there is an active session or setup config already on mount or reconnect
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

    // Real-time setup settings sync (categories & round limit)
    const handleSettingsUpdated = ({ categories: newCats, roundLimit: newLimit }) => {
      if (Array.isArray(newCats) && newCats.length > 0) {
        setSelectedCategories(newCats);
      }
      if (newLimit !== undefined) {
        setRoundLimit(newLimit);
      }
    };

    // Shared stage change (e.g. returning to setup together)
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

    // Game started listener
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

    // Partner locked in listener (WITHOUT revealing their choice)
    const handleLockedUpdate = ({ slot }) => {
      const oppSlot = mySlot === 'p1' ? 'p2' : 'p1';
      if (slot === oppSlot) {
        setPartnerLocked(true);
        audioSynth.playPlaceSound();
      }
    };

    // Simultaneous reveal listener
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

    // Next round listener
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

    // Session ended listener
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

  // ─── Actions ─────────────────────────────────────────────────────────────

  const handleToggleCategory = (catId) => {
    let nextCats;
    if (selectedCategories.includes(catId)) {
      if (selectedCategories.length === 1) return; // Keep at least one selected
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

  // On the final question, automatically transition to results screen after
  // giving players 4 seconds to view the outcome and celebrate
  useEffect(() => {
    if (stage === 'revealed' && isLastQuestion) {
      const timer = setTimeout(() => {
        handleNextQuestion();
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [stage, isLastQuestion, handleNextQuestion]);

  const handleOpenChat = () => {
    // Trigger GameChat panel to open immediately
    window.dispatchEvent(new CustomEvent('open_game_chat'));
  };

  // Helper labels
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

  // ─── Render: Setup Stage ─────────────────────────────────────────────────
  if (stage === 'setup') {
    return (
      <div className="flex min-h-dvh flex-col bg-dark-base text-white font-mono select-none px-4 py-6">
        <div className="w-full max-w-md mx-auto my-auto flex flex-col gap-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-pink/15 text-brand-pink border border-brand-pink/30 text-xs font-semibold tracking-wider uppercase">
              <Sparkles size={14} />
              Couples Game
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              This or That <span className="text-brand-pink">💖</span>
            </h1>
            <p className="text-xs sm:text-sm text-white/60 max-w-xs mx-auto leading-relaxed">
              Pick secretly, reveal together, and find out how in sync you two really are!
            </p>
          </div>

          {/* Category Selection */}
          <div className="rounded-xl border border-white/10 bg-dark-panel p-4 space-y-3 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-white/70 font-semibold">
                Categories to Include
              </span>
              <span className="text-[11px] text-brand-pink font-medium flex items-center gap-1.5">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-brand-pink animate-pulse" />
                <span>Synced with {opponentName}</span>
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {CATEGORIES.map((cat) => {
                const isSelected = selectedCategories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleToggleCategory(cat.id)}
                    className={`flex items-center justify-between p-3 rounded-lg border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-brand-pink bg-brand-pink/10 text-white shadow-sm'
                        : 'border-white/10 bg-dark-base/60 text-white/50 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{cat.emoji}</span>
                      <div>
                        <div className="text-xs font-semibold text-white">
                          {cat.label}
                        </div>
                        <div className="text-[10px] text-white/50 mt-0.5">
                          {cat.description}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`h-5 w-5 rounded flex items-center justify-center border transition-colors ${
                        isSelected
                          ? 'border-brand-pink bg-brand-pink text-white'
                          : 'border-white/20 bg-transparent'
                      }`}
                    >
                      {isSelected && <Check size={12} strokeWidth={3} />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Round Length Selection */}
          <div className="rounded-xl border border-white/10 bg-dark-panel p-4 space-y-3 shadow-lg">
            <span className="text-xs uppercase tracking-wider text-white/70 font-semibold">
              Session Length
            </span>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: '10 Qs', val: 10, sub: 'Quick' },
                { label: '20 Qs', val: 20, sub: 'Standard' },
                { label: 'Endless', val: 'endless', sub: 'No limit' },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => handleSelectRoundLimit(opt.val)}
                  className={`py-2.5 px-2 rounded-lg border text-center transition-all cursor-pointer ${
                    roundLimit === opt.val
                      ? 'border-brand-pink bg-brand-pink/15 text-white font-semibold'
                      : 'border-white/10 bg-dark-base/60 text-white/50 hover:border-white/20'
                  }`}
                >
                  <div className="text-xs text-white font-medium">{opt.label}</div>
                  <div className="text-[10px] text-white/40 mt-0.5">{opt.sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Start button & Exit */}
          <div className="flex flex-col gap-2.5 pt-2">
            <button
              onClick={handleStartSession}
              disabled={selectedCategories.length === 0}
              className="w-full py-3.5 px-4 rounded-xl bg-brand-pink hover:bg-brand-pink/90 text-white font-semibold text-sm transition-all shadow-lg hover:shadow-brand-pink/20 uppercase tracking-wider cursor-pointer active:scale-98 disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2"
            >
              <Heart size={16} fill="currentColor" />
              <span>Start Session Together</span>
            </button>
            <button
              onClick={onExit}
              className="py-2.5 text-xs text-white/50 hover:text-white transition-colors text-center"
            >
              ← Back to Lobby
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── Render: Session Ended Summary Stage ─────────────────────────────────
  if (stage === 'ended') {
    let verdict = 'In sync & sparking chemistry! 💕';
    let verdictEmoji = '✨';
    if (matchPercentage >= 90) {
      verdict = 'True soulmates on the exact same wavelength!';
      verdictEmoji = '🌟';
    } else if (matchPercentage >= 70) {
      verdict = 'Deeply aligned with romantic sparks flying!';
      verdictEmoji = '💖';
    } else if (matchPercentage >= 50) {
      verdict = 'Opposites attract — keeping love fun and adventurous!';
      verdictEmoji = '🔥';
    } else {
      verdict = 'Endless playful debates and exciting differences ahead!';
      verdictEmoji = '🥂';
    }

    return (
      <div className="flex min-h-dvh flex-col bg-dark-base text-white font-mono select-none px-4 py-6 justify-center items-center">
        {showConfetti && (
          <Confetti
            width={windowDim.width}
            height={windowDim.height}
            recycle={false}
            numberOfPieces={160}
          />
        )}
        <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-dark-panel p-6 text-center space-y-6 shadow-2xl tot-reveal-pop">
          <div className="flex h-16 w-16 mx-auto items-center justify-center rounded-full bg-brand-pink/15 text-3xl">
            {verdictEmoji}
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xl font-bold text-white">Session Complete!</h2>
            <p className="text-xs text-white/60">{verdict}</p>
          </div>

          {/* Score display */}
          <div className="rounded-xl border border-white/10 bg-dark-base p-4 space-y-2">
            <div className="text-4xl font-bold text-brand-pink tracking-tight">
              {matchPercentage}%
            </div>
            <div className="text-xs text-white/70 font-semibold tracking-wide">
              {matches} of {totalAnswered} Questions Matched 💕
            </div>
            <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden mt-2">
              <div
                className="bg-brand-pink h-full rounded-full transition-all duration-700"
                style={{ width: `${matchPercentage}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-2">
            <button
              onClick={handleStartSession}
              className="w-full py-3 px-4 rounded-xl bg-brand-pink hover:bg-brand-pink/90 text-white font-semibold text-xs transition-all uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-md"
            >
              <RotateCcw size={14} />
              <span>Play Another Round</span>
            </button>
            <button
              onClick={handleReturnToSetup}
              className="w-full py-3 px-4 rounded-xl border border-white/15 bg-dark-base hover:bg-white/5 text-white/80 font-semibold text-xs transition-colors uppercase tracking-wider cursor-pointer"
            >
              Change Categories & Length
            </button>
            <button
              onClick={onExit}
              className="py-2 text-xs text-white/50 hover:text-white transition-colors"
            >
              ← Back to Lobby
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── Render: In-Game (Playing & Revealed) ─────────────────────────────────
  const isRevealed = stage === 'revealed';
  const hasBothAnswered = isRevealed && revealedResult !== null;
  const isMatched = hasBothAnswered && revealedResult.matched;
  const isMismatch = hasBothAnswered && !revealedResult.matched;

  return (
    <div className="flex min-h-dvh flex-col bg-dark-base text-white font-mono select-none">
      {/* In-game confetti only triggers during a MATCHED reveal celebration */}
      {showConfetti && isMatched && (
        <Confetti
          width={windowDim.width}
          height={windowDim.height}
          recycle={false}
          numberOfPieces={55}
        />
      )}

      {/* Top Bar Header */}
      <header className="border-b border-white/10 bg-dark-panel px-4 py-3 sticky top-0 z-20">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wider text-white/50 font-semibold">
              {roundLimit === 'endless'
                ? `Q ${roundIndex + 1}`
                : `Q ${roundIndex + 1} / ${roundLimit}`}
            </span>
            <span className="text-white/30">·</span>
            {/* Running Match Pill */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-pink/15 border border-brand-pink/30 text-xs text-brand-pink font-semibold">
              <Heart size={12} fill="currentColor" />
              <span>
                {matches}/{totalAnswered} matched
              </span>
            </div>
          </div>

          <button
            onClick={onExit}
            className="text-xs text-white/50 hover:text-white transition-colors px-2 py-1"
          >
            Exit
          </button>
        </div>
      </header>

      {/* Main Playing Area */}
      <main className="flex-1 flex flex-col justify-between max-w-md w-full mx-auto p-4 sm:p-5">
        {/* Category & Question Card */}
        <div className="pt-2 text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-white/70">
            <span>{currentCatInfo.emoji}</span>
            <span>{currentCatInfo.label}</span>
          </div>

          <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight leading-snug px-2 min-h-[56px] flex items-center justify-center">
            {currentQuestion?.question}
          </h2>
        </div>

        {/* Option Cards Area */}
        <div className="my-auto py-4 space-y-3.5 w-full">
          {/* Option A Card */}
          <button
            type="button"
            disabled={myPick !== null}
            onClick={() => handlePickOption('optionA')}
            className={`w-full text-left p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between min-h-[100px] sm:min-h-[110px] ${
              myPick === 'optionA' && !isRevealed
                ? 'border-brand-pink bg-brand-pink/15 text-white tot-card-locked shadow-lg'
                : isRevealed
                ? revealedResult?.p1Pick === 'optionA' || revealedResult?.p2Pick === 'optionA'
                  ? isMatched
                    ? 'border-blue-500/80 bg-blue-950/30 text-white shadow-md'
                    : 'border-white/30 bg-dark-panel text-white'
                  : 'border-white/10 bg-dark-base/60 opacity-40 text-white/60'
                : 'border-white/15 bg-dark-panel hover:border-brand-pink/60 hover:bg-dark-panel/90 text-white active:scale-98 shadow-md'
            }`}
          >
            <div className="flex items-start justify-between gap-2 w-full">
              <div className="text-sm sm:text-base font-semibold text-white leading-snug break-words pr-2">
                {currentQuestion?.optionA}
              </div>

              {/* Secret locked indicator for Option A */}
              {myPick === 'optionA' && !isRevealed && (
                <div className="flex items-center gap-1 text-[11px] font-mono text-brand-pink font-semibold shrink-0 bg-brand-pink/20 px-2 py-0.5 rounded-full">
                  <Lock size={12} />
                  <span>Locked in</span>
                </div>
              )}
            </div>

            {/* Revealed Tags for Option A */}
            {isRevealed && (
              <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-2 border-t border-white/10">
                {revealedResult?.p1Pick === 'optionA' && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-brand-pink text-white font-semibold">
                    {mySlot === 'p1' ? 'You' : opponentName}
                  </span>
                )}
                {revealedResult?.p2Pick === 'optionA' && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-brand-blue text-dark-base font-semibold">
                    {mySlot === 'p2' ? 'You' : opponentName}
                  </span>
                )}
              </div>
            )}
          </button>

          {/* VS Divider */}
          <div className="flex items-center justify-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-xs uppercase tracking-widest text-white/30 font-bold">
              or
            </span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          {/* Option B Card */}
          <button
            type="button"
            disabled={myPick !== null}
            onClick={() => handlePickOption('optionB')}
            className={`w-full text-left p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between min-h-[100px] sm:min-h-[110px] ${
              myPick === 'optionB' && !isRevealed
                ? 'border-brand-pink bg-brand-pink/15 text-white tot-card-locked shadow-lg'
                : isRevealed
                ? revealedResult?.p1Pick === 'optionB' || revealedResult?.p2Pick === 'optionB'
                  ? isMatched
                    ? 'border-blue-500/80 bg-blue-950/30 text-white shadow-md'
                    : 'border-white/30 bg-dark-panel text-white'
                  : 'border-white/10 bg-dark-base/60 opacity-40 text-white/60'
                : 'border-white/15 bg-dark-panel hover:border-brand-pink/60 hover:bg-dark-panel/90 text-white active:scale-98 shadow-md'
            }`}
          >
            <div className="flex items-start justify-between gap-2 w-full">
              <div className="text-sm sm:text-base font-semibold text-white leading-snug break-words pr-2">
                {currentQuestion?.optionB}
              </div>

              {/* Secret locked indicator for Option B */}
              {myPick === 'optionB' && !isRevealed && (
                <div className="flex items-center gap-1 text-[11px] font-mono text-brand-pink font-semibold shrink-0 bg-brand-pink/20 px-2 py-0.5 rounded-full">
                  <Lock size={12} />
                  <span>Locked in</span>
                </div>
              )}
            </div>

            {/* Revealed Tags for Option B */}
            {isRevealed && (
              <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-2 border-t border-white/10">
                {revealedResult?.p1Pick === 'optionB' && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-brand-pink text-white font-semibold">
                    {mySlot === 'p1' ? 'You' : opponentName}
                  </span>
                )}
                {revealedResult?.p2Pick === 'optionB' && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-brand-blue text-dark-base font-semibold">
                    {mySlot === 'p2' ? 'You' : opponentName}
                  </span>
                )}
              </div>
            )}
          </button>
        </div>

        {/* Footer Area: Lock Status, Reveal Banner & Action Buttons */}
        <div className="space-y-3 pb-2">
          {/* Secret Waiting Status (Before both answer) */}
          {!isRevealed && (
            <div className="rounded-xl border border-white/10 bg-dark-panel/90 p-3 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="text-white/60">Your pick:</span>
                {myPick ? (
                  <span className="text-brand-pink font-semibold flex items-center gap-1">
                    <CheckCircle2 size={13} /> Locked in
                  </span>
                ) : (
                  <span className="text-yellow-400/90 animate-pulse">Choose an option</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-white/60">{opponentName}:</span>
                {partnerLocked ? (
                  <span className="text-blue-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 size={13} /> Locked in
                  </span>
                ) : (
                  <span className="text-white/40 italic">Thinking...</span>
                )}
              </div>
            </div>
          )}

          {/* Reveal Outcome: Matched 💕 */}
          {isMatched && (
            <div className="rounded-xl border border-blue-500/40 bg-blue-950/40 p-4 text-center space-y-1 tot-reveal-pop shadow-xl">
              <div className="flex items-center justify-center gap-2 text-base sm:text-lg font-bold text-blue-300">
                <Heart size={20} className="fill-blue-400 text-blue-400 animate-bounce" />
                <span>You Matched! 💕</span>
              </div>
              <p className="text-xs text-blue-200/80">
                You both chose{' '}
                <span className="font-semibold text-white">
                  &ldquo;{myPickOption === 'optionA' ? currentQuestion?.optionA : currentQuestion?.optionB}&rdquo;
                </span>
              </p>
            </div>
          )}

          {/* Reveal Outcome: Disagreement / Mismatch */}
          {isMismatch && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-3.5 space-y-2.5 tot-card-reveal shadow-xl">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-amber-300 flex items-center gap-1.5">
                  <Flame size={14} className="text-amber-400" />
                  Different Tastes!
                </span>
                <span className="text-[11px] text-white/50">Debate time</span>
              </div>

              <p className="text-xs text-white/80 leading-relaxed">
                You picked{' '}
                <span className="font-semibold text-brand-pink">
                  {myPickOption === 'optionA' ? currentQuestion?.optionA : currentQuestion?.optionB}
                </span>
                , and {opponentName} picked{' '}
                <span className="font-semibold text-brand-blue">
                  {oppPickOption === 'optionA' ? currentQuestion?.optionA : currentQuestion?.optionB}
                </span>
                .
              </p>

              {/* Follow-up Prompt with GameChat Opener */}
              <button
                type="button"
                onClick={handleOpenChat}
                className="w-full py-2 px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <MessageCircle size={14} />
                <span>Talk about it in chat 💬</span>
              </button>
            </div>
          )}

          {/* Next Question / See Results Button */}
          {isRevealed && (
            <button
              type="button"
              disabled={isAdvancing}
              onClick={handleNextQuestion}
              className={`w-full py-3.5 px-4 rounded-xl text-white font-semibold text-sm transition-all shadow-lg uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer active:scale-98 ${
                isAdvancing
                  ? 'opacity-70 cursor-not-allowed bg-brand-pink/80'
                  : 'bg-brand-pink hover:bg-brand-pink/90 hover:shadow-brand-pink/20'
              }`}
            >
              {isAdvancing ? (
                <span>Loading...</span>
              ) : isLastQuestion ? (
                <>
                  <span>See Results</span>
                  <Sparkles size={16} />
                </>
              ) : (
                <>
                  <span>Next Question</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
