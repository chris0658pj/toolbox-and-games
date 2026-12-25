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

  let lastClashAt = 0;
  let lastBounceAt = 0;

  return {
    isEnabled: () => enabled,
    setEnabled(next) {
      enabled = Boolean(next);
    },
    playCoinToss() {
      // Crisp 2-note launch flick (also used when unmuting)
      playMetallicPing(1520, 0.0, 0.1, 0.032);
      playMetallicPing(1860, 0.055, 0.11, 0.028);
    },
    playCoinClash(intensity = 1) {
      const nowMs = performance.now();
      if (nowMs - lastClashAt < 55) return;
      lastClashAt = nowMs;
      const scale = Math.min(1.2, Math.max(0.35, intensity));
      const base = 1720 + Math.random() * 280;
      playMetallicPing(base, 0, 0.15, 0.044 * scale);
      playMetallicPing(base * (1.22 + Math.random() * 0.08), 0.018, 0.13, 0.036 * scale);
    },
    playCoinBounce(intensity = 1) {
      const nowMs = performance.now();
      if (nowMs - lastBounceAt < 45) return;
      lastBounceAt = nowMs;
      const scale = Math.min(1.0, Math.max(0.28, intensity));
      const base = 1350 + Math.random() * 330;
      playMetallicPing(base, 0, 0.095, 0.03 * scale);
    },
    playCoinArrange() {
      playChime(523.25, 0, 0.28, 0.022);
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
