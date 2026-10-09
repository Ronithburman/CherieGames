const fs = require('fs');
const path = require('path');

const gamesDir = path.join(__dirname, 'src', 'components', 'games');
const files = fs.readdirSync(gamesDir).filter(f => f.endsWith('.jsx'));

const buttonRegex = /<(?:motion\.)?button[^>]*onClick=\{onExit\}[^>]*>[\s\S]*?(?:Leave(?: Game)?|Exit)[\s\S]*?<\/(?:motion\.)?button>/g;
const alternativeButtonRegex = /<(?:motion\.)?button[^>]*onClick=\{onExit\}[^>]*>[\s\S]*?<\/button>/g; // broader fallback

let totalReplaced = 0;

for (const file of files) {
  const filePath = path.join(gamesDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  let originalContent = content;

  // Specific regex to capture buttons containing "Leave", "Leave Game", or "Exit" and with onClick={onExit}
  content = content.replace(buttonRegex, '<LeaveButton onClick={onExit} />');

  if (content !== originalContent) {
    // Need to add import
    if (!content.includes('LeaveButton')) {
      const importStatement = "import LeaveButton from '../ui/LeaveButton';\n";
      // Find last import
      const importLastIndex = content.lastIndexOf('import ');
      if (importLastIndex !== -1) {
        const nextLineIndex = content.indexOf('\n', importLastIndex);
        content = content.slice(0, nextLineIndex + 1) + importStatement + content.slice(nextLineIndex + 1);
      } else {
        content = importStatement + content;
      }
    }
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Replaced in ${file}`);
    totalReplaced++;
  }
}

console.log(`Total files modified: ${totalReplaced}`);
