import fs from 'fs';
import path from 'path';

const file = path.join(process.cwd(), 'src', 'components', 'games', 'BombParty.jsx');
let content = fs.readFileSync(file, 'utf8');

// Fix timer circle variable
content = content.replace(/var\(--brand-yellow\)/g, 'var(--yellow)');

// Fix grid pattern back to cream but make it slightly visible on dark charcoal
content = content.replace(/linear-gradient\(var\(--ink\)/g, 'linear-gradient(var(--cream)');
content = content.replace(/opacity-\[0\.03\]/, 'opacity-[0.05]');

fs.writeFileSync(file, content);
console.log('Fixed additional variables!');
