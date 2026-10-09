const fs = require('fs');

const file = 'src/components/games/WhoKnowsBetter.jsx';
let content = fs.readFileSync(file, 'utf8');

const target1 = `<motion.button 
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={onExit} 
                    className="bg-coral border-[3px] border-ink px-3 py-1.5 rounded-full text-ink font-black text-xs uppercase tracking-widest shadow-[2px_2px_0_var(--ink)] cursor-pointer flex items-center gap-1 shrink-0"
                  >
                    <X size={14} strokeWidth={3} /> Leave
                  </motion.button>`;

const replace1 = `<button
                    onClick={onExit}
                    className="px-4 py-2 rounded-xl bg-cream border-[3px] border-ink text-ink font-rubik font-black uppercase tracking-wide text-sm hover:bg-yellow transition-colors cursor-pointer shadow-[3px_3px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)] shrink-0"
                  >
                    Leave Game
                  </button>`;

const target2 = `<motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={onExit}
                      className="bg-coral border-[3px] border-ink px-3 py-1 rounded-full text-ink font-black text-xs uppercase tracking-widest shadow-[2px_2px_0_var(--ink)] cursor-pointer flex items-center gap-1"
                    >
                      <X size={14} strokeWidth={3} /> Leave
                    </motion.button>`;

const replace2 = `<button
                      onClick={onExit}
                      className="px-4 py-2 rounded-xl bg-cream border-[3px] border-ink text-ink font-rubik font-black uppercase tracking-wide text-sm hover:bg-yellow transition-colors cursor-pointer shadow-[3px_3px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)] shrink-0"
                    >
                      Leave Game
                    </button>`;

const target3 = `<motion.button
                      whileHover={{ scale: 1.02, x: -2, y: -2, boxShadow: '6px 6px 0 var(--ink)' }}
                      whileTap={{ scale: 0.98, x: 2, y: 2, boxShadow: '0px 0px 0 var(--ink)' }}
                      onClick={onExit}
                      className="flex-1 py-4 rounded-2xl bg-coral border-[4px] border-ink text-ink font-black text-sm shadow-[4px_4px_0_var(--ink)] uppercase tracking-widest cursor-pointer flex items-center justify-center gap-2"
                    >
                      <X size={18} strokeWidth={3} /> Leave
                    </motion.button>`;

const replace3 = `<button
                      onClick={onExit}
                      className="flex-1 px-4 py-4 rounded-xl bg-cream border-[3px] border-ink text-ink font-rubik font-black uppercase tracking-wide text-sm hover:bg-yellow transition-colors cursor-pointer shadow-[3px_3px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)]"
                    >
                      Leave Game
                    </button>`;

content = content.replace(target1, replace1);
content = content.replace(target2, replace2);
content = content.replace(target3, replace3);

fs.writeFileSync(file, content);
console.log('Fixed buttons');
