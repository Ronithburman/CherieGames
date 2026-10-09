import fs from 'fs';
import path from 'path';

const file = path.join(process.cwd(), 'src', 'components', 'games', 'BombParty.jsx');
const content = fs.readFileSync(file, 'utf8');

// Find the index of the main `return (`. It's preceded by space/newline in the main function.
// Or just use lastIndexOf('return (');
const returnIndex = content.lastIndexOf('return (');
if (returnIndex === -1) {
  console.error('Could not find return (');
  process.exit(1);
}

const logicPart = content.substring(0, returnIndex);

const newRender = `return (
    <div className="flex min-h-dvh w-full flex-col bg-[#A855F7] text-ink font-rubik relative overflow-hidden">
      
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.1]" style={{
        backgroundImage: 'linear-gradient(var(--ink) 1px, transparent 1px), linear-gradient(90deg, var(--ink) 1px, transparent 1px)',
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

      {/* Info Modal */}
      {showInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm">
          <div className="bg-cream border-[4px] border-ink shadow-[8px_8px_0_var(--ink)] rounded-2xl p-6 max-w-sm w-full relative transform -rotate-1">
            <button 
              onClick={() => setShowInfo(false)}
              className="absolute -top-3 -right-3 w-10 h-10 bg-pink text-white rounded-full border-[3px] border-ink shadow-[4px_4px_0_var(--ink)] flex items-center justify-center hover:-translate-y-1 hover:shadow-[6px_6px_0_var(--ink)] active:translate-y-0 active:shadow-[0px_0px_0_var(--ink)] transition-all"
            >
              <X size={20} strokeWidth={3} />
            </button>
            <h3 className="font-rubik text-2xl font-black text-ink uppercase mb-4 tracking-tight">How to Play</h3>
            <ul className="space-y-3 font-mono text-sm text-ink/80 font-bold">
              <li className="flex gap-2">
                <span className="text-pink">1.</span>
                Look at the letters on the yellow sticky note.
              </li>
              <li className="flex gap-2">
                <span className="text-pink">2.</span>
                Type a valid English word containing those letters in order.
              </li>
              <li className="flex gap-2">
                <span className="text-pink">3.</span>
                Hit Enter or click Send before the bomb explodes!
              </li>
              <li className="flex gap-2">
                <span className="text-pink">4.</span>
                Don&apos;t reuse words that have already been played.
              </li>
              <li className="flex gap-2">
                <span className="text-pink">5.</span>
                Lose all 3 lives and it&apos;s GAME OVER!
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="flex justify-between items-center px-6 relative z-10 shrink-0 w-full pt-4 pb-2 mx-auto max-w-5xl">
        <h2 className="font-black uppercase text-2xl tracking-tight text-ink">Bomb Party</h2>
        <button
          onClick={onExit}
          className="px-4 py-2 rounded-xl bg-cream border-[3px] border-ink text-ink font-rubik font-black uppercase tracking-wide text-sm hover:bg-yellow transition-colors cursor-pointer shadow-[3px_3px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)]"
        >
          Leave Game
        </button>
      </header>

      {/* Main Game Arena */}
      <main className="flex-1 w-full max-w-5xl mx-auto flex flex-col lg:flex-row items-center justify-center p-4 gap-8 lg:gap-12 relative z-10">
        
        {/* Player 2 Pill (Top/Right) */}
        <div className={\`flex items-center gap-3 shrink-0 order-1 lg:order-3 z-20 px-4 py-2 rounded-full border-[3px] border-ink bg-cream text-ink shadow-[4px_4px_0_var(--ink)] transition-all duration-200 ease-out relative \${currentTurn === 'p2' && !isGameOver ? '-translate-y-2 shadow-[8px_8px_0_var(--ink)] border-cyan-400' : 'opacity-80 grayscale-[20%]'}\`}>
          <div className="flex flex-col items-end mr-2">
            <span className="font-rubik font-black text-sm sm:text-base text-ink uppercase tracking-tight truncate max-w-[100px] sm:max-w-[150px]">
              {p2DisplayName}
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
                        ? 'text-cyan-400 fill-cyan-400 drop-shadow-[1px_1px_0_var(--ink)]'
                        : isPopping
                        ? 'text-red-500 bp-heart-popping'
                        : 'text-ink/20 fill-ink/20'
                    }\`}
                  />
                );
              })}
            </div>
          </div>
          <div className="flex items-center justify-center w-10 h-10 rounded-full border-2 border-ink bg-cyan-400 text-ink">
            <span className="w-3 h-3 bg-ink rounded-full" />
          </div>
          {currentTurn === 'p2' && !isGameOver && (
            <div className="absolute -top-3 -right-2 bg-yellow text-ink font-black text-[10px] uppercase px-2 py-0.5 border-2 border-ink shadow-[2px_2px_0_var(--ink)] rotate-[8deg] z-10">
              {mySlot === 'p2' ? 'YOUR TURN' : 'TURN'}
            </div>
          )}
        </div>

        {/* The Bomb & Prompt Centerpiece */}
        <div className="relative flex flex-col items-center justify-center order-2 w-full max-w-[320px]">
          
          {/* Pause Overlay (Semi-transparent) */}
          {status === 'paused' && !isGameOver && (
            <div className="absolute inset-0 z-20 flex items-center justify-center backdrop-blur-sm bg-ink/50 rounded-full scale-[2]">
              <div className="bg-yellow border-[3px] border-ink p-4 rounded-xl shadow-[4px_4px_0_var(--ink)] rotate-2 animate-pulse text-center">
                <AlertTriangle size={32} className="mx-auto mb-2 text-ink" strokeWidth={2.5} />
                <span className="font-rubik font-black text-ink uppercase tracking-tight text-lg">Paused</span>
              </div>
            </div>
          )}

          {/* The Physical Bomb Graphic */}
          <div className="relative mb-6">
            {/* Spark (Fuse) */}
            {status === 'playing' && !isGameOver && (
              <div className="absolute -top-6 right-0 z-10 w-6 h-6 bg-[#FFD700] rounded-full border-2 border-ink bp-spark-anim" />
            )}
            {/* The Black Circle */}
            <div 
              className={\`w-40 h-40 sm:w-56 sm:h-56 rounded-full border-[6px] border-ink shadow-[8px_8px_0_var(--ink)] flex items-center justify-center \${
                isUrgent ? 'bg-red-500 bp-bomb-shake' : isWarning ? 'bg-orange-500 bp-bomb-pulse' : 'bg-ink'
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
                  stroke={isUrgent ? "var(--cream)" : "var(--yellow)"}
                  strokeWidth="8"
                  strokeDasharray="276"
                  strokeDashoffset={276 - (276 * timerPercentage) / 100}
                  className="transition-all duration-[50ms] linear"
                />
              </svg>
              
              <div className="text-cream font-mono text-2xl sm:text-3xl font-black z-10 tracking-widest drop-shadow-[2px_2px_0_var(--ink)]">
                {secondsLeft}s
              </div>
            </div>
          </div>

          {/* The Yellow Sticky Note Prompt */}
          <div className="bg-yellow border-[4px] border-ink rounded-lg p-3 sm:p-5 shadow-[6px_6px_0_var(--ink)] -rotate-2 min-w-[140px] flex flex-col items-center justify-center transform hover:rotate-0 transition-transform z-10 mt-[-20px]">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-ink/70 mb-1">
              PROMPT
            </span>
            <span className="text-4xl sm:text-5xl font-black tracking-widest text-ink font-mono uppercase text-center break-words max-w-full">
              {currentPrompt}
            </span>
          </div>

          {/* Input & Action Area */}
          <div className="w-full flex flex-col items-center gap-2 mt-8 z-30">
            {/* Error Feedback Toast */}
            <div className="text-red-500 font-mono font-black text-sm tracking-widest min-h-[1.5rem] text-center drop-shadow-[1px_1px_0_rgba(0,0,0,0.5)] uppercase">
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
                  maxLength={30}
                  className={\`flex-1 min-w-0 bg-cream border-[4px] border-ink rounded-xl px-4 sm:px-6 py-3 sm:py-4 font-mono font-black text-lg sm:text-2xl text-ink placeholder:text-ink/30 uppercase outline-none focus:shadow-[2px_2px_0_var(--ink)] focus:translate-y-1 focus:translate-x-1 shadow-[8px_8px_0_var(--ink)] transition-all \${
                    shakeInput ? 'bp-shake !border-red-500 !bg-red-500/10 !text-red-500' : ''
                  }\`}
                />
                <button
                  type="submit"
                  disabled={!myInput.trim()}
                  className="bg-pink hover:bg-pink/90 text-white font-rubik font-black text-sm sm:text-base uppercase tracking-tight px-6 py-3 sm:py-4 rounded-xl border-[4px] border-ink shadow-[8px_8px_0_var(--ink)] active:translate-x-1 active:translate-y-1 active:shadow-[2px_2px_0_var(--ink)] transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0 flex items-center justify-center gap-2"
                >
                  <Send size={20} strokeWidth={3} className={myInput.trim() ? "animate-pulse" : ""} />
                </button>
              </form>
            ) : (
              <div className="w-full bg-cream/50 border-[4px] border-ink/50 rounded-xl px-4 sm:px-6 py-3 sm:py-4 font-mono font-black text-lg sm:text-2xl text-ink/50 text-center uppercase shadow-[4px_4px_0_rgba(14,10,31,0.2)]">
                {isGameOver ? 'Game Over' : \`WAITING FOR \${currentTurn === 'p1' ? p1DisplayName : p2DisplayName}...\`}
              </div>
            )}
            
            {partnerInput && !isMyTurn && !isGameOver && (
              <div className="absolute -bottom-8 left-0 right-0 text-center font-mono text-sm font-bold text-ink/60 uppercase tracking-widest truncate">
                Typing: {partnerInput}...
              </div>
            )}
          </div>
        </div>

        {/* Player 1 Pill (Bottom/Left) */}
        <div className={\`flex items-center gap-3 shrink-0 order-3 lg:order-1 z-20 px-4 py-2 rounded-full border-[3px] border-ink bg-cream text-ink shadow-[4px_4px_0_var(--ink)] transition-all duration-200 ease-out relative \${currentTurn === 'p1' && !isGameOver ? '-translate-y-2 shadow-[8px_8px_0_var(--ink)] border-pink' : 'opacity-80 grayscale-[20%]'}\`}>
          <div className="flex items-center justify-center w-10 h-10 rounded-full border-2 border-ink bg-pink text-white">
            <span className="w-3 h-3 bg-ink rounded-full" />
          </div>
          <div className="flex flex-col ml-2">
            <span className="font-rubik font-black text-sm sm:text-base text-ink uppercase tracking-tight truncate max-w-[100px] sm:max-w-[150px]">
              {p1DisplayName}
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
                        ? 'text-pink fill-pink drop-shadow-[1px_1px_0_var(--ink)]'
                        : isPopping
                        ? 'text-red-500 bp-heart-popping'
                        : 'text-ink/20 fill-ink/20'
                    }\`}
                  />
                );
              })}
            </div>
          </div>
          {currentTurn === 'p1' && !isGameOver && (
            <div className="absolute -top-3 -right-2 bg-yellow text-ink font-black text-[10px] uppercase px-2 py-0.5 border-2 border-ink shadow-[2px_2px_0_var(--ink)] rotate-[8deg] z-10">
              {mySlot === 'p1' ? 'YOUR TURN' : 'TURN'}
            </div>
          )}
        </div>
      </main>

      {/* Info Button */}
      <button
        onClick={() => setShowInfo(true)}
        className="absolute bottom-4 left-4 lg:bottom-8 lg:left-8 w-12 h-12 bg-cream text-ink rounded-full border-[3px] border-ink shadow-[4px_4px_0_var(--ink)] flex items-center justify-center hover:-translate-y-1 hover:shadow-[6px_6px_0_var(--ink)] active:translate-y-1 active:shadow-[2px_2px_0_var(--ink)] transition-all z-20"
        aria-label="How to play"
      >
        <Info size={24} strokeWidth={2.5} />
      </button>

    </div>
  );
}
`;

fs.writeFileSync(file, logicPart + newRender);
console.log('Rebuilt BombParty.jsx correctly this time!');
