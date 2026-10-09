import fs from 'fs';
import path from 'path';

const file = path.join(process.cwd(), 'src', 'components', 'games', 'BombParty.jsx');
let content = fs.readFileSync(file, 'utf8');

// Replace bg-ink on the bomb with bg-zinc-900 so the border-ink and shadow-ink are slightly distinguishable.
content = content.replace(/'bg-red-500 bp-bomb-shake' : isWarning \? 'bg-orange-500 bp-bomb-pulse' : 'bg-ink'/g, "'bg-red-500 bp-bomb-shake' : isWarning ? 'bg-orange-500 bp-bomb-pulse' : 'bg-zinc-900'");

fs.writeFileSync(file, content);
console.log('Fixed bomb default color!');
