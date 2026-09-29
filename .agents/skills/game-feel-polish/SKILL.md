---
name: game-feel-polish
description: Game feel, tactile responsiveness, screen shake, Web Vibration API haptics, spring micro-interactions, and visual juice for web games.
---

# Game Feel & Polish Skill

**Purpose:** Transform standard web interactions into tactile, responsive, and deeply satisfying game experiences ("Juice") using haptics, micro-animations, spring physics, and suspenseful pacing.

---

## 1. The Core Anatomy of "Game Feel"

```
Input Event ─────► 1. Instant Auditory Confirmation (Click / Thud / Blip)
             ├────► 2. Tactile Haptic Pulse (Navigator Vibration API)
             ├────► 3. Micro-scale Squash/Stretch (Active 0.96 scale)
             └────► 4. Cascading Visual Feedback (Particles / Screen Shake / Glow)
```

---

## 2. Web Haptics (Vibration API)

Supported on modern Android browsers and installed PWAs. Degrades silently on unsupported platforms.

```javascript
// utils/haptics.js
export const haptics = {
  // Light tap on buttons / keyboard keys (10ms)
  tap: () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(10);
    }
  },

  // Success / Match / Reveal (short double pulse)
  success: () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([15, 60, 25]);
    }
  },

  // Error / Invalid Move / Mine Explode
  error: () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([50, 40, 50]);
    }
  },

  // Tension pulse (e.g. bomb party low time)
  heartbeat: () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([30, 80, 20]);
    }
  },
};
```

---

## 3. Screen Shake & Directional Impulses

Add visceral weight to mistakes, explosions, or dramatic turns.

```css
/* Screen Shake Keyframes */
@keyframes shakeSoft {
  0%, 100% { transform: translateX(0); }
  20%, 60% { transform: translateX(-4px); }
  40%, 80% { transform: translateX(4px); }
}

@keyframes shakeHard {
  0%, 100% { transform: translate(0, 0) rotate(0deg); }
  15% { transform: translate(-6px, 3px) rotate(-1deg); }
  30% { transform: translate(6px, -3px) rotate(1deg); }
  45% { transform: translate(-4px, 2px) rotate(-0.5deg); }
  60% { transform: translate(4px, -2px) rotate(0.5deg); }
  75% { transform: translate(-2px, 1px); }
}

.shake-soft {
  animation: shakeSoft 0.35s ease-in-out;
}

.shake-hard {
  animation: shakeHard 0.45s cubic-bezier(0.36, 0.07, 0.19, 0.97);
}
```

---

## 4. Suspense Pacing & Reveal Choreography

Never reveal outcomes instantly without anticipation:
1. **The Lock Stage**: Button displays a subtle breathing pulse or glowing border (`pulseGlow`).
2. **The Anticipation Gap**: 200–300ms pause when both players have locked in before the curtain rises.
3. **The Flip/Impact**: Rapid 3D card rotation (`perspective: 1000px`, `rotateY(180deg)`) or spring scale-up.
4. **The Celebration**: Confetti, sound chime, and positive badge pop with a 3–5 second linger before advancing.
