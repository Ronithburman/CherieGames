const fs = require('fs');
const file = 'src/components/games/ThisOrThat.jsx';
let content = fs.readFileSync(file, 'utf8');

const targetRegex = /<button onClick=\{onExit\} className="text-xs font-black uppercase text-ink\/50 hover:text-ink transition-colors cursor-pointer p-2">\s*Exit\s*<\/button>/;

const replacement = `<button onClick={onExit} className="bg-coral border-[3px] border-ink px-3 py-1 rounded-full text-ink font-black text-xs uppercase tracking-widest shadow-[2px_2px_0_var(--ink)] hover:bg-brand-pink hover:-translate-y-0.5 hover:-translate-x-0.5 hover:shadow-[4px_4px_0_var(--ink)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none transition-all cursor-pointer flex items-center gap-1">
              <X size={14} strokeWidth={3} /> Exit
            </button>`;

if (targetRegex.test(content)) {
  content = content.replace(targetRegex, replacement);
  fs.writeFileSync(file, content);
  console.log("Successfully fixed the exit button design.");
} else {
  console.log("Could not find the exit button block.");
}
