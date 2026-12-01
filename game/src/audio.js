// Sunnypatch Garden's sounds: every effect and the gentle garden tune are
// synthesised with WebAudio — no audio files, no network. Audio starts on the
// first user gesture (browsers block sound before that).

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]; // C5 D5 E5 G5 A5 C6

export function createAudio() {
  let context = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let nextNote = 0;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      musicGain = context.createGain();
      musicGain.gain.value = 0.12;
      musicGain.connect(master);
      return true;
    } catch {
      return false;
    }
  }

  /** A short oscillator note: frequency, seconds, wave, loudness, when to start. */
  function tone(freq, dur, type = 'sine', vol = 0.3, when = 0, slideTo = null) {
    if (!context) return;
    const t0 = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  /** Filtered noise, e.g. a splash: seconds long, low-pass frequency. */
  function noise(dur, cutoff = 1200, vol = 0.25) {
    if (!context) return;
    const t0 = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * dur));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = context.createGain();
    gain.gain.value = vol;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
  }

  function unlock() {
    if (ensure() && context.state === 'suspended') context.resume();
    startMusic();
  }

  /** The garden tune: a slow pentatonic pluck, one note every half second. */
  function startMusic() {
    if (!context || musicTimer) return;
    let step = 0;
    musicTimer = window.setInterval(() => {
      if (muted || !context) return;
      // A wandering melody: mostly stepwise, sometimes a little leap.
      const walk = [0, 1, 2, 1, 3, 2, 4, 3, 5, 4, 2, 1][step % 12];
      const freq = PENTATONIC[walk % PENTATONIC.length];
      const t0 = context.currentTime;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(0.5, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 1.1);
      osc.connect(gain);
      gain.connect(musicGain);
      osc.start(t0);
      osc.stop(t0 + 1.2);
      if (step % 4 === 3) tone(freq / 2, 0.9, 'sine', 0.12);
      step += 1;
      nextNote = step;
    }, 520);
  }

  return {
    unlock,
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    plant() {
      if (!ensure() || muted) return;
      tone(220, 0.12, 'triangle', 0.3, 0, 140);
      noise(0.08, 900, 0.12);
    },
    water() {
      if (!ensure() || muted) return;
      noise(0.45, 1600, 0.3);
      tone(660, 0.2, 'sine', 0.08, 0.05, 880);
    },
    harvest() {
      if (!ensure() || muted) return;
      tone(784, 0.14, 'triangle', 0.28);
      tone(988, 0.16, 'triangle', 0.28, 0.09);
      tone(1319, 0.24, 'triangle', 0.3, 0.18);
    },
    coin() {
      if (!ensure() || muted) return;
      tone(1319, 0.1, 'square', 0.1);
      tone(1760, 0.16, 'square', 0.1, 0.07);
    },
    weed() {
      if (!ensure() || muted) return;
      tone(320, 0.14, 'sawtooth', 0.14, 0, 90);
      noise(0.1, 700, 0.15);
    },
    pest() {
      if (!ensure() || muted) return;
      tone(500, 0.08, 'square', 0.14, 0, 900);
    },
    error() {
      if (!ensure() || muted) return;
      tone(160, 0.18, 'sawtooth', 0.14, 0, 110);
    },
    click() {
      if (!ensure() || muted) return;
      tone(440, 0.06, 'triangle', 0.18);
    },
    day() {
      if (!ensure() || muted) return;
      // A little sunrise arpeggio at the start of a new day.
      tone(523, 0.16, 'triangle', 0.2);
      tone(659, 0.16, 'triangle', 0.2, 0.12);
      tone(784, 0.26, 'triangle', 0.22, 0.24);
    },
    win() {
      if (!ensure() || muted) return;
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.26, i * 0.13));
    },
    lose() {
      if (!ensure() || muted) return;
      [392, 330, 262].forEach((f, i) => tone(f, 0.4, 'triangle', 0.2, i * 0.2));
    },
  };
}
