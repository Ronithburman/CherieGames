const fs = require('fs');
const file = 'src/components/games/ThisOrThat.jsx';
let content = fs.readFileSync(file, 'utf8');

// 1. Vertical Spacing
content = content.replace(
  /className="text-sm font-bold text-ink\/70 leading-relaxed mb-4"/,
  'className="text-sm font-bold text-ink/70 leading-relaxed mb-6"'
);

// 2. Categories Typography and Pill Removal from Header
content = content.replace(
  /<div className="flex items-center justify-between border-b-\[3px\] border-ink\/10 pb-3">\s*<span className="text-sm font-black text-ink uppercase tracking-widest">\s*Categories\s*<\/span>\s*<span className="text-\[10px\].*?Synced with {opponentName}\s*<\/span>\s*<\/div>/s,
  `<div className="border-b-[3px] border-ink/10 pb-3">
                <span className="text-lg font-black text-ink uppercase tracking-widest">
                  Categories
                </span>
              </div>`
);

// 3. Category Buttons Color and Checkbox Removal
const oldCategoryButtonRegex = /className={`flex items-center justify-between p-3 rounded-xl border-\[3px\] border-ink transition-all cursor-pointer \${\s*isSelected\s*\?\s*'bg-brand-pink text-white shadow-\[4px_4px_0_var\(--ink\)] translate-x-\[-2px\] translate-y-\[-2px\]'\s*:\s*'bg-white text-ink hover:bg-yellow shadow-\[2px_2px_0_var\(--ink\)]'\s*}`}\s*>\s*<div className="flex items-center gap-2">\s*<span className="text-2xl">{cat.emoji}<\/span>\s*<div className="text-left leading-tight">\s*<div className={`text-xs font-black uppercase tracking-tight \${isSelected \? 'text-white' : 'text-ink'}`}>\s*{cat.label}\s*<\/div>\s*<\/div>\s*<\/div>\s*<div className={`h-6 w-6 rounded flex items-center justify-center border-2 transition-colors \${\s*isSelected \? 'border-white bg-transparent text-white' : 'border-ink bg-transparent'\s*}`}>\s*{isSelected && <Check size={16} strokeWidth={3} \/>}\s*<\/div>\s*<\/button>/gs;

content = content.replace(oldCategoryButtonRegex, 
  `className={\`flex items-center justify-between p-3 rounded-xl border-[3px] border-ink transition-all cursor-pointer \${
                        isSelected
                          ? 'bg-yellow text-ink shadow-[4px_4px_0_var(--ink)] translate-x-[-2px] translate-y-[-2px]'
                          : 'bg-white text-ink hover:bg-yellow shadow-[2px_2px_0_var(--ink)]'
                      }\`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{cat.emoji}</span>
                        <div className="text-left leading-tight">
                          <div className="text-xs font-black uppercase tracking-tight text-ink">
                            {cat.label}
                          </div>
                        </div>
                      </div>
                    </button>`
);

// 4. Session Length Typography
content = content.replace(
  /<span className="text-sm font-black text-ink uppercase tracking-widest block border-b-\[3px\] border-ink\/10 pb-3">\s*Session Length\s*<\/span>/s,
  `<span className="text-lg font-black text-ink uppercase tracking-widest block border-b-[3px] border-ink/10 pb-3">
                Session Length
              </span>`
);

// 5. Add Synced Pill above Start button
const startButtonWrapperRegex = /<div className="flex flex-col gap-3 pt-2">\s*<button\s*onClick=\{handleStartSession\}/s;
content = content.replace(
  startButtonWrapperRegex,
  `<div className="flex flex-col gap-3 pt-2">
              <div className="flex justify-center mb-[-0.5rem] relative z-10">
                <span className="text-[10px] text-white font-black uppercase tracking-widest bg-ink border-2 border-ink px-3 py-1 rounded shadow-[2px_2px_0_var(--brand-pink)] flex items-center gap-1.5">
                  <span className="inline-block w-2 h-2 rounded-full bg-brand-pink animate-pulse" />
                  Synced with {opponentName}
                </span>
              </div>
              <button
                onClick={handleStartSession}`
);


fs.writeFileSync(file, content);
console.log("Successfully applied all designer changes.");
