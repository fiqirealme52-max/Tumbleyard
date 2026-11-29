// TUMBLEYARD boot: fixed-step loop, screens, ?shot=… staging,
// window.__shotReady for screenshots, window.__tumbleyard dev hook.
import { FIELD, MODES } from './config.js';
import { createWorld, resetWorld, setPlaying, stepWorld, detonate, placeLink, placeBody } from './world.js';
import { createInput } from './input.js';
import { render, TITLE_CARDS } from './render.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';
import { toolById } from './materials.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.W;
canvas.height = FIELD.H;

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '1', 10) || 1;
const shot = params.get('shot');

const world = createWorld(seed);
const input = createInput(world, canvas, {
  onTool: (t) => { syncToolbar(); sfx.click(); },
  onPlace: () => sfx.place(),
  onPlay: () => sfx.click(),
  onReset: () => { resetWorld(world, world.mode); },
  onDetonate: (bomb) => { detonate(world, bomb); sfx.boom(); },
});

window.__tumbleyard = { world, input, stepWorld, placeLink, placeBody, resetWorld, setPlaying, detonate };

// ---- DOM: toolbar, sliders, title overlay -------------------------------
const toolbar = document.getElementById('toolbar');
const TOOLS_UI = [
  ['wood', '🪵'], ['steel', '🔩'], ['rope', '🪢'], ['plank', '▬'], ['glass', '◇'],
  ['spring', '∿'], ['wheel', '🛞'], ['balloon', '🎈'], ['rocket', '🚀'], ['bomb', '💣'],
  ['ball', '⚫'], ['crate', '📦'], ['erase', '⌫'], ['grab', '✋'],
];
for (const [id, icon] of TOOLS_UI) {
  const t = toolById(id);
  const b = document.createElement('button');
  b.className = 'tool';
  b.dataset.tool = id;
  b.title = `${t.name} [${t.key}] — ${t.tip}`;
  b.innerHTML = `<span class="ico">${icon}</span><span class="nm">${t.name}</span><span class="ky">${t.key}</span>`;
  b.addEventListener('click', () => input.selectTool(id));
  toolbar.appendChild(b);
}
const playBtn = document.getElementById('playBtn');
playBtn.addEventListener('click', () => { setPlaying(world, !world.playing); sfx.click(); });
const featsBtn = document.getElementById('featsBtn');
let showFeats = false;
featsBtn.addEventListener('click', () => { showFeats = !showFeats; });
const helpBtn = document.getElementById('helpBtn');
helpBtn.addEventListener('click', () => { input.showHelp = !input.showHelp; });
const undoBtn = document.getElementById('undoBtn');
undoBtn.addEventListener('click', () => { import('./world.js').then((m) => m.undo(world)); });

const windSlider = document.getElementById('wind');
const gravSlider = document.getElementById('grav');
windSlider.addEventListener('input', () => { world.wind = windSlider.value / 100; });
gravSlider.addEventListener('input', () => { world.gravityScale = gravSlider.value / 100; });

function syncToolbar() {
  for (const b of toolbar.querySelectorAll('.tool')) {
    b.classList.toggle('active', b.dataset.tool === input.tool);
  }
  playBtn.textContent = world.playing ? '⏸ PAUSE' : '▶ PLAY';
  playBtn.classList.toggle('playing', world.playing);
}
syncToolbar();

// Title overlay: mode buttons.
const titleOverlay = document.getElementById('titleOverlay');
const CARD_POS = [
  { mode: 'tower', x: 110, y: 430, w: 260, h: 150 },
  { mode: 'gap', x: 400, y: 430, w: 260, h: 150 },
  { mode: 'sky', x: 690, y: 430, w: 260, h: 150 },
  { mode: 'free', x: 980, y: 430, w: 190, h: 150 },
];
for (const c of CARD_POS) {
  const mode = c.mode;
  const b = document.createElement('button');
  b.className = 'modeBtn';
  b.style.left = `${(c.x / 1280) * 100}%`;
  b.style.top = `${(c.y / 720) * 100}%`;
  b.style.width = `${(c.w / 1280) * 100}%`;
  b.style.height = `${(c.h / 720) * 100}%`;
  b.innerHTML = `<b>${MODES[mode].name}</b><span>${MODES[mode].title}</span><i>${MODES[mode].goal}</i>`;
  b.addEventListener('click', () => {
    resetWorld(world, mode);
    world.screen = 'build';
    titleOverlay.classList.add('hidden');
    sfx.click();
  });
  titleOverlay.appendChild(b);
}
// Canvas click zones on the title screen (same rects render.js draws).
canvas.addEventListener('pointerdown', (e) => {
  if (world.screen !== 'title') return;
  const r = canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * FIELD.W;
  const y = ((e.clientY - r.top) / r.height) * FIELD.H;
  for (const c of TITLE_CARDS) {
    if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) {
      resetWorld(world, c.mode);
      world.screen = 'build';
      titleOverlay.classList.add('hidden');
      sfx.click();
      return;
    }
  }
});

// ---- main loop ------------------------------------------------------------
let last = performance.now();
let acc = 0;
let shotDone = false;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shot) {
    acc += dt;
    while (acc >= 1 / 60) { stepWorld(world, 1 / 60); acc -= 1 / 60; }
    // Sound hooks on state changes.
    if (world.screen === 'win' && !frame.won) { frame.won = true; sfx.win(); }
    if (world.screen !== 'win') frame.won = false;
  }
  render(ctx, world, input, { showFeats });
  syncToolbar();
  requestAnimationFrame(frame);
}

if (shot) {
  // Staged screenshot: build the scene, run fixed steps, render once.
  world.screen = 'build';
  titleOverlay.classList.add('hidden');
  stageShot(world, input, shot);
  // Feats panel is never opened for a shot: it ate the right third of the
  // free-play frame. The per-shot camera (if any) frames the action.
  render(ctx, world, input, { showFeats: false, camera: world.camera || null });
  syncToolbar();
  window.__shotReady = true;
  shotDone = true;
} else {
  world.screen = 'title';
  requestAnimationFrame(frame);
}
