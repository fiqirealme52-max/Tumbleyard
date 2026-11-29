// Tiny synthesised sounds via WebAudio — no audio files.
// snap, thud, pop, win, click. Silent until the first user gesture.
let actx = null;

function ctx() {
  if (!actx) {
    try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  return actx;
}

function blip(freq, dur, type, vol, slideTo) {
  const ac = ctx();
  if (!ac) return;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(vol || 0.15, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination);
  o.start(); o.stop(ac.currentTime + dur);
}

export const sfx = {
  click() { blip(700, 0.06, 'square', 0.06); },
  place() { blip(320, 0.09, 'triangle', 0.12, 520); },
  snap() { blip(180, 0.16, 'sawtooth', 0.16, 60); },
  thud() { blip(90, 0.14, 'sine', 0.2, 45); },
  pop() { blip(500, 0.1, 'sine', 0.14, 900); },
  boom() { blip(120, 0.5, 'sawtooth', 0.25, 30); },
  win() { blip(523, 0.14, 'triangle', 0.16); setTimeout(() => blip(659, 0.14, 'triangle', 0.16), 130); setTimeout(() => blip(784, 0.3, 'triangle', 0.18), 260); },
};
