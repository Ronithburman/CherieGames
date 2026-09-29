import React from 'react';

/**
 * Collectible Game Card Art — Bold Flat Illustration Style
 *
 * Design DNA (A+C hybrid — Tang's World collectible frame + stamp poster boldness):
 * - Each card has a vivid SOLID background color (not dark gradients)
 * - Illustrations use thick outlines (3-4px), flat filled shapes, 2-3 accent colors
 * - A white/cream inner mat frames the art area (physical card feel)
 * - viewBox 120×96 gives room for full scenes, not tiny centered symbols
 * - Every card is visually distinct at a glance, even at 320px mobile width
 */

const GAME_CARDS = {
  // ─── 1. Chess — Warm gold #D4A017 ──────────────────────────────
  chess: {
    bg: '#D4A017',
    border: '#B8860B',
    renderArt: () => (
      <svg viewBox="0 0 120 96" fill="none" xmlns="http://www.w3.org/2000/svg" className="card-art-svg">
        {/* Checkered board floor */}
        <rect x="20" y="62" width="12" height="12" fill="#1A1510" opacity="0.3" />
        <rect x="44" y="62" width="12" height="12" fill="#1A1510" opacity="0.3" />
        <rect x="68" y="62" width="12" height="12" fill="#1A1510" opacity="0.3" />
        <rect x="32" y="74" width="12" height="12" fill="#1A1510" opacity="0.15" />
        <rect x="56" y="74" width="12" height="12" fill="#1A1510" opacity="0.15" />
        <rect x="80" y="74" width="12" height="12" fill="#1A1510" opacity="0.15" />
        {/* King piece — chunky geometric */}
        <rect x="44" y="58" width="32" height="6" rx="2" fill="#1A1510" stroke="#1A1510" strokeWidth="3" />
        <path d="M48 58L50 42H70L72 58" fill="#FFF8E1" stroke="#1A1510" strokeWidth="3" strokeLinejoin="round" />
        <path d="M52 42L54 30H66L68 42" fill="#FFF8E1" stroke="#1A1510" strokeWidth="3" strokeLinejoin="round" />
        <rect x="55" y="22" width="10" height="10" rx="2" fill="#FFF8E1" stroke="#1A1510" strokeWidth="3" />
        {/* Cross on top */}
        <line x1="60" y1="14" x2="60" y2="22" stroke="#1A1510" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="55" y1="18" x2="65" y2="18" stroke="#1A1510" strokeWidth="3.5" strokeLinecap="round" />
        {/* Decorative gems */}
        <circle cx="60" cy="36" r="3" fill="#FC4F49" stroke="#1A1510" strokeWidth="2" />
        <circle cx="56" cy="50" r="2" fill="#F6D56A" stroke="#1A1510" strokeWidth="1.5" />
        <circle cx="64" cy="50" r="2" fill="#F6D56A" stroke="#1A1510" strokeWidth="1.5" />
      </svg>
    ),
  },

  // ─── 2. Connect 4 — Royal blue #2563EB ─────────────────────────
  connect4: {
    bg: '#2563EB',
    border: '#1D4ED8',
    renderArt: () => (
      <svg viewBox="0 0 120 96" fill="none" xmlns="http://www.w3.org/2000/svg" className="card-art-svg">
        {/* Board frame */}
        <rect x="18" y="16" width="84" height="60" rx="6" fill="#1E3A8A" stroke="#1A1510" strokeWidth="3" />
        {/* Grid holes — row 1 */}
        <circle cx="34" cy="30" r="7" fill="#2563EB" stroke="#1A1510" strokeWidth="2.5" />
        <circle cx="52" cy="30" r="7" fill="#2563EB" stroke="#1A1510" strokeWidth="2.5" />
        <circle cx="70" cy="30" r="7" fill="#2563EB" stroke="#1A1510" strokeWidth="2.5" />
        <circle cx="88" cy="30" r="7" fill="#2563EB" stroke="#1A1510" strokeWidth="2.5" />
        {/* Row 2 — some filled */}
        <circle cx="34" cy="48" r="7" fill="#2563EB" stroke="#1A1510" strokeWidth="2.5" />
        <circle cx="52" cy="48" r="7" fill="#FC4F49" stroke="#1A1510" strokeWidth="2.5" />
        <circle cx="70" cy="48" r="7" fill="#F6D56A" stroke="#1A1510" strokeWidth="2.5" />
        <circle cx="88" cy="48" r="7" fill="#2563EB" stroke="#1A1510" strokeWidth="2.5" />
        {/* Row 3 — more filled */}
        <circle cx="34" cy="66" r="7" fill="#F6D56A" stroke="#1A1510" strokeWidth="2.5" />
        <circle cx="52" cy="66" r="7" fill="#FC4F49" stroke="#1A1510" strokeWidth="2.5" />
        <circle cx="70" cy="66" r="7" fill="#FC4F49" stroke="#1A1510" strokeWidth="2.5" />
        <circle cx="88" cy="66" r="7" fill="#F6D56A" stroke="#1A1510" strokeWidth="2.5" />
        {/* Falling disc */}
        <circle cx="34" cy="14" r="6" fill="#FC4F49" stroke="#1A1510" strokeWidth="2.5" />
        <path d="M34 8V4" stroke="#1A1510" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 2" />
        {/* Stand legs */}
        <path d="M26 76L22 86" stroke="#1A1510" strokeWidth="3" strokeLinecap="round" />
        <path d="M94 76L98 86" stroke="#1A1510" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },

  // ─── 3. Tic-Tac-Toe — Coral red #FC4F49 ───────────────────────
  tictactoe: {
    bg: '#FC4F49',
    border: '#DC2626',
    renderArt: () => (
      <svg viewBox="0 0 120 96" fill="none" xmlns="http://www.w3.org/2000/svg" className="card-art-svg">
        {/* Grid lines */}
        <line x1="48" y1="12" x2="48" y2="84" stroke="#1A1510" strokeWidth="4" strokeLinecap="round" />
        <line x1="76" y1="12" x2="76" y2="84" stroke="#1A1510" strokeWidth="4" strokeLinecap="round" />
        <line x1="18" y1="36" x2="104" y2="36" stroke="#1A1510" strokeWidth="4" strokeLinecap="round" />
        <line x1="18" y1="60" x2="104" y2="60" stroke="#1A1510" strokeWidth="4" strokeLinecap="round" />
        {/* X marks */}
        <g stroke="#FFF8E1" strokeWidth="4" strokeLinecap="round">
          <line x1="25" y1="17" x2="41" y2="31" />
          <line x1="41" y1="17" x2="25" y2="31" />
        </g>
        <g stroke="#FFF8E1" strokeWidth="4" strokeLinecap="round">
          <line x1="53" y1="41" x2="71" y2="55" />
          <line x1="71" y1="41" x2="53" y2="55" />
        </g>
        <g stroke="#FFF8E1" strokeWidth="4" strokeLinecap="round">
          <line x1="25" y1="65" x2="41" y2="79" />
          <line x1="41" y1="65" x2="25" y2="79" />
        </g>
        {/* O marks */}
        <circle cx="62" cy="24" r="9" fill="none" stroke="#F6D56A" strokeWidth="4" />
        <circle cx="90" cy="48" r="9" fill="none" stroke="#F6D56A" strokeWidth="4" />
        <circle cx="90" cy="72" r="9" fill="none" stroke="#F6D56A" strokeWidth="4" />
        {/* Winning line */}
        <line x1="21" y1="72" x2="105" y2="72" stroke="#1A1510" strokeWidth="3" strokeLinecap="round" opacity="0.5" strokeDasharray="6 4" />
      </svg>
    ),
  },

  // ─── 4. Dots & Boxes — Soft pink #E395B7 ──────────────────────
  dots_and_boxes: {
    bg: '#E395B7',
    border: '#DB2777',
    renderArt: () => (
      <svg viewBox="0 0 120 96" fill="none" xmlns="http://www.w3.org/2000/svg" className="card-art-svg">
        {/* Dots grid 4×3 */}
        {[30, 52, 74, 96].map(x => [22, 46, 70].map(y => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill="#1A1510" />
        )))}
        {/* Connected lines — some boxes complete */}
        <line x1="30" y1="22" x2="52" y2="22" stroke="#1A1510" strokeWidth="3" strokeLinecap="round" />
        <line x1="52" y1="22" x2="74" y2="22" stroke="#1A1510" strokeWidth="3" strokeLinecap="round" />
        <line x1="30" y1="22" x2="30" y2="46" stroke="#1A1510" strokeWidth="3" strokeLinecap="round" />
        <line x1="52" y1="22" x2="52" y2="46" stroke="#1A1510" strokeWidth="3" strokeLinecap="round" />
        <line x1="30" y1="46" x2="52" y2="46" stroke="#1A1510" strokeWidth="3" strokeLinecap="round" />
        {/* Filled box with heart */}
        <rect x="31" y="23" width="20" height="22" rx="2" fill="#FFF0F5" opacity="0.6" />
        <path d="M41 39l-.7-.6C37.5 36 36 34.5 36 32.7c0-1.5 1.2-2.7 2.7-2.7.8 0 1.6.4 2.3 1 .7-.6 1.5-1 2.3-1 1.5 0 2.7 1.2 2.7 2.7 0 1.8-1.5 3.3-4.3 5.7L41 39z" fill="#FC4F49" />
        {/* Partial lines */}
        <line x1="74" y1="22" x2="74" y2="46" stroke="#1A1510" strokeWidth="3" strokeLinecap="round" />
        <line x1="52" y1="46" x2="74" y2="46" stroke="#F6D56A" strokeWidth="3" strokeLinecap="round" />
        <line x1="74" y1="46" x2="96" y2="46" stroke="#1A1510" strokeWidth="3" strokeLinecap="round" opacity="0.3" strokeDasharray="4 3" />
        <line x1="30" y1="46" x2="30" y2="70" stroke="#FFF8E1" strokeWidth="3" strokeLinecap="round" />
        <line x1="52" y1="46" x2="52" y2="70" stroke="#1A1510" strokeWidth="3" strokeLinecap="round" opacity="0.3" strokeDasharray="4 3" />
        <line x1="96" y1="22" x2="96" y2="46" stroke="#1A1510" strokeWidth="3" strokeLinecap="round" opacity="0.3" strokeDasharray="4 3" />
      </svg>
    ),
  },

  // ─── 5. Checkers — Deep crimson #B91C1C ────────────────────────
  checkers: {
    bg: '#B91C1C',
    border: '#7F1D1D',
    renderArt: () => (
      <svg viewBox="0 0 120 96" fill="none" xmlns="http://www.w3.org/2000/svg" className="card-art-svg">
        {/* Simplified board */}
        <rect x="22" y="38" width="76" height="50" rx="4" fill="#1A1510" opacity="0.25" />
        {/* Board squares */}
        <rect x="26" y="42" width="16" height="14" fill="#7F1D1D" stroke="#1A1510" strokeWidth="1.5" />
        <rect x="42" y="42" width="16" height="14" fill="#FFF8E1" stroke="#1A1510" strokeWidth="1.5" opacity="0.3" />
        <rect x="58" y="42" width="16" height="14" fill="#7F1D1D" stroke="#1A1510" strokeWidth="1.5" />
        <rect x="74" y="42" width="16" height="14" fill="#FFF8E1" stroke="#1A1510" strokeWidth="1.5" opacity="0.3" />
        <rect x="26" y="56" width="16" height="14" fill="#FFF8E1" stroke="#1A1510" strokeWidth="1.5" opacity="0.3" />
        <rect x="42" y="56" width="16" height="14" fill="#7F1D1D" stroke="#1A1510" strokeWidth="1.5" />
        <rect x="58" y="56" width="16" height="14" fill="#FFF8E1" stroke="#1A1510" strokeWidth="1.5" opacity="0.3" />
        <rect x="74" y="56" width="16" height="14" fill="#7F1D1D" stroke="#1A1510" strokeWidth="1.5" />
        {/* Stacked checkers — front and center */}
        <ellipse cx="60" cy="36" rx="18" ry="8" fill="#1A1510" stroke="#1A1510" strokeWidth="3" />
        <ellipse cx="60" cy="32" rx="18" ry="8" fill="#FFF8E1" stroke="#1A1510" strokeWidth="3" />
        <ellipse cx="60" cy="28" rx="18" ry="8" fill="#1A1510" stroke="#1A1510" strokeWidth="3" />
        <ellipse cx="60" cy="24" rx="18" ry="8" fill="#FC4F49" stroke="#1A1510" strokeWidth="3" />
        {/* Crown on top piece */}
        <path d="M50 20l4-8 6 5 6-5 4 8z" fill="#F6D56A" stroke="#1A1510" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="54" cy="12" r="2" fill="#F6D56A" stroke="#1A1510" strokeWidth="1.5" />
        <circle cx="60" cy="10" r="2" fill="#F6D56A" stroke="#1A1510" strokeWidth="1.5" />
        <circle cx="66" cy="12" r="2" fill="#F6D56A" stroke="#1A1510" strokeWidth="1.5" />
      </svg>
    ),
  },

  // ─── 6. Minesweeper — Charcoal #374151 ─────────────────────────
  minesweeper: {
    bg: '#374151',
    border: '#1F2937',
    renderArt: () => (
      <svg viewBox="0 0 120 96" fill="none" xmlns="http://www.w3.org/2000/svg" className="card-art-svg">
        {/* Grid of tiles */}
        {[22, 42, 62, 82].map(x => [18, 38, 58].map(y => (
          <rect key={`${x}-${y}`} x={x} y={y} width="18" height="18" rx="2" fill="#6B7280" stroke="#1A1510" strokeWidth="2" />
        )))}
        {/* Revealed tiles */}
        <rect x="42" y="38" width="18" height="18" rx="2" fill="#D1D5DB" stroke="#1A1510" strokeWidth="2" />
        <text x="51" y="52" fill="#2563EB" fontSize="13" fontWeight="900" fontFamily="monospace" textAnchor="middle">2</text>
        <rect x="62" y="38" width="18" height="18" rx="2" fill="#D1D5DB" stroke="#1A1510" strokeWidth="2" />
        <text x="71" y="52" fill="#38BDF8" fontSize="13" fontWeight="900" fontFamily="monospace" textAnchor="middle">1</text>
        <rect x="42" y="58" width="18" height="18" rx="2" fill="#D1D5DB" stroke="#1A1510" strokeWidth="2" />
        <text x="51" y="72" fill="#DC2626" fontSize="13" fontWeight="900" fontFamily="monospace" textAnchor="middle">3</text>
        {/* Mine peeking out */}
        <rect x="62" y="58" width="18" height="18" rx="2" fill="#1A1510" stroke="#1A1510" strokeWidth="2" />
        <circle cx="71" cy="67" r="5" fill="#1F2937" stroke="#FFF8E1" strokeWidth="2" />
        <line x1="71" y1="60" x2="71" y2="74" stroke="#FFF8E1" strokeWidth="2" strokeLinecap="round" />
        <line x1="64" y1="67" x2="78" y2="67" stroke="#FFF8E1" strokeWidth="2" strokeLinecap="round" />
        <line x1="66" y1="62" x2="76" y2="72" stroke="#FFF8E1" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="76" y1="62" x2="66" y2="72" stroke="#FFF8E1" strokeWidth="1.5" strokeLinecap="round" />
        {/* Flag on one tile */}
        <rect x="82" y="18" width="18" height="18" rx="2" fill="#6B7280" stroke="#1A1510" strokeWidth="2" />
        <line x1="91" y1="22" x2="91" y2="33" stroke="#1A1510" strokeWidth="2" strokeLinecap="round" />
        <path d="M91 22l8 4-8 4z" fill="#FC4F49" stroke="#1A1510" strokeWidth="1.5" />
      </svg>
    ),
  },

  // ─── 7. Sudoku Race — Teal #0D9488 ─────────────────────────────
  sudoku: {
    bg: '#0D9488',
    border: '#0F766E',
    renderArt: () => (
      <svg viewBox="0 0 120 96" fill="none" xmlns="http://www.w3.org/2000/svg" className="card-art-svg">
        {/* 3×3 bold grid */}
        <rect x="20" y="10" width="80" height="76" rx="5" fill="#134E4A" stroke="#1A1510" strokeWidth="3" />
        {/* Heavy grid lines */}
        <line x1="46.7" y1="10" x2="46.7" y2="86" stroke="#1A1510" strokeWidth="3" />
        <line x1="73.3" y1="10" x2="73.3" y2="86" stroke="#1A1510" strokeWidth="3" />
        <line x1="20" y1="35.3" x2="100" y2="35.3" stroke="#1A1510" strokeWidth="3" />
        <line x1="20" y1="60.7" x2="100" y2="60.7" stroke="#1A1510" strokeWidth="3" />
        {/* Numbers — bold monospace */}
        <text x="33" y="28" fill="#FFF8E1" fontSize="16" fontWeight="900" fontFamily="monospace" textAnchor="middle">5</text>
        <text x="60" y="28" fill="#F6D56A" fontSize="16" fontWeight="900" fontFamily="monospace" textAnchor="middle">3</text>
        <text x="86.5" y="28" fill="#FFF8E1" fontSize="16" fontWeight="900" fontFamily="monospace" textAnchor="middle">7</text>
        <text x="33" y="53" fill="#FFF8E1" fontSize="16" fontWeight="900" fontFamily="monospace" textAnchor="middle">6</text>
        <text x="60" y="53" fill="#FC4F49" fontSize="16" fontWeight="900" fontFamily="monospace" textAnchor="middle">?</text>
        <text x="86.5" y="53" fill="#FFF8E1" fontSize="16" fontWeight="900" fontFamily="monospace" textAnchor="middle">9</text>
        <text x="33" y="79" fill="#FFF8E1" fontSize="16" fontWeight="900" fontFamily="monospace" textAnchor="middle">8</text>
        <text x="60" y="79" fill="#FFF8E1" fontSize="16" fontWeight="900" fontFamily="monospace" textAnchor="middle">1</text>
        <text x="86.5" y="79" fill="#F6D56A" fontSize="16" fontWeight="900" fontFamily="monospace" textAnchor="middle">4</text>
        {/* Speed lines */}
        <line x1="104" y1="20" x2="112" y2="20" stroke="#FFF8E1" strokeWidth="2" strokeLinecap="round" />
        <line x1="106" y1="28" x2="116" y2="28" stroke="#FFF8E1" strokeWidth="2" strokeLinecap="round" />
        <line x1="104" y1="36" x2="110" y2="36" stroke="#FFF8E1" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },

  // ─── 8. Mini Sudoku — Amber #D97706 ────────────────────────────
  mini_sudoku: {
    bg: '#D97706',
    border: '#B45309',
    renderArt: () => (
      <svg viewBox="0 0 120 96" fill="none" xmlns="http://www.w3.org/2000/svg" className="card-art-svg">
        {/* Smaller 2×3 grid — cute candy style */}
        <rect x="24" y="14" width="72" height="68" rx="6" fill="#92400E" stroke="#1A1510" strokeWidth="3" />
        {/* Grid lines */}
        <line x1="48" y1="14" x2="48" y2="82" stroke="#1A1510" strokeWidth="2.5" />
        <line x1="72" y1="14" x2="72" y2="82" stroke="#1A1510" strokeWidth="2.5" />
        <line x1="24" y1="48" x2="96" y2="48" stroke="#1A1510" strokeWidth="2.5" />
        {/* Candy-colored number tiles */}
        <rect x="27" y="17" width="18" height="28" rx="3" fill="#FEF3C7" />
        <text x="36" y="37" fill="#1A1510" fontSize="16" fontWeight="900" fontFamily="monospace" textAnchor="middle">1</text>
        <rect x="51" y="17" width="18" height="28" rx="3" fill="#FECACA" />
        <text x="60" y="37" fill="#1A1510" fontSize="16" fontWeight="900" fontFamily="monospace" textAnchor="middle">4</text>
        <rect x="75" y="17" width="18" height="28" rx="3" fill="#BBF7D0" />
        <text x="84" y="37" fill="#1A1510" fontSize="16" fontWeight="900" fontFamily="monospace" textAnchor="middle">2</text>
        <rect x="27" y="51" width="18" height="28" rx="3" fill="#BFDBFE" />
        <text x="36" y="71" fill="#1A1510" fontSize="16" fontWeight="900" fontFamily="monospace" textAnchor="middle">3</text>
        <rect x="51" y="51" width="18" height="28" rx="3" fill="#E9D5FF" />
        <text x="60" y="71" fill="#1A1510" fontSize="16" fontWeight="900" fontFamily="monospace" textAnchor="middle">6</text>
        <rect x="75" y="51" width="18" height="28" rx="3" fill="#FEF3C7" />
        <text x="84" y="71" fill="#1A1510" fontSize="16" fontWeight="900" fontFamily="monospace" textAnchor="middle">5</text>
        {/* Sparkle decorations */}
        <text x="106" y="24" fill="#FFF8E1" fontSize="12">✦</text>
        <text x="8" y="70" fill="#FFF8E1" fontSize="10">✦</text>
      </svg>
    ),
  },

  // ─── 9. Memory Race — Maroon #7F1D1D ───────────────────────────
  memory: {
    bg: '#7F1D1D',
    border: '#5C1313',
    renderArt: () => (
      <svg viewBox="0 0 120 96" fill="none" xmlns="http://www.w3.org/2000/svg" className="card-art-svg">
        {/* Face-down card (left, tilted) */}
        <g transform="translate(36, 48) rotate(-12)">
          <rect x="-18" y="-26" width="36" height="50" rx="4" fill="#1A1510" stroke="#FFF8E1" strokeWidth="2.5" />
          <rect x="-12" y="-20" width="24" height="38" rx="2" fill="#991B1B" />
          <text x="0" y="4" fill="#FFF8E1" fontSize="22" fontWeight="900" textAnchor="middle" fontFamily="monospace">?</text>
        </g>
        {/* Face-up card (right, tilted) */}
        <g transform="translate(82, 46) rotate(10)">
          <rect x="-18" y="-26" width="36" height="50" rx="4" fill="#FFF8E1" stroke="#1A1510" strokeWidth="2.5" />
          <path d="M0 6l-1.2-1C-5 1.6-8-1-8-4.2c0-2.6 2-4.7 4.5-4.7 1.5 0 2.6.6 3.5 1.5.9-.9 2-1.5 3.5-1.5C6-8.9 8-6.8 8-4.2 8-1 5 1.6 1.2 5L0 6z" fill="#FC4F49" stroke="#1A1510" strokeWidth="2" />
        </g>
        {/* Match sparkle */}
        <circle cx="58" cy="16" r="3" fill="#F6D56A" />
        <line x1="58" y1="10" x2="58" y2="8" stroke="#F6D56A" strokeWidth="2" strokeLinecap="round" />
        <line x1="52" y1="14" x2="50" y2="13" stroke="#F6D56A" strokeWidth="2" strokeLinecap="round" />
        <line x1="64" y1="14" x2="66" y2="13" stroke="#F6D56A" strokeWidth="2" strokeLinecap="round" />
        <line x1="55" y1="20" x2="53" y2="22" stroke="#F6D56A" strokeWidth="2" strokeLinecap="round" />
        <line x1="61" y1="20" x2="63" y2="22" stroke="#F6D56A" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },

  // ─── 10. Sliding Puzzle — Violet #7C3AED ───────────────────────
  sliding: {
    bg: '#7C3AED',
    border: '#6D28D9',
    renderArt: () => (
      <svg viewBox="0 0 120 96" fill="none" xmlns="http://www.w3.org/2000/svg" className="card-art-svg">
        {/* 3×3 grid frame */}
        <rect x="22" y="10" width="76" height="76" rx="5" fill="#4C1D95" stroke="#1A1510" strokeWidth="3" />
        {/* Tiles */}
        <rect x="25" y="13" width="22" height="22" rx="3" fill="#A78BFA" stroke="#1A1510" strokeWidth="2.5" />
        <text x="36" y="29" fill="#1A1510" fontSize="14" fontWeight="900" fontFamily="monospace" textAnchor="middle">1</text>
        <rect x="49" y="13" width="22" height="22" rx="3" fill="#C4B5FD" stroke="#1A1510" strokeWidth="2.5" />
        <text x="60" y="29" fill="#1A1510" fontSize="14" fontWeight="900" fontFamily="monospace" textAnchor="middle">2</text>
        <rect x="73" y="13" width="22" height="22" rx="3" fill="#A78BFA" stroke="#1A1510" strokeWidth="2.5" />
        <text x="84" y="29" fill="#1A1510" fontSize="14" fontWeight="900" fontFamily="monospace" textAnchor="middle">3</text>
        <rect x="25" y="37" width="22" height="22" rx="3" fill="#C4B5FD" stroke="#1A1510" strokeWidth="2.5" />
        <text x="36" y="53" fill="#1A1510" fontSize="14" fontWeight="900" fontFamily="monospace" textAnchor="middle">4</text>
        {/* Empty gap */}
        <rect x="49" y="37" width="22" height="22" rx="3" fill="#2E1065" stroke="#1A1510" strokeWidth="2" strokeDasharray="4 3" />
        <rect x="73" y="37" width="22" height="22" rx="3" fill="#A78BFA" stroke="#1A1510" strokeWidth="2.5" />
        <text x="84" y="53" fill="#1A1510" fontSize="14" fontWeight="900" fontFamily="monospace" textAnchor="middle">6</text>
        <rect x="25" y="61" width="22" height="22" rx="3" fill="#A78BFA" stroke="#1A1510" strokeWidth="2.5" />
        <text x="36" y="77" fill="#1A1510" fontSize="14" fontWeight="900" fontFamily="monospace" textAnchor="middle">7</text>
        <rect x="49" y="61" width="22" height="22" rx="3" fill="#C4B5FD" stroke="#1A1510" strokeWidth="2.5" />
        <text x="60" y="77" fill="#1A1510" fontSize="14" fontWeight="900" fontFamily="monospace" textAnchor="middle">5</text>
        <rect x="73" y="61" width="22" height="22" rx="3" fill="#A78BFA" stroke="#1A1510" strokeWidth="2.5" />
        <text x="84" y="77" fill="#1A1510" fontSize="14" fontWeight="900" fontFamily="monospace" textAnchor="middle">8</text>
        {/* Arrow showing slide direction */}
        <path d="M60 40L60 50" stroke="#F6D56A" strokeWidth="3" strokeLinecap="round" />
        <path d="M56 47L60 52L64 47" stroke="#F6D56A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },

  // ─── 11. This or That — Hot pink #EC4899 ──────────────────────
  this_or_that: {
    bg: '#EC4899',
    border: '#BE185D',
    renderArt: () => (
      <svg viewBox="0 0 120 96" fill="none" xmlns="http://www.w3.org/2000/svg" className="card-art-svg">
        {/* Left heart half */}
        <path d="M60 80L28 50C18 40 18 26 28 18c8-6 18-2 22 4l10 14" fill="#FFF0F5" stroke="#1A1510" strokeWidth="3" strokeLinejoin="round" />
        {/* Right heart half */}
        <path d="M60 80L92 50C102 40 102 26 92 18c-8-6-18-2-22 4L60 36" fill="#F6D56A" stroke="#1A1510" strokeWidth="3" strokeLinejoin="round" />
        {/* Dividing line */}
        <line x1="60" y1="18" x2="60" y2="82" stroke="#1A1510" strokeWidth="3" strokeLinecap="round" />
        {/* VS badge in center */}
        <circle cx="60" cy="48" r="11" fill="#1A1510" />
        <text x="60" y="53" fill="#FFF8E1" fontSize="12" fontWeight="900" textAnchor="middle" fontFamily="monospace">VS</text>
        {/* Sparkles */}
        <circle cx="36" cy="28" r="2.5" fill="#FC4F49" />
        <circle cx="84" cy="28" r="2.5" fill="#FC4F49" />
      </svg>
    ),
  },

  // ─── 12. Bomb Party — Orange-red #EA580C ──────────────────────
  bomb_party: {
    bg: '#EA580C',
    border: '#C2410C',
    renderArt: () => (
      <svg viewBox="0 0 120 96" fill="none" xmlns="http://www.w3.org/2000/svg" className="card-art-svg">
        {/* Bomb body */}
        <circle cx="58" cy="54" r="26" fill="#1A1510" stroke="#1A1510" strokeWidth="3" />
        <circle cx="58" cy="54" r="24" fill="#292524" stroke="#FFF8E1" strokeWidth="2" />
        {/* Highlight */}
        <ellipse cx="48" cy="44" rx="6" ry="4" fill="#FFF8E1" opacity="0.25" />
        {/* Fuse cap */}
        <rect x="54" y="26" width="10" height="7" rx="2" fill="#78716C" stroke="#1A1510" strokeWidth="2.5" />
        {/* Fuse line */}
        <path d="M59 26C59 18 64 16 70 14C76 12 80 14 82 10" fill="none" stroke="#A16207" strokeWidth="3" strokeLinecap="round" />
        {/* Spark / explosion at fuse tip */}
        <circle cx="82" cy="10" r="4" fill="#F6D56A" />
        <line x1="82" y1="2" x2="82" y2="5" stroke="#FC4F49" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="76" y1="6" x2="78" y2="8" stroke="#FC4F49" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="88" y1="6" x2="86" y2="8" stroke="#FC4F49" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="90" y1="12" x2="87" y2="12" stroke="#F6D56A" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="74" y1="12" x2="77" y2="12" stroke="#F6D56A" strokeWidth="2.5" strokeLinecap="round" />
        {/* BOOM text */}
        <text x="58" y="60" fill="#FFF8E1" fontSize="14" fontWeight="900" textAnchor="middle" fontFamily="monospace" opacity="0.15">BOOM</text>
      </svg>
    ),
  },

  // ─── 13. Battleship — Navy #1E3A5F ─────────────────────────────
  battleship: {
    bg: '#1E3A5F',
    border: '#172554',
    renderArt: () => (
      <svg viewBox="0 0 120 96" fill="none" xmlns="http://www.w3.org/2000/svg" className="card-art-svg">
        {/* Radar circle */}
        <circle cx="60" cy="48" r="36" fill="#0F172A" stroke="#38BDF8" strokeWidth="2.5" />
        <circle cx="60" cy="48" r="24" fill="none" stroke="#38BDF8" strokeWidth="1.5" opacity="0.4" />
        <circle cx="60" cy="48" r="12" fill="none" stroke="#38BDF8" strokeWidth="1.5" opacity="0.3" />
        {/* Crosshairs */}
        <line x1="24" y1="48" x2="96" y2="48" stroke="#38BDF8" strokeWidth="1" opacity="0.5" />
        <line x1="60" y1="12" x2="60" y2="84" stroke="#38BDF8" strokeWidth="1" opacity="0.5" />
        {/* Radar sweep */}
        <path d="M60 48L85 28" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M60 48L85 28L75 38Z" fill="#38BDF8" opacity="0.15" />
        {/* Target blip */}
        <circle cx="74" cy="36" r="4" fill="#FC4F49" stroke="#1A1510" strokeWidth="2" />
        <circle cx="74" cy="36" r="8" fill="none" stroke="#FC4F49" strokeWidth="1.5" opacity="0.5" />
        <circle cx="74" cy="36" r="12" fill="none" stroke="#FC4F49" strokeWidth="1" opacity="0.25" />
        {/* Small ship silhouette */}
        <path d="M38 64l-6 4h24l-6-4z" fill="#FFF8E1" stroke="#1A1510" strokeWidth="2" strokeLinejoin="round" />
        <rect x="42" y="60" width="4" height="5" fill="#FFF8E1" stroke="#1A1510" strokeWidth="1.5" />
      </svg>
    ),
  },

  // ─── 14. Wordle Duel — Green #38BDF8 ───────────────────────────
  wordle: {
    bg: '#38BDF8',
    border: '#15803D',
    renderArt: () => (
      <svg viewBox="0 0 120 96" fill="none" xmlns="http://www.w3.org/2000/svg" className="card-art-svg">
        {/* 5 letter tiles in a row */}
        <rect x="10" y="26" width="18" height="22" rx="3" fill="#38BDF8" stroke="#1A1510" strokeWidth="3" />
        <text x="19" y="42" fill="#FFF8E1" fontSize="14" fontWeight="900" fontFamily="monospace" textAnchor="middle">W</text>
        <rect x="30" y="26" width="18" height="22" rx="3" fill="#F6D56A" stroke="#1A1510" strokeWidth="3" />
        <text x="39" y="42" fill="#1A1510" fontSize="14" fontWeight="900" fontFamily="monospace" textAnchor="middle">O</text>
        <rect x="50" y="26" width="18" height="22" rx="3" fill="#6B7280" stroke="#1A1510" strokeWidth="3" />
        <text x="59" y="42" fill="#FFF8E1" fontSize="14" fontWeight="900" fontFamily="monospace" textAnchor="middle">R</text>
        <rect x="70" y="26" width="18" height="22" rx="3" fill="#38BDF8" stroke="#1A1510" strokeWidth="3" />
        <text x="79" y="42" fill="#FFF8E1" fontSize="14" fontWeight="900" fontFamily="monospace" textAnchor="middle">D</text>
        <rect x="90" y="26" width="18" height="22" rx="3" fill="#38BDF8" stroke="#1A1510" strokeWidth="3" />
        <text x="99" y="42" fill="#FFF8E1" fontSize="14" fontWeight="900" fontFamily="monospace" textAnchor="middle">S</text>
        {/* Second row — guessing */}
        <rect x="10" y="52" width="18" height="22" rx="3" fill="#FFF8E1" stroke="#1A1510" strokeWidth="2.5" />
        <text x="19" y="68" fill="#1A1510" fontSize="14" fontWeight="900" fontFamily="monospace" textAnchor="middle">D</text>
        <rect x="30" y="52" width="18" height="22" rx="3" fill="#FFF8E1" stroke="#1A1510" strokeWidth="2.5" />
        <text x="39" y="68" fill="#1A1510" fontSize="14" fontWeight="900" fontFamily="monospace" textAnchor="middle">U</text>
        <rect x="50" y="52" width="18" height="22" rx="3" fill="#FFF8E1" stroke="#1A1510" strokeWidth="2.5" />
        <text x="59" y="68" fill="#1A1510" fontSize="14" fontWeight="900" fontFamily="monospace" textAnchor="middle">E</text>
        <rect x="70" y="52" width="18" height="22" rx="3" fill="#FFF8E1" stroke="#1A1510" strokeWidth="2.5" />
        <text x="79" y="68" fill="#1A1510" fontSize="14" fontWeight="900" fontFamily="monospace" textAnchor="middle">L</text>
        <rect x="90" y="52" width="18" height="22" rx="3" fill="#FFF8E1" stroke="#1A1510" strokeWidth="2.5" opacity="0.5" strokeDasharray="4 3" />
        <text x="99" y="68" fill="#1A1510" fontSize="14" fontWeight="900" fontFamily="monospace" textAnchor="middle" opacity="0.3">_</text>
        {/* Cursor blink */}
        <rect x="92" y="56" width="2" height="14" fill="#1A1510" opacity="0.6" />
      </svg>
    ),
  },

  // ─── 15. Who Knows Who Better? — Gold #B8860B ──────────────────
  who_knows_better: {
    bg: '#B8860B',
    border: '#92400E',
    renderArt: () => (
      <svg viewBox="0 0 120 96" fill="none" xmlns="http://www.w3.org/2000/svg" className="card-art-svg">
        {/* Left speech bubble */}
        <rect x="12" y="14" width="42" height="34" rx="8" fill="#FFF8E1" stroke="#1A1510" strokeWidth="3" />
        <path d="M26 48l-6 10 12-6" fill="#FFF8E1" stroke="#1A1510" strokeWidth="3" strokeLinejoin="round" />
        {/* Heart inside left bubble */}
        <path d="M33 34l-.9-.8C29 30.7 27 29 27 26.8c0-1.8 1.4-3.2 3.2-3.2 1 0 2 .5 2.8 1.2.8-.7 1.8-1.2 2.8-1.2 1.8 0 3.2 1.4 3.2 3.2 0 2.2-2 3.9-5.1 6.4L33 34z" fill="#FC4F49" />
        {/* Right speech bubble */}
        <rect x="62" y="22" width="42" height="34" rx="8" fill="#FFF8E1" stroke="#1A1510" strokeWidth="3" />
        <path d="M90 56l6 10-12-6" fill="#FFF8E1" stroke="#1A1510" strokeWidth="3" strokeLinejoin="round" />
        {/* Question mark inside right bubble */}
        <text x="83" y="46" fill="#1A1510" fontSize="22" fontWeight="900" textAnchor="middle" fontFamily="monospace">?</text>
        {/* Connection dots */}
        <circle cx="56" cy="38" r="2.5" fill="#1A1510" />
        <circle cx="60" cy="42" r="2" fill="#1A1510" opacity="0.6" />
        <circle cx="64" cy="34" r="1.5" fill="#1A1510" opacity="0.35" />
        {/* Two small person icons at bottom */}
        <circle cx="40" cy="74" r="6" fill="#FC4F49" stroke="#1A1510" strokeWidth="2.5" />
        <path d="M30 88c0-5.5 4.5-10 10-10s10 4.5 10 10" fill="#FC4F49" stroke="#1A1510" strokeWidth="2.5" />
        <circle cx="80" cy="74" r="6" fill="#F6D56A" stroke="#1A1510" strokeWidth="2.5" />
        <path d="M70 88c0-5.5 4.5-10 10-10s10 4.5 10 10" fill="#F6D56A" stroke="#1A1510" strokeWidth="2.5" />
      </svg>
    ),
  },
};

/**
 * GameCardArt — Collectible card-style game thumbnail
 *
 * Renders a vivid illustrated card face with:
 * - Outer colored border (game-specific signature color)
 * - Inner cream mat frame (physical collectible card feel)
 * - Bold flat-art SVG illustration filling the art area
 */
export default function GameCardArt({ gameId, className = '' }) {
  const normalizedId =
    gameId === 'sliding_race' || gameId === 'sliding_coop'
      ? 'sliding'
      : gameId === 'minesweeper_turn' || gameId === 'minesweeper_coop'
      ? 'minesweeper'
      : gameId;

  const card = GAME_CARDS[normalizedId] || GAME_CARDS.chess;

  return (
    <div
      className={`collectible-card-art ${className}`}
      style={{ '--card-bg': card.bg, '--card-border': card.border }}
    >
      {/* Inner cream mat */}
      <div className="collectible-card-mat">
        {/* Art area with solid color background */}
        <div className="collectible-card-scene" style={{ backgroundColor: card.bg }}>
          {card.renderArt()}
        </div>
      </div>
    </div>
  );
}

export function TangCardArt({ gameId, className = '' }) {
  const normalizedId =
    gameId === 'sliding_race' || gameId === 'sliding_coop'
      ? 'sliding'
      : gameId === 'minesweeper_turn' || gameId === 'minesweeper_coop'
      ? 'minesweeper'
      : gameId;

  const card = GAME_CARDS[normalizedId] || GAME_CARDS.chess;

  return (
    <div 
      className={`tang-card-scene ${className}`} 
      style={{ backgroundColor: card.bg }}
    >
      {card.renderArt()}
    </div>
  );
}

export { GAME_CARDS };
