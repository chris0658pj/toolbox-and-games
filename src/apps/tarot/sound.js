export function createSoundEngine(initialEnabled = true) {
  let enabled = Boolean(initialEnabled);
  let ctx = null;

  function ensureContext() {
    if (!enabled) return null;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  }

  function playTone(freq, startOffset, duration, gainPeak = 0.08, type = 'sine') {
    const audio = ensureContext();
    if (!audio) return;
    try {
      const now = audio.currentTime + startOffset;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // silently ignore audio errors
    }
  }

  return {
    isEnabled: () => enabled,
    setEnabled(next) {
      enabled = Boolean(next);
    },
    playShuffle() {
      const notes = [392, 493.88, 587.33, 659.25, 783.99, 987.77];
      notes.forEach((freq, i) => {
        playTone(freq, i * 0.055, 0.36, 0.045, 'triangle');
      });
    },
    playPick() {
      playTone(523.25, 0, 0.24, 0.07, 'sine');
      playTone(783.99, 0.04, 0.28, 0.04, 'triangle');
    },
    playFlip(isReversed = false) {
      if (isReversed) {
        // Evocative suspended/minor chime
        playTone(329.63, 0, 0.72, 0.06, 'sine');
        playTone(392.0, 0.06, 0.68, 0.045, 'triangle');
        playTone(466.16, 0.13, 0.78, 0.04, 'sine');
      } else {
        // Radiant pentatonic major shimmer
        playTone(392.0, 0, 0.7, 0.06, 'sine');
        playTone(493.88, 0.06, 0.72, 0.05, 'triangle');
        playTone(587.33, 0.12, 0.78, 0.045, 'sine');
        playTone(783.99, 0.19, 0.9, 0.04, 'sine');
      }
    },
  };
}
