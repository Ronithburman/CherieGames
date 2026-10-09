const fs = require('fs');

const content = `import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Confetti from 'react-confetti';
import { Delete, HelpCircle, X } from 'lucide-react';
import { audioSynth } from '../../utils/audio';
import LeaveButton from '../ui/LeaveButton';
import GameOverlay from '../ui/GameOverlay';
import { useRematch } from '../../hooks/useRematch';

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
];

export default function WordClash({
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
  const [showInstructions, setShowInstructions] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !localStorage.getItem('wordle_instructions_seen');
  });
  const [windowDim, setWindowDim] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 600,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  const { rematchState, requestRematch, acceptRematch } = useRematch(socket, roomCode, () => {
    // Game is fully reset via server state sync, but we clear inputs
    setCurrentInput('');
    setToastMessage(null);
    setShakeRow(false);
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

    socket.on('wordle_game_started', handleGameStarted);
    socket.on('wordle_state_update', handleStateUpdate);
    socket.on('wordle_game_over', handleGameOver);

    return () => {
      socket.off('wordle_game_started', handleGameStarted);
      socket.off('wordle_state_update', handleStateUpdate);
      socket.off('wordle_game_over', handleGameOver);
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
      showToast('NOT ENOUGH LETTERS');
      setTimeout(() => setShakeRow(false), 500);
      return;
    }

    socket?.emit('wordle_submit_guess', { code: roomCode, word: currentInput }, (res) => {
      if (!res?.ok) {
        setShakeRow(true);
        showToast(res?.message || 'NOT IN WORD LIST');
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

  const p1DisplayName = mySlot === 'p1' ? \`\${myName}\` : opponentName;
  const p2DisplayName = mySlot === 'p2' ? \`\${myName}\` : opponentName;

  // Render tile colors for neo-brutalism
  const getTileClass = (status, isMini = false) => {
    const base = isMini ? 'border-2' : 'border-[3px]';
    if (status === 'correct') return \`\${base} bg-[#10B981] border-ink shadow-[2px_2px_0_var(--ink)]\`;
    if (status === 'present') return \`\${base} bg-[#FBBF24] border-ink shadow-[2px_2px_0_var(--ink)]\`;
    if (status === 'absent') return \`\${base} bg-[#9CA3AF] border-ink shadow-[2px_2px_0_var(--ink)]\`;
    return \`\${base} bg-cream border-ink shadow-[2px_2px_0_var(--ink)]\`;
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#38BDF8] text-ink font-rubik select-none overflow-hidden relative">
      {/* Victory Confetti */}
      {isWinner && (
        <div className="fixed inset-0 pointer-events-none z-50">
          <Confetti
            width={windowDim.width}
            height={windowDim.height}
            recycle={false}
            numberOfPieces={350}
            gravity={0.16}
            colors={['#10B981', '#FBBF24', '#ffffff', '#141210']}
          />
        </div>
      )}

      {/* Game Overlay for End / Rematch */}
      <GameOverlay 
        winner={winner}
        mySlot={mySlot}
        myName={myName}
        opponentName={opponentName}
        isDraw={isDraw}
        rematchState={rematchState}
        onRequestRematch={requestRematch}
        onAcceptRematch={acceptRematch}
        onExit={onExit}
        // Custom subtitle for Word Clash showing secret word
        customSubtitle={isGameOver ? \`Secret Word: \${secretWord}\` : null}
      />

      {/* Instructions Modal */}
      {showInstructions && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-xl bg-cream border-[4px] border-ink p-6 shadow-[8px_8px_0_var(--ink)] font-rubik relative">
            <button
              onClick={handleCloseInstructions}
              className="absolute -top-4 -right-4 w-10 h-10 bg-brand-pink border-[3px] border-ink rounded-full flex items-center justify-center text-white font-black hover:bg-red-500 shadow-[2px_2px_0_var(--ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
            >
              X
            </button>
            <h3 className="font-black text-xl uppercase text-ink mb-4">How to Play</h3>
            <p className="text-sm font-medium text-ink/80 leading-relaxed mb-4">
              You and your partner share the <span className="text-ink font-black">SAME secret 5-letter word</span>. It's a live race to solve it first!
            </p>
            <div className="space-y-3 text-sm font-medium text-ink/80">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 bg-[#10B981] border-2 border-ink shadow-[2px_2px_0_var(--ink)] shrink-0"></div>
                <p><strong className="text-ink font-black">Green:</strong> Correct letter & spot.</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 bg-[#FBBF24] border-2 border-ink shadow-[2px_2px_0_var(--ink)] shrink-0"></div>
                <p><strong className="text-ink font-black">Yellow:</strong> In word, wrong spot.</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 bg-[#9CA3AF] border-2 border-ink shadow-[2px_2px_0_var(--ink)] shrink-0"></div>
                <p><strong className="text-ink font-black">Gray:</strong> Not in the word.</p>
              </div>
              <p className="mt-4 p-3 bg-yellow/50 border-2 border-ink rounded-lg shadow-[2px_2px_0_var(--ink)] text-center">
                Watch your partner's live board clues. The first to guess the word wins!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="flex justify-between items-center px-4 sm:px-6 relative z-10 shrink-0 w-full pt-4 pb-2 mx-auto max-w-xl">
        <h2 className="font-black uppercase text-xl sm:text-2xl tracking-tight text-ink flex items-center gap-2">
          Word Clash
          <button
            onClick={() => setShowInstructions(true)}
            className="w-6 h-6 rounded-full bg-yellow border-2 border-ink flex items-center justify-center shadow-[2px_2px_0_var(--ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
          >
            <span className="font-black text-sm text-ink">?</span>
          </button>
        </h2>
        <LeaveButton onClick={onExit} />
      </header>

      {/* Main Container */}
      <main className="flex-1 flex flex-col items-center justify-start px-2 sm:px-4 w-full max-w-xl mx-auto">
        
        {/* Opponent Mini-Board & Status (Compact) */}
        <div className="w-full bg-cream border-[3px] border-ink rounded-xl p-2 sm:p-3 mb-2 sm:mb-4 shadow-[4px_4px_0_var(--ink)] flex items-center justify-between">
           <div className="flex flex-col">
              <span className="text-[10px] font-black uppercase text-ink/50 tracking-wider">Opponent</span>
              <span className="font-black text-sm sm:text-base text-ink uppercase truncate max-w-[120px] sm:max-w-[180px]">{opponentName}</span>
           </div>
           
           {/* Opponent's Grid (Mini) */}
           <div className="flex flex-col gap-0.5 sm:gap-1">
             {[0, 1, 2, 3, 4, 5].map((rowIndex) => {
               const partnerGuessObj = partnerGuesses[rowIndex];
               return (
                 <div key={\`partner-row-\${rowIndex}\`} className="flex gap-0.5 sm:gap-1">
                   {[0, 1, 2, 3, 4].map((colIndex) => {
                     const status = partnerGuessObj?.feedback?.[colIndex];
                     const tileClass = status ? getTileClass(status, true) : 'bg-dark-base/10 border-ink/20';
                     return (
                       <div
                         key={\`partner-cell-\${rowIndex}-\${colIndex}\`}
                         className={\`w-3 h-3 sm:w-4 sm:h-4 rounded-sm \${tileClass}\`}
                       />
                     );
                   })}
                 </div>
               );
             })}
           </div>
        </div>

        {/* Toast Notification */}
        <div className="h-6 flex items-center justify-center mb-1 w-full">
          {toastMessage && (
            <div className="bg-brand-pink text-white text-xs font-black px-4 py-1 rounded border-2 border-ink uppercase tracking-wider animate-in fade-in shadow-[2px_2px_0_var(--ink)]">
              {toastMessage}
            </div>
          )}
        </div>

        {/* Player's Main Board */}
        <div className="flex-1 w-full flex flex-col items-center justify-center min-h-0 mb-2">
           <div className="grid grid-rows-6 gap-1.5 sm:gap-2">
             {[0, 1, 2, 3, 4, 5].map((rowIndex) => {
                const isCurrentRow = rowIndex === myGuesses.length && !myCompleted && !isGameOver;
                const guessObj = myGuesses[rowIndex];
                const rowShakeClass = isCurrentRow && shakeRow ? 'animate-bounce' : '';

                return (
                  <div
                    key={\`my-row-\${rowIndex}\`}
                    className={\`grid grid-cols-5 gap-1.5 sm:gap-2 \${rowShakeClass}\`}
                  >
                    {[0, 1, 2, 3, 4].map((colIndex) => {
                      let char = '';
                      let tileClass = 'bg-cream border-[3px] border-ink shadow-[4px_4px_0_var(--ink)]';

                      if (guessObj) {
                        char = guessObj.word[colIndex] || '';
                        const status = guessObj.feedback[colIndex];
                        tileClass = getTileClass(status, false);
                      } else if (isCurrentRow) {
                        char = currentInput[colIndex] || '';
                        if (char) {
                          tileClass = 'bg-yellow border-[3px] border-ink shadow-[4px_4px_0_var(--ink)] animate-in zoom-in-95';
                        }
                      } else {
                         // Empty future row
                         tileClass = 'bg-cream/50 border-[3px] border-ink/30 shadow-none';
                      }

                      return (
                        <div
                          key={\`my-cell-\${rowIndex}-\${colIndex}\`}
                          className={\`w-12 h-12 min-[375px]:w-14 min-[375px]:h-14 sm:w-16 sm:h-16 flex items-center justify-center font-black text-2xl sm:text-3xl rounded-lg uppercase text-ink transition-all \${tileClass}\`}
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

        {/* Virtual Keyboard */}
        <div className="w-full max-w-[500px] flex flex-col gap-1.5 sm:gap-2 pb-2 mt-auto">
          {KEYBOARD_ROWS.map((row, rIdx) => (
            <div key={\`kb-row-\${rIdx}\`} className="flex justify-center gap-1 sm:gap-1.5">
              {row.map((key) => {
                const isSpecial = key === 'ENTER' || key === 'BACK';
                const status = letterStatuses[key];

                let keyStyle = 'bg-cream';
                if (status === 'correct') keyStyle = 'bg-[#10B981]';
                else if (status === 'present') keyStyle = 'bg-[#FBBF24]';
                else if (status === 'absent') keyStyle = 'bg-[#9CA3AF]';

                return (
                  <button
                    key={\`key-\${key}\`}
                    type="button"
                    onClick={() => {
                      if (key === 'ENTER') handleSubmitGuess();
                      else if (key === 'BACK') handleBackspace();
                      else handleAddLetter(key);
                    }}
                    disabled={isGameOver || myCompleted}
                    className={\`h-12 sm:h-14 rounded-lg border-[3px] border-ink font-black text-xs sm:text-sm uppercase flex items-center justify-center transition-all select-none cursor-pointer text-ink \${
                      isSpecial ? 'px-2 sm:px-4 text-[10px] sm:text-xs' : 'flex-1 max-w-[45px]'
                    } \${keyStyle} \${
                      isGameOver || myCompleted 
                        ? 'opacity-50' 
                        : 'shadow-[2px_2px_0_var(--ink)] sm:shadow-[4px_4px_0_var(--ink)] active:translate-y-[2px] active:translate-x-[2px] active:shadow-none'
                    }\`}
                  >
                    {key === 'BACK' ? <Delete size={18} strokeWidth={3} /> : key}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
`;

fs.writeFileSync('src/components/games/WordClash.jsx', content);
if (fs.existsSync('src/components/games/WordleDuel.jsx')) {
  fs.unlinkSync('src/components/games/WordleDuel.jsx');
}
console.log('Done!');
