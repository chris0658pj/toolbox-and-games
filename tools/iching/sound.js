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
      // Act 1: Light toss flick
      playMetallicPing(1520, 0.0, 0.1, 0.032);
      playMetallicPing(1860, 0.065, 0.11, 0.028);
      // Act 2: Crisp 3-coin bronze collision cluster (~29% of 1.58s)
      playMetallicPing(1640, 0.43, 0.16, 0.048);
      playMetallicPing(2120, 0.455, 0.14, 0.042);
      playMetallicPing(1880, 0.485, 0.17, 0.038);
      playMetallicPing(2360, 0.52, 0.15, 0.028);
      // Act 3: Rolling & settling clinks on crimson cloth (~56%-66%)
      playMetallicPing(1480, 0.86, 0.11, 0.03);
      playMetallicPing(1760, 0.95, 0.12, 0.025);
      playMetallicPing(1980, 1.04, 0.14, 0.02);
      // Soft settle chime as coins glide into a neat row
      playChime(523.25, 1.26, 0.28, 0.022);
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
