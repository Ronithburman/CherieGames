const fs = require('fs');

const file = 'src/components/games/BombParty.jsx';
let content = fs.readFileSync(file, 'utf8');

// 1. Imports Update
if (!content.includes("import GameOverlay")) {
    content = content.replace(
        "import { Heart, RotateCcw, AlertTriangle, Send } from 'lucide-react';",
        "import { Heart, RotateCcw, AlertTriangle, Send, Info, X } from 'lucide-react';\nimport GameOverlay from '../ui/GameOverlay';"
    );
}

content = content.replace(/import Confetti from 'react-confetti';\r?\n/, "");

// 2. Add showInfo state
if (!content.includes("const [showInfo, setShowInfo]")) {
    content = content.replace(
        "const inputRef = useRef(null);",
        "const [showInfo, setShowInfo] = useState(false);\n  const inputRef = useRef(null);"
    );
}

// 3. Render Replacement
const matchRegex = /return \(\s*<div className=\"flex min-h-dvh flex-col bg-dark-base text-white font-mono select-none\">/;
const match = content.match(matchRegex);

if (match) {
    const fixContent = fs.readFileSync('brain/fb10c5f6-2093-4deb-a5ce-6340851a7be1/scratch/fix_bombparty.cjs', 'utf8');
    const newRenderStart = fixContent.indexOf('  return (');
    const newRenderEnd = fixContent.lastIndexOf(';');
    const newRender = fixContent.substring(newRenderStart, newRenderEnd);
    
    content = content.substring(0, match.index) + newRender;
    fs.writeFileSync(file, content, 'utf8');
    console.log('Successfully replaced main render block!');
} else {
    console.log('Main render block not found!');
}
