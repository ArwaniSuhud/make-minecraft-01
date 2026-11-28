// Every sound in SKYROOT is synthesised with WebAudio on the spot: no files, no network. The
// context stays asleep until the player's first click or key, as browsers require.

export function createAudio() {
  let ctx = null;
  let master = null;
  let noiseBuffer = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    ctx = new Ctx();
    master = ctx.createGain();
    master.gain.value = 0.34;
    master.connect(ctx.destination);
    const frames = Math.floor(ctx.sampleRate * 0.5);
    noiseBuffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = Math.random() * 2 - 1;
    return true;
  }

  function tone({ freq, to = freq, dur = 0.18, type = 'sine', gain = 0.16, delay = 0 }) {
    if (!ensure()) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + dur);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(amp);
    amp.connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  function noise({ dur = 0.15, gain = 0.15, from = 1800, to = 300, delay = 0 }) {
    if (!ensure()) return;
    const start = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + dur);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(master);
    src.start(start);
    src.stop(start + dur + 0.02);
  }

  return {
    wake() {
      ensure();
    },
    breakBlock() {
      noise({ dur: 0.13, gain: 0.2, from: 1200, to: 180 });
      tone({ freq: 180, to: 86, dur: 0.11, type: 'triangle', gain: 0.11 });
    },
    placeBlock() {
      tone({ freq: 148, to: 96, dur: 0.1, type: 'triangle', gain: 0.15 });
      noise({ dur: 0.05, gain: 0.06, from: 700, to: 300 });
    },
    plant() {
      tone({ freq: 420, to: 620, dur: 0.14, type: 'sine', gain: 0.1 });
      noise({ dur: 0.07, gain: 0.05, from: 500, to: 200 });
    },
    grow() {
      [0, 1, 2, 3].forEach((n) => {
        tone({ freq: 300 * Math.pow(1.26, n), dur: 0.16, type: 'sine', gain: 0.09, delay: n * 0.07 });
      });
    },
    pickup() {
      [0, 1, 2, 3, 4].forEach((n) => {
        tone({ freq: 660 * Math.pow(1.5, n / 2), dur: 0.28, type: 'sine', gain: 0.11, delay: n * 0.055 });
      });
    },
    fall() {
      tone({ freq: 420, to: 46, dur: 1.1, type: 'sawtooth', gain: 0.13 });
      noise({ dur: 1.0, gain: 0.12, from: 2200, to: 90 });
    },
    win() {
      [0, 2, 4, 7, 9, 12].forEach((semi, n) => {
        tone({ freq: 330 * Math.pow(2, semi / 12), dur: 0.5, type: 'sine', gain: 0.12, delay: n * 0.11 });
      });
    },
    over() {
      tone({ freq: 220, to: 55, dur: 1.4, type: 'triangle', gain: 0.14 });
      noise({ dur: 0.8, gain: 0.07, from: 800, to: 100 });
    },
  };
}
