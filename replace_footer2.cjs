const fs = require('fs');
const file = 'src/components/RoomLobby.jsx';
let content = fs.readFileSync(file, 'utf8');

// The block to replace
const targetRegex = /<div className="mt-auto">[\s\S]*?<div className={`w-full \${buttonBg} border-t-\[3px\] border-ink py-3 sm:py-3\.5 flex items-center justify-center gap-2 group-active:brightness-90 transition-all`}>[\s\S]*?<Play size=\{16\} fill="currentColor" className="text-ink" \/>[\s\S]*?<span className="font-rubik font-black uppercase text-\[16px\] sm:text-\[17px\] text-ink drop-shadow-\[1\.5px_1\.5px_0_var\(--cream\)\] tracking-\[0\.5px\]">Play<\/span>[\s\S]*?<\/div>[\s\S]*?<\/div>/m;

const replacement = `<div className={\`shrink-0 \${buttonBg} border-[2.5px] border-ink rounded-[8px] px-2.5 py-1 flex items-center justify-center gap-1 shadow-[2px_2px_0_var(--ink)] group-active:translate-y-[1px] group-active:translate-x-[1px] group-active:shadow-[1px_1px_0_var(--ink)] transition-all cursor-pointer\`}>\n                        <Play size={12} fill="currentColor" className="text-ink" />\n                        <span className="font-rubik font-black uppercase text-[12px] sm:text-[13px] text-ink drop-shadow-[1px_1px_0_var(--cream)] tracking-[0.5px]">Play</span>\n                      </div>`;

content = content.replace(targetRegex, replacement);

fs.writeFileSync(file, content);
console.log('done');
