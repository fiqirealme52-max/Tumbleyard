// World state: parts, challenges, goals, scoring, scrap, feats, win/fail.
// The player builds with placeLink / placeBody (the same verbs the scripted
// shots and the win-path probes use), then presses PLAY and physics tests it.
import { FIELD, SIM, COST, FEATS, START_SCRAP, groundAt } from './config.js';
import { makePoint, makeLink, stepPhysics } from './physics.js';
import { BODY_SPEC, toolById } from './materials.js';
import { mulberry32 } from './random.js';

export function createWorld(seed = 1) {
  const rng = mulberry32(seed);
  const w = {
    rng, seed,
    points: [], links: [], particles: [],
    mode: 'tower',
    screen: 'title',           // title | build | win | fail
    playing: false,
    playTime: 0,
    score: 0, best: 0, scrap: START_SCRAP,
    wind: 0.3, windPhase: rng() * 6.28,
    gravityScale: 1,
    flagReached: false,
    peakAlt: 0,
    cartStartX: 430,
    wins: new Set(),
    feats: new Set(),
    statusMsg: '',
    shake: 0,
    undoStack: [],
    brokenThisBomb: 0,
    stats: { placed: 0, snapped: 0, bombs: 0 },
  };
  resetWorld(w, 'tower');
  return w;
}

export function resetWorld(w, mode) {
  w.mode = mode;
  w.points = []; w.links = []; w.particles = [];
  w.playing = false; w.playTime = 0; w.score = 0;
  w.flagReached = false; w.peakAlt = 0; w.peakTop = FIELD.GROUND_Y; w.undoStack = [];
  w.screen = 'build'; w.statusMsg = '';
  // A fresh yard is a fresh economy: scrap resets, or one attempt's
  // spending silently starves every later attempt (and every probe).
  w.scrap = START_SCRAP;
  // Pinned anchor pads — beams snap to them (jointAt includePinned).
  for (const pad of FIELD.PADS) {
    w.points.push(makePoint({ x: pad.x, y: pad.y, pinned: true, kind: 'pad' }));
  }
  if (mode === 'gap') spawnCart(w);
  if (mode === 'sky') spawnCrate(w);
  if (mode === 'free') seedFreeYard(w);
}

function spawnCart(w) {
  // Motor cart waiting at the START pad: two motor wheels + a steel chassis.
  const w1 = makePoint({ x: 452, y: 584, r: 14, mass: 3, kind: 'wheel', motor: true });
  const w2 = makePoint({ x: 500, y: 584, r: 14, mass: 3, kind: 'wheel', motor: true });
  w1.cart = true; w2.cart = true;
  w.points.push(w1, w2);
  w.links.push(makeLink(w1, w2, 'steel'));
}

function spawnCrate(w) {
  const c = makePoint({ x: 640, y: 580, r: 20, mass: 2.5, kind: 'crate' });
  c.crate = true;
  w.points.push(c);
}

function seedFreeYard(w) {
  // A few starter parts so free play never opens on an empty yard — kept
  // tidy and on the ground: a ball at rest (was mid-air at 300,300, where
  // it fell and rolled away reading as dumped), a stacked pair of crates,
  // a balloon overhead.
  placeBody(w, 'ball', 300, 584);
  placeBody(w, 'crate', 900, 580);
  placeBody(w, 'crate', 900, 540);
  placeBody(w, 'balloon', 1050, 300);
  w.scrap = START_SCRAP; // starter parts are free
}

// ---- building verbs -------------------------------------------------------

export function jointAt(w, x, y, includePinned = false) {
  let bestP = null, bestD = SIM.SNAP_DIST;
  for (const p of w.points) {
    if (p.dead || p.r > 0) continue;
    if (p.pinned && !includePinned) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; bestP = p; }
  }
  return bestP;
}

function pushUndo(w) {
  const snap = JSON.stringify({
    pts: w.points.map((p) => ({ x: p.x, y: p.y, mass: p.mass, pinned: p.pinned, r: p.r, kind: p.kind, motor: p.motor, lift: p.lift, rocket: p.rocket, fuel: p.fuel, cart: !!p.cart, crate: !!p.crate })),
    links: w.links.map((L) => ({ a: w.points.indexOf(L.a), b: w.points.indexOf(L.b), mat: L.mat })),
  });
  w.undoStack.push(snap);
  if (w.undoStack.length > 50) w.undoStack.shift();
}

export function undo(w) {
  const snap = w.undoStack.pop();
  if (!snap) return false;
  const s = JSON.parse(snap);
  w.points = s.pts.map((o) => makePoint(o));
  w.links = s.links.map((l) => makeLink(w.points[l.a], w.points[l.b], l.mat));
  return true;
}

export function placeLink(w, x1, y1, x2, y2, mat) {
  const cost = COST[mat] ?? 10;
  if (w.scrap < cost) { w.statusMsg = 'Not enough scrap!'; return null; }
  if (Math.hypot(x2 - x1, y2 - y1) < 12) return null;
  pushUndo(w);
  // An endpoint snaps to a nearby ATTACHABLE body first (balloon, rocket,
  // crate — the things struts hold), then to a joint — beams snap to the
  // pinned pads (includePinned) too. Wheels, balls and bombs are NEVER
  // grabbed: a deck endpoint near a cart wheel would chain the cart to
  // the deck and freeze it. A strut end more than 26 px from the body it
  // should hold misses the snap and creates a free joint, so staging
  // must aim within ~20 px.
  const snapEnd = (x, y) => {
    for (const p of w.points) {
      if (p.dead || p.r <= 0) continue;
      if (p.kind !== 'balloon' && p.kind !== 'rocket' && p.kind !== 'crate') continue;
      if (Math.hypot(p.x - x, p.y - y) < SIM.SNAP_DIST) return p;
    }
    const j = jointAt(w, x, y, true);
    if (j) return j;
    const n = makePoint({ x, y });
    w.points.push(n);
    return n;
  };
  const a = snapEnd(x1, y1);
  const b = snapEnd(x2, y2);
  if (a === b) { w.undoStack.pop(); return null; }
  const L = makeLink(a, b, mat);
  w.links.push(L);
  w.scrap -= cost;
  w.stats.placed++;
  return L;
}

export function placeBody(w, toolId, x, y) {
  const spec = BODY_SPEC[toolId];
  if (!spec) return null;
  const cost = COST[toolId] ?? 20;
  if (w.scrap < cost) { w.statusMsg = 'Not enough scrap!'; return null; }
  pushUndo(w);
  const p = makePoint({ x, y, r: spec.r, mass: spec.mass, kind: toolId, motor: !!spec.motor, lift: !!spec.lift, rocket: !!spec.rocket, fuel: spec.fuel ?? 0 });
  if (toolId === 'crate') p.crate = true;
  w.points.push(p);
  w.scrap -= cost;
  w.stats.placed++;
  return p;
}

export function eraseAt(w, x, y) {
  // Nearest live point (never a pinned pad) or link midpoint.
  let bestP = null, bestD = 30;
  for (const p of w.points) {
    if (p.dead || p.pinned) continue;
    const d = Math.hypot(p.x - x, p.y - y) - p.r;
    if (d < bestD) { bestD = d; bestP = p; }
  }
  if (bestP) {
    pushUndo(w);
    const kind = bestP.kind;
    w.links = w.links.filter((L) => L.a !== bestP && L.b !== bestP);
    w.points = w.points.filter((p) => p !== bestP);
    if (BODY_SPEC[kind]) w.scrap += Math.floor(COST[kind] / 2);
    else w.scrap += 5;
    return true;
  }
  let bestL = null; bestD = 18;
  for (const L of w.links) {
    if (L.broken) continue;
    const mx = (L.a.x + L.b.x) / 2, my = (L.a.y + L.b.y) / 2;
    const d = Math.hypot(mx - x, my - y);
    if (d < bestD) { bestD = d; bestL = L; }
  }
  if (bestL) {
    pushUndo(w);
    w.links = w.links.filter((L) => L !== bestL);
    w.scrap += Math.floor((COST[bestL.mat] ?? 10) / 2);
    return true;
  }
  return false;
}

export function detonate(w, bomb) {
  if (!bomb || bomb.dead) return 0;
  bomb.dead = true;
  w.points = w.points.filter((p) => p !== bomb);
  w.stats.bombs++;
  w.shake = 14;
  burst(w, bomb.x, bomb.y, 26, 'spark');
  burst(w, bomb.x, bomb.y, 14, 'dust');
  let broken = 0;
  const R = 170;
  for (const p of w.points) {
    if (p.pinned || p.dead) continue;
    const dx = p.x - bomb.x, dy = p.y - bomb.y;
    const d = Math.hypot(dx, dy);
    if (d < R && d > 1) {
      const f = (1 - d / R) * 900;
      p.px -= (dx / d) * f * 0.016;
      p.py -= (dy / d) * f * 0.016;
    }
  }
  for (const L of w.links) {
    if (L.broken) continue;
    const mx = (L.a.x + L.b.x) / 2, my = (L.a.y + L.b.y) / 2;
    if (Math.hypot(mx - bomb.x, my - bomb.y) < R) { L.broken = true; broken++; onSnap(w, L); }
  }
  w.brokenThisBomb = broken;
  if (broken >= 10) unlockFeat(w, 'bombsquad');
  return broken;
}

export function burst(w, x, y, n, kind) {
  for (let i = 0; i < n; i++) {
    const a = w.rng() * Math.PI * 2;
    const sp = 40 + w.rng() * 220;
    w.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.5 + w.rng() * 0.7, max: 1, kind });
  }
  if (w.particles.length > 400) w.particles.splice(0, w.particles.length - 400);
}

export function onSnap(w, L) {
  w.stats.snapped++;
  burst(w, (L.a.x + L.b.x) / 2, (L.a.y + L.b.y) / 2, 8, 'dust');
  unlockFeat(w, 'collapse');
  w.shake = Math.max(w.shake, 5);
}

// ---- feats / scoring ------------------------------------------------------

export function unlockFeat(w, id) {
  if (w.feats.has(id)) return;
  const f = FEATS.find((x) => x.id === id);
  if (!f) return;
  w.feats.add(id);
  w.scrap += f.scrap;
  w.statusMsg = `FEAT: ${f.name} +${f.scrap} scrap`;
}

export function liveParts(w) {
  return w.points.filter((p) => !p.pinned && !p.dead).length + w.links.filter((L) => !L.broken).length;
}

export function worstStress(w) {
  let m = 0;
  for (const L of w.links) if (!L.broken) m = Math.max(m, L.stress);
  return m;
}

// ---- simulation -----------------------------------------------------------

export function stepWorld(w, dt) {
  if (w.playing) {
    w.playTime += dt;
    const quake = w.mode === 'tower' && w.playTime < SIM.QUAKE_TIME;
    stepPhysics({ points: w.points, links: w.links }, dt, {
      playing: true, playTime: w.playTime,
      gravityScale: w.gravityScale, wind: w.wind, windPhase: w.windPhase,
      quake, onBreak: (L) => onSnap(w, L),
    });
    // Motion trails for fast bodies.
    for (const p of w.points) {
      if (p.r > 0) {
        p.trail = p.trail || [];
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 10) p.trail.shift();
      }
    }
    updateGoals(w);
  }
  // Particles always animate.
  for (const pt of w.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 300 * dt; pt.life -= dt;
  }
  w.particles = w.particles.filter((pt) => pt.life > 0);
  if (w.shake > 0) w.shake = Math.max(0, w.shake - dt * 30);
  updateScore(w);
  checkFeats(w);
}

function updateScore(w) {
  let s = 0;
  if (w.mode === 'tower') {
    let top = FIELD.GROUND_Y;
    for (const p of w.points) if (!p.pinned && !p.dead) top = Math.min(top, p.y);
    w.peakTop = Math.min(w.peakTop ?? FIELD.GROUND_Y, top);
    s = Math.max(0, Math.round((FIELD.GROUND_Y - top) * 2)) + liveParts(w) * 5;
    if (w.flagReached) s += 500;
  } else if (w.mode === 'gap') {
    let cx = w.cartStartX;
    for (const p of w.points) if (p.cart) cx = Math.max(cx, p.x);
    s = Math.max(0, Math.round((cx - w.cartStartX) * 2)) + liveParts(w) * 5;
  } else if (w.mode === 'sky') {
    const c = w.points.find((p) => p.crate);
    if (c) {
      const alt = Math.max(0, FIELD.GROUND_Y - c.y);
      w.peakAlt = Math.max(w.peakAlt, alt);
      s = Math.round(w.peakAlt * 2) + liveParts(w) * 5;
    }
  } else {
    s = liveParts(w) * 10 + w.stats.snapped * 25;
  }
  if (w.screen === 'win') s += 1000;
  w.score = s;
  if (s > w.best) w.best = s;
}

function updateGoals(w) {
  if (w.screen === 'win' || w.screen === 'fail') return;
  if (w.mode === 'tower') {
    for (const p of w.points) {
      if (!p.pinned && !p.dead && p.y <= FIELD.FLAG_Y) w.flagReached = true;
    }
    if (w.playTime >= SIM.QUAKE_TIME) {
      if (w.flagReached) win(w, 'FLAG REACHED — tower stood the quake!');
      else fail(w, 'Quake over — the flag was never reached.');
    }
  } else if (w.mode === 'gap') {
    for (const p of w.points) {
      if (p.cart && p.x >= 850) {
        win(w, 'CART CROSSED — the far pad is yours!');
        if (w.playTime < 12) unlockFeat(w, 'speedrun');
        unlockFeat(w, 'bridge');
        return;
      }
    }
    if (w.playTime > 30) fail(w, 'Out of time — the cart never crossed.');
  } else if (w.mode === 'sky') {
    const c = w.points.find((p) => p.crate);
    if (c) {
      const d = Math.hypot(c.x - FIELD.RING.x, c.y - FIELD.RING.y);
      if (d <= FIELD.RING.r) { win(w, 'CRATE IN THE RING — sky hook complete!'); return; }
      // A resting crate's centre sits 20 px above the floor (its radius):
      // the fail line is groundY - 24, not groundY - 4, or a failed lift
      // soft-locks in PLAY forever.
      if (w.playTime > 6 && c.y > FIELD.GROUND_Y - 24) fail(w, 'The crate came back down — lift it higher.');
    }
  }
}

function win(w, msg) {
  w.screen = 'win'; w.playing = false; w.statusMsg = msg;
  w.wins.add(w.mode);
  w.scrap += 150;
  if (w.mode === 'tower') {
    const steel = w.links.filter((L) => !L.broken && L.mat === 'steel').length;
    if (steel >= 12) unlockFeat(w, 'steelspine');
  }
  if (w.wins.size >= 3) unlockFeat(w, 'master');
}

function fail(w, msg) {
  w.screen = 'fail'; w.playing = false; w.statusMsg = msg;
}

function checkFeats(w) {
  if (w.mode === 'tower' && liveParts(w) >= 20) unlockFeat(w, 'tower20');
  if (w.peakAlt >= 480) unlockFeat(w, 'flight500');
  const balloons = w.points.filter((p) => p.kind === 'balloon' && !p.dead && p.y < 500);
  if (balloons.length >= 3) unlockFeat(w, 'fleet');
}

export function setPlaying(w, on) {
  if (on && (w.screen === 'win' || w.screen === 'fail')) { resetWorld(w, w.mode); }
  w.playing = on;
  if (on) { w.playTime = 0; w.screen = 'build'; }
}
