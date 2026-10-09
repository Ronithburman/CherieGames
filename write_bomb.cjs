const fs = require('fs');
const path = require('path');

const targetFile = path.join(__dirname, 'src', 'components', 'games', 'BombParty.jsx');
const content = fs.readFileSync(targetFile, 'utf8');

const originalLogicBlock = content.substring(0, content.indexOf('return ('));

const newRender = `return (
    <div className="w-full h-full min-h-[calc(100vh-80px)] bg-purple-500 bg-[linear-gradient(to_right,#00000015_1px,transparent_1px),linear-gradient(to_bottom,#00000015_1px,transparent_1px)] bg-[size:40px_40px] flex flex-col font-rubik relative overflow-hidden select-none">
      
      {/* HEADER */}
      <header className="w-full p-4 sm:p-6 flex items-center justify-between z-20 shrink-0">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-ink tracking-tighter uppercase drop-shadow-md">
          Bomb Party
        </h1>
        <button
          onClick={onLeave}
          className="font-rubik font-black text-xs sm:text-sm uppercase tracking-tight px-4 py-2 sm:px-6 sm:py-3 bg-cream text-ink border-[4px] border-ink rounded-xl shadow-[4px_4px_0_var(--ink)] hover:translate-y-1 hover:translate-x-1 hover:shadow-[0_0_0_var(--ink)] transition-all active:scale-95 z-50"
        >
          Leave Game
        </button>
      </header>

      {/* MAIN PLAY AREA */}
      <main className="flex-1 w-full max-w-3xl mx-auto flex flex-col items-center justify-center p-4 sm:p-6 gap-6 relative z-10">
        
        {/* PLAYER 2 PILL (Opponent) */}
        {players.filter(p => p.id !== currentUser.id).map(player => {
          const isTurn = gameState?.currentTurn === player.id;
          const lives = gameState?.lives?.[player.id] ?? 3;

          return (
            <div key={player.id} className="relative z-30 mb-auto mt-4 sm:mt-8">
              {isTurn && (
                <div className="absolute -top-6 -right-4 bg-yellow text-ink text-xs sm:text-sm font-black px-3 py-1 rounded-md border-2 border-ink shadow-[2px_2px_0_var(--ink)] rotate-[12deg] z-40">
                  THEIR TURN
                </div>
              )}
              <div className={\`flex items-center gap-4 \${isTurn ? 'bg-cream' : 'bg-cream/80'} border-[4px] border-ink rounded-full p-2 sm:p-3 pr-6 sm:pr-8 shadow-[6px_6px_0_var(--ink)] transition-all transform \${isTurn ? 'scale-105' : 'scale-100'}\`}>
                <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-full border-[3px] border-ink overflow-hidden shrink-0 bg-blue-400">
                  <img
                    src={player.photoURL || \`https://api.dicebear.com/7.x/avataaars/svg?seed=\${player.id}\`}
                    alt={player.displayName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-col min-w-[100px]">
                  <span className="font-black text-sm sm:text-base text-ink uppercase truncate max-w-[120px] sm:max-w-[150px]">
                    {player.displayName.split(' ')[0]}
                  </span>
                  <div className="flex gap-1 mt-1">
                    {[...Array(3)].map((_, i) => (
                      <Heart 
                        key={i} 
                        size={14} 
                        className={\`\${i < lives ? 'fill-blue-500 text-blue-500' : 'fill-transparent text-ink/30'} stroke-[3]\`} 
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* BOMB CENTERPIECE */}
        <div className="relative flex flex-col items-center justify-center my-8 sm:my-12">
          
          {/* Physical Bomb Graphic */}
          <div className="relative">
            
            {/* The Spark (Fuse) Animation Container */}
            {status === 'playing' && !isGameOver && (
              <div 
                className="absolute inset-[-15px] sm:inset-[-20px] rounded-full z-10 pointer-events-none"
                style={{ 
                  animation: \`spin \${turnDurationMs}ms linear infinite\`,
                  animationPlayState: (isGameOver || status !== 'playing') ? 'paused' : 'running'
                }}
              >
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-6 sm:w-8 sm:h-8 bg-[#FACC15] rounded-full border-[3px] border-ink shadow-[2px_2px_0_var(--ink)] bp-spark-flicker" />
              </div>
            )}
            
            {/* The Bomb Itself */}
            <div 
              className={\`relative w-40 h-40 sm:w-56 sm:h-56 rounded-full border-[8px] border-ink flex items-center justify-center \${
                isUrgent ? 'bg-red-500 bp-bomb-shake shadow-[4px_4px_0_var(--ink)]' : 'bg-ink shadow-[8px_8px_0_var(--ink)]'
              } transition-all duration-150 z-20\`}
            >
              <div className={\`font-mono text-5xl sm:text-7xl font-black z-30 tracking-widest \${isUrgent ? 'text-ink' : 'text-cream'}\`}>
                {Math.ceil(remainingMs / 1000)}
              </div>
            </div>
          </div>

          {/* Sticky Note Prompt */}
          <div className="relative bg-yellow border-[4px] border-ink rounded-xl p-4 sm:p-6 shadow-[6px_6px_0_var(--ink)] -rotate-3 min-w-[160px] flex flex-col items-center justify-center transform hover:rotate-0 transition-transform z-30 mt-6 sm:mt-10">
            {/* Red Thumbtack */}
            <div className="absolute -top-3 w-5 h-5 bg-red-500 rounded-full border-[3px] border-ink shadow-[2px_2px_0_var(--ink)] z-40" />
            <span className="text-6xl sm:text-7xl font-black tracking-widest text-ink font-mono uppercase text-center break-words max-w-full">
              {currentPrompt}
            </span>
          </div>

        </div>

        {/* INPUT AREA (Sticky to bottom above player) */}
        <div className="w-full max-w-md mx-auto flex flex-col gap-3 z-40 mt-auto">
          {status === 'playing' && !isGameOver ? (
            <form onSubmit={handlePlayWord} className="w-full flex gap-3 sm:gap-4 relative">
              <input
                ref={inputRef}
                type="text"
                value={myInput}
                onChange={handleInputChange}
                placeholder="TYPE WORD..."
                maxLength={30}
                className={\`flex-1 min-w-0 bg-cream border-[4px] border-ink rounded-xl px-4 py-3 sm:py-4 font-mono font-black text-xl sm:text-2xl text-ink placeholder:text-ink/30 uppercase outline-none transition-all \${
                  shakeInput ? 'bp-shake !border-red-500 !bg-red-500/10 !text-red-500' : 'focus:shadow-[2px_2px_0_var(--ink)] focus:translate-y-1 focus:translate-x-1 shadow-[6px_6px_0_var(--ink)]'
                }\`}
              />
              
              <button
                type="submit"
                disabled={!myInput.trim()}
                className={\`font-rubik font-black shrink-0 w-14 sm:w-16 flex items-center justify-center rounded-xl border-[4px] border-ink transition-all \${
                  myInput.trim() 
                    ? 'bg-green-400 hover:bg-green-300 text-ink shadow-[6px_6px_0_var(--ink)] active:translate-x-1 active:translate-y-1 active:shadow-[2px_2px_0_var(--ink)]' 
                    : 'bg-zinc-300 text-ink/30 shadow-none translate-x-1 translate-y-1 cursor-not-allowed'
                }\`}
              >
                <Send size={28} strokeWidth={3} className={myInput.trim() ? "animate-pulse" : ""} />
              </button>
            </form>
          ) : (
             <div className="h-16"></div>
          )}
        </div>

        {/* PLAYER 1 PILL (You) */}
        <div className="relative z-30 mt-4 mb-4 sm:mb-8">
          {gameState?.currentTurn === currentUser.id && status === 'playing' && !isGameOver && (
            <div className="absolute -top-6 -right-4 bg-yellow text-ink text-xs sm:text-sm font-black px-3 py-1 rounded-md border-2 border-ink shadow-[2px_2px_0_var(--ink)] rotate-[12deg] z-40">
              YOUR TURN
            </div>
          )}
          <div className={\`flex items-center gap-4 \${gameState?.currentTurn === currentUser.id ? 'bg-cream' : 'bg-cream/80'} border-[4px] border-ink rounded-full p-2 sm:p-3 pr-6 sm:pr-8 shadow-[6px_6px_0_var(--ink)] transition-all transform \${gameState?.currentTurn === currentUser.id ? 'scale-105' : 'scale-100'}\`}>
            <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-full border-[3px] border-ink overflow-hidden shrink-0 bg-pink-400">
              <img
                src={currentUser.photoURL || \`https://api.dicebear.com/7.x/avataaars/svg?seed=\${currentUser.id}\`}
                alt={currentUser.displayName}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-col min-w-[100px]">
              <span className="font-black text-sm sm:text-base text-ink uppercase truncate max-w-[120px] sm:max-w-[150px]">
                {currentUser.displayName.split(' ')[0]} <span className="text-ink/50 text-xs">(YOU)</span>
              </span>
              <div className="flex gap-1 mt-1">
                {[...Array(3)].map((_, i) => {
                  const myLives = gameState?.lives?.[currentUser.id] ?? 3;
                  return (
                    <Heart 
                      key={i} 
                      size={14} 
                      className={\`\${i < myLives ? 'fill-pink-500 text-pink-500' : 'fill-transparent text-ink/30'} stroke-[3]\`} 
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>

      </main>

      {/* ABSOLUTE OVERLAYS (Errors, Game Over, Tooltips) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-50">
        {wordError && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-red-500 text-ink px-6 py-3 rounded-xl border-[4px] border-ink shadow-[6px_6px_0_var(--ink)] font-rubik font-black text-lg sm:text-xl uppercase rotate-[-5deg] animate-bounce whitespace-nowrap">
            {wordError}
          </div>
        )}

        {isGameOver && (
          <div className="absolute inset-0 bg-ink/80 flex items-center justify-center p-4 backdrop-blur-sm pointer-events-auto">
            <div className="bg-cream border-[8px] border-ink rounded-3xl p-8 sm:p-12 shadow-[16px_16px_0_var(--ink)] flex flex-col items-center max-w-lg w-full transform -rotate-2">
              <h2 className="text-5xl sm:text-6xl font-black text-ink uppercase mb-2 text-center drop-shadow-sm">Game Over!</h2>
              <div className="text-2xl sm:text-3xl font-black text-purple-600 uppercase mb-8 text-center bg-yellow px-4 py-2 border-4 border-ink shadow-[4px_4px_0_var(--ink)] -rotate-2 mt-4">
                {gameState?.winner === currentUser.id ? 'You Won!' : 'You Lost!'}
              </div>
              <button
                onClick={onLeave}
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
};

export default BombParty;
`;

const finalFile = originalLogicBlock + newRender;

fs.writeFileSync(targetFile, finalFile, 'utf8');
console.log('Successfully wrote the entire file cleanly.');
