const fs = require('fs');
const file = 'src/components/games/SlidingPuzzle.jsx';
let content = fs.readFileSync(file, 'utf8');

// 1. Add showInfo state
content = content.replace(
  '  const [showNumbers, setShowNumbers] = useState(true);',
  '  const [showNumbers, setShowNumbers] = useState(true);\n  const [showInfo, setShowInfo] = useState(false);'
);

// 2. Change layout to center both score bar and puzzle board
const oldScoreBarStart = `{/* Score / Status bar */}
      <div className="w-full px-4 py-2 sm:py-4 z-10">
        <div className="max-w-xl mx-auto flex flex-col items-center justify-center">`;
        
const newScoreBarStart = `{/* Main Container for vertical centering */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 z-10 w-full relative pb-10 gap-8 sm:gap-12">
        {/* Score / Status bar */}
        <div className="w-full max-w-xl mx-auto flex flex-col items-center justify-center">`;

content = content.replace(oldScoreBarStart, newScoreBarStart);

const oldScoreBarEnd = `              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Puzzle Area */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 z-10 w-full relative pb-10">
        
        {/* Puzzle Board Container */}`;
        
const newScoreBarEnd = `              </div>
            </div>
          )}
        </div>

        {/* Puzzle Board Container */}`;

content = content.replace(oldScoreBarEnd, newScoreBarEnd);


// 3. Add Info button and modal at the end
const infoButtonCode = `      {/* Info Button - Bottom Left */}
      <button
        onClick={() => setShowInfo(true)}
        className="fixed bottom-6 left-6 z-50 w-12 h-12 rounded-full bg-yellow border-[3px] border-ink flex items-center justify-center shadow-[4px_4px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)] transition-all cursor-pointer"
        aria-label="How to play"
      >
        <span className="font-black text-2xl text-ink">?</span>
      </button>

      {/* Info Modal */}
      {showInfo && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/70 backdrop-blur-sm p-4">
          <div className="bg-cream border-[4px] border-ink p-6 rounded-xl shadow-[8px_8px_0_var(--ink)] max-w-sm w-full relative">
            <button 
              onClick={() => setShowInfo(false)}
              className="absolute -top-4 -right-4 w-10 h-10 bg-brand-pink border-[3px] border-ink rounded-full flex items-center justify-center text-white font-black hover:bg-coral shadow-[2px_2px_0_var(--ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
              aria-label="Close"
            >
              X
            </button>
            <h3 className="font-black text-xl uppercase mb-3 text-ink">How to Play</h3>
            <p className="text-sm font-medium text-ink/80 leading-relaxed">
              {isRace 
                ? 'Slide the tiles to solve the puzzle before your partner. The missing tile is the key!' 
                : 'Work together to slide the tiles and solve the puzzle. You share the same board!'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}`;

content = content.replace('    </div>\n  );\n}', infoButtonCode);

fs.writeFileSync(file, content);
console.log('Successfully updated layout and added info button');
