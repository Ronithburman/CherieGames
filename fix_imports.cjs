const fs = require('fs');
const path = require('path');

const gamesDir = path.join(__dirname, 'src', 'components', 'games');
const files = fs.readdirSync(gamesDir).filter(f => f.endsWith('.jsx'));

let totalFixed = 0;

for (const file of files) {
  const filePath = path.join(gamesDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  let originalContent = content;

  if (content.includes('LeaveButton') && !content.includes("import LeaveButton")) {
    const importStatement = "import LeaveButton from '../ui/LeaveButton';\n";
    
    // insert after last import
    const importLastIndex = content.lastIndexOf('import ');
    if (importLastIndex !== -1) {
      const nextLineIndex = content.indexOf('\n', importLastIndex);
      content = content.slice(0, nextLineIndex + 1) + importStatement + content.slice(nextLineIndex + 1);
    } else {
      content = importStatement + content;
    }
  }

  if (content !== originalContent) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Added import to ${file}`);
    totalFixed++;
  }
}

console.log(`Total imports fixed: ${totalFixed}`);
