import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Confetti from 'react-confetti';
import {
  RotateCcw,
  Check,
  CheckCircle2,
  Lock,
  ArrowRight,
  Target,
  UserCheck,
} from 'lucide-react';
import { audioSynth } from '../../utils/audio';
import { CATEGORIES, QUESTIONS } from '../../data/whoKnowsBetterQuestions';
import './WhoKnowsBetter.css';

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

export default function WhoKnowsBetter({
  roomCode,
  mySlot,
  myName,
  opponentName,
  socket,
  onExit,
  initialGameState,
}) {
  // ─── Setup State (Categories & Round Count) ──────────────────────────────
  const [selectedCategories, setSelectedCategories] = useState(() => {
    return initialGameState?.config?.categories || [
      'habits',
      'memories',
      'favorites',
      'dreams',
      'silly',
      'deep',
    ];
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

  // Active pick by self in current round (null or option index number)
  const [myPick, setMyPick] = useState(null);

  // Partner locked flag for current round
  const [partnerLocked, setPartnerLocked] = useState(false);

  // Reveal data for current round
  const [revealedResult, setRevealedResult] = useState(null);

  // Running scores
  const [scores, setScores] = useState(() => {
    return (
      initialGameState?.scores || {
        p1GuessesCorrect: 0,
        p2GuessesCorrect: 0,
        totalAnswered: 0,
      }
    );
  });
  const [history, setHistory] = useState(() => initialGameState?.history || []);

  // Guard against rapid duplicate clicks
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

  // ─── Current Roles ────────────────────────────────────────────────────────
  // Even roundIndex: p1 is answerer, p2 is guesser
  // Odd roundIndex: p2 is answerer, p1 is guesser
  const answererSlot = roundIndex % 2 === 0 ? 'p1' : 'p2';
  const guesserSlot = answererSlot === 'p1' ? 'p2' : 'p1';
  const isMyTurnToAnswer = mySlot === answererSlot;
  const isMyTurnToGuess = mySlot === guesserSlot;
  const answererName = isMyTurnToAnswer ? myName : opponentName;
  const guesserName = isMyTurnToGuess ? myName : opponentName;

  // ─── Socket Synchronization ──────────────────────────────────────────────
  useEffect(() => {
    if (!socket || !roomCode) return;

    // Fetch existing state on mount or reconnection
    socket.emit('wkw_get_state', { code: roomCode }, (res) => {
      if (res?.ok && res.state) {
        const s = res.state;
        if (s.config) {
          if (s.config.categories) setSelectedCategories(s.config.categories);
          if (s.config.roundLimit !== undefined) setRoundLimit(s.config.roundLimit);
          if (s.config.seed) setSeed(s.config.seed);
        }
        setRoundIndex(s.roundIndex || 0);
        if (s.scores) setScores(s.scores);
        if (s.history) setHistory(s.history);
        setStage(s.status || 'setup');

        if (s.myPick !== undefined && s.myPick !== null) setMyPick(s.myPick);

        // Check if partner is locked
        const oppRole = s.myRole === 'answerer' ? 'guesser' : 'answerer';
        setPartnerLocked(Boolean(s.locked?.[oppRole]));

        if (s.status === 'revealed' && s.revealedPicks) {
          const ans = s.revealedPicks.answer;
          const gss = s.revealedPicks.guess;
          setRevealedResult({
            answer: ans,
            guess: gss,
            correct: ans !== null && gss !== null && ans === gss,
            scores: s.scores,
            answererSlot: (s.roundIndex || 0) % 2 === 0 ? 'p1' : 'p2',
            guesserSlot: (s.roundIndex || 0) % 2 === 0 ? 'p2' : 'p1',
          });
        }
      }
    });

    // Real-time setup settings sync
    const handleSettingsUpdated = ({ categories: newCats, roundLimit: newLimit }) => {
      if (Array.isArray(newCats) && newCats.length > 0) {
        setSelectedCategories(newCats);
      }
      if (newLimit !== undefined) {
        setRoundLimit(newLimit);
      }
    };

    // Shared stage change (e.g. return to setup)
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
      setScores({ p1GuessesCorrect: 0, p2GuessesCorrect: 0, totalAnswered: 0 });
      setHistory([]);
      setIsAdvancing(false);
      setStage('playing');
    };

    // Partner locked in listener (WITHOUT revealing choice)
    const handleLockedUpdate = ({ slot }) => {
      const oppSlot = mySlot === 'p1' ? 'p2' : 'p1';
      if (slot === oppSlot) {
        setPartnerLocked(true);
        audioSynth.playPlaceSound();
      }
    };

    // Simultaneous reveal listener
    const handleReveal = (result) => {
      setRevealedResult(result);
      if (result.scores) setScores(result.scores);
      setStage('revealed');
      setIsAdvancing(false);

      if (result.correct) {
        audioSynth.playMatchSound();
        setShowConfetti(true);
        if (confettiTimeoutRef.current) clearTimeout(confettiTimeoutRef.current);
        confettiTimeoutRef.current = setTimeout(() => setShowConfetti(false), 3200);
      } else {
        audioSynth.playFlipSound();
        setShowConfetti(false);
        if (confettiTimeoutRef.current) clearTimeout(confettiTimeoutRef.current);
      }
    };

    // Next round listener
    const handleNextRound = ({ roundIndex: nextIdx, scores: sc }) => {
      setShowConfetti(false);
      if (confettiTimeoutRef.current) clearTimeout(confettiTimeoutRef.current);
      setRoundIndex(nextIdx);
      if (sc) setScores(sc);
      setMyPick(null);
      setPartnerLocked(false);
      setRevealedResult(null);
      setIsAdvancing(false);
      setStage('playing');
    };

    // Session ended listener
    const handleSessionEnded = ({ scores: sc, history: h }) => {
      if (sc) setScores(sc);
      if (h) setHistory(h);
      setStage('ended');
      setIsAdvancing(false);
      audioSynth.playMatchSound();
      setShowConfetti(true);
      if (confettiTimeoutRef.current) clearTimeout(confettiTimeoutRef.current);
      confettiTimeoutRef.current = setTimeout(() => setShowConfetti(false), 6000);
    };

    socket.on('wkw_settings_updated', handleSettingsUpdated);
    socket.on('wkw_stage_changed', handleStageChanged);
    socket.on('wkw_game_started', handleGameStarted);
    socket.on('wkw_locked_update', handleLockedUpdate);
    socket.on('wkw_reveal', handleReveal);
    socket.on('wkw_next_round', handleNextRound);
    socket.on('wkw_session_ended', handleSessionEnded);

    return () => {
      socket.off('wkw_settings_updated', handleSettingsUpdated);
      socket.off('wkw_stage_changed', handleStageChanged);
      socket.off('wkw_game_started', handleGameStarted);
      socket.off('wkw_locked_update', handleLockedUpdate);
      socket.off('wkw_reveal', handleReveal);
      socket.off('wkw_next_round', handleNextRound);
      socket.off('wkw_session_ended', handleSessionEnded);
      if (confettiTimeoutRef.current) clearTimeout(confettiTimeoutRef.current);
    };
  }, [socket, roomCode, mySlot]);

  // ─── Setup Handlers ───────────────────────────────────────────────────────
  const handleToggleCategory = (catId) => {
    let next;
    if (selectedCategories.includes(catId)) {
      if (selectedCategories.length === 1) return; // Must keep at least one
      next = selectedCategories.filter((c) => c !== catId);
    } else {
      next = [...selectedCategories, catId];
    }
    setSelectedCategories(next);
    if (socket && roomCode) {
      socket.emit('wkw_update_settings', {
        code: roomCode,
        categories: next,
        roundLimit,
      });
    }
  };

  const handleChangeRoundLimit = (limit) => {
    setRoundLimit(limit);
    if (socket && roomCode) {
      socket.emit('wkw_update_settings', {
        code: roomCode,
        categories: selectedCategories,
        roundLimit: limit,
      });
    }
  };

  const handleStartSession = () => {
    if (!socket || !roomCode) return;
    const newSeed = Date.now();
    setSeed(newSeed);
    socket.emit('wkw_start', {
      code: roomCode,
      config: {
        categories: selectedCategories,
        roundLimit,
        seed: newSeed,
      },
    });
  };

  const handleReturnToSetup = () => {
    if (socket && roomCode) {
      socket.emit('wkw_return_to_setup', { code: roomCode });
    }
  };

  // ─── Gameplay Handlers ────────────────────────────────────────────────────
  const handlePickOption = (optionIndex) => {
    if (stage !== 'playing' || myPick !== null || !socket || !roomCode) return;
    setMyPick(optionIndex);
    audioSynth.playFlipSound();

    socket.emit('wkw_submit_choice', {
      code: roomCode,
      roundIndex,
      role: isMyTurnToAnswer ? 'answerer' : 'guesser',
      optionIndex,
    });
  };

  const handleNextQuestion = useCallback(() => {
    if (!socket || !roomCode || isAdvancing) return;
    setIsAdvancing(true);
    socket.emit('wkw_next_round', {
      code: roomCode,
      fromRoundIndex: roundIndex,
    });
  }, [socket, roomCode, isAdvancing, roundIndex]);

  const handleFinishEarly = () => {
    if (!socket || !roomCode) return;
    socket.emit('wkw_finish_session', { code: roomCode });
  };

  // Auto-advance on the final question of a fixed-length session
  useEffect(() => {
    if (stage === 'revealed' && isLastQuestion) {
      const timer = setTimeout(() => {
        handleNextQuestion();
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [stage, isLastQuestion, handleNextQuestion]);

  // Category info for question
  const currentCatInfo = CATEGORIES.find((c) => c.id === currentQuestion?.category) || {
    label: 'Trivia',
    emoji: '🎯',
  };

  // ─── Render: Setup Stage ──────────────────────────────────────────────────
  if (stage === 'setup') {
    return (
      <div className="flex min-h-dvh flex-col bg-dark-base text-white font-mono select-none px-4 py-6">
        <div className="w-full max-w-md mx-auto my-auto flex flex-col gap-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-pink/15 text-brand-pink border border-brand-pink/30 text-xs font-semibold tracking-wider uppercase">
              <Target size={14} />
              Couples Prediction Game
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Who Knows Who Better? <span className="text-brand-pink">🎯</span>
            </h1>
            <p className="text-xs sm:text-sm text-white/60 max-w-xs mx-auto leading-relaxed">
              Secretly answer about yourself while your partner predicts your choice. Reveal
              together to see how well you truly know each other!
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
                        <div className="text-xs font-semibold text-white">{cat.label}</div>
                        <div className="text-[10px] text-white/50 mt-0.5">{cat.description}</div>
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
                  key={String(opt.val)}
                  type="button"
                  onClick={() => handleChangeRoundLimit(opt.val)}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-lg border text-center transition-all cursor-pointer ${
                    roundLimit === opt.val
                      ? 'border-brand-pink bg-brand-pink/15 text-white shadow-sm'
                      : 'border-white/10 bg-dark-base/60 text-white/50 hover:border-white/20'
                  }`}
                >
                  <span className="text-xs font-bold text-white">{opt.label}</span>
                  <span className="text-[10px] text-white/40 mt-0.5">{opt.sub}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2.5">
            <button
              onClick={handleStartSession}
              className="w-full py-3.5 px-4 rounded-xl bg-brand-pink hover:bg-brand-pink/90 text-white font-semibold text-sm transition-all uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-98"
            >
              <span>Start Game</span>
              <ArrowRight size={16} />
            </button>
            <button
              onClick={onExit}
              className="w-full py-2.5 px-4 text-xs text-white/50 hover:text-white transition-colors text-center"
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
    const totalAnswered = scores.totalAnswered || history.length || 0;
    const totalCorrect = (scores.p1GuessesCorrect || 0) + (scores.p2GuessesCorrect || 0);
    const combinedPercentage =
      totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

    let verdict = 'You two are deeply in sync!';
    let verdictEmoji = '✨';
    if (combinedPercentage >= 85) {
      verdict = 'Telepathic Connection! You practically share one brain!';
      verdictEmoji = '🌟';
    } else if (combinedPercentage >= 65) {
      verdict = 'Deeply in Tune! You understand each other’s inner world!';
      verdictEmoji = '💖';
    } else if (combinedPercentage >= 45) {
      verdict = 'Exciting Discoveries! Still learning new surprises about each other!';
      verdictEmoji = '🔥';
    } else {
      verdict = 'Keeping the Mystery Alive! Endless things to talk and laugh about!';
      verdictEmoji = '🥂';
    }

    // Individual breakdown
    const myGuessesCount = history.filter((h) => h.guesserSlot === mySlot).length;
    const myCorrect =
      mySlot === 'p1' ? scores.p1GuessesCorrect || 0 : scores.p2GuessesCorrect || 0;
    const myAccuracy = myGuessesCount > 0 ? Math.round((myCorrect / myGuessesCount) * 100) : 0;

    const oppSlot = mySlot === 'p1' ? 'p2' : 'p1';
    const oppGuessesCount = history.filter((h) => h.guesserSlot === oppSlot).length;
    const oppCorrect =
      oppSlot === 'p1' ? scores.p1GuessesCorrect || 0 : scores.p2GuessesCorrect || 0;
    const oppAccuracy =
      oppGuessesCount > 0 ? Math.round((oppCorrect / oppGuessesCount) * 100) : 0;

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
        <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-dark-panel p-6 text-center space-y-6 shadow-2xl wkw-reveal-pop">
          <div className="flex h-16 w-16 mx-auto items-center justify-center rounded-full bg-brand-pink/15 text-3xl">
            {verdictEmoji}
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xl font-bold text-white">Session Complete!</h2>
            <p className="text-xs text-white/70 leading-relaxed px-2">{verdict}</p>
          </div>

          {/* Overall Score display */}
          <div className="rounded-xl border border-white/10 bg-dark-base p-4 space-y-2">
            <div className="text-4xl font-bold text-brand-pink tracking-tight">
              {combinedPercentage}%
            </div>
            <div className="text-xs text-white/70 font-semibold tracking-wide">
              {totalCorrect} of {totalAnswered} Predictions Correct 🎯
            </div>
            <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden mt-2">
              <div
                className="bg-brand-pink h-full rounded-full transition-all duration-700"
                style={{ width: `${combinedPercentage}%` }}
              />
            </div>
          </div>

          {/* Individual accuracy breakdown cards */}
          <div className="grid grid-cols-2 gap-2 text-left">
            <div className="rounded-xl border border-white/10 bg-dark-base p-3 space-y-1">
              <div className="text-[11px] text-white/50 truncate font-semibold">You Guessed</div>
              <div className="text-lg font-bold text-brand-blue">
                {myCorrect}/{myGuessesCount}
              </div>
              <div className="text-[10px] text-white/40">{myAccuracy}% accuracy</div>
            </div>

            <div className="rounded-xl border border-white/10 bg-dark-base p-3 space-y-1">
              <div className="text-[11px] text-white/50 truncate font-semibold">
                {opponentName} Guessed
              </div>
              <div className="text-lg font-bold text-brand-pink">
                {oppCorrect}/{oppGuessesCount}
              </div>
              <div className="text-[10px] text-white/40">{oppAccuracy}% accuracy</div>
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
  const isCorrect = isRevealed && Boolean(revealedResult?.correct);

  // Option labels A, B, C, D
  const optionLabels = ['A', 'B', 'C', 'D'];

  return (
    <div className="flex min-h-dvh flex-col bg-dark-base text-white font-mono select-none">
      {/* Celebration confetti on correct guess */}
      {showConfetti && isCorrect && (
        <Confetti
          width={windowDim.width}
          height={windowDim.height}
          recycle={false}
          numberOfPieces={65}
        />
      )}

      {/* Top Navigation Bar */}
      <header className="border-b border-white/10 bg-dark-panel px-4 py-3 sticky top-0 z-20">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wider text-white/50 font-semibold">
              {roundLimit === 'endless'
                ? `Q ${roundIndex + 1}`
                : `Q ${roundIndex + 1} / ${roundLimit}`}
            </span>
            <span className="text-white/30">·</span>
            {/* Running Score Pill */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-pink/15 border border-brand-pink/30 text-xs text-brand-pink font-semibold">
              <Target size={12} />
              <span>
                {(scores.p1GuessesCorrect || 0) + (scores.p2GuessesCorrect || 0)}/
                {scores.totalAnswered || 0} correct
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {roundLimit === 'endless' && (
              <button
                onClick={handleFinishEarly}
                className="text-xs text-brand-blue/80 hover:text-brand-blue transition-colors px-2 py-1 border border-brand-blue/30 rounded"
              >
                Finish
              </button>
            )}
            <button
              onClick={onExit}
              className="text-xs text-white/50 hover:text-white transition-colors px-2 py-1"
            >
              Exit
            </button>
          </div>
        </div>
      </header>

      {/* Main Playing Area */}
      <main className="flex-1 flex flex-col justify-between max-w-md w-full mx-auto p-4 sm:p-5">
        {/* Top Role Banner & Question Card */}
        <div className="pt-2 text-center space-y-3">
          {/* Active Role Indicator */}
          <div className="flex items-center justify-center gap-2">
            {isMyTurnToAnswer ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-pink/20 border border-brand-pink/40 text-xs font-semibold text-brand-pink shadow-sm">
                <UserCheck size={13} />
                <span>Your Turn to Answer</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-blue/20 border border-brand-blue/40 text-xs font-semibold text-brand-blue shadow-sm">
                <Target size={13} />
                <span>Your Turn to Guess {opponentName}</span>
              </div>
            )}

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-white/60">
              <span>{currentCatInfo.emoji}</span>
              <span className="hidden sm:inline">{currentCatInfo.label}</span>
            </div>
          </div>

          {/* Question Text */}
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight leading-snug px-1">
              {currentQuestion?.question}
            </h2>
            <p className="text-[11px] text-white/50">
              {isMyTurnToAnswer
                ? `Pick the option that is truly you. ${opponentName} is guessing!`
                : `Predict what ${opponentName} will choose for themselves!`}
            </p>
          </div>
        </div>

        {/* Options List */}
        <div className="my-auto py-3 space-y-2.5 w-full">
          {currentQuestion?.options.map((optText, idx) => {
            const label = optionLabels[idx] || `${idx + 1}`;
            const isSelectedByMe = myPick === idx;
            const isAnswerPick = isRevealed && revealedResult?.answer === idx;
            const isGuesserPick = isRevealed && revealedResult?.guess === idx;

            // Determine styling
            let cardClasses =
              'border-white/15 bg-dark-panel hover:border-brand-pink/50 hover:bg-dark-panel/90 text-white shadow-md';

            if (!isRevealed) {
              if (isSelectedByMe) {
                cardClasses = isMyTurnToAnswer
                  ? 'border-brand-pink bg-brand-pink/15 text-white wkw-card-locked-pink shadow-lg'
                  : 'border-brand-blue bg-brand-blue/15 text-white wkw-card-locked-blue shadow-lg';
              }
            } else {
              // Revealed styling
              if (isAnswerPick && isGuesserPick) {
                // Correct guess match!
                cardClasses =
                  'border-blue-500 bg-blue-950/40 text-white shadow-lg ring-1 ring-blue-500/50';
              } else if (isAnswerPick) {
                // Answerer's true pick (missed by guesser)
                cardClasses = 'border-brand-pink bg-brand-pink/20 text-white shadow-md';
              } else if (isGuesserPick) {
                // Guesser's missed guess
                cardClasses = 'border-amber-500/70 bg-amber-950/20 text-white/80 shadow-md';
              } else {
                cardClasses = 'border-white/5 bg-dark-base/40 opacity-30 text-white/40';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={myPick !== null || isRevealed}
                onClick={() => handlePickOption(idx)}
                className={`w-full text-left p-3.5 sm:p-4 rounded-xl border transition-all cursor-pointer relative overflow-hidden flex flex-col gap-1.5 ${cardClasses} ${
                  myPick === null && !isRevealed ? 'active:scale-98' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2 w-full">
                  <div className="flex items-start gap-2.5">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded text-xs font-bold font-mono transition-colors ${
                        isSelectedByMe || (isRevealed && (isAnswerPick || isGuesserPick))
                          ? 'bg-white/20 text-white'
                          : 'bg-white/10 text-white/60'
                      }`}
                    >
                      {label}
                    </span>
                    <span className="text-xs sm:text-sm font-medium leading-snug pt-0.5 text-white">
                      {optText}
                    </span>
                  </div>

                  {/* Status Indicator Icon */}
                  <div className="shrink-0 pt-0.5">
                    {!isRevealed && isSelectedByMe && (
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-brand-pink">
                        <Lock size={13} />
                        <span className="hidden sm:inline">Locked</span>
                      </div>
                    )}
                    {isRevealed && isAnswerPick && isGuesserPick && (
                      <div className="flex items-center gap-1 text-[11px] font-bold text-blue-400">
                        <CheckCircle2 size={15} />
                      </div>
                    )}
                  </div>
                </div>

                {/* Badges on Reveal */}
                {isRevealed && (isAnswerPick || isGuesserPick) && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 pl-8">
                    {isAnswerPick && isGuesserPick && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/40">
                        🎯 Correct Match!
                      </span>
                    )}
                    {isAnswerPick && !isGuesserPick && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-brand-pink/20 text-brand-pink border border-brand-pink/40">
                        ✍️ {answererName}’s True Pick
                      </span>
                    )}
                    {isGuesserPick && !isAnswerPick && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                        🔮 {guesserName}’s Guess
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Bottom Feedback & Navigation Section */}
        <div className="pt-2 pb-1 space-y-3">
          {/* Waiting / Locked Status Banner */}
          {!isRevealed && (
            <div className="rounded-xl border border-white/10 bg-dark-panel p-3 text-center">
              {myPick === null ? (
                <div className="flex items-center justify-center gap-2 text-xs text-white/70">
                  <span className="inline-block w-2 h-2 rounded-full bg-brand-pink animate-pulse" />
                  <span>
                    {isMyTurnToAnswer
                      ? 'Choose your secret answer above...'
                      : `Predict ${opponentName}’s answer above...`}
                  </span>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2 text-xs">
                  {partnerLocked ? (
                    <span className="text-brand-blue flex items-center gap-1.5 font-semibold">
                      <Lock size={13} />
                      <span>{opponentName} has locked in! Revealing...</span>
                    </span>
                  ) : (
                    <span className="text-white/60 flex items-center gap-1.5">
                      <Lock size={13} className="text-brand-pink" />
                      <span>You are locked in! Waiting for {opponentName}...</span>
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Reveal Outcome Banner & Next Action */}
          {isRevealed && (
            <div className="space-y-3 wkw-reveal-pop">
              <div
                className={`p-3.5 rounded-xl border text-center space-y-1 ${
                  isCorrect
                    ? 'border-blue-500/50 bg-blue-950/30 text-blue-200'
                    : 'border-white/15 bg-dark-panel text-white/80'
                }`}
              >
                <div className="text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5">
                  {isCorrect ? (
                    <>
                      <span>🎯</span>
                      <span>
                        {isMyTurnToGuess
                          ? `Nailed it! You predicted ${opponentName} perfectly!`
                          : `${opponentName} predicted your answer correctly!`}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>💕</span>
                      <span>
                        {isMyTurnToGuess
                          ? `Close guess! ${opponentName} actually picked option ${
                              optionLabels[revealedResult?.answer]
                            }.`
                          : `${opponentName} guessed option ${
                              optionLabels[revealedResult?.guess]
                            }. Now they know!`}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Next Question / Finish Button */}
              <button
                type="button"
                disabled={isAdvancing}
                onClick={handleNextQuestion}
                className="w-full py-3.5 px-4 rounded-xl bg-brand-pink hover:bg-brand-pink/90 text-white font-semibold text-xs transition-all uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-98"
              >
                <span>{isLastQuestion ? 'View Final Results' : 'Next Question'}</span>
                <ArrowRight size={14} />
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
