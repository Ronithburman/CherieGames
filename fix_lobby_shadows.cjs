const fs = require('fs');
const file = 'src/components/RoomLobby.jsx';
let content = fs.readFileSync(file, 'utf8');

// Fix Room Code pill shadow
content = content.replace(
  'shadow-[3px_3px_0_var(--ink)] transform -rotate-[3deg] -skew-x-[1.67deg]',
  'shadow-[3px_3px_0_var(--coral)] transform -rotate-[3deg] -skew-x-[1.67deg]'
);

// Fix Top right buttons shadows
content = content.replace(
  /w-\[44px\] h-\[44px\] rounded-full bg-yellow border-\[3px\] border-ink flex items-center justify-center shadow-\[3px_3px_0_var\(--shadow-toggle\)\]/g,
  'w-[44px] h-[44px] rounded-full bg-yellow border-[3px] border-ink flex items-center justify-center shadow-[3px_3px_0_var(--coral)]'
);
content = content.replace(
  /hover:-translate-y-\[1px\] hover:shadow-\[4px_4px_0_var\(--shadow-toggle\)\] active:translate-x-\[3px\] active:translate-y-\[3px\] active:shadow-\[0px_0px_0_var\(--shadow-toggle\)\] focus-visible:outline focus-visible:outline-3 focus-visible:outline-yellow focus-visible:outline-offset-3/g,
  'hover:-translate-y-[1px] hover:shadow-[4px_4px_0_var(--coral)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[0px_0px_0_var(--coral)] focus-visible:outline focus-visible:outline-3 focus-visible:outline-yellow focus-visible:outline-offset-3'
);

content = content.replace(
  /w-\[44px\] h-\[44px\] rounded-full bg-pink border-\[3px\] border-ink flex items-center justify-center shadow-\[3px_3px_0_var\(--shadow-toggle\)\]/g,
  'w-[44px] h-[44px] rounded-full bg-pink border-[3px] border-ink flex items-center justify-center shadow-[3px_3px_0_var(--brand-blue)]'
);
content = content.replace(
  /hover:-translate-y-\[1px\] hover:shadow-\[4px_4px_0_var\(--shadow-toggle\)\] active:translate-x-\[3px\] active:translate-y-\[3px\] active:shadow-\[0px_0px_0_var\(--shadow-toggle\)\] focus-visible:outline focus-visible:outline-3 focus-visible:outline-pink focus-visible:outline-offset-3/g,
  'hover:-translate-y-[1px] hover:shadow-[4px_4px_0_var(--brand-blue)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[0px_0px_0_var(--brand-blue)] focus-visible:outline focus-visible:outline-3 focus-visible:outline-pink focus-visible:outline-offset-3'
);

content = content.replace(
  /w-\[44px\] h-\[44px\] rounded-full bg-coral border-\[3px\] border-ink flex items-center justify-center shadow-\[3px_3px_0_var\(--shadow-toggle\)\]/g,
  'w-[44px] h-[44px] rounded-full bg-coral border-[3px] border-ink flex items-center justify-center shadow-[3px_3px_0_var(--yellow)]'
);
content = content.replace(
  /hover:-translate-y-\[1px\] hover:shadow-\[4px_4px_0_var\(--shadow-toggle\)\] active:translate-x-\[3px\] active:translate-y-\[3px\] active:shadow-\[0px_0px_0_var\(--shadow-toggle\)\] focus-visible:outline focus-visible:outline-3 focus-visible:outline-coral focus-visible:outline-offset-3/g,
  'hover:-translate-y-[1px] hover:shadow-[4px_4px_0_var(--yellow)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[0px_0px_0_var(--yellow)] focus-visible:outline focus-visible:outline-3 focus-visible:outline-coral focus-visible:outline-offset-3'
);

// Fix Scoreboard inactive tab
content = content.replace(
  "'bg-transparent text-[#888888] border-[#343434] shadow-none hover:text-cream hover:border-[#555555]'",
  "'bg-[#191919] text-[#EDEDED] border-[3px] border-[#333333] shadow-[3px_3px_0_#333333] hover:-translate-y-[2px] hover:shadow-[5px_5px_0_#333333] hover:text-[#FFFFFF]'"
);

// Fix Inactive Category Pills
content = content.replace(
  "'bg-blackbar text-headline/70 border-ink shadow-[3px_3px_0_var(--ink)] hover:-translate-y-[2px] hover:shadow-[5px_5px_0_var(--ink)] hover:text-headline'",
  "'bg-[#191919] text-[#EDEDED] border-[3px] border-[#333333] shadow-[3px_3px_0_#333333] hover:-translate-y-[2px] hover:shadow-[5px_5px_0_#333333] hover:text-[#FFFFFF]'"
);

fs.writeFileSync(file, content, 'utf8');
