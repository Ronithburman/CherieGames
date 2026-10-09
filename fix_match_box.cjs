const fs = require('fs');
const file = 'src/components/games/ThisOrThat.jsx';
let content = fs.readFileSync(file, 'utf8');

const targetRegex = /\{isMatched && \(\s*<div className="bg-\[#4ade80\] border-\[4px\] border-ink p-5 rounded-2xl text-center shadow-\[6px_6px_0_var\(--ink\)\] animate-in zoom-in spin-in-2 duration-300">[\s\S]*?<\/div>\s*\)\}/;

const replacement = `{isMatched && (
                <div className="bg-cream border-[4px] border-ink p-5 rounded-2xl shadow-[6px_6px_0_var(--ink)] animate-in zoom-in spin-in-2 duration-300 flex flex-col items-center gap-4 text-center">
                  <div className="flex items-center justify-center">
                    <span className="font-black text-ink uppercase tracking-tight flex items-center gap-2 text-sm bg-[#4ade80] border-[3px] border-ink px-4 py-1.5 rounded-lg shadow-[2px_2px_0_var(--ink)] rotate-[2deg]">
                      <Heart size={16} className="text-ink fill-ink animate-bounce" /> You Matched!
                    </span>
                  </div>
                  <div className="text-sm font-bold text-ink/90 leading-loose">
                    You both chose <span className="inline-block px-2 py-0.5 mx-1 bg-[#4ade80] text-ink border-2 border-ink rounded-md shadow-[2px_2px_0_var(--ink)] font-black uppercase tracking-tight leading-none translate-y-[-1px]">{myPickOption === 'optionA' ? currentQuestion?.optionA : currentQuestion?.optionB}</span>
                  </div>
                </div>
              )}`;

if (targetRegex.test(content)) {
  content = content.replace(targetRegex, replacement);
  fs.writeFileSync(file, content);
  console.log("Successfully fixed the matched box design.");
} else {
  console.log("Could not find the target block for isMatched.");
}
