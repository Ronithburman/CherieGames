/**
 * gameAudio.js
 * Zero-asset procedural sound synthesis using Web Audio API.
 * Supports sound toggle/mute with localStorage persistence.
 */

let audioCtx = null;

const vibrate = (pattern) => {
  if (typeof window !== 'undefined' && navigator.vibrate) {
    try {
      navigator.vibrate(pattern);
    } catch (e) { /* ignore */ }
  }
};

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export const gameAudio = {
  isMuted: () => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('close_audio_muted') === 'true';
  },

  setMuted: (muted) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('close_audio_muted', muted ? 'true' : 'false');
  },

  toggleMute: () => {
    const next = !gameAudio.isMuted();
    gameAudio.setMuted(next);
    if (!next) {
      gameAudio.pop();
    }
    return next;
  },

  // Soft high-frequency hover tick (5ms)
  hover: () => {
    vibrate(5);
    if (gameAudio.isMuted()) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(1100, now);
      osc.frequency.exponentialRampToValueAtTime(700, now + 0.015);

      gain.gain.setValueAtTime(0.02, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.015);
    } catch {
      // Ignore audio failure
    }
  },

  // Low frequency error buzz
  error: () => {
    vibrate([20, 30, 20]);
    if (gameAudio.isMuted()) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);

      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.1);
    } catch {
      // Ignore audio failure
    }
  },

  // Satisfying mechanical button click / pop (30ms)
  pop: () => {
    vibrate(15);
    if (gameAudio.isMuted()) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.035);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.035);
    } catch {
      // Ignore audio failure
    }
  },

  // Cheerful double chime for room code copied or success
  copy: () => {
    if (gameAudio.isMuted()) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
      [587.33, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const now = ctx.currentTime + i * 0.07;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.12);
      });
    } catch {
      // Ignore audio failure
    }
  },

  // Harmonious launch fanfare when starting a game
  launch: () => {
    if (gameAudio.isMuted()) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
      const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const now = ctx.currentTime + idx * 0.06;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.18);
      });
    } catch {
      // Ignore audio failure
    }
  },

  // Satisfying heavy thud for dropping a piece
  drop: () => {
    vibrate(25);
    if (gameAudio.isMuted()) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.1);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch (e) { /* ignore */ }
  },

  // Joyful ascending arpeggio for winning
  win: () => {
    vibrate([30, 50, 30, 50, 40]);
    if (gameAudio.isMuted()) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const notes = [440, 554.37, 659.25, 880]; // A4, C#5, E5, A5
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const now = ctx.currentTime + idx * 0.1;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.3);
      });
    } catch (e) { /* ignore */ }
  },

  // Disappointed descending tone for losing
  lose: () => {
    vibrate([40, 60, 80]);
    if (gameAudio.isMuted()) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.5);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, now);
      filter.frequency.linearRampToValueAtTime(100, now + 0.5);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.5);
    } catch (e) { /* ignore */ }
  },

  sonarInterval: null,

  // Gentle rhythmic clock tick-tock
  startSonar: () => {
    if (gameAudio.sonarInterval) return;
    
    let isTick = true;
    
    const playClock = () => {
      if (gameAudio.isMuted()) return;
      const ctx = getAudioContext();
      if (!ctx) return;
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const now = ctx.currentTime;
        
        // Mechanical click sound
        osc.type = 'square';
        osc.frequency.setValueAtTime(isTick ? 800 : 500, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.015);
        
        gain.gain.setValueAtTime(0.015, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);
        
        // Soften the digital harshness for a wooden/mechanical feel
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 3000;
        
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start(now);
        osc.stop(now + 0.02);
        
        isTick = !isTick;
      } catch (e) { /* ignore */ }
    };

    // Play immediately, then every 1 second
    playClock();
    gameAudio.sonarInterval = setInterval(playClock, 1000);
  },

  stopSonar: () => {
    if (gameAudio.sonarInterval) {
      clearInterval(gameAudio.sonarInterval);
      gameAudio.sonarInterval = null;
    }
  },
};

