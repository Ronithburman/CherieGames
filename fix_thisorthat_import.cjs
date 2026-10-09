const fs = require('fs');
const file = 'src/components/games/ThisOrThat.jsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  /import \{\n  Heart,\n  MessageCircle,\n  ArrowRight,\n  RotateCcw,\n  Sparkles,\n  Lock,\n  Flame,\n  Check,\n  Info,\n  X\n\} from 'lucide-react';/,
  `import {
  Heart,
  MessageCircle,
  ArrowRight,
  RotateCcw,
  Sparkles,
  Lock,
  Flame,
  Check,
  Info,
  X,
  CheckCircle2
} from 'lucide-react';`
);

fs.writeFileSync(file, content);
console.log("Successfully fixed import for CheckCircle2");
