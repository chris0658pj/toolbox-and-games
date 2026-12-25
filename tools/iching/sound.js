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

  function playMetallicPing(freq, offset, duration, gainPeak = 0.05) {
    const audio = ensureContext();
    if (!audio) return;
    try {
      const now = audio.currentTime + offset;
      const osc = audio.createOscillator();
      const harmonic = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(freq * 2.71, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      harmonic.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      harmonic.start(now);
      osc.stop(now + duration + 0.02);
      harmonic.stop(now + duration + 0.02);
    } catch {
      // ignore audio errors
    }
  }

  function playChime(freq, offset, duration, gainPeak = 0.055) {
    const audio = ensureContext();
    if (!audio) return;
    try {
      const now = audio.currentTime + offset;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // ignore audio errors
    }
  }

  return {
    isEnabled: () => enabled,
    setEnabled(next) {
      enabled = Boolean(next);
    },
    playCoinToss() {
      // Crisp clink of three antique bronze coins + subtle landing clatter
      playMetallicPing(1480, 0.0, 0.14, 0.04);
      playMetallicPing(1920, 0.055, 0.12, 0.036);
      playMetallicPing(1660, 0.115, 0.18, 0.042);
      playMetallicPing(2180, 0.21, 0.22, 0.028);
      // Landing settle clinks synced with bounce impact (~0.70s)
      playMetallicPing(1540, 0.68, 0.11, 0.032);
      playMetallicPing(1840, 0.74, 0.12, 0.026);
      playMetallicPing(2060, 0.80, 0.14, 0.022);
    },
    playComplete() {
      // Warm Eastern pentatonic chord (宮商角徵羽)
      playChime(293.66, 0.0, 1.15, 0.05);
      playChime(329.63, 0.09, 1.05, 0.042);
      playChime(440.0, 0.18, 1.1, 0.048);
      playChime(587.33, 0.28, 1.25, 0.042);
    },
  };
}
