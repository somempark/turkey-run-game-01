// Sound for Turkey Run: tiny synthesised effects and a cheerful tune,
// WebAudio only, no audio files. One job: make noise, never crash when
// the browser has no audio yet (everything is created lazily on first use).

export function makeAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  // A little autumn barn-dance loop: C major pentatonic, banjo-ish plucks.
  const TUNE = [
    523, 0, 659, 784, 659, 523, 587, 0,
    523, 0, 659, 784, 880, 784, 659, 0,
    784, 0, 880, 1047, 880, 784, 659, 587,
    523, 659, 587, 523, 0, 0, 392, 0,
  ];

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, low = 400) {
    const c = ensure();
    if (!c || muted) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const gain = c.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(c.destination);
    src.start();
  }

  return {
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone(320, 0.16, 'sine', 0.16, 0, 640);
    },
    land() {
      noise(0.07, 0.1, 300);
    },
    corn() {
      tone(880, 0.09, 'triangle', 0.14);
      tone(1318, 0.12, 'triangle', 0.12, 0.07);
    },
    feather() {
      tone(659, 0.1, 'sine', 0.14);
      tone(988, 0.1, 'sine', 0.14, 0.09);
      tone(1318, 0.18, 'sine', 0.14, 0.18);
    },
    stumble() {
      noise(0.18, 0.28, 500);
      tone(140, 0.22, 'sawtooth', 0.14, 0, 70);
    },
    spotted() {
      tone(220, 0.12, 'square', 0.07);
      tone(220, 0.12, 'square', 0.07, 0.16);
    },
    gobble() {
      // Three quick gobbles: a low square blip that wobbles down.
      for (let i = 0; i < 3; i++) {
        tone(300 - i * 30, 0.09, 'square', 0.1, i * 0.12, 150);
      }
    },
    caught() {
      tone(392, 0.25, 'sawtooth', 0.14, 0, 196);
      tone(311, 0.25, 'sawtooth', 0.14, 0.22, 155);
      tone(233, 0.5, 'sawtooth', 0.14, 0.44, 110);
    },
    win() {
      const notes = [523, 659, 784, 1047, 784, 1047];
      notes.forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, i * 0.13));
    },
    startMusic() {
      if (musicTimer || !ensure()) return;
      musicTimer = setInterval(() => {
        if (muted) return;
        const f = TUNE[musicStep % TUNE.length];
        if (f) tone(f, 0.16, 'triangle', 0.05);
        musicStep++;
      }, 170);
    },
    stopMusic() {
      if (musicTimer) {
        clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };
}
