const fs = require('fs');
const file = 'src/components/games/ThisOrThat.jsx';
let content = fs.readFileSync(file, 'utf8');

const targetRegex = /\{isMismatch && \(\s*<div className="bg-coral border-\[4px\] border-ink p-5 rounded-2xl shadow-\[6px_6px_0_var\(--ink\)\] animate-in slide-in-from-bottom-2 duration-300">[\s\S]*?<\/div>\s*\)\}/;

const replacement = `{isMismatch && (
                <div className="bg-cream border-[4px] border-ink p-5 rounded-2xl shadow-[6px_6px_0_var(--ink)] animate-in slide-in-from-bottom-2 duration-300 flex flex-col gap-4">
                  <div className="flex items-start">
                    <span className="font-black text-ink uppercase tracking-tight flex items-center gap-2 text-sm bg-coral border-[3px] border-ink px-3 py-1.5 rounded-lg shadow-[2px_2px_0_var(--ink)] -rotate-[2deg]">
                      <Flame size={16} className="text-ink fill-ink" /> Different Tastes!
                    </span>
                  </div>
                  
                  <div className="text-sm font-bold text-ink/90 leading-loose">
                    You picked <span className="inline-block px-2 py-0.5 mx-1 bg-brand-pink text-white border-2 border-ink rounded-md shadow-[2px_2px_0_var(--ink)] font-black uppercase tracking-tight leading-none translate-y-[-1px]">{myPickOption === 'optionA' ? currentQuestion?.optionA : currentQuestion?.optionB}</span> 
                    and {opponentName} picked <span className="inline-block px-2 py-0.5 mx-1 bg-brand-blue text-ink border-2 border-ink rounded-md shadow-[2px_2px_0_var(--ink)] font-black uppercase tracking-tight leading-none translate-y-[-1px]">{oppPickOption === 'optionA' ? currentQuestion?.optionA : currentQuestion?.optionB}</span>
                  </div>
                  
                  <button
                    type="button"
                    onClick={handleOpenChat}
                    className="w-full py-3 rounded-xl bg-yellow border-[3px] border-ink text-ink font-black uppercase text-xs flex items-center justify-center gap-2 shadow-[4px_4px_0_var(--ink)] hover:bg-white hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[6px_6px_0_var(--ink)] active:translate-y-1 active:translate-x-1 active:shadow-none transition-all cursor-pointer"
                  >
                    <MessageCircle size={16} strokeWidth={3} /> Talk about it in chat
                  </button>
                </div>
              )}`;

if (targetRegex.test(content)) {
  content = content.replace(targetRegex, replacement);
  fs.writeFileSync(file, content);
  console.log("Successfully fixed the mismatch box design.");
} else {
  console.log("Could not find the target block.");
}
