const fs = require('fs');
const file = 'src/components/games/ThisOrThat.jsx';
let content = fs.readFileSync(file, 'utf8');

// 1. Replace the top part of the setup stage
const topRegex = /<div className="text-center space-y-2">\s*<div className="inline-flex items-center gap-2 px-4 py-1\.5 rounded-full bg-brand-pink border-\[3px\] border-ink text-white font-black uppercase tracking-wider shadow-\[2px_2px_0_var\(--ink\)\]">\s*<Sparkles size=\{16\} \/>\s*Couples Game\s*<\/div>\s*<h1 className="text-4xl sm:text-5xl font-black text-ink uppercase tracking-tighter drop-shadow-sm mt-4">\s*This or That <span className="text-brand-pink">💖<\/span>\s*<\/h1>\s*<p className="text-sm font-bold text-ink\/70 max-w-xs mx-auto leading-relaxed">\s*Pick secretly, reveal together, and find out how in sync you really are!\s*<\/p>\s*<\/div>/;

const topReplacement = `<header className="flex items-center justify-between mb-2">
              <h1 className="text-3xl font-black text-ink uppercase tracking-tighter drop-shadow-sm flex items-center gap-2">
                This or That <span className="text-brand-pink">💖</span>
              </h1>
              <button onClick={onExit} className="bg-coral border-[3px] border-ink px-3 py-1 rounded-full text-ink font-black text-xs uppercase tracking-widest shadow-[2px_2px_0_var(--ink)] hover:bg-brand-pink hover:-translate-y-0.5 hover:-translate-x-0.5 hover:shadow-[4px_4px_0_var(--ink)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none transition-all cursor-pointer flex items-center gap-1">
                <X size={14} strokeWidth={3} /> Leave
              </button>
            </header>
            <p className="text-sm font-bold text-ink/70 leading-relaxed mb-4">
              Pick secretly, reveal together, and find out how in sync you really are!
            </p>`;

if (topRegex.test(content)) {
  content = content.replace(topRegex, topReplacement);
  console.log("Successfully replaced setup header.");
} else {
  console.log("Could not find the setup header block.");
}

// 2. Remove the "Back to Lobby" button at the bottom of the setup stage
const bottomRegex = /<div className="text-center pb-8">\s*<button\s*onClick=\{onExit\}\s*className="text-xs font-black text-ink\/50 uppercase tracking-widest hover:text-ink transition-colors cursor-pointer"\s*>\s*← Back to Lobby\s*<\/button>\s*<\/div>/;

if (bottomRegex.test(content)) {
  content = content.replace(bottomRegex, '');
  console.log("Successfully removed bottom exit button.");
} else {
  console.log("Could not find bottom exit button.");
}

// 3. Fix the alignment of the setup container so it's not strictly centered in a way that breaks left-alignment
const containerRegex = /<div className="flex-1 flex flex-col items-center justify-center p-4 z-10">\s*<div className="w-full max-w-md space-y-6">/;
const containerReplacement = `<div className="flex-1 flex flex-col max-w-md mx-auto w-full p-4 z-10 pt-8">\s*<div className="w-full space-y-6">`;

if (containerRegex.test(content)) {
  content = content.replace(containerRegex, containerReplacement);
  console.log("Successfully adjusted setup container.");
} else {
  console.log("Could not find setup container block.");
}

fs.writeFileSync(file, content);
