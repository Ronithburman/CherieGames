const fs = require('fs');
const file = 'src/components/RoomLobby.jsx';
let content = fs.readFileSync(file, 'utf8');

const targetRegex = /const buttonBg = i % 2 === 0 \? 'bg-coral' : 'bg-pink';/g;
const replacement = "const buttonBg = 'bg-yellow';";

content = content.replace(targetRegex, replacement);

fs.writeFileSync(file, content);
console.log('done');
