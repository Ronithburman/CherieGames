const fs = require('fs');
function fixQuotes(file, lineIdx) {
  let lines = fs.readFileSync(file, 'utf8').split('\n');
  lines[lineIdx] = lines[lineIdx].replace(/'/g, '&apos;').replace(/\"/g, '&quot;');
  fs.writeFileSync(file, lines.join('\n'));
}
fixQuotes('src/components/InstallBanner.jsx', 72);
fixQuotes('src/components/RoomLobby.jsx', 593);
fixQuotes('src/components/games/Battleship.jsx', 641);
fixQuotes('src/components/games/Checkers.jsx', 578);
fixQuotes('src/components/games/Chess.jsx', 680);
fixQuotes('src/components/games/MemoryRace.jsx', 397);
fixQuotes('src/components/games/WhoKnowsBetter.jsx', 782);
fixQuotes('src/components/games/WhoKnowsBetter.jsx', 787);
fixQuotes('src/components/games/WhoKnowsBetter.jsx', 919);

let audio = fs.readFileSync('src/utils/gameAudio.js', 'utf8');
audio = audio.replace(/catch\s*\{\}/g, 'catch (e) { /* ignore */ }');
fs.writeFileSync('src/utils/gameAudio.js', audio);

let dots = fs.readFileSync('src/components/games/DotsAndBoxes.jsx', 'utf8');
dots = dots.replace(/setRematchState\('requesting'\);/g, 'requestRematch();');
fs.writeFileSync('src/components/games/DotsAndBoxes.jsx', dots);
