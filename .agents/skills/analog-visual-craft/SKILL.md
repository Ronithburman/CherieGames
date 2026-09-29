---
name: analog-visual-craft
description: Tactile, print-inspired visual craftsmanship for web applications, physical button mechanics, and high-character typography.
---

# Analog Visual Craft Skill

**Purpose:** Bring physical, tactile, and print-inspired craftsmanship to digital web experiences, elevating them above sterile digital templates through deliberate typography, mechanical button feedback, tactile borders, and organic palettes.

---

## 1. Physical Metaphors vs. Digital Gloss

Instead of glassy reflections, generic drop-shadows, and floating cards, ground designs in physical materials:

```
Digital Cliché                      Physical Analog Equivalent
────────────────────────────────    ───────────────────────────────
Backdrop blur / glassmorphism   ─►  Heavy paper card stock / matte board
Soft blur shadow (rgba 0,0,0,.1) ─►  Crisp 2px offset solid drop-shadow
Uniform rounded corners (16px)  ─►  Subtle deliberate radii (2px-6px) or raw sharp
Neon gradient text fills         ─►  Rich pigmented ink & high-contrast letterforms
Generic SVG icon decals          ─►  Linework stamps, editorial symbols, custom art
```

---

## 2. Mechanical Button Mechanics

A button should feel like a real switch or physical tile depressing under your finger, not just fading opacity.

```css
/* Physical 3D Press Button */
.btn-pressable {
  position: relative;
  background-color: var(--color-dark-panel);
  border: 2px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  box-shadow: 0 4px 0 rgba(255, 255, 255, 0.15);
  transform: translateY(0);
  transition: transform 0.08s ease, box-shadow 0.08s ease;
  user-select: none;
}

.btn-pressable:hover {
  border-color: rgba(255, 255, 255, 0.4);
}

.btn-pressable:active {
  transform: translateY(3px);
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.2);
}

/* Primary Accent Variant */
.btn-pressable-primary {
  background-color: var(--color-brand-pink);
  border-color: rgba(255, 255, 255, 0.3);
  box-shadow: 0 4px 0 #8b003a;
}

.btn-pressable-primary:active {
  transform: translateY(3px);
  box-shadow: 0 1px 0 #8b003a;
}
```

---

## 3. High-Character Typographic Hierarchy

To break away from the "generic developer monospace or Inter sans" look:

1. **The Lead Voice (Display / Titles)**:
   - Use an expressive, characterful typeface with quirks and warmth (e.g. vintage geometric sans, expressive editorial serif, or handcrafted retro grotesque).
2. **The Quiet Anchor (Body & UI)**:
   - A clean, legible sans or crisp monospace for numbers and moves that doesn't compete with the display voice.
3. **Contrast Over Size**:
   - Don't just make headlines 48px to create hierarchy. Use scale, tracking, letter-spacing, and line-height intentionally.
   - Maintain line lengths below 60–75 characters for comfortable reading.

---

## 4. Tactile Dividers & Surfaces

- **Hairline Rules**: Use 1px crisp borders with subtle opacity (`border-white/10` or `border-black/10`) to delineate sections rather than wrapping every section in its own container card.
- **Asymmetric Balance**: Break away from repetitive 3-card grids. Mix a wide hero moment with a narrow sidebar or a single dominant interactive board.
- **Physical Paper/Tile Feedback**: For grid games (Sudoku, TicTacToe, Minesweeper, Wordle, Chess), render squares with subtle bevels, solid pressed states, and tactile snap animations.
