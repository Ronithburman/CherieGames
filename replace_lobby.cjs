const fs = require('fs');
const file = 'src/components/RoomLobby.jsx';
let content = fs.readFileSync(file, 'utf8');

// Replace top container
content = content.replace(
  '<div className="px-3 pt-2 pb-3">\n                      <div className="font-space text-[13px] font-semibold text-ink leading-tight">',
  '<div className="px-3 pt-2 pb-2 mt-auto flex items-center justify-between w-full gap-2">\n                      <div className="font-space font-semibold text-ink leading-tight flex-1">'
);

content = content.replace(
  '<span className="flex flex-wrap gap-1.5 mt-1 pb-1">',
  '<span className="flex flex-wrap gap-1.5 mt-0.5">'
);

// Replace tag sizing
content = content.replace(
  /className="font-space font-bold text-\[10\.5px\] sm:text-\[11px\] uppercase tracking-wider text-ink bg-white border-\[2px\] border-ink rounded-\[4px\] px-1\.5 py-0\.5 shadow-\[1px_1px_0_var\(--ink\)\]"/g,
  'className="font-space font-bold text-[10px] sm:text-[10.5px] uppercase tracking-wider text-ink bg-white border-[2px] border-ink rounded-[4px] px-1.5 py-0.5 shadow-[1px_1px_0_var(--ink)]"'
);

// Replace bottom footer
const oldFooter = `<div className="mt-auto">\n                      <div className={\`w-full \${buttonBg} border-t-[3px] border-ink py-3 sm:py-3.5 flex items-center justify-center gap-2 group-active:brightness-90 transition-all\`}>\n                        <Play size={16} fill="currentColor" className="text-ink" />\n                        <span className="font-rubik font-black uppercase text-[16px] sm:text-[17px] text-ink drop-shadow-[1.5px_1.5px_0_var(--cream)] tracking-[0.5px]">Play</span>\n                      </div>\n                    </div>`;

const newFooter = `<div className={\`shrink-0 \${buttonBg} border-[2px] border-ink rounded-[8px] px-2.5 py-1.5 flex items-center justify-center gap-1 shadow-[2px_2px_0_var(--ink)] group-active:translate-y-[1px] group-active:translate-x-[1px] group-active:shadow-[1px_1px_0_var(--ink)] transition-all cursor-pointer\`}>\n                        <Play size={13} fill="currentColor" className="text-ink" />\n                        <span className="font-rubik font-black uppercase text-[12px] sm:text-[13px] text-ink drop-shadow-[1px_1px_0_var(--cream)] tracking-[0.5px]">Play</span>\n                      </div>`;

content = content.replace(oldFooter, newFooter);

fs.writeFileSync(file, content);
console.log('done');
