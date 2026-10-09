import fs from 'fs';

const path = './src/components/RoomLobby.jsx';
let content = fs.readFileSync(path, 'utf8');

const target1 = `bg-[#F5F5F5]`;
const replacement1 = `bg-white shadow-[1px_1px_0_var(--ink)]`;

const target2 = `<div className={\`w-full \${buttonBg} border-t-[3px] border-ink py-2.5 flex items-center justify-center gap-1.5 group-active:brightness-90 transition-all\`}>
                        <Play size={14} fill="currentColor" className="text-ink" />
                        <span className="font-rubik font-black uppercase text-[14px] text-ink drop-shadow-[1px_1px_0_var(--cream)] tracking-[0.5px]">Play</span>
                      </div>`;

const replacement2 = `<div className={\`w-full \${buttonBg} border-t-[3px] border-ink py-3 sm:py-3.5 flex items-center justify-center gap-2 group-active:brightness-90 transition-all\`}>
                        <Play size={16} fill="currentColor" className="text-ink" />
                        <span className="font-rubik font-black uppercase text-[16px] sm:text-[17px] text-ink drop-shadow-[1.5px_1.5px_0_var(--cream)] tracking-[0.5px]">Play</span>
                      </div>`;

if (content.includes(target1) && content.includes(target2)) {
    content = content.replace(target1, replacement1).replace(target1, replacement1).replace(target1, replacement1).replace(target1, replacement1);
    content = content.replace(target2, replacement2);
    fs.writeFileSync(path, content);
    console.log("success");
} else {
    console.log("could not find targets");
}
