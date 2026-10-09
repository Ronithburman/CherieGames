const fs = require('fs');
const file = 'src/components/games/ThisOrThat.jsx';
let content = fs.readFileSync(file, 'utf8');

// 1. Replace Endless with 30 Qs
const sessionLengthRegex = /\{\s*label:\s*'Endless',\s*val:\s*'endless'\s*\}/;
if (sessionLengthRegex.test(content)) {
  content = content.replace(sessionLengthRegex, "{ label: '30 Qs', val: 30 }");
  console.log("Successfully updated session length to 30 Qs.");
} else {
  console.log("Could not find Endless option.");
}

// 2. Replace Start Session with Match Our Vibe!
const buttonTextRegex = /<span>Start Session<\/span>/g;
if (buttonTextRegex.test(content)) {
  content = content.replace(buttonTextRegex, "<span>Match Our Vibe!</span>");
  console.log("Successfully updated start button text.");
} else {
  console.log("Could not find Start Session text.");
}

fs.writeFileSync(file, content);
