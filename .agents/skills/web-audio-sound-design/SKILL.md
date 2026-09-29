---
name: web-audio-sound-design
description: Procedural sound synthesis with Web Audio API, mobile Safari audio unlock, sound envelopes, retro chimes, and zero-asset game audio.
---

# Web Audio & Sound Design Skill

**Purpose:** Generate rich, dynamic, and lag-free game sound effects procedurally using the native Web Audio API (`AudioContext`), without loading external audio assets, network latency, or storage overhead.

---

## 1. The Mobile Audio Autoplay Rule (iOS / Safari Unlock)

Mobile browsers strictly suspend the `AudioContext` until the first direct user touch/click.

### The Unlocking Pattern
```javascript
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    // Resume if suspended by mobile browser autoplay policy
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }
}
```

*Attach a one-time `pointerdown` listener to the `window` or room join button to unlock audio globally.*

---

## 2. Procedural Sound Recipes

### A. Crisp Button Click / Card Flip
```javascript
playFlip() {
  this.init();
  if (this.muted || !this.ctx) return;

  const osc = this.ctx.createOscillator();
  const gain = this.ctx.createGain();
  const t = this.ctx.currentTime;

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(440, t);
  osc.frequency.exponentialRampToValueAtTime(220, t + 0.05);

  gain.gain.setValueAtTime(0.2, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

  osc.connect(gain);
  gain.connect(this.ctx.destination);

  osc.start(t);
  osc.stop(t + 0.06);
}
```

### B. Harmonious Match / Victory Chime (Major Arpeggio)
```javascript
playMatchSuccess() {
  this.init();
  if (this.muted || !this.ctx) return;

  // C5, E5, G5, C6 notes in Hz
  const notes = [523.25, 659.25, 783.99, 1046.50];
  const t = this.ctx.currentTime;

  notes.forEach((freq, i) => {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const startTime = t + i * 0.08;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.25, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.4);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + 0.45);
  });
}
```

### C. Gentle Miss / Soft Pluck
```javascript
playSoftMiss() {
  this.init();
  if (this.muted || !this.ctx) return;

  const t = this.ctx.currentTime;
  const osc = this.ctx.createOscillator();
  const gain = this.ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(320, t);
  osc.frequency.exponentialRampToValueAtTime(240, t + 0.15);

  gain.gain.setValueAtTime(0.18, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

  osc.connect(gain);
  gain.connect(this.ctx.destination);

  osc.start(t);
  osc.stop(t + 0.2);
}
```

---

## 3. Best Practices
- **Volume & Gain Management**: Always use gain nodes for master and effect volume control. Cap individual sounds at 0.25–0.3 to prevent speaker clipping.
- **Audio Clean-up**: Oscillators cannot be restarted once stopped. Always instantiate a lightweight oscillator per trigger, connect to gain, and schedule stop.
- **Persistent Mute State**: Save sound toggle preference in `localStorage.getItem('cherie_sound_muted')`.
