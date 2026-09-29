import { createRequire } from 'module';

const require = createRequire(import.meta.url);

let WORDS_SET = new Set();
let VALID_COMBOS = [];

/**
 * Initialize dictionary and generate verified letter combinations
 */
function init() {
  console.time('[BombParty] Loaded dictionary & combos');
  try {
    const words = require('an-array-of-english-words');
    WORDS_SET = new Set(words.map(w => w.toLowerCase()));

    // Find all 2 and 3 letter combos with high frequencies
    const counts = new Map();
    for (const w of words) {
      if (w.length < 3 || w.length > 15 || !/^[a-z]+$/.test(w)) continue;
      const seenInWord = new Set();
      for (let len = 2; len <= 3; len++) {
        for (let i = 0; i <= w.length - len; i++) {
          seenInWord.add(w.slice(i, i + len));
        }
      }
      for (const combo of seenInWord) {
        counts.set(combo, (counts.get(combo) || 0) + 1);
      }
    }

    // Filter combos: at least 150 words for 2-letter, 60 words for 3-letter
    const combos = [];
    for (const [combo, count] of counts.entries()) {
      if (combo.length === 2 && count >= 150) {
        combos.push(combo.toUpperCase());
      } else if (combo.length === 3 && count >= 60) {
        combos.push(combo.toUpperCase());
      }
    }

    VALID_COMBOS = combos;
    console.timeEnd('[BombParty] Loaded dictionary & combos');
    console.log(`[BombParty] Initialized with ${WORDS_SET.size} words and ${VALID_COMBOS.length} verified combos.`);
  } catch (err) {
    console.error('[BombParty] Failed to load dictionary:', err);
    // Safe fallback combos if package fails to load
    VALID_COMBOS = [
      'ENT', 'ING', 'PRO', 'ATE', 'TER', 'CON', 'MAN', 'VER', 'CAT', 'RUN',
      'STR', 'ACK', 'LIGHT', 'ION', 'PER', 'FOR', 'EST', 'ALL', 'OUT', 'COM',
      'STA', 'RED', 'CAR', 'LINE', 'PORT', 'ABLE', 'SH', 'CH', 'TH', 'ST'
    ];
  }
}

// Auto initialize on import
init();

export const bombPartyService = {
  getRandomCombo(exclude = []) {
    if (!VALID_COMBOS.length) return 'ENT';
    const excludeSet = new Set(exclude.map(c => c.toUpperCase()));
    let combo = 'ENT';
    for (let attempts = 0; attempts < 30; attempts++) {
      const candidate = VALID_COMBOS[Math.floor(Math.random() * VALID_COMBOS.length)];
      if (!excludeSet.has(candidate)) {
        combo = candidate;
        break;
      }
    }
    return combo;
  },

  validateWord(rawWord, prompt, usedWords) {
    if (!rawWord || typeof rawWord !== 'string') {
      return { valid: false, reason: 'empty', message: 'Type a word first' };
    }

    const word = rawWord.trim().toLowerCase();
    const cleanPrompt = (prompt || '').trim().toLowerCase();

    if (!/^[a-z]+$/.test(word)) {
      return { valid: false, reason: 'invalid_characters', message: 'Letters only' };
    }

    if (word.length < cleanPrompt.length) {
      return { valid: false, reason: 'too_short', message: 'Too short' };
    }

    if (!word.includes(cleanPrompt)) {
      return { valid: false, reason: 'missing_prompt', message: `Must contain "${cleanPrompt.toUpperCase()}"` };
    }

    if (usedWords && (usedWords.has?.(word) || (Array.isArray(usedWords) && usedWords.includes(word)))) {
      return { valid: false, reason: 'already_used', message: `"${word.toUpperCase()}" already used this match!` };
    }

    if (!WORDS_SET.has(word)) {
      return { valid: false, reason: 'not_in_dictionary', message: `"${word.toUpperCase()}" is not in dictionary` };
    }

    return { valid: true, word };
  }
};
