import { createRequire } from 'module';

const require = createRequire(import.meta.url);

let ALL_VALID_GUESSES = new Set();

// Curated list of common, recognizable 5-letter words for secret targets
const CURATED_TARGET_WORDS = [
  'ABOUT', 'ABOVE', 'ABUSE', 'ACTOR', 'ACUTE', 'ADMIT', 'ADOPT', 'ADULT', 'AFTER', 'AGAIN',
  'AGENT', 'AGREE', 'AHEAD', 'ALARM', 'ALBUM', 'ALERT', 'ALIEN', 'ALIGN', 'ALIKE', 'ALIVE',
  'ALLOW', 'ALONE', 'ALONG', 'ALTER', 'AMONG', 'ANGEL', 'ANGER', 'ANGLE', 'ANGRY', 'APART',
  'APPLE', 'APPLY', 'ARENA', 'ARGUE', 'ARISE', 'ARMOR', 'ARRAY', 'ARROW', 'ASIDE', 'ASSET',
  'AUDIO', 'AUDIT', 'AVOID', 'AWAIT', 'AWAKE', 'AWARD', 'AWARE', 'BADGE', 'BASIC', 'BASIS',
  'BEACH', 'BEARD', 'BEAST', 'BEGIN', 'BEING', 'BELOW', 'BENCH', 'BIRTH', 'BLACK', 'BLADE',
  'BLAME', 'BLANK', 'BLAST', 'BLAZE', 'BLEND', 'BLESS', 'BLIND', 'BLOCK', 'BLOOD', 'BLOOM',
  'BLOWN', 'BLUSH', 'BOARD', 'BOAST', 'BONUS', 'BOOST', 'BOOTH', 'BOUND', 'BRAIN', 'BRAND',
  'BRASS', 'BRAVE', 'BREAD', 'BREAK', 'BREED', 'BRICK', 'BRIDE', 'BRIEF', 'BRING', 'BRISK',
  'BROAD', 'BROKE', 'BROWN', 'BRUSH', 'BUDDY', 'BUILD', 'BUNCH', 'BUYER', 'CABIN', 'CABLE',
  'CANDY', 'CARGO', 'CARRY', 'CATCH', 'CAUSE', 'CHAIN', 'CHAIR', 'CHALK', 'CHAMP', 'CHANT',
  'CHAOS', 'CHARM', 'CHART', 'CHASE', 'CHEAP', 'CHECK', 'CHEEK', 'CHEER', 'CHEST', 'CHIEF',
  'CHILD', 'CHILL', 'CHOIR', 'CHORD', 'CHOSE', 'CIVIC', 'CLAIM', 'CLASH', 'CLASS', 'CLEAN',
  'CLEAR', 'CLERK', 'CLICK', 'CLIFF', 'CLIMB', 'CLOCK', 'CLONE', 'CLOSE', 'CLOTH', 'CLOUD',
  'COACH', 'COAST', 'COLOR', 'COMET', 'COMIC', 'CORAL', 'COUCH', 'COUNT', 'COURT', 'COVER',
  'CRACK', 'CRAFT', 'CRANE', 'CRASH', 'CRAWL', 'CRAZY', 'CREAM', 'CREEK', 'CREST', 'CRIME',
  'CRISP', 'CROSS', 'CROWD', 'CROWN', 'CRUDE', 'CRUEL', 'CRUSH', 'CRUST', 'CUBIC', 'CURVE',
  'CYCLE', 'DAILY', 'DANCE', 'DEATH', 'DEBUT', 'DELAY', 'DELTA', 'DENSE', 'DEPOT', 'DEPTH',
  'DEVIL', 'DIARY', 'DIRTY', 'DISCO', 'DITCH', 'DODGE', 'DOING', 'DOUBT', 'DOUGH', 'DRAFT',
  'DRAIN', 'DRAKE', 'DRAMA', 'DRANK', 'DRAWN', 'DREAM', 'DRESS', 'DRIFT', 'DRILL', 'DRINK',
  'DRIVE', 'DRONE', 'DROWN', 'DRUNK', 'DYING', 'EAGER', 'EAGLE', 'EARLY', 'EARTH', 'ELDER',
  'ELECT', 'ELITE', 'EMPTY', 'ENEMY', 'ENJOY', 'ENTER', 'ENTRY', 'EQUAL', 'EQUIP', 'ERROR',
  'ESSAY', 'EVENT', 'EVERY', 'EXACT', 'EXCEL', 'EXERT', 'EXIST', 'EXTRA', 'FAINT', 'FAITH',
  'FALSE', 'FAMED', 'FANCY', 'FATAL', 'FAULT', 'FAVOR', 'FEAST', 'FIBER', 'FIELD', 'FIFTH',
  'FIFTY', 'FIGHT', 'FINAL', 'FIRST', 'FLAME', 'FLASH', 'FLEET', 'FLESH', 'FLOAT', 'FLOCK',
  'FLOOD', 'FLOOR', 'FLOUR', 'FLOWN', 'FLUID', 'FLUTE', 'FOCUS', 'FORCE', 'FORGE', 'FORTH',
  'FORTY', 'FOUND', 'FRAME', 'FRANK', 'FRAUD', 'FRESH', 'FRONT', 'FROST', 'FROZE', 'FRUIT',
  'FULLY', 'FUNNY', 'GHOST', 'GIANT', 'GIVEN', 'GLADE', 'GLASS', 'GLEAM', 'GLIDE', 'GLOBE',
  'GLORY', 'GLOVE', 'GRACE', 'GRADE', 'GRAIN', 'GRAND', 'GRANT', 'GRAPE', 'GRAPH', 'GRASP',
  'GRASS', 'GRAVE', 'GREAT', 'GREET', 'GRIEF', 'GRILL', 'GRIND', 'GRIP', 'GROSS', 'GROUP',
  'GROVE', 'GROWTH', 'GUARD', 'GUESS', 'GUEST', 'GUIDE', 'GUILT', 'HABIT', 'HANDY', 'HAPPY',
  'HARSH', 'HATCH', 'HAVEN', 'HEART', 'HEAVY', 'HELLO', 'HONEY', 'HONOR', 'HORSE', 'HOTEL',
  'HOUSE', 'HUMAN', 'HUMOR', 'HURRY', 'IDEAL', 'IMAGE', 'INDEX', 'INNER', 'INPUT', 'ISSUE',
  'IVORY', 'JEANS', 'JELLY', 'JEWEL', 'JOINT', 'JUDGE', 'JUICE', 'KNIFE', 'KNOCK', 'KNOWS',
  'LABEL', 'LABOR', 'LARGE', 'LASER', 'LATER', 'LAUGH', 'LAYER', 'LEAFY', 'LEARN', 'LEASE',
  'LEAST', 'LEAVE', 'LEGAL', 'LEMON', 'LEVEL', 'LEVER', 'LIGHT', 'LIMIT', 'LINEN', 'LIVER',
  'LOBBY', 'LOCAL', 'LODGE', 'LOGIC', 'LOOSE', 'LOVER', 'LOWER', 'LOYAL', 'LUCKY', 'LUNAR',
  'LUNCH', 'MAGIC', 'MAJOR', 'MAKER', 'MANGO', 'MANOR', 'MAPLE', 'MARCH', 'MATCH', 'MAYOR',
  'MEDAL', 'MEDIA', 'MERCY', 'MERIT', 'METAL', 'MICRO', 'MIDST', 'MIGHT', 'MINER', 'MINOR',
  'MODEL', 'MODEM', 'MONEY', 'MONTH', 'MORAL', 'MOTOR', 'MOUNT', 'MOUSE', 'MOUTH', 'MOVIE',
  'MUSIC', 'NAVAL', 'NERVE', 'NEVER', 'NIGHT', 'NOBLE', 'NOISE', 'NORTH', 'NOTED', 'NOVEL',
  'NURSE', 'OCEAN', 'OFFER', 'OFTEN', 'ONION', 'ONSET', 'OPERA', 'ORBIT', 'ORDER', 'ORGAN',
  'OTHER', 'OUTER', 'OWNER', 'OXIDE', 'PAINT', 'PANEL', 'PANIC', 'PAPER', 'PARTY', 'PASTA',
  'PATCH', 'PAUSE', 'PEACE', 'PEACH', 'PEARL', 'PENNY', 'PHASE', 'PHONE', 'PHOTO', 'PIANO',
  'PIECE', 'PILOT', 'PITCH', 'PIVOT', 'PIZZA', 'PLACE', 'PLAIN', 'PLANE', 'PLANT', 'PLATE',
  'PLAZA', 'POINT', 'POLAR', 'PORCH', 'POUND', 'POWER', 'PRESS', 'PRICE', 'PRIDE', 'PRIME',
  'PRINT', 'PRIZE', 'PROOF', 'PROUD', 'PROVE', 'PULSE', 'PUNCH', 'PUPIL', 'PURSE', 'QUEEN',
  'QUERY', 'QUEST', 'QUICK', 'QUIET', 'QUOTA', 'RADAR', 'RADIO', 'RAISE', 'RALLY', 'RANCH',
  'RANGE', 'RAPID', 'RATIO', 'REACH', 'REACT', 'READY', 'REALM', 'REBEL', 'REFER', 'REIGN',
  'RELAX', 'RELIC', 'RENEW', 'REPAY', 'REPLY', 'RESET', 'RIDER', 'RIDGE', 'RIGHT', 'RIGID',
  'RIVAL', 'RIVER', 'ROBOT', 'ROCKY', 'ROGUE', 'ROMAN', 'ROUGH', 'ROUND', 'ROUTE', 'ROYAL',
  'RUGBY', 'RULER', 'RURAL', 'SADLY', 'SAINT', 'SALAD', 'SALON', 'SAUCE', 'SCALE', 'SCARE',
  'SCENE', 'SCENT', 'SCOPE', 'SCORE', 'SCOUT', 'SCRAP', 'SENSE', 'SERVE', 'SEVEN', 'SHADE',
  'SHAKE', 'SHALL', 'SHAME', 'SHAPE', 'SHARE', 'SHARK', 'SHARP', 'SHEEP', 'SHEER', 'SHEET',
  'SHELF', 'SHELL', 'SHIFT', 'SHINE', 'SHIRT', 'SHOCK', 'SHOOT', 'SHORE', 'SHORT', 'SHOWN',
  'SIGHT', 'SIGMA', 'SILLY', 'SINCE', 'SKILL', 'SKIRT', 'SKULL', 'SLATE', 'SLEEP', 'SLICE',
  'SLIDE', 'SLOPE', 'SMART', 'SMELL', 'SMILE', 'SMOKE', 'SNACK', 'SNAKE', 'SOLAR', 'SOLID',
  'SOLVE', 'SORRY', 'SOUND', 'SOUTH', 'SPACE', 'SPARE', 'SPARK', 'SPEAK', 'SPEED', 'SPELL',
  'SPEND', 'SPICE', 'SPILL', 'SPINE', 'SPITE', 'SPLIT', 'SPOKE', 'SPOON', 'SPORT', 'STACK',
  'STAFF', 'STAGE', 'STAIN', 'STAIR', 'STAKE', 'STAMP', 'STAND', 'STARE', 'START', 'STATE',
  'STEAM', 'STEEL', 'STEEP', 'STEER', 'STICK', 'STIFF', 'STILL', 'STOCK', 'STONE', 'STOOL',
  'STORE', 'STORM', 'STORY', 'STOVE', 'STRAP', 'STRAW', 'STRIP', 'STUCK', 'STUDY', 'STUFF',
  'STYLE', 'SUGAR', 'SUITE', 'SUNNY', 'SUPER', 'SURGE', 'SWAMP', 'SWEAR', 'SWEAT', 'SWEET',
  'SWIFT', 'SWORD', 'TABLE', 'TAKEN', 'TASTE', 'TEACH', 'TEMPO', 'TENTH', 'THANK', 'THEME',
  'THICK', 'THIEF', 'THING', 'THINK', 'THIRD', 'THORN', 'THOSE', 'THREE', 'THROW', 'TIGER',
  'TIGHT', 'TIMER', 'TIRED', 'TITLE', 'TOAST', 'TODAY', 'TOKEN', 'TOOTH', 'TOPIC', 'TOTAL',
  'TOUCH', 'TOUGH', 'TOWER', 'TOXIC', 'TRACE', 'TRACK', 'TRACT', 'TRADE', 'TRAIL', 'TRAIN',
  'TRAIT', 'TRASH', 'TREAT', 'TREND', 'TRIAL', 'TRIBE', 'TRICK', 'TROOP', 'TRUCK', 'TRULY',
  'TRUNK', 'TRUST', 'TRUTH', 'TULIP', 'TUTOR', 'TWICE', 'TWIST', 'TYING', 'UNCLE', 'UNDER',
  'UNION', 'UNITY', 'UNTIL', 'UPPER', 'UPSET', 'URBAN', 'USAGE', 'USUAL', 'VAGUE', 'VALID',
  'VALUE', 'VALVE', 'VAPOR', 'VAULT', 'VENUE', 'VERVE', 'VIDEO', 'VIGOR', 'VIRAL', 'VIRUS',
  'VISIT', 'VITAL', 'VIVID', 'VOCAL', 'VOICE', 'VOWEL', 'WASTE', 'WATCH', 'WATER', 'WEDGE',
  'WEIGH', 'WHEAT', 'WHEEL', 'WHERE', 'WHICH', 'WHILE', 'WHITE', 'WHOLE', 'WHOSE', 'WIDOW',
  'WIDTH', 'WINDY', 'WITCH', 'WOMAN', 'WOMEN', 'WORLD', 'WORRY', 'WORSE', 'WORST', 'WORTH',
  'WOULD', 'WOUND', 'WRECK', 'WRIST', 'WRITE', 'WRONG', 'YACHT', 'YEARN', 'YIELD', 'YOUNG',
  'YOUTH', 'ZEBRA'
];

/**
 * Initialize dictionary for validating submitted guesses
 */
function initDictionary() {
  try {
    const words = require('an-array-of-english-words');
    const valid = new Set();
    for (const w of words) {
      if (w.length === 5 && /^[a-zA-Z]+$/.test(w)) {
        valid.add(w.toUpperCase());
      }
    }
    // Ensure all curated words are in the valid guess set
    for (const cw of CURATED_TARGET_WORDS) {
      valid.add(cw);
    }
    ALL_VALID_GUESSES = valid;
    console.log(`[WordleDuel] Initialized dictionary with ${ALL_VALID_GUESSES.size} valid 5-letter words.`);
  } catch (err) {
    console.error('[WordleDuel] Failed to load dictionary, using curated fallback:', err);
    ALL_VALID_GUESSES = new Set(CURATED_TARGET_WORDS);
  }
}

// Auto-initialize
initDictionary();

/**
 * Two-pass Wordle feedback algorithm.
 * Guarantees correct duplicate-letter handling.
 *
 * Example: Secret 'APPLE', Guess 'PAPER'
 * -> Pass 1: index 2 ('P' vs 'P') is 'correct'
 * -> Pass 2: index 0 ('P') is 'present' (uses remaining 1 'P')
 *            index 1 ('A') is 'present'
 *            index 3 ('E') is 'present'
 *            index 4 ('R') is 'absent'
 * Result: ['present', 'present', 'correct', 'present', 'absent']
 *
 * @param {string} guess - 5-letter uppercase guess
 * @param {string} secret - 5-letter uppercase secret
 * @returns {Array<'correct' | 'present' | 'absent'>}
 */
export function evaluateGuess(guess, secret) {
  const g = guess.toUpperCase().trim();
  const s = secret.toUpperCase().trim();
  const feedback = new Array(5).fill('absent');
  const availableCounts = {};

  // Pass 1: Find all exact matches ('correct')
  for (let i = 0; i < 5; i++) {
    if (g[i] === s[i]) {
      feedback[i] = 'correct';
    } else {
      availableCounts[s[i]] = (availableCounts[s[i]] || 0) + 1;
    }
  }

  // Pass 2: Find partial matches ('present') or mark 'absent'
  for (let i = 0; i < 5; i++) {
    if (feedback[i] === 'correct') continue;
    const letter = g[i];
    if (availableCounts[letter] && availableCounts[letter] > 0) {
      feedback[i] = 'present';
      availableCounts[letter] -= 1;
    } else {
      feedback[i] = 'absent';
    }
  }

  return feedback;
}

/**
 * Pick a random secret target word from the curated list
 */
export function getRandomTargetWord() {
  const idx = Math.floor(Math.random() * CURATED_TARGET_WORDS.length);
  return CURATED_TARGET_WORDS[idx];
}

/**
 * Validate if a word is an acceptable 5-letter English word
 */
export function isValidGuess(word) {
  if (!word || typeof word !== 'string' || word.length !== 5) return false;
  return ALL_VALID_GUESSES.has(word.toUpperCase().trim());
}

/**
 * Create initial game state for a new Wordle Duel match
 */
export function createInitialGameState() {
  const secretWord = getRandomTargetWord();
  return {
    secretWord,
    status: 'playing', // 'playing' | 'game_over'
    winner: null,      // 'p1' | 'p2' | 'draw' | null
    players: {
      p1: {
        guesses: [], // [{ word: 'CRANE', feedback: ['absent', ...] }]
        completed: false,
        won: false,
      },
      p2: {
        guesses: [],
        completed: false,
        won: false,
      },
    },
    createdAt: Date.now(),
  };
}

/**
 * Process a guess submitted by playerSlot ('p1' | 'p2')
 */
export function processGuess(gameState, playerSlot, rawWord) {
  if (!gameState || gameState.status !== 'playing') {
    return { ok: false, error: 'game_not_active' };
  }

  const player = gameState.players[playerSlot];
  if (!player || player.completed) {
    return { ok: false, error: 'player_already_completed' };
  }

  const word = (rawWord || '').toUpperCase().trim();
  if (word.length !== 5) {
    return { ok: false, error: 'invalid_length', message: 'Word must be 5 letters' };
  }

  if (!isValidGuess(word)) {
    return { ok: false, error: 'not_in_word_list', message: 'Not in word list' };
  }

  // Calculate feedback
  const feedback = evaluateGuess(word, gameState.secretWord);
  const isCorrect = feedback.every((f) => f === 'correct');

  // Record guess
  player.guesses.push({ word, feedback });

  if (isCorrect) {
    player.won = true;
    player.completed = true;
    gameState.status = 'game_over';
    gameState.winner = playerSlot; // First player to guess wins immediately!
  } else if (player.guesses.length >= 6) {
    player.completed = true;

    // Check if both players have now exhausted all 6 guesses without winning
    const opponentSlot = playerSlot === 'p1' ? 'p2' : 'p1';
    const opponent = gameState.players[opponentSlot];
    if (opponent.completed && !opponent.won) {
      gameState.status = 'game_over';
      gameState.winner = 'draw';
    }
  }

  return {
    ok: true,
    feedback,
    isCorrect,
    isGameOver: gameState.status === 'game_over',
    winner: gameState.winner,
  };
}

/**
 * Return sanitized state for playerSlot.
 * Partner visibility: opponent's guessed letters and colored feedback
 * are shared live so both players can follow each other's progress.
 * The secretWord is only revealed once the game is over.
 */
export function getSanitizedState(gameState, playerSlot) {
  if (!gameState) return null;

  const opponentSlot = playerSlot === 'p1' ? 'p2' : 'p1';
  const myPlayer = gameState.players[playerSlot];
  const opponent = gameState.players[opponentSlot];
  const isGameOver = gameState.status === 'game_over';

  return {
    status: gameState.status,
    winner: gameState.winner,
    myGuesses: myPlayer ? myPlayer.guesses : [],
    myCompleted: myPlayer ? myPlayer.completed : false,
    myWon: myPlayer ? myPlayer.won : false,
    // Partner's full guess grid with actual letters and feedback
    partnerGuesses: opponent ? opponent.guesses.map((g) => ({ word: g.word, feedback: g.feedback })) : [],
    partnerCompleted: opponent ? opponent.completed : false,
    partnerWon: opponent ? opponent.won : false,
    // Secret word is revealed only when match is finished
    secretWord: isGameOver ? gameState.secretWord : null,
  };
}

export const wordleService = {
  evaluateGuess,
  getRandomTargetWord,
  isValidGuess,
  createInitialGameState,
  processGuess,
  getSanitizedState,
};
