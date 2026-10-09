import fs from 'fs';
import path from 'path';

const file = path.join(process.cwd(), 'src', 'components', 'games', 'BombParty.jsx');
let content = fs.readFileSync(file, 'utf8');

// Replace wrapper background
content = content.replace(/bg-ink text-cream/g, 'bg-zinc-800 text-cream');

// Replace background grid to use black ink
content = content.replace(/linear-gradient\(var\(--cream\)/g, 'linear-gradient(var(--ink)');

// Fix colors
content = content.replace(/bg-brand-pink/g, 'bg-pink');
content = content.replace(/text-brand-pink/g, 'text-pink');
content = content.replace(/fill-brand-pink/g, 'fill-pink');

content = content.replace(/bg-brand-blue/g, 'bg-cyan-400');
content = content.replace(/text-brand-blue/g, 'text-cyan-400');
content = content.replace(/fill-brand-blue/g, 'fill-cyan-400');

content = content.replace(/bg-brand-yellow/g, 'bg-yellow');

content = content.replace(/bg-brand-red/g, 'bg-red-500');
content = content.replace(/text-brand-red/g, 'text-red-500');
content = content.replace(/border-brand-red/g, 'border-red-500');

// Give the Prompt sticky note a proper class and center it below the bomb
content = content.replace(/absolute -top-8 left-1\/2 -translate-x-1\/2 bg-brand-pink/, 'absolute -top-8 left-1/2 -translate-x-1/2 bg-pink');

// The sticky note itself is currently in a flex col under the bomb, let's make sure it has border-ink so it pops on yellow!
// Wait, in my previous edit I removed it from the absolute positioning. Let's check where the sticky note is.
fs.writeFileSync(file, content);
console.log('Replacements done!');
