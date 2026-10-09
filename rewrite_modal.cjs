const fs = require('fs');
const file = 'src/components/RoomLobby.jsx';
let content = fs.readFileSync(file, 'utf8');

const startIndex = content.indexOf('{/* Minesweeper Mode Modal */}');
const nextModalIndex = content.indexOf('{/* --- Settings Modal --- */}');

if (startIndex === -1 || nextModalIndex === -1) {
  console.log("Could not find start or end bounds.");
  process.exit(1);
}

const replacement = `{/* Minesweeper Mode Modal */}
      {showMinesweeperModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-xl bg-cream border-[4px] border-ink p-6 shadow-[8px_8px_0_var(--ink)] font-rubik relative">
            <button
              type="button"
              onClick={() => setShowMinesweeperModal(false)}
              className="absolute -top-4 -right-4 w-10 h-10 bg-brand-pink border-[3px] border-ink rounded-full flex items-center justify-center text-white font-black hover:bg-coral shadow-[2px_2px_0_var(--ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer z-10"
              aria-label="Close"
            >
              X
            </button>
            
            <div className="flex items-center gap-2 mb-4">
              <span className="text-2xl">💣</span>
              <h3 className="font-black uppercase text-2xl text-ink tracking-tight">Minesweeper</h3>
            </div>

            <p className="text-sm font-bold text-ink/80 mb-6 leading-relaxed">
              Choose how you and your partner want to play (10x10 grid, 15 mines):
            </p>

            <div className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  setShowMinesweeperModal(false);
                  onStartGame('minesweeper_turn');
                }}
                className="w-full text-left rounded-xl border-[3px] border-ink bg-cream hover:bg-yellow p-4 shadow-[4px_4px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)] transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-yellow border-2 border-ink text-ink shadow-[2px_2px_0_var(--ink)] group-hover:bg-cream">
                    <Flag size={20} strokeWidth={3} />
                  </div>
                  <div>
                    <h4 className="text-base font-black text-ink uppercase tracking-tight leading-none mb-1">
                      Turn-Based Duel
                    </h4>
                    <span className="inline-block text-[10px] text-ink font-black uppercase tracking-widest bg-yellow border-2 border-ink px-1.5 py-0.5 rounded shadow-[1px_1px_0_var(--ink)] group-hover:bg-cream">Competitive</span>
                  </div>
                </div>
                <p className="text-xs font-bold text-ink/80">
                  Alternate turns revealing tiles. If you hit a mine, you lose and your partner wins!
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowMinesweeperModal(false);
                  onStartGame('minesweeper_coop');
                }}
                className="w-full text-left rounded-xl border-[3px] border-ink bg-cream hover:bg-brand-pink p-4 shadow-[4px_4px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)] transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-pink border-2 border-ink text-white shadow-[2px_2px_0_var(--ink)] group-hover:bg-cream group-hover:text-ink">
                    <HeartHandshake size={20} strokeWidth={3} />
                  </div>
                  <div>
                    <h4 className="text-base font-black text-ink uppercase tracking-tight leading-none mb-1 group-hover:text-white">
                      Co-op Mode
                    </h4>
                    <span className="inline-block text-[10px] text-white font-black uppercase tracking-widest bg-brand-pink border-2 border-ink px-1.5 py-0.5 rounded shadow-[1px_1px_0_var(--ink)] group-hover:bg-cream group-hover:text-ink">Collaborative</span>
                  </div>
                </div>
                <p className="text-xs font-bold text-ink/80 group-hover:text-white/90">
                  Share one board in real-time. Tap together to clear all safe tiles without tripping any mines!
                </p>
              </button>
            </div>
          </div>
        </div>
      )}

      `;

content = content.substring(0, startIndex) + replacement + content.substring(nextModalIndex);

fs.writeFileSync(file, content);
console.log("Successfully replaced Minesweeper Modal");
