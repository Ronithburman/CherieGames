const fs = require('fs');
const path = require('path');

const roomLobbyPath = path.join(__dirname, 'src', 'components', 'RoomLobby.jsx');
if (fs.existsSync(roomLobbyPath)) {
  let content = fs.readFileSync(roomLobbyPath, 'utf8');
  
  // Remove state
  content = content.replace(/const \[showMinesweeperModal, setShowMinesweeperModal\] = useState\(false\);\n?/g, '');
  
  // Remove handle game selection logic
  const handleLogic = `    if (gameId === 'minesweeper') {
      setShowMinesweeperModal(true);
      return;
    }
`;
  content = content.replace(handleLogic, '');
  
  // Remove game names from getGameName (lines around 343-345)
  content = content.replace(/      minesweeper_turn: 'Minesweeper \(Turn-Based\)',\n?/g, '');
  content = content.replace(/      minesweeper_coop: 'Minesweeper \(Co-op\)',\n?/g, '');
  content = content.replace(/      minesweeper: 'Minesweeper',\n?/g, '');

  // Remove the entire modal (from {/* Minesweeper Mode Modal */} down to its closing tag)
  // We can use a regex that captures from the comment to the next blank line or specific closing
  // But since it might be tricky, let's use a regex to match the modal structure.
  const modalRegex = /\{?\/\* Minesweeper Mode Modal \*\/\}?\s*\{showMinesweeperModal && \([\s\S]*?\}\s*<\/AnimatePresence>\s*\)\}/;
  content = content.replace(modalRegex, '');
  
  fs.writeFileSync(roomLobbyPath, content, 'utf8');
  console.log('Cleaned RoomLobby.jsx');
}

const gameThumbnailsPath = path.join(__dirname, 'src', 'components', 'GameThumbnails.jsx');
if (fs.existsSync(gameThumbnailsPath)) {
  let content = fs.readFileSync(gameThumbnailsPath, 'utf8');
  
  // Remove color mapping for minesweeper
  const colorMapping = `  // ─── 6. Minesweeper — Charcoal #374151 ─────────────────────────
  minesweeper: {
    base: 'bg-[#374151]',
    border: 'border-[#1f2937]',
    shadow: 'shadow-[4px_4px_0_#111827]',
    text: 'text-white',
    icon: 'text-gray-300',
  },`;
  content = content.replace(colorMapping, '');
  
  // Remove ternary conditions for minesweeper
  content = content.replace(/gameId === 'minesweeper_turn' \|\| gameId === 'minesweeper_coop'\s*\?\s*'minesweeper'\s*:\s*/g, '');
  
  fs.writeFileSync(gameThumbnailsPath, content, 'utf8');
  console.log('Cleaned GameThumbnails.jsx');
}
