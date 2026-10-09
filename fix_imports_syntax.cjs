const fs = require('fs');
const path = require('path');

const gamesDir = path.join(__dirname, 'src', 'components', 'games');
const files = fs.readdirSync(gamesDir).filter(f => f.endsWith('.jsx'));

for (const file of files) {
  const filePath = path.join(gamesDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  let originalContent = content;

  // Let's remove the badly placed LeaveButton imports first
  const badImportRegex = /^[ \t]*import LeaveButton from '\.\.\/ui\/LeaveButton';\r?\n/gm;
  content = content.replace(badImportRegex, '');

  if (content !== originalContent) {
    // If we removed it, we need to add it back correctly at the very top
    // Find the first line that is NOT an import or empty
    const lines = content.split('\n');
    let insertIndex = 0;
    
    // We can just safely prepend it to the very top, or after the 'import React' line
    // Let's insert it after the first line (usually import React from 'react';)
    lines.splice(1, 0, "import LeaveButton from '../ui/LeaveButton';");
    content = lines.join('\n');
    
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Fixed imports in ${file}`);
  }
}
