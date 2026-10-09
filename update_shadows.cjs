const fs = require('fs');
const path = require('path');

const gamesDir = path.join(__dirname, 'src', 'components', 'games');
const targetFiles = ['MemoryRace.jsx', 'TicTacToe.jsx', 'MiniSudokuRace.jsx'];

for (const file of targetFiles) {
  const filePath = path.join(gamesDir, file);
  
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Replace the standard LeaveButton with the one specifying the white shadow
    const updatedContent = content.replace(
      /<LeaveButton\s+onClick=\{onExit\}\s*\/>/g, 
      '<LeaveButton onClick={onExit} shadowColor="#FFFFFF" />'
    );
    
    if (content !== updatedContent) {
      fs.writeFileSync(filePath, updatedContent, 'utf8');
      console.log(`Updated shadow color in ${file}`);
    } else {
      console.log(`No matching LeaveButton found in ${file} or it was already updated.`);
    }
  } else {
    console.log(`File not found: ${file}`);
  }
}
