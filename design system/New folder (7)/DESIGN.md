# Cherie Games — Design System (v1: Home screen)

**Source of truth:** Figma file "cherie-redesigned" — Home Light (node 137:315) and Home Dark (node 137:483).
If this file and the Figma design disagree, the design wins. Tell me instead of guessing.

**Scope:** The light/dark theme applies to Home, Create/Enter Room, and Game Lobby only. It does NOT apply inside games (games keep a fixed look on their own panel).

**Platform:** Mobile-first. Design frame is 402 x 874. Desktop layout is not designed yet (for now, center a column with max-width 430px).

---

## 1. Design idea

Sticker / bold-outline style: thick ink outlines, hard offset shadows with zero blur, flat colors, chunky Rubik Black capitals, and two mascots (coral and pink).

**Never use:** gradients, blurred or soft shadows, glassmorphism, thin gray borders, default blue/purple accent colors, emoji as icons, stock illustrations, hand-drawn (AI-drawn) icons.

---

## 2. Color tokens

Define as CSS variables on `:root`, and override under `[data-theme="dark"]`. Components must use the token names, never raw hex values.

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--bg` | `#FFF0E6` | `#0B0E10` | Page background |
| `--headline` | `#0B0E10` | `#EDEDED` | Headline text |
| `--shadow-btn` | `#0E0A1F` | `#FFF0E6` | Hard shadow under the two big buttons |
| `--shadow-toggle` | `#0E0A1F` | `#FFF1DC` | Hard shadow under the round toggle buttons |
| `--ink` | `#0E0A1F` | `#0E0A1F` | Outlines, icons, button text (same in both themes) |
| `--coral` | `#FC4F49` | `#FC4F49` | Create Room button, mascot 1 |
| `--pink` | `#E395B7` | `#E395B7` | Enter Room button, mascot 2 |
| `--cream` | `#FFF1DC` | `#FFF1DC` | Icon circles, pill background, button-label shadow |
| `--logo-text` | `#FFFCDE` | `#FFFCDE` | Logo text (logo is an SVG asset) |
| `--yellow` | `#FFCB47` | `#FFCB47` | Toggle buttons, star decorations |
| `--heart` | `#F6D56A` | `#F6D56A` | Heart above the mascots (inside the mascot SVG) |

The footer pill keeps an ink-colored shadow (`#0E0A1F`) in both themes.

---

## 3. Typography

**Rubik, weight 900 (Black) only.** Load it from Google Fonts with only the 900 weight. Provide a fallback stack (`system-ui, sans-serif`).

Sizes below are for the 402px design frame. On real screens the text scales with screen width using `clamp()`.

| Element | Design size | Fluid rule (min, preferred, max) | Other |
|---|---|---|---|
| Headline | 36px | `clamp(24px, 8.95vw, 40px)` | Uppercase, line-height normal, two lines, centered |
| Button label | 28px / 32px line | `clamp(18px, 6.97vw, 28px)` | Letter-spacing 0.7px, text-shadow `2px 2px 0 var(--cream)`, ink color |
| Pill text | 15px / 14px line | `clamp(12px, 3.73vw, 15px)` | Uppercase, letter-spacing 0.55px, ink color |

The logo is an SVG image. Do not recreate it as live text.

---

## 4. Shape, borders, shadows

- **Borders:** 3px `--ink` on buttons, toggle buttons, and icon circles. The pill uses 2px.
- **Radius:** big buttons 16px, pill 6px, circles fully round.
- **Hard shadows, no blur** (use `box-shadow` with 0 blur):
  - Big buttons: `5px 5px 0 var(--shadow-btn)`
  - Toggle buttons: `3px 3px 0 var(--shadow-toggle)`
  - Icon circles inside buttons: `2px 2px 0 var(--ink)`
  - Pill: `3px 3px 0 var(--ink)`

---

## 5. Components

**Primary button (Create Room)** and **Secondary button (Enter Room)**
- Height 62px, width fills the row (350px in the design frame, with 20px side padding).
- Coral (Create) and pink (Enter) backgrounds. 14px gap between them.
- Left: a 36px cream circle (3px ink border, 2px shadow) 15px from the left edge, with an 18px icon inside (plus for Create, key for Enter).
- Center: the label. Add an invisible 36px spacer on the right so the label is truly centered.
- Must be real `<button>` elements with real text (not images).

**Round toggle button (theme, sound)**
- 44px circle, `--yellow` fill, 3px ink border, hard shadow. Icon 22px, `--ink`.
- Two of them at the top right: theme toggle first, sound toggle second.
- Theme toggle shows the icon of the theme you will switch TO (moon in light mode, sun in dark mode).
- Sound toggle shows a speaker with waves when sound is on and a muted speaker when off.

**Sticker pill (footer)**
- Cream background, 2px ink border, radius 6px, padding 6px 14px, about 287px wide in the design.
- Lock icon (14px) plus text, tilted about -3 degrees with a slight skew (-1.67deg).
- Text: `FREE · NO LOGIN · {N}+ GAMES`, where N comes from the real game list, not hardcoded.

**Logo:** `logo` SVG, 119 x 85, top left.
**Mascots:** one SVG, 489 x 294, centered on the screen and cropped at both edges by the viewport. Same file for both themes.
**Stars:** decorative only (`aria-hidden`). Two assets: a small cream star (about 16px, rotated -15deg) and a yellow star (about 22px, rotated 20deg).

---

## 6. States (proposed, adjust after testing on a phone)

- **Pressed:** move the element by 3px right and down, and shrink its shadow by the same 3px (so it looks pushed in).
- **Hover (desktop pointers only):** move up-left by 1px and grow the shadow by 1px.
- **Keyboard focus:** a 3px `--yellow` outline with 3px offset, visible in both themes.
- **Transitions:** 100ms. Turn them off when the user prefers reduced motion.

---

## 7. Icons

Outline style, about 2.3px stroke on a 22px grid, round caps and joins, color `--ink`.
Use a real icon library (for example Lucide: Plus, KeyRound, Volume2, VolumeX, Sun, Moon, Lock). Do not draw icons by hand.

---

## 8. Home screen layout (reference frame 402 x 874)

Top to bottom, in the design frame:
1. **Logo** at x 25, y 69 (119 x 85). The top spacing includes the phone status bar, so use `env(safe-area-inset-top)` plus a small margin instead of a fixed 69px.
2. **Toggles** at the top right, 44px circles at y 90: theme at x 268, sound at x 331 (27px from the right edge).
3. **Headline**, two lines ("Same Game." / "Different Places."), both centered, starting at y 198.
4. **Mascots**, top y 298, height about 293, bottom about y 591.
5. **Action area**, top y 596: two buttons (62px each, 14px gap), with 20px side padding.
6. **Pill**, centered horizontally, around y 790.

**Star positions** (x, y on the 402 x 874 frame, convert to percentages):
- Small cream stars: (73, 816), (330, 154), (6, 579), (184, 589), (364, 564), (41, 21)
- Yellow stars: (21, 313), (286, 292), (249, 825), (312, 21), (173, 138)

**Responsive rules:**
- Test at 320px wide and at 667px tall minimum. Both buttons must be fully visible without scrolling.
- Use a full-height column (`100dvh`) with the mascot area as the flexible part. Shrink spacing before shrinking the mascots. Pin the action area and pill to the bottom, with `env(safe-area-inset-bottom)` padding.
- Text scales with the fluid rules in section 3. Nothing may clip or wrap awkwardly.
- Hide any decorative star that would overlap content on short screens.

---

## 9. Theme behavior

- Default to the device's light/dark setting. Remember the player's manual choice (localStorage). Set the theme before the first paint so there is no flash of the wrong theme.
- Sound preference is remembered too.

---

## 10. Accessibility

- Toggles need labels ("Switch to dark mode", "Switch to light mode", "Mute sound", "Turn sound on").
- Tap targets at least 44px.
- Decorative images use empty alt text.
- Respect `prefers-reduced-motion`.

---

## 11. Content

- Headline: "Same Game. Different Places." (line break after "Game."). The old tagline ("Fun little games just for the two of you") was removed on purpose. Do not add it back.
- Pill: `FREE · NO LOGIN · {N}+ GAMES`.

---

## 12. Assets

Store in `src/assets/home/` (rename freely, but keep the intent):
- `logo.svg`, `mascots.svg` (uncut 489 x 294 version), `star-cream.svg`, `star-yellow.svg`
- The Figma export named "blob" is the OLD cropped version. Do not use it.
- Buttons, pill, headline, toggles, and full-screen exports are visual references only. Build those in code.

---

## 13. Open items

- Desktop layout (not designed).
- Final pressed and hover states (proposed above).
- Check that the small red heart above the "i" in the logo renders. If not, it needs its own SVG.
- Later: extend this file with the room flow, lobby, and game shell once designed.
