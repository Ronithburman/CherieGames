const fs = require('fs');
const file = 'src/components/games/ThisOrThat.jsx';
let content = fs.readFileSync(file, 'utf8');

const targetRegex = /<button\s*onClick=\{onExit\}\s*className="py-2 text-sm font-bold text-ink\/60 hover:text-ink transition-colors text-center uppercase tracking-wider cursor-pointer"\s*>\s*← Back to Lobby\s*<\/button>/;

if (targetRegex.test(content)) {
  content = content.replace(targetRegex, '');
  fs.writeFileSync(file, content);
  console.log("Successfully removed bottom Back to Lobby button.");
} else {
  console.log("Could not find bottom Back to Lobby button.");
}
