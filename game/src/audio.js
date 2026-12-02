// All sound is synthesized with WebAudio: short oscillator blips and filtered noise,
// no audio files at all. The context is created on the first user gesture, so the
// game stays silent (and legal) until the player starts it.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let noiseBuffer = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      ctx = new AudioContext();
      const length = Math.floor(ctx.sampleRate * 0.4);
      noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function blip(freqA, freqB, seconds, type, volume) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqB), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  function noise(seconds, filterFreq, volume) {
    if (muted) return;
    const ac = ensure();
    if (!ac || !noiseBuffer) return;
    const now = ac.currentTime;
    const source = ac.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.frequency.exponentialRampToValueAtTime(120, now + seconds);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    source.connect(filter).connect(gain).connect(ac.destination);
    source.start(now);
    source.stop(now + seconds + 0.02);
  }

  return {
    /** Call from any user gesture so later sounds are allowed. */
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    shoot() {
      blip(880, 320, 0.07, 'square', 0.045);
    },
    enemyShoot() {
      blip(220, 140, 0.12, 'sawtooth', 0.04);
    },
    explode(big) {
      noise(big ? 0.5 : 0.25, big ? 900 : 1400, big ? 0.32 : 0.18);
      blip(big ? 160 : 220, 40, big ? 0.4 : 0.2, 'triangle', 0.16);
    },
    hit() {
      noise(0.35, 700, 0.3);
      blip(300, 50, 0.35, 'sawtooth', 0.2);
    },
    pickup() {
      blip(660, 990, 0.09, 'sine', 0.12);
      blip(990, 1320, 0.12, 'sine', 0.1);
    },
    powerup() {
      [523, 659, 784, 1047].forEach((freq, i) => {
        setTimeout(() => blip(freq, freq, 0.12, 'triangle', 0.12), i * 70);
      });
    },
    bomb() {
      noise(0.8, 500, 0.4);
      blip(90, 28, 0.7, 'sine', 0.3);
    },
    waveClear() {
      [392, 523, 659].forEach((freq, i) => {
        setTimeout(() => blip(freq, freq * 1.01, 0.16, 'triangle', 0.12), i * 90);
      });
    },
    gameOver() {
      [392, 330, 262, 196].forEach((freq, i) => {
        setTimeout(() => blip(freq, freq * 0.98, 0.3, 'triangle', 0.14), i * 160);
      });
    },
  };
}
