import re

file_path = 'src/components/games/MiniSudokuRace.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update Imports
content = content.replace(
    "import { audioSynth } from '../../utils/audio';\nimport './MiniSudokuRace.css';",
    "import { audioSynth } from '../../utils/audio';\nimport { Info } from 'lucide-react';"
)

# 2. Update State
state_old = "  const [elapsedSeconds, setElapsedSeconds] = useState(0);"
state_new = "  const [elapsedSeconds, setElapsedSeconds] = useState(0);\n  const [showInfo, setShowInfo] = useState(false);"
content = content.replace(state_old, state_new)

# 3. Replace return block
return_block_start = content.find('  return (')
if return_block_start != -1:
    new_return = '''  return (
    <div className="flex min-h-dvh w-full flex-col bg-ink text-cream font-rubik relative overflow-hidden">
      {winner === mySlot && (
        <div className="fixed inset-0 pointer-events-none z-50">
          <Confetti
            width={windowDim.width}
            height={windowDim.height}
            recycle={false}
            numberOfPieces={400}
            gravity={0.15}
            colors={['#D6F24C', '#FC4F49', '#F2EFE9', '#7DD3FC']}
          />
        </div>
      )}

      {/* Header */}
      <header className="flex justify-between items-center px-6 relative z-10 shrink-0 w-full pt-4 pb-2 mx-auto max-w-5xl">
        <div className="flex items-center gap-3">
          <h2 className="font-black uppercase text-2xl tracking-tight text-cream drop-shadow-[2px_2px_0_var(--yellow)]">Mini Sudoku</h2>
          <span className="font-space font-bold bg-cream text-ink px-2 py-0.5 rounded-md border-[2px] border-cream shadow-[2px_2px_0_var(--coral)]">
            ⏱️ {formatTime(elapsedSeconds)}
          </span>
        </div>
        <button
          onClick={onExit}
          className="px-4 py-2 rounded-xl bg-ink border-[3px] border-cream text-cream font-rubik font-black uppercase tracking-wide text-sm hover:bg-cream hover:text-ink transition-colors cursor-pointer shadow-[3px_3px_0_var(--cream)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--cream)]"
        >
          Leave
        </button>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto flex flex-col items-center justify-center px-4 pt-2 pb-20 sm:pb-24 gap-4 sm:gap-6 relative z-10">
        
        {/* Winner Banner */}
        {winner && (
          <div className="bg-ink border-[4px] border-cream p-4 rounded-xl shadow-[8px_8px_0_var(--yellow)] text-center w-full max-w-[320px] mb-2 animate-in fade-in">
            <h3
              className="font-black text-2xl uppercase mb-2"
              style={{ color: winner === mySlot ? 'var(--yellow)' : 'var(--coral)' }}
            >
              {winner === mySlot ? '🏆 You Solved It First!' : `Partner Won (${opponentName})`}
            </h3>
            
            {rematchState === null && (
              <button
                onClick={handleRequestRematch}
                className="w-full rounded-lg bg-coral border-[3px] border-cream px-6 py-3 text-lg font-black uppercase tracking-wide text-ink transition-all shadow-[4px_4px_0_var(--cream)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--cream)]"
              >
                Play Again
              </button>
            )}

            {rematchState === 'requesting' && (
              <p className="text-sm font-bold text-cream animate-pulse mt-2">
                ⏳ Waiting for partner to accept...
              </p>
            )}

            {rematchState === 'incoming' && (
              <div className="flex flex-col items-center gap-2 mt-2">
                <p className="text-sm font-black text-yellow uppercase">
                  Partner wants to play again!
                </p>
                <button
                  onClick={handleRequestRematch}
                  className="w-full rounded-lg bg-yellow border-[3px] border-cream px-6 py-3 text-lg font-black uppercase tracking-wide text-ink transition-all shadow-[4px_4px_0_var(--cream)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--cream)]"
                >
                  Accept ✓
                </button>
              </div>
            )}
          </div>
        )}

        {/* Pills Header with Progress Bars */}
        <div className="flex flex-col w-full max-w-[320px] gap-4 z-20 mx-auto">
          {/* Player 1 Pill */}
          <div className="flex flex-col w-full relative">
            <div className={`flex items-center self-start gap-2 px-2 py-1 mb-1 rounded-full border-[3px] border-cream bg-ink text-cream shadow-[2px_2px_0_var(--coral)] relative z-10 transition-all ${mySlot === 'p1' ? '-translate-y-0.5 shadow-[4px_4px_0_var(--coral)]' : 'opacity-90'}`}>
              <div className="flex items-center justify-center w-3 h-3 rounded-full bg-coral border-2 border-cream"></div>
              <span className="font-black uppercase text-xs truncate max-w-[120px]">{mySlot === 'p1' ? myName : opponentName}</span>
            </div>
            <div className="h-6 w-full bg-ink border-[3px] border-cream rounded-full overflow-hidden shadow-[3px_3px_0_var(--coral)] relative">
              <div 
                className="h-full bg-coral transition-all duration-300 border-r-[3px] border-cream" 
                style={{ width: `${mySlot === 'p1' ? myProgress : theirProgress}%` }}
              ></div>
              <span className="absolute inset-0 flex items-center justify-center text-[12px] font-black text-cream z-10 mix-blend-difference">
                {mySlot === 'p1' ? myProgress : theirProgress}%
              </span>
            </div>
          </div>

          {/* Player 2 Pill */}
          <div className="flex flex-col w-full relative">
            <div className={`flex items-center self-start gap-2 px-2 py-1 mb-1 rounded-full border-[3px] border-cream bg-ink text-cream shadow-[2px_2px_0_var(--yellow)] relative z-10 transition-all ${mySlot === 'p2' ? '-translate-y-0.5 shadow-[4px_4px_0_var(--yellow)]' : 'opacity-90'}`}>
              <div className="flex items-center justify-center w-3 h-3 rounded-full bg-yellow border-2 border-cream"></div>
              <span className="font-black uppercase text-xs truncate max-w-[120px]">{mySlot === 'p2' ? myName : opponentName}</span>
            </div>
            <div className="h-6 w-full bg-ink border-[3px] border-cream rounded-full overflow-hidden shadow-[3px_3px_0_var(--yellow)] relative">
              <div 
                className="h-full bg-yellow transition-all duration-300 border-r-[3px] border-cream" 
                style={{ width: `${mySlot === 'p2' ? myProgress : theirProgress}%` }}
              ></div>
              <span className="absolute inset-0 flex items-center justify-center text-[12px] font-black text-cream z-10 mix-blend-difference">
                {mySlot === 'p2' ? myProgress : theirProgress}%
              </span>
            </div>
          </div>
        </div>

        {/* Board Container */}
        <div className="bg-ink border-[4px] border-cream p-1.5 sm:p-2 rounded-xl shadow-[8px_8px_0_var(--coral)] w-full max-w-[340px] relative z-10">
          <div className="grid grid-cols-6 bg-cream gap-[2px] border-[4px] border-cream rounded-sm">
            {grid.map((row, r) =>
              row.map((cell, c) => {
                const isGiven = puzzle[r][c] !== 0;
                const key = `${r}-${c}`;
                const isError = errors[key];
                const isSelected = selectedCell?.row === r && selectedCell?.col === c;

                const isSameRow = selectedCell?.row === r;
                const isSameCol = selectedCell?.col === c;
                const isSameBlock = selectedCell &&
                  Math.floor(r / 2) === Math.floor(selectedCell.row / 2) &&
                  Math.floor(c / 3) === Math.floor(selectedCell.col / 3);
                const isRelated = (isSameRow || isSameCol || isSameBlock) && !isSelected;

                const isSameDigit = activeValue && cell !== 0 && cell === activeValue && !isSelected;

                // 2x3 block borders
                const addBorderRight = (c + 1) % 3 === 0 && c < 5;
                const addBorderBottom = (r + 1) % 2 === 0 && r < 5;

                let bgClass = 'bg-ink';
                if (isSelected) bgClass = 'bg-yellow';
                else if (isError) bgClass = 'bg-coral';
                else if (isSameDigit) bgClass = 'bg-brand-blue'; 
                else if (isRelated) bgClass = 'bg-[#1A1A1A]';
                else if (isGiven) bgClass = 'bg-[#000]';

                let textClass = 'text-cream font-rubik';
                if (isError) {
                  textClass = 'text-ink font-space font-bold';
                } else if (isSelected || isSameDigit) {
                  textClass = 'text-ink font-rubik';
                } else if (!isGiven) {
                  textClass = 'text-yellow font-space font-bold'; 
                }

                return (
                  <div
                    key={key}
                    onClick={() => handleCellClick(r, c)}
                    className={`w-full aspect-square flex items-center justify-center cursor-pointer text-2xl sm:text-3xl transition-colors ${bgClass} ${textClass} ${addBorderRight ? 'border-r-[3px] border-r-cream' : ''} ${addBorderBottom ? 'border-b-[3px] border-b-cream' : ''}`}
                  >
                    {cell !== 0 ? cell : ''}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Chunky Numpad */}
        <div className="flex flex-wrap justify-center gap-2 max-w-[340px] w-full z-10 px-2 mt-2">
          {[1, 2, 3, 4, 5, 6].map(num => (
            <button
              key={num}
              disabled={!selectedCell || puzzle[selectedCell.row][selectedCell.col] !== 0 || !!winner}
              onClick={() => handleNumberPadClick(num)}
              className="w-[28%] sm:w-[30%] min-w-[45px] h-12 sm:h-14 bg-ink border-[3px] border-cream rounded-lg shadow-[3px_3px_0_var(--cream)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--cream)] flex items-center justify-center font-rubik font-black text-xl text-cream disabled:opacity-100 disabled:shadow-none disabled:translate-x-[3px] disabled:translate-y-[3px] disabled:bg-[#1A1A1A] disabled:text-cream/30 disabled:border-cream/50 transition-all"
            >
              {num}
            </button>
          ))}
          <button
            disabled={!selectedCell || puzzle[selectedCell.row][selectedCell.col] !== 0 || !!winner}
            onClick={() => handleNumberPadClick(0)}
            className="w-[88%] sm:w-[93%] h-12 sm:h-14 bg-coral border-[3px] border-cream rounded-lg shadow-[3px_3px_0_var(--cream)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--cream)] flex items-center justify-center font-rubik font-black text-lg text-ink disabled:opacity-100 disabled:shadow-none disabled:translate-x-[3px] disabled:translate-y-[3px] disabled:bg-[#8A3A3A] disabled:text-ink/50 disabled:border-cream/50 transition-all mt-1"
          >
            ERASE
          </button>
        </div>
      </main>

      {/* Info Button - Bottom Left */}
      <button
        onClick={() => setShowInfo(true)}
        className="fixed bottom-6 left-6 z-50 w-12 h-12 rounded-full bg-ink border-[3px] border-cream flex items-center justify-center shadow-[4px_4px_0_var(--yellow)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--yellow)] transition-all cursor-pointer"
        aria-label="How to play"
      >
        <Info className="w-6 h-6 text-cream" strokeWidth={3} />
      </button>

      {/* Info Modal */}
      {showInfo && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm">
          <div className="bg-ink border-[4px] border-cream rounded-2xl p-6 max-w-sm w-full shadow-[8px_8px_0_var(--coral)] relative">
            <button 
              onClick={() => setShowInfo(false)}
              className="absolute -top-3 -right-3 w-10 h-10 bg-yellow border-[3px] border-cream rounded-full flex items-center justify-center shadow-[4px_4px_0_var(--cream)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_var(--cream)] cursor-pointer z-10"
            >
              <span className="font-black text-xl text-ink leading-none mb-1">x</span>
            </button>
            <h3 className="font-black text-2xl uppercase mb-4 text-cream">How to Play</h3>
            <ul className="space-y-3 font-rubik font-medium text-cream">
              <li className="flex items-start gap-2">
                <span className="text-yellow font-black mt-0.5">•</span>
                <span>Select a cell and use the numpad or your keyboard to enter a digit (1-6).</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-coral font-black mt-0.5">•</span>
                <span>Each row, column, and 2x3 block must contain the digits 1-6 exactly once.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-brand-blue font-black mt-0.5">•</span>
                <span>Race against your opponent to fill the board correctly!</span>
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
'''
    content = content[:return_block_start] + new_return

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
