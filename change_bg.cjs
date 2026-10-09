const fs = require('fs');
const file = 'src/components/RoomLobby.jsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  "                {filteredGames.map((game, i) => {\r\n                  const buttonBg = i % 2 === 0 ? 'bg-coral' : 'bg-pink';\r\n                  return (\r\n                    <div",
  "                {filteredGames.map((game, i) => {\r\n                  const buttonBg = 'bg-yellow';\r\n                  return (\r\n                    <div"
);

fs.writeFileSync(file, content);
console.log('done');
