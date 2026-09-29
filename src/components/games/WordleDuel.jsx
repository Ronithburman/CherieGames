import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Confetti from 'react-confetti';
import { Delete, RotateCcw, AlertTriangle, Trophy, HelpCircle, X } from 'lucide-react';
import { audioSynth } from '../../utils/audio';

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
];

export default function WordleDuel({
  roomCode,
  mySlot,
  myName,
  opponentName,
  socket,
  onExit,
}) {
  const [gameState, setGameState] = useState(null);
  const [currentInput, setCurrentInput] = useState('');
  const [toastMessage, setToastMessage] = useState(null);
  const [shakeRow, setShakeRow] = useState(false);
  const [rematchState, setRematchState] = useState(null); // null | 'requesting' | 'incoming'
  const [showInstructions, setShowInstructions] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !localStorage.getItem('wordle_instructions_seen');
  });
  const [windowDim, setWindowDim] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 600,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  const handleCloseInstructions = useCallback(() => {
    setShowInstructions(false);
    try {
      localStorage.setItem('wordle_instructions_seen', 'true');
    } catch (_) {}
  }, []);

  // Window resize for confetti
  useEffect(() => {
    const handleResize = () => {
      setWindowDim({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Request initial sync or start game
  useEffect(() => {
    if (!socket || !roomCode) return;

    socket.emit('wordle_get_state', { code: roomCode }, (res) => {
      if (res?.ok && res.state) {
        setGameState(res.state);
      } else {
        socket.emit('wordle_start_game', { code: roomCode });
      }
    });
  }, [socket, roomCode]);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    const handleGameStarted = (state) => {
      setGameState(state);
      setCurrentInput('');
      setToastMessage(null);
      setShakeRow(false);
      setRematchState(null);
    };

    const handleStateUpdate = (state) => {
      setGameState(state);
    };

    const handleGameOver = ({ winner }) => {
      setGameState((prev) => (prev ? { ...prev, status: 'game_over', winner } : prev));
      if (winner === mySlot) {
        audioSynth.playPassSound();
      } else {
        audioSynth.playExplosionSound();
      }
    };

    const handleRematchRequested = () => {
      setRematchState((prev) => (prev === 'requesting' ? 'requesting' : 'incoming'));
    };

    const handleRematchAccepted = () => {
      setRematchState(null);
      setCurrentInput('');
      setToastMessage(null);
    };

    socket.on('wordle_game_started', handleGameStarted);
    socket.on('wordle_state_update', handleStateUpdate);
    socket.on('wordle_game_over', handleGameOver);
    socket.on('rematch_requested', handleRematchRequested);
    socket.on('rematch_accepted', handleRematchAccepted);

    return () => {
      socket.off('wordle_game_started', handleGameStarted);
      socket.off('wordle_state_update', handleStateUpdate);
      socket.off('wordle_game_over', handleGameOver);
      socket.off('rematch_requested', handleRematchRequested);
      socket.off('rematch_accepted', handleRematchAccepted);
    };
  }, [socket, mySlot]);

  // Derived match states
  const isGameOver = gameState?.status === 'game_over';
  const winner = gameState?.winner;
  const isWinner = winner === mySlot;
  const isDraw = winner === 'draw';
  const myGuesses = gameState?.myGuesses || [];
  const partnerGuesses = gameState?.partnerGuesses || [];
  const myCompleted = gameState?.myCompleted || myGuesses.length >= 6;
  const secretWord = gameState?.secretWord;

  // Show temporary toast
  const showToast = useCallback((msg, duration = 1800) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), duration);
  }, []);

  // Handle letter addition
  const handleAddLetter = useCallback((char) => {
    if (isGameOver || myCompleted) return;
    if (currentInput.length >= 5) return;
    audioSynth.playPlaceSound();
    setCurrentInput((prev) => (prev + char).toUpperCase().slice(0, 5));
  }, [isGameOver, myCompleted, currentInput.length]);

  // Handle backspace
  const handleBackspace = useCallback(() => {
    if (isGameOver || myCompleted) return;
    if (currentInput.length === 0) return;
    audioSynth.playPlaceSound();
    setCurrentInput((prev) => prev.slice(0, -1));
  }, [isGameOver, myCompleted, currentInput.length]);

  // Handle word submission
  const handleSubmitGuess = useCallback(() => {
    if (isGameOver || myCompleted) return;
    if (currentInput.length !== 5) {
      setShakeRow(true);
      showToast('Not enough letters');
      setTimeout(() => setShakeRow(false), 500);
      return;
    }

    socket?.emit('wordle_submit_guess', { code: roomCode, word: currentInput }, (res) => {
      if (!res?.ok) {
        setShakeRow(true);
        showToast(res?.message || 'Not in word list');
        setTimeout(() => setShakeRow(false), 500);
      } else {
        // Valid guess accepted
        audioSynth.playPlaceSound();
        setCurrentInput('');
      }
    });
  }, [isGameOver, myCompleted, currentInput, socket, roomCode, showToast]);

  // Physical keyboard support
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (isGameOver || myCompleted) return;
      // Ignore if user is inside an input field
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      const key = e.key.toUpperCase();
      if (/^[A-Z]$/.test(key)) {
        handleAddLetter(key);
      } else if (key === 'BACKSPACE') {
        handleBackspace();
      } else if (key === 'ENTER') {
        handleSubmitGuess();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGameOver, myCompleted, handleAddLetter, handleBackspace, handleSubmitGuess]);

  // Compute keyboard letter statuses (correct > present > absent)
  const letterStatuses = useMemo(() => {
    const map = {};
    for (const g of myGuesses) {
      const word = g.word;
      const feedback = g.feedback;
      for (let i = 0; i < 5; i++) {
        const letter = word[i];
        const status = feedback[i];
        const current = map[letter];
        if (status === 'correct') {
          map[letter] = 'correct';
        } else if (status === 'present' && current !== 'correct') {
          map[letter] = 'present';
        } else if (status === 'absent' && !current) {
          map[letter] = 'absent';
        }
      }
    }
    return map;
  }, [myGuesses]);

  // Handle Rematch
  const handleRequestRematch = () => {
    setRematchState('requesting');
    socket?.emit('request_rematch', { code: roomCode });
  };

  const p1DisplayName = mySlot === 'p1' ? `${myName} (You)` : opponentName;
  const p2DisplayName = mySlot === 'p2' ? `${myName} (You)` : opponentName;

  return (
    <div className="flex min-h-dvh flex-col bg-dark-base text-white font-mono select-none overflow-x-hidden">
      {/* Victory Confetti */}
      {isWinner && (
        <div className="fixed inset-0 pointer-events-none z-50">
          <Confetti
            width={windowDim.width}
            height={windowDim.height}
            recycle={false}
            numberOfPieces={350}
            gravity={0.16}
          />
        </div>
      )}

      {/* How-to-Play Instructions Modal */}
      {showInstructions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-[#1c1917] border border-white/15 p-4 sm:p-5 shadow-2xl font-mono text-left">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="text-xl">🟩</span>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">How to Play</h3>
              </div>
              <button
                onClick={handleCloseInstructions}
                className="text-white/40 hover:text-white transition-colors p-1 cursor-pointer"
                aria-label="Close instructions"
              >
                <X size={16} />
              </button>
            </div>

            {/* Quick Summary Pill */}
            <p className="text-xs text-white/80 leading-relaxed mb-3">
              You and your partner share the <span className="text-dark-accent font-bold">SAME secret 5-letter word</span>. It's a live race to solve it first!
            </p>

            {/* Key Rules list */}
            <div className="space-y-2 mb-4 text-xs">
              <div className="flex items-start gap-2 bg-dark-base/60 p-2 rounded-lg border border-white/10">
                <span className="text-brand-pink font-bold shrink-0">1.</span>
                <p className="text-white/70">
                  <strong className="text-white">6 Guesses Each:</strong> Enter valid 5-letter words on your own board.
                </p>
              </div>

              <div className="bg-dark-base/60 p-2 rounded-lg border border-white/10">
                <div className="flex items-center gap-1.5 font-bold text-white mb-1.5">
                  <span className="text-brand-pink">2.</span>
                  <span>Color Clues:</span>
                </div>
                <div className="space-y-1.5 pl-3 text-[11px]">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded bg-[#38BDF8] flex items-center justify-center text-[11px] font-bold text-white shrink-0">W</span>
                    <span className="text-white/80"><strong className="text-[#38BDF8]">Blue:</strong> Correct letter & spot.</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded bg-[#B59F3B] flex items-center justify-center text-[11px] font-bold text-white shrink-0">I</span>
                    <span className="text-white/80"><strong className="text-[#B59F3B]">Yellow:</strong> In word, wrong spot.</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded bg-[#3A3A3C] flex items-center justify-center text-[11px] font-bold text-white/70 shrink-0">N</span>
                    <span className="text-white/60"><strong className="text-white/60">Gray:</strong> Not in the word at all.</span>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2 bg-dark-base/60 p-2 rounded-lg border border-white/10">
                <span className="text-brand-pink font-bold shrink-0">3.</span>
                <p className="text-white/70">
                  <strong className="text-white">Live Partner Board:</strong> See your partner's actual guesses and colors live as clues!
                </p>
              </div>

              <div className="flex items-start gap-2 bg-dark-base/60 p-2 rounded-lg border border-white/10">
                <span className="text-brand-pink font-bold shrink-0">4.</span>
                <p className="text-white/70">
                  <strong className="text-white">Race to Win:</strong> The first player to solve the secret word wins immediately.
                </p>
              </div>
            </div>

            {/* Action Button */}
            <button
              onClick={handleCloseInstructions}
              className="w-full py-2.5 px-4 rounded-xl bg-brand-pink hover:bg-brand-pink/90 text-white font-mono font-bold text-xs uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
            >
              Got It — Let's Play!
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="bg-dark-panel border-b border-white/10 px-3 sm:px-4 py-2 shrink-0">
        <div className="flex items-center justify-between max-w-xl mx-auto">
          <div className="flex items-center gap-2">
            <span className="text-base">🟩</span>
            <h2 className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-white">Wordle Duel</h2>
            <span className="text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded bg-white/10 text-white/60">
              5 Letters
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowInstructions(true)}
              className="flex items-center gap-1 text-[11px] font-semibold text-white/70 hover:text-white bg-white/5 hover:bg-white/10 border border-white/15 px-2 py-1 rounded-lg transition-colors cursor-pointer"
              title="How to Play"
            >
              <HelpCircle size={13} />
              <span className="hidden min-[360px]:inline">Rules</span>
            </button>
            <button
              onClick={onExit}
              className="text-xs text-white/60 hover:text-white transition-colors cursor-pointer"
            >
              ← Lobby
            </button>
          </div>
        </div>
      </header>

      {/* Main Container: Organized with clean vertical flow and bottom clearance for chat button */}
      <main className="flex-1 flex flex-col items-center justify-start px-2 sm:px-4 pt-1 sm:pt-2 pb-16 sm:pb-8 max-w-xl w-full mx-auto gap-1.5 sm:gap-2.5">
        {/* Top Status & Scoreboard */}
        <section className="w-full flex flex-col items-center gap-1.5">
          {/* Player Cards */}
          <div className="grid grid-cols-2 gap-2 w-full max-w-[420px]">
            {/* P1 Card */}
            <div
              className={`flex items-center justify-between p-1.5 sm:p-2 rounded-xl border-2 transition-all ${
                winner === 'p1'
                  ? 'border-brand-pink bg-brand-pink/20 shadow-[3px_3px_0px_0px_rgba(0,0,0,0.6)]'
                  : 'border-white/10 bg-dark-panel'
              }`}
            >
              <div className="truncate min-w-0">
                <p className="text-[11px] sm:text-xs font-semibold truncate text-white">{p1DisplayName}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[9px] sm:text-[10px] text-white/40 uppercase">P1 • Pink</span>
                  <span className="text-[9px] sm:text-[10px] text-brand-pink font-bold">
                    {mySlot === 'p1' ? myGuesses.length : partnerGuesses.length}/6
                  </span>
                </div>
              </div>
              {winner === 'p1' && <span className="text-base">🏆</span>}
            </div>

            {/* P2 Card */}
            <div
              className={`flex items-center justify-between p-1.5 sm:p-2 rounded-xl border-2 transition-all ${
                winner === 'p2'
                  ? 'border-brand-blue bg-brand-blue/20 shadow-[3px_3px_0px_0px_rgba(0,0,0,0.6)]'
                  : 'border-white/10 bg-dark-panel'
              }`}
            >
              <div className="truncate min-w-0">
                <p className="text-[11px] sm:text-xs font-semibold truncate text-white">{p2DisplayName}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[9px] sm:text-[10px] text-white/40 uppercase">P2 • Blue</span>
                  <span className="text-[9px] sm:text-[10px] text-brand-blue font-bold">
                    {mySlot === 'p2' ? myGuesses.length : partnerGuesses.length}/6
                  </span>
                </div>
              </div>
              {winner === 'p2' && <span className="text-base">🏆</span>}
            </div>
          </div>

          {/* Toast Notification Alert */}
          <div className="h-5 sm:h-6 flex items-center justify-center">
            {toastMessage && (
              <div className="bg-brand-pink text-white text-[11px] font-bold px-3 py-0.5 sm:py-1 rounded-md uppercase tracking-wider animate-in fade-in shadow-md">
                {toastMessage}
              </div>
            )}
          </div>
        </section>

        {/* Boards Area (Primary Grid + Partner's Live Colored Board With Actual Guessed Letters) */}
        <section className="w-full flex items-center justify-center gap-2 sm:gap-5 py-0.5">
          {/* YOUR 6x5 GUESS GRID */}
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-white/50 mb-1">
              Your Board
            </span>

            <div className="grid grid-rows-6 gap-1 sm:gap-1.5 p-1.5 sm:p-2.5 rounded-2xl bg-dark-panel border-2 border-white/10 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.6)]">
              {[0, 1, 2, 3, 4, 5].map((rowIndex) => {
                const isCurrentRow = rowIndex === myGuesses.length && !myCompleted && !isGameOver;
                const guessObj = myGuesses[rowIndex];
                const rowShakeClass = isCurrentRow && shakeRow ? 'animate-bounce' : '';

                return (
                  <div
                    key={`my-row-${rowIndex}`}
                    className={`grid grid-cols-5 gap-1 sm:gap-1.5 ${rowShakeClass}`}
                  >
                    {[0, 1, 2, 3, 4].map((colIndex) => {
                      let char = '';
                      let tileClass = 'border-white/15 bg-dark-base text-white';

                      if (guessObj) {
                        // Submitted guess with feedback
                        char = guessObj.word[colIndex] || '';
                        const status = guessObj.feedback[colIndex];
                        if (status === 'correct') {
                          tileClass =
                            'bg-[#38BDF8] border-[#38BDF8] text-white shadow-[0_0_8px_rgba(83,141,78,0.4)]';
                        } else if (status === 'present') {
                          tileClass =
                            'bg-[#B59F3B] border-[#B59F3B] text-white shadow-[0_0_8px_rgba(181,159,59,0.4)]';
                        } else {
                          tileClass = 'bg-[#3A3A3C] border-[#3A3A3C] text-white/60';
                        }
                      } else if (isCurrentRow) {
                        // Current row being typed
                        char = currentInput[colIndex] || '';
                        if (char) {
                          tileClass = 'border-white/50 bg-dark-panel text-white animate-in zoom-in-95';
                        } else {
                          tileClass = 'border-white/20 bg-dark-base text-white';
                        }
                      }

                      return (
                        <div
                          key={`my-cell-${rowIndex}-${colIndex}`}
                          className={`w-[31px] h-[31px] min-[360px]:w-8 min-[360px]:h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 flex items-center justify-center font-bold text-sm min-[360px]:text-base sm:text-lg rounded-md border-2 transition-all ${tileClass}`}
                        >
                          {char}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          {/* PARTNER'S LIVE PROGRESS BOARD (Shows actual letters with matching colored tiles!) */}
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-white/50 mb-1">
              {opponentName}'s Board
            </span>

            <div className="grid grid-rows-6 gap-1 p-1.5 sm:p-2 rounded-xl bg-dark-panel border-2 border-white/10 shadow-[3px_3px_0px_0px_rgba(0,0,0,0.4)]">
              {[0, 1, 2, 3, 4, 5].map((rowIndex) => {
                const partnerGuessObj = partnerGuesses[rowIndex];

                return (
                  <div key={`partner-row-${rowIndex}`} className="grid grid-cols-5 gap-1">
                    {[0, 1, 2, 3, 4].map((colIndex) => {
                      let char = '';
                      let miniClass = 'border-white/10 bg-dark-base/40 text-white/40';

                      if (partnerGuessObj) {
                        char = partnerGuessObj.word?.[colIndex] || '';
                        const status = partnerGuessObj.feedback?.[colIndex];
                        if (status === 'correct') {
                          miniClass = 'bg-[#38BDF8] border-[#38BDF8] text-white shadow-[0_0_5px_rgba(83,141,78,0.3)]';
                        } else if (status === 'present') {
                          miniClass = 'bg-[#B59F3B] border-[#B59F3B] text-white shadow-[0_0_5px_rgba(181,159,59,0.3)]';
                        } else {
                          miniClass = 'bg-[#3A3A3C] border-[#3A3A3C] text-white/70';
                        }
                      }

                      return (
                        <div
                          key={`partner-cell-${rowIndex}-${colIndex}`}
                          className={`w-[19px] h-[19px] min-[360px]:w-[22px] min-[360px]:h-[22px] sm:w-6 sm:h-6 md:w-7 md:h-7 rounded sm:rounded-md border flex items-center justify-center font-bold text-[10px] min-[360px]:text-[11px] sm:text-xs select-none transition-all ${miniClass}`}
                        >
                          {char}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            <span className="text-[9px] text-white/40 mt-1 uppercase">
              {partnerGuesses.length}/6 Guesses
            </span>
          </div>
        </section>

        {/* Game Over Announcement & Rematch Card */}
        {isGameOver && (
          <div className="w-full max-w-[420px] bg-dark-panel border-2 border-white/15 rounded-2xl p-3 sm:p-4 text-center shadow-[6px_6px_0px_0px_rgba(0,0,0,0.8)] my-1.5 animate-in fade-in">
            <div className="text-2xl mb-1">{isWinner ? '🎉' : isDraw ? '🤝' : '💥'}</div>
            <h3 className="text-xs sm:text-sm font-bold text-white uppercase font-mono tracking-wider mb-1">
              {isWinner
                ? 'WORDLE VICTORY!'
                : isDraw
                ? 'MATCH DRAWN!'
                : `${opponentName} SOLVED IT FIRST!`}
            </h3>
            <p className="text-xs text-white/70 mb-2 font-mono">
              The secret word was:{' '}
              <span className="font-bold text-dark-accent tracking-widest px-2 py-0.5 rounded bg-white/10">
                {secretWord}
              </span>
            </p>

            <button
              onClick={handleRequestRematch}
              disabled={rematchState === 'requesting'}
              className="w-full py-2.5 px-4 rounded-xl bg-brand-pink text-white font-mono font-bold text-xs uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <RotateCcw size={14} />
              <span>
                {rematchState === 'requesting'
                  ? 'Waiting for Partner...'
                  : rematchState === 'incoming'
                  ? 'Accept Rematch!'
                  : 'Play Again'}
              </span>
            </button>
          </div>
        )}

        {/* Virtual On-Screen Keyboard — Spaced above chat button area */}
        <section className="w-full max-w-[460px] flex flex-col gap-1 sm:gap-1.5 mt-auto sm:mt-1">
          {KEYBOARD_ROWS.map((row, rIdx) => (
            <div key={`kb-row-${rIdx}`} className="flex justify-center gap-1 sm:gap-1.5">
              {row.map((key) => {
                const isSpecial = key === 'ENTER' || key === 'BACK';
                const status = letterStatuses[key];

                let keyStyle = 'bg-[#2A2622] text-white border-white/15 hover:border-white/30';
                if (status === 'correct') {
                  keyStyle = 'bg-[#38BDF8] text-white border-[#38BDF8]';
                } else if (status === 'present') {
                  keyStyle = 'bg-[#B59F3B] text-white border-[#B59F3B]';
                } else if (status === 'absent') {
                  keyStyle = 'bg-[#3A3A3C] text-white/40 border-[#3A3A3C]';
                }

                return (
                  <button
                    key={`key-${key}`}
                    type="button"
                    onClick={() => {
                      if (key === 'ENTER') handleSubmitGuess();
                      else if (key === 'BACK') handleBackspace();
                      else handleAddLetter(key);
                    }}
                    disabled={isGameOver || myCompleted}
                    className={`h-9 min-[360px]:h-10 sm:h-11 md:h-12 rounded-lg border font-bold text-[11px] min-[360px]:text-xs sm:text-sm uppercase flex items-center justify-center transition-all select-none cursor-pointer active:scale-95 disabled:opacity-50 ${
                      isSpecial
                        ? 'px-1.5 min-[360px]:px-2 sm:px-3 text-[10px] min-[360px]:text-[11px] sm:text-xs bg-dark-panel border-white/20'
                        : 'flex-1 max-w-[40px]'
                    } ${keyStyle}`}
                  >
                    {key === 'BACK' ? <Delete size={15} /> : key}
                  </button>
                );
              })}
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
