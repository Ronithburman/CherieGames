const fs = require('fs');
const file = 'src/components/RoomLobby.jsx';
let content = fs.readFileSync(file, 'utf8');

const targetRegex = /<\/div>\s*<\/div>\s*<div className={`shrink-0 \${buttonBg}/g;
const replacement = `</div>\n                      <div className={\`shrink-0 \${buttonBg}`;

content = content.replace(targetRegex, replacement);

const targetRegex2 = /<span className="font-rubik font-black uppercase text-\[12px\] sm:text-\[13px\] text-ink drop-shadow-\[1px_1px_0_var\(--cream\)\] tracking-\[0\.5px\]">Play<\/span>\s*<\/div>\s*<\/div>/g;
const replacement2 = `<span className="font-rubik font-black uppercase text-[12px] sm:text-[13px] text-ink drop-shadow-[1px_1px_0_var(--cream)] tracking-[0.5px]">Play</span>\n                      </div>\n                    </div>\n                  </div>`;

content = content.replace(targetRegex2, replacement2);

fs.writeFileSync(file, content);
console.log('done');
