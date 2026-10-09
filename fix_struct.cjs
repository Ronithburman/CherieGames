const fs = require('fs');
const file = 'src/components/RoomLobby.jsx';
let content = fs.readFileSync(file, 'utf8');

const targetStr = `                      </div>\r\n                    </div>\r\n\r\n                    <div className={\`shrink-0 \${buttonBg} border-[2.5px] border-ink rounded-[8px] px-2.5 py-1 flex items-center justify-center gap-1 shadow-[2px_2px_0_var(--ink)] group-active:translate-y-[1px] group-active:translate-x-[1px] group-active:shadow-[1px_1px_0_var(--ink)] transition-all cursor-pointer\`}>\r\n                        <Play size={12} fill="currentColor" className="text-ink" />\r\n                        <span className="font-rubik font-black uppercase text-[12px] sm:text-[13px] text-ink drop-shadow-[1px_1px_0_var(--cream)] tracking-[0.5px]">Play</span>\r\n                      </div>\r\n                  </div>`;

const replacement = `                      </div>\n                      <div className={\`shrink-0 \${buttonBg} border-[2.5px] border-ink rounded-[8px] px-2.5 py-1 flex items-center justify-center gap-1 shadow-[2px_2px_0_var(--ink)] group-active:translate-y-[1px] group-active:translate-x-[1px] group-active:shadow-[1px_1px_0_var(--ink)] transition-all cursor-pointer\`}>\n                        <Play size={12} fill="currentColor" className="text-ink" />\n                        <span className="font-rubik font-black uppercase text-[12px] sm:text-[13px] text-ink drop-shadow-[1px_1px_0_var(--cream)] tracking-[0.5px]">Play</span>\n                      </div>\n                    </div>\n                  </div>`;

content = content.replace(targetStr, replacement);
fs.writeFileSync(file, content);
console.log('done');
