const fs = require('fs');
const path = require('path');

const roomLobbyPath = path.join(__dirname, 'src', 'components', 'RoomLobby.jsx');
let lines = fs.readFileSync(roomLobbyPath, 'utf8').split('\n');

// 1. Remove the modal state
lines = lines.filter(line => !line.includes('showMinesweeperModal'));

// 2. Remove the modal jsx
// We'll just look for {/* Minesweeper Mode Modal */} and skip lines until </button>... wait, no, the modal is huge.
let inModal = false;
let openDivs = 0;
let newLines = [];

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];

  if (line.includes('{/* Minesweeper Mode Modal */}')) {
    inModal = true;
    continue;
  }

  if (inModal) {
    if (line.includes(')}')) {
      inModal = false;
    }
    continue;
  }
  
  if (line.includes("if (gameId === 'minesweeper') {")) {
    // skip this and next 3 lines
    i += 3;
    continue;
  }
  
  if (line.includes("id: 'minesweeper',")) {
    // skip this object in the games array (approx 5 lines)
    // Wait, the object might be multiple lines. Let's just skip until `},`
    while (!lines[i].includes('},')) {
      i++;
    }
    continue;
  }
  
  if (line.includes('minesweeper_turn:') || line.includes('minesweeper_coop:') || line.includes("minesweeper: 'Minesweeper'")) {
    continue;
  }

  newLines.push(line);
}

fs.writeFileSync(roomLobbyPath, newLines.join('\n'), 'utf8');
console.log('RoomLobby fixed');
