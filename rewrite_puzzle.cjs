const fs = require('fs');
const file = 'src/components/games/SlidingPuzzle.jsx';
let content = fs.readFileSync(file, 'utf8');

// 1. Replace imports
content = content.replace(
  "import Confetti from 'react-confetti';\nimport { Eye, EyeOff } from 'lucide-react';",
  "import { Eye, EyeOff } from 'lucide-react';\nimport GameOverlay from '../ui/GameOverlay';"
);

// 2. Remove windowDim
content = content.replace(
  /\s*\/\/ Window dimensions for Confetti[\s\S]*?window\.removeEventListener\('resize', handleResize\);\n  }, \[\]\);/m,
  ''
);

// 3. Replace the entire return block
const returnStartIndex = content.indexOf('  return (\n    <div className="flex min-h-dvh');
if (returnStartIndex !== -1) {
  const newReturn = `  return (
    <div className="flex min-h-dvh flex-col bg-[#A78BFA] bg-[linear-gradient(to_right,#00000015_1px,transparent_1px),linear-gradient(to_bottom,#00000015_1px,transparent_1px)] bg-[size:40px_40px] text-ink font-rubik select-none relative overflow-hidden">
      
      {/* GameOverlay handles Confetti and Winner Modal */}
      <GameOverlay 
        winner={winner}
        mySlot={mySlot}
        myName={myName}
        opponentName={opponentName}
        isDraw={false}
        rematchState={rematchState}
        onRequestRematch={handleRequestRematch}
        onAcceptRematch={handleAcceptRematch}
        onExit={onExit}
      />

      {/* Header */}
      <header className="flex justify-between items-center px-4 sm:px-6 relative z-10 shrink-0 w-full pt-4 pb-2 mx-auto max-w-xl">
        <h2 className="font-black uppercase text-xl sm:text-2xl tracking-tight text-ink drop-shadow-sm flex items-center gap-2">
          🧩 Sliding <span className="hidden xs:inline">Puzzle</span> 
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest px-2 py-1 rounded-sm bg-ink text-cream -translate-y-1">
            {isRace ? 'Race' : 'Co-op'}
          </span>
        </h2>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => setShowNumbers(prev => !prev)}
            title={showNumbers ? 'Hide tile numbers' : 'Show tile numbers'}
            className="flex items-center justify-center rounded-xl px-3 py-2 bg-yellow border-[3px] border-ink text-ink shadow-[3px_3px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)] hover:brightness-110 transition-all font-black text-xs uppercase"
          >
            {showNumbers ? <EyeOff size={16} className="mr-1" /> : <Eye size={16} className="mr-1" />}
            <span className="hidden xs:inline">{showNumbers ? 'Hide #' : 'Show #'}</span>
          </button>

          <button
            onClick={onExit}
            className="px-3 py-2 rounded-xl bg-cream border-[3px] border-ink text-ink font-black uppercase tracking-wide text-xs hover:bg-coral transition-colors cursor-pointer shadow-[3px_3px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)]"
          >
            Leave
          </button>
        </div>
      </header>

      {/* Score / Status bar */}
      <div className="w-full px-4 py-2 sm:py-4 z-10">
        <div className="max-w-xl mx-auto flex flex-col items-center justify-center">
          {isRace ? (
            /* Race Mode Header */
            <div className="w-full flex items-center justify-between gap-4 bg-cream border-[4px] border-ink p-3 rounded-xl shadow-[4px_4px_0_var(--ink)]">
              {/* My Progress */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs sm:text-sm font-black uppercase tracking-tight mb-1">
                  <span className="truncate pr-2">You ({myName})</span>
                  <span className="shrink-0">{myProgressData.percent}%</span>
                </div>
                <div className="h-4 w-full rounded-full bg-ink overflow-hidden border-2 border-ink">
                  <div
                    className="h-full bg-yellow transition-all duration-300"
                    style={{ width: \`\${myProgressData.percent}%\` }}
                  />
                </div>
              </div>

              <div className="font-black text-ink text-xl">VS</div>

              {/* Opponent Progress */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs sm:text-sm font-black uppercase tracking-tight mb-1">
                  <span className="truncate pr-2">{opponentName}</span>
                  <span className="shrink-0">{opponentProgressData.percent}%</span>
                </div>
                <div className="h-4 w-full rounded-full bg-ink overflow-hidden border-2 border-ink">
                  <div
                    className="h-full bg-coral transition-all duration-300"
                    style={{ width: \`\${opponentProgressData.percent}%\` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            /* Co-op Mode Header */
            <div className="inline-flex bg-yellow border-[4px] border-ink shadow-[4px_4px_0_var(--ink)] rounded-xl px-4 sm:px-6 py-2 sm:py-3 -rotate-1 items-center justify-center gap-6">
              <div className="flex flex-col items-center">
                <span className="text-[10px] font-bold uppercase tracking-widest text-ink/70">Time</span>
                <span className="font-black text-xl sm:text-2xl text-ink leading-none">{formatTime(elapsedSeconds)}</span>
              </div>
              <div className="w-1 h-8 bg-ink rounded-full" />
              <div className="flex flex-col items-center">
                <span className="text-[10px] font-bold uppercase tracking-widest text-ink/70">Solved</span>
                <span className="font-black text-xl sm:text-2xl text-ink leading-none">{currentProgress.percent}%</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Puzzle Area */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 z-10 w-full relative pb-10">
        
        {/* Puzzle Board Container */}
        <div className="w-full max-w-[340px] sm:max-w-[420px] aspect-square rounded-2xl bg-cream p-3 sm:p-4 border-[6px] sm:border-[8px] border-ink shadow-[8px_8px_0_var(--ink)] sm:shadow-[16px_16px_0_var(--ink)] relative">
          <div className="grid grid-cols-4 grid-rows-4 gap-1.5 sm:gap-2 w-full h-full">
            {board.map((tileValue, currentIndex) => {
              if (tileValue === 0) {
                // Empty blank tile space
                return (
                  <div
                    key="blank"
                    className="w-full h-full rounded-xl border-[3px] border-dashed border-ink/30 bg-transparent flex items-center justify-center"
                  >
                  </div>
                );
              }

              // Original row and col for this tile (1-indexed value 1..15)
              const originalIndex = tileValue - 1; // 0..14
              const origRow = Math.floor(originalIndex / GRID_SIZE);
              const origCol = originalIndex % GRID_SIZE;

              // Check if movable
              const isMovable = canMove(currentIndex, blankIdx);
              const isPlacedCorrectly = tileValue === currentIndex + 1;

              // CSS Background coordinates for slicing the source image
              const bgPosX = (origCol / (GRID_SIZE - 1)) * 100;
              const bgPosY = (origRow / (GRID_SIZE - 1)) * 100;

              return (
                <button
                  key={tileValue}
                  onClick={() => handleTileClick(currentIndex)}
                  disabled={!isMovable || !!winner}
                  className={\`relative w-full h-full rounded-xl overflow-hidden transition-all duration-200 touch-manipulation select-none border-[3px] border-ink \${
                    isMovable
                      ? 'cursor-pointer hover:shadow-[4px_4px_0_var(--ink)] hover:-translate-y-[2px] hover:-translate-x-[2px] hover:brightness-110'
                      : 'cursor-default opacity-100 shadow-[2px_2px_0_var(--ink)]'
                  }\`}
                  style={{
                    backgroundImage: activeImageUrl ? \`url(\${activeImageUrl})\` : undefined,
                    backgroundSize: '400% 400%',
                    backgroundPosition: \`\${bgPosX}% \${bgPosY}%\`,
                    backgroundColor: activeImageUrl ? '#222' : 'var(--coral)',
                  }}
                >
                  {/* Subtle number pill for orientation/accessibility */}
                  {showNumbers && (
                    <div
                      className={\`absolute top-1 left-1 px-1.5 py-0.5 rounded shadow-[2px_2px_0_var(--ink)] border-2 border-ink text-[10px] sm:text-xs font-black uppercase \${
                        isPlacedCorrectly
                          ? 'bg-yellow text-ink'
                          : 'bg-cream text-ink'
                      }\`}
                    >
                      {tileValue}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

      </main>

      {/* Decorative Neo-Brutalist Sticker */}
      <div className="absolute bottom-6 right-6 md:bottom-12 md:right-12 pointer-events-none rotate-12 z-0 hidden sm:block">
        <div className="bg-coral border-[3px] border-ink shadow-[4px_4px_0_var(--ink)] px-4 py-2 font-black text-ink uppercase tracking-tight text-sm">
          {isRace ? 'Go Fast!' : 'Teamwork!'}
        </div>
      </div>
    </div>
  );
}
`;
  
  content = content.substring(0, returnStartIndex) + newReturn;
  fs.writeFileSync(file, content);
  console.log('Successfully updated SlidingPuzzle.jsx');
} else {
  console.error('Could not find the return statement start.');
}
