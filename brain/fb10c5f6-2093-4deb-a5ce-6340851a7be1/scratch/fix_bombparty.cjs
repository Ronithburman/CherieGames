const fs = require('fs');
const path = require('path');

const file = path.join('c:', 'Users', 'burma', 'webApps', 'close4.0-antigravity', 'src', 'components', 'games', 'BombParty.jsx');
let content = fs.readFileSync(file, 'utf8');

// 1. Imports Update
if (!content.includes("import GameOverlay")) {
    content = content.replace(
        "import { Heart, RotateCcw, AlertTriangle, Send } from 'lucide-react';",
        "import { Heart, RotateCcw, AlertTriangle, Send, Info, X } from 'lucide-react';\nimport GameOverlay from '../ui/GameOverlay';"
    );
}

// Also remove Confetti import since GameOverlay handles it, but keep the import if needed for anything else. Actually GameOverlay handles Confetti perfectly, so we remove Confetti from BombParty.
content = content.replace(/import Confetti from 'react-confetti';\n/, "");

// 2. Add showInfo state
if (!content.includes("const [showInfo, setShowInfo]")) {
    content = content.replace(
        "const inputRef = useRef(null);",
        "const [showInfo, setShowInfo] = useState(false);\n  const inputRef = useRef(null);"
    );
}

// 3. Render Replacement
const renderStartStr = '  return (\n    <div className="flex min-h-dvh flex-col bg-dark-base text-white font-mono select-none">';
const renderStart = content.indexOf(renderStartStr);

if (renderStart !== -1) {
    const newRender = `  return (
    <div className="relative min-h-dvh flex flex-col bg-ink text-cream font-mono overflow-hidden selection:bg-brand-pink/30">
      
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03]" style={{
        backgroundImage: 'linear-gradient(var(--cream) 1px, transparent 1px), linear-gradient(90deg, var(--cream) 1px, transparent 1px)',
        backgroundSize: '40px 40px'
      }} />

      {/* Standard GameOverlay handles GameOver & Rematch & Leave & Confetti */}
      <GameOverlay
        winner={winner}
        mySlot={mySlot}
        myName={myName}
        opponentName={opponentName}
        isDraw={false}
        rematchState={rematchState}
        onRequestRematch={handleRequestRematch}
        onAcceptRematch={() => socket?.emit('request_rematch', { code: roomCode })}
        onExit={onExit}
      />

      {/* Info Button */}
      <button
        onClick={() => setShowInfo(true)}
        className="absolute bottom-4 left-4 lg:bottom-8 lg:left-8 w-12 h-12 bg-cream text-ink rounded-full border-[3px] border-ink shadow-[4px_4px_0_var(--ink)] flex items-center justify-center hover:-translate-y-1 hover:shadow-[6px_6px_0_var(--ink)] active:translate-y-1 active:shadow-[2px_2px_0_var(--ink)] transition-all z-20"
        aria-label="How to play"
      >
        <Info size={24} strokeWidth={2.5} />
      </button>

      {/* Info Modal */}
      {showInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm">
          <div className="bg-cream border-[4px] border-ink shadow-[8px_8px_0_var(--ink)] rounded-2xl p-6 max-w-sm w-full relative transform -rotate-1">
            <button 
              onClick={() => setShowInfo(false)}
              className="absolute -top-3 -right-3 w-10 h-10 bg-brand-pink text-white rounded-full border-[3px] border-ink shadow-[4px_4px_0_var(--ink)] flex items-center justify-center hover:-translate-y-1 hover:shadow-[6px_6px_0_var(--ink)] active:translate-y-0 active:shadow-[0px_0px_0_var(--ink)] transition-all"
            >
              <X size={20} strokeWidth={3} />
            </button>
            <h3 className="font-rubik text-2xl font-black text-ink uppercase mb-4 tracking-tight">How to Play</h3>
            <ul className="space-y-3 font-mono text-sm text-ink/80 font-bold">
              <li className="flex gap-2">
                <span className="text-brand-pink">1.</span>
                Look at the letters on the yellow sticky note.
              </li>
              <li className="flex gap-2">
                <span className="text-brand-pink">2.</span>
                Type a valid English word containing those letters in order.
              </li>
              <li className="flex gap-2">
                <span className="text-brand-pink">3.</span>
                Hit Enter or click Send before the bomb explodes!
              </li>
              <li className="flex gap-2">
                <span className="text-brand-pink">4.</span>
                Don't reuse words that have already been played.
              </li>
              <li className="flex gap-2">
                <span className="text-brand-pink">5.</span>
                Lose all 3 lives and it's GAME OVER!
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Main Game Arena */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 relative z-10 w-full max-w-4xl mx-auto py-12 lg:py-24">
        
        {/* Player Pills Container */}
        <div className="w-full flex flex-row items-start justify-between mb-8 sm:mb-16 max-w-2xl px-4 lg:px-0">
          
          {/* Player 1 Pill (Hot Pink) */}
          <div className="relative mt-8">
            {currentTurn === 'p1' && !isGameOver && (
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-brand-pink text-white text-[10px] sm:text-xs font-black px-3 py-1 rounded-full border-2 border-ink shadow-[2px_2px_0_var(--ink)] rotate-[-6deg] whitespace-nowrap z-10 uppercase tracking-widest animate-pulse">
                Your Turn
              </div>
            )}
            <div className="bg-cream border-[3px] border-ink shadow-[4px_4px_0_var(--ink)] rounded-full px-4 sm:px-6 py-2 sm:py-3 flex items-center gap-3">
              <div className="w-3 h-3 sm:w-4 sm:h-4 rounded-full bg-brand-pink border-2 border-ink shadow-[1px_1px_0_var(--ink)]" />
              <div className="flex flex-col">
                <span className="font-rubik font-black text-sm sm:text-base text-ink uppercase tracking-tight truncate max-w-[100px] sm:max-w-[150px]">
                  {mySlot === 'p1' ? myName : opponentName} {mySlot === 'p1' ? '(You)' : ''}
                </span>
                <div className="flex items-center gap-1 mt-0.5">
                  {[1, 2, 3].map((h) => {
                    const isAlive = h <= (lives.p1 ?? 3);
                    const isPopping = explodedSlot === 'p1' && h === (lives.p1 ?? 3) + 1;
                    return (
                      <Heart
                        key={h}
                        size={14}
                        strokeWidth={3}
                        className={\`transition-all \${
                          isAlive
                            ? 'text-brand-pink fill-brand-pink drop-shadow-[1px_1px_0_var(--ink)]'
                            : isPopping
                            ? 'text-brand-red bp-heart-popping'
                            : 'text-ink/20 fill-ink/20'
                        }\`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Player 2 Pill (Electric Blue) */}
          <div className="relative mt-8">
            {currentTurn === 'p2' && !isGameOver && (
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-brand-blue text-white text-[10px] sm:text-xs font-black px-3 py-1 rounded-full border-2 border-ink shadow-[2px_2px_0_var(--ink)] rotate-[6deg] whitespace-nowrap z-10 uppercase tracking-widest animate-pulse">
                Your Turn
              </div>
            )}
            <div className="bg-cream border-[3px] border-ink shadow-[4px_4px_0_var(--ink)] rounded-full px-4 sm:px-6 py-2 sm:py-3 flex items-center gap-3">
              <div className="flex flex-col items-end">
                <span className="font-rubik font-black text-sm sm:text-base text-ink uppercase tracking-tight truncate max-w-[100px] sm:max-w-[150px]">
                  {mySlot === 'p2' ? myName : opponentName} {mySlot === 'p2' ? '(You)' : ''}
                </span>
                <div className="flex items-center gap-1 mt-0.5">
                  {[1, 2, 3].map((h) => {
                    const isAlive = h <= (lives.p2 ?? 3);
                    const isPopping = explodedSlot === 'p2' && h === (lives.p2 ?? 3) + 1;
                    return (
                      <Heart
                        key={h}
                        size={14}
                        strokeWidth={3}
                        className={\`transition-all \${
                          isAlive
                            ? 'text-brand-blue fill-brand-blue drop-shadow-[1px_1px_0_var(--ink)]'
                            : isPopping
                            ? 'text-brand-red bp-heart-popping'
                            : 'text-ink/20 fill-ink/20'
                        }\`}
                      />
                    );
                  })}
                </div>
              </div>
              <div className="w-3 h-3 sm:w-4 sm:h-4 rounded-full bg-brand-blue border-2 border-ink shadow-[1px_1px_0_var(--ink)]" />
            </div>
          </div>
        </div>

        {/* The Bomb & Prompt Centerpiece */}
        <div className="relative flex flex-col items-center justify-center mb-8">
          
          {/* Pause Overlay (Semi-transparent) */}
          {status === 'paused' && !isGameOver && (
            <div className="absolute inset-0 z-20 flex items-center justify-center backdrop-blur-sm bg-ink/50 rounded-full scale-[2]">
              <div className="bg-brand-yellow border-[3px] border-ink p-4 rounded-xl shadow-[4px_4px_0_var(--ink)] rotate-2 animate-pulse text-center">
                <AlertTriangle size={32} className="mx-auto mb-2 text-ink" strokeWidth={2.5} />
                <span className="font-rubik font-black text-ink uppercase tracking-tight text-lg">Paused</span>
              </div>
            </div>
          )}

          {/* The Physical Bomb Graphic */}
          <div className="relative">
            {/* Spark (Fuse) */}
            {status === 'playing' && !isGameOver && (
              <div className="absolute -top-6 right-0 z-10 w-6 h-6 bg-[#FFD700] rounded-full border-2 border-ink bp-spark-anim" />
            )}
            {/* The Black Circle */}
            <div 
              className={\`w-32 h-32 sm:w-48 sm:h-48 rounded-full border-[6px] border-ink shadow-[8px_8px_0_var(--ink)] flex items-center justify-center \${
                isUrgent ? 'bg-brand-red bp-bomb-shake' : isWarning ? 'bg-orange-500 bp-bomb-pulse' : 'bg-ink'
              } transition-colors duration-300\`}
            >
              {/* Timer Progress Ring (Fake SVG Ring) */}
              <svg className="absolute inset-0 w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
                <circle
                  cx="50" cy="50" r="44"
                  fill="transparent"
                  stroke="var(--cream)"
                  strokeWidth="8"
                  strokeOpacity="0.2"
                />
                <circle
                  cx="50" cy="50" r="44"
                  fill="transparent"
                  stroke={isUrgent ? "var(--cream)" : "var(--brand-yellow)"}
                  strokeWidth="8"
                  strokeDasharray="276"
                  strokeDashoffset={276 - (276 * timerPercentage) / 100}
                  className="transition-all duration-[50ms] linear"
                />
              </svg>
              
              <div className="text-cream font-mono text-xl sm:text-2xl font-black z-10 tracking-widest drop-shadow-[2px_2px_0_var(--ink)]">
                {secondsLeft}s
              </div>
            </div>
          </div>

          {/* The Yellow Sticky Note Prompt */}
          <div className="absolute -bottom-8 -right-8 sm:-bottom-12 sm:-right-12 bg-brand-yellow border-[4px] border-ink rounded p-3 sm:p-5 shadow-[6px_6px_0_var(--ink)] -rotate-3 z-20 w-32 sm:w-40 flex flex-col items-center justify-center transform hover:rotate-0 transition-transform">
            <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest text-ink/60 mb-1">
              Must Contain
            </span>
            <span className="text-2xl sm:text-4xl font-black tracking-widest text-ink font-mono uppercase text-center break-words max-w-full">
              {currentPrompt}
            </span>
          </div>
        </div>

        {/* Input & Action Area */}
        <section className="w-full max-w-lg flex flex-col items-center gap-2 mt-8 z-30">
          
          {/* Error Feedback Toast */}
          <div className="text-brand-red font-mono font-black text-sm tracking-widest min-h-[1.5rem] text-center drop-shadow-[1px_1px_0_rgba(0,0,0,0.5)] uppercase">
            {errorFeedback && <span>⚠️ {errorFeedback}</span>}
          </div>

          {isMyTurn && !isGameOver ? (
            <form onSubmit={handleSubmit} className="w-full flex gap-3 relative">
              <input
                ref={inputRef}
                type="text"
                value={myInput}
                onChange={handleInputChange}
                placeholder={\`WORD WITH "\${currentPrompt}"...\`}
                disabled={status === 'paused'}
                autoComplete="off"
                autoCorrect="off"
                spellCheck="false"
                className={\`flex-1 min-w-0 bg-cream border-[4px] border-ink rounded-xl px-4 sm:px-6 py-3 sm:py-4 font-mono font-black text-lg sm:text-2xl text-ink placeholder:text-ink/30 uppercase outline-none focus:shadow-[2px_2px_0_var(--ink)] focus:translate-y-1 focus:translate-x-1 shadow-[8px_8px_0_var(--ink)] transition-all \${
                  shakeInput ? 'bp-shake !border-brand-red !bg-brand-red/10 !text-brand-red' : ''
                }\`}
              />
              <button
                type="submit"
                disabled={!myInput.trim() || status === 'paused'}
                className="bg-brand-pink hover:bg-brand-pink/90 text-white font-rubik font-black text-sm sm:text-base uppercase tracking-tight px-6 py-3 sm:py-4 rounded-xl border-[4px] border-ink shadow-[8px_8px_0_var(--ink)] active:translate-x-1 active:translate-y-1 active:shadow-[2px_2px_0_var(--ink)] transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0 flex items-center justify-center gap-2"
              >
                <Send size={20} strokeWidth={3} />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          ) : !isGameOver ? (
            <div className="w-full bg-ink/50 border-[4px] border-dashed border-cream/30 rounded-xl p-4 sm:p-6 text-center">
              <span className="text-xs font-mono font-bold uppercase tracking-widest text-cream/50 block mb-2">
                {opponentName} is typing...
              </span>
              <div className="font-mono text-xl sm:text-2xl font-black text-cream tracking-widest min-h-[2rem] flex items-center justify-center uppercase">
                {partnerInput || <span className="text-cream/20 italic font-medium text-sm">Waiting for input...</span>}
                <span className="inline-block w-3 h-5 bg-cream ml-1 bp-cursor-blink" />
              </div>
            </div>
          ) : null}

          {/* Used Words Row */}
          {usedWords.length > 0 && (
            <div className="w-full mt-6 bg-ink/50 border-[3px] border-ink p-3 rounded-xl shadow-[4px_4px_0_var(--ink)]">
              <div className="text-[10px] sm:text-xs uppercase tracking-widest font-bold text-cream/50 mb-2 flex items-center justify-between">
                <span>Recently Used</span>
                <span>({usedWords.length})</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {usedWords.slice(-8).reverse().map((word, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-1 rounded bg-cream border-2 border-ink text-[10px] sm:text-xs font-mono text-ink font-black uppercase shadow-[2px_2px_0_var(--ink)]"
                  >
                    {word}
                  </span>
                ))}
              </div>
            </div>
          )}

        </section>
      </main>
    </div>
  );
}
`;
    content = content.substring(0, renderStart) + newRender;
    fs.writeFileSync(file, content, 'utf8');
    console.log("Successfully rewritten BombParty.jsx render block.");
} else {
    console.error("Could not find the start of the render block.");
}
