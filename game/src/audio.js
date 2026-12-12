// Tiny WebAudio sound effects for The Drowned Lantern. All sounds are synthesised — no audio
// files, no network. The context is created lazily on the first user gesture (browsers require
// it) and every call is guarded, so a headless run without audio simply stays silent.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (muted) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** One short oscillator blip. */
function blip(freq, dur, type = 'sine', gain = 0.08, when = 0, slideTo = null) {
  const ac = audio();
  if (!ac) return;
  try {
    const t = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // Audio is decoration; never let it break the game.
  }
}

export const sfx = {
  click() { blip(660, 0.06, 'triangle', 0.05); },
  card() { blip(520, 0.09, 'triangle', 0.07); blip(780, 0.1, 'triangle', 0.05, 0.05); },
  hit() { blip(180, 0.14, 'square', 0.08, 0, 90); },
  block() { blip(320, 0.1, 'sine', 0.07, 0, 240); },
  heal() { blip(440, 0.12, 'sine', 0.06); blip(660, 0.14, 'sine', 0.05, 0.08); },
  coin() { blip(990, 0.07, 'triangle', 0.06); blip(1320, 0.1, 'triangle', 0.05, 0.06); },
  light() { blip(880, 0.12, 'sine', 0.05); blip(1170, 0.16, 'sine', 0.04, 0.07); },
  enemyTurn() { blip(220, 0.16, 'sawtooth', 0.04, 0, 160); },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.22, 'triangle', 0.07, i * 0.11));
  },
  lose() {
    [392, 330, 262, 196].forEach((f, i) => blip(f, 0.26, 'sine', 0.06, i * 0.14));
  },
};
