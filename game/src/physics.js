// TUMBLEYARD physics — own verlet engine, no library.
// Points are particles; links are distance constraints (beams/ropes/springs).
// Bodies (wheel, ball, balloon, rocket, crate) are single points with radius.
// Fixed 1/60 s steps, 2 substeps, 10 constraint iterations per substep.
import { FIELD, SIM, BREAK, groundAt } from './config.js';

let nextId = 1;

export function makePoint(opts) {
  return {
    id: nextId++,
    x: opts.x, y: opts.y, px: opts.x, py: opts.y,
    mass: opts.mass ?? SIM.JOINT_MASS,
    pinned: !!opts.pinned,
    r: opts.r ?? 0,               // radius; 0 = bare joint, >0 = body
    kind: opts.kind ?? 'joint',
    motor: !!opts.motor,         // motor wheels drive while PLAY is on
    lift: !!opts.lift,           // balloons pull up
    rocket: !!opts.rocket,       // rockets thrust up while fuel lasts
    fuel: opts.fuel ?? 0,
    dead: false,
  };
}

export function makeLink(a, b, mat) {
  const dx = b.x - a.x, dy = b.y - a.y;
  return { a, b, rest: Math.hypot(dx, dy), mat, broken: false, stress: 0 };
}

// One fixed step of the world. `fx` carries world-level forces:
// { playing, playTime, gravityScale, wind, quake, onBreak(link) }.
export function stepPhysics(state, dt, fx) {
  const h = dt / SIM.SUBSTEPS;
  for (let s = 0; s < SIM.SUBSTEPS; s++) {
    integrate(state, h, fx);
    for (let i = 0; i < SIM.ITERATIONS; i++) solveLinks(state);
    collideCircles(state);
    collideLinks(state);
    collideGround(state);
    computeStress(state, fx);
  }
}

function integrate(state, h, fx) {
  const g = SIM.GRAVITY * fx.gravityScale;
  const windA = fx.wind * 140 + 55 * Math.sin(fx.playTime * 0.9 + fx.windPhase);
  const quakeA = fx.quake ? SIM.QUAKE_FORCE * Math.sin(fx.playTime * 7.3) : 0;
  for (const p of state.points) {
    if (p.pinned || p.dead) continue;
    let ax = windA + quakeA;
    let ay = g;
    if (p.motor && fx.playing) ax += SIM.WHEEL_MOTOR;
    if (p.lift && fx.playing) ay -= SIM.BALLOON_LIFT;
    if (p.rocket && fx.playing && p.fuel > 0) { ay -= SIM.ROCKET_THRUST; p.fuel -= h; }
    const vx = (p.x - p.px) * SIM.AIR_DRAG;
    const vy = (p.y - p.py) * SIM.AIR_DRAG;
    const nx = p.x + vx + ax * h * h;
    const ny = p.y + vy + ay * h * h;
    p.px = p.x; p.py = p.y;
    p.x = nx; p.y = ny;
  }
}

function solveLinks(state) {
  for (const L of state.links) {
    if (L.broken) continue;
    const a = L.a, b = L.b;
    let dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 0.0001;
    // Rope pulls only: slack rope never pushes its ends apart.
    if (L.mat === 'rope' && d <= L.rest) continue;
    const diff = (d - L.rest) / d;
    const stiff = L.mat === 'spring' ? 0.35 : 1;
    const wa = a.pinned ? 0 : 1 / a.mass;
    const wb = b.pinned ? 0 : 1 / b.mass;
    const wsum = wa + wb;
    if (wsum === 0) continue;
    const k = diff * stiff / wsum;
    const ox = dx * k, oy = dy * k;
    if (!a.pinned) { a.x += ox * wa; a.y += oy * wa; }
    if (!b.pinned) { b.x -= ox * wb; b.y -= oy * wb; }
  }
}

function collideCircles(state) {
  const pts = state.points;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    if (a.dead || a.r <= 0) continue;
    for (let j = i + 1; j < pts.length; j++) {
      const b = pts[j];
      if (b.dead || b.r <= 0) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const min = a.r + b.r;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const overlap = (min - d) / d;
      const wa = a.pinned ? 0 : 1 / a.mass;
      const wb = b.pinned ? 0 : 1 / b.mass;
      const wsum = wa + wb;
      if (wsum === 0) continue;
      const kx = dx * overlap / wsum, ky = dy * overlap / wsum;
      if (!a.pinned) { a.x -= kx * wa; a.y -= ky * wa; }
      if (!b.pinned) { b.x += kx * wb; b.y += ky * wb; }
    }
  }
}

// Bodies rest on LINKS, not just joints: a wheel falls through a plank deck
// between two joints unless circle-vs-segment collision exists. The body
// gets 80–100% of the push (pinned endpoints give their share to the body);
// endpoints share the other 20% so a cart still sags the bridge. Do NOT
// split by inverse mass — a heavy wheel vs two light joints wedges under
// the deck.
function collideLinks(state) {
  for (const p of state.points) {
    if (p.dead || p.r <= 0 || p.pinned) continue;
    for (const L of state.links) {
      if (L.broken) continue;
      if (L.a === p || L.b === p) continue; // never eject a body from its own beam
      const ax = L.a.x, ay = L.a.y, bx = L.b.x, by = L.b.y;
      const abx = bx - ax, aby = by - ay;
      const len2 = abx * abx + aby * aby;
      if (len2 === 0) continue;
      let t = ((p.x - ax) * abx + (p.y - ay) * aby) / len2;
      t = Math.max(0, Math.min(1, t));
      const cx = ax + abx * t, cy = ay + aby * t;
      let dx = p.x - cx, dy = p.y - cy;
      const d = Math.hypot(dx, dy);
      if (d >= p.r || d === 0) continue;
      const push = p.r - d;
      dx /= d; dy /= d;
      const aPin = L.a.pinned, bPin = L.b.pinned;
      const bodyShare = (aPin && bPin) ? 1 : 0.8;
      p.x += dx * push * bodyShare;
      p.y += dy * push * bodyShare;
      const endShare = push * (1 - bodyShare) / 2;
      if (!aPin) { L.a.x -= dx * endShare; L.a.y -= dy * endShare; }
      if (!bPin) { L.b.x -= dx * endShare; L.b.y -= dy * endShare; }
    }
  }
}

function collideGround(state) {
  for (const p of state.points) {
    if (p.pinned || p.dead) continue;
    const gy = groundAt(p.x);
    const floor = gy - p.r;
    if (p.y > floor) {
      // Lose some horizontal speed on contact (friction).
      const vx = (p.x - p.px) * SIM.GROUND_FRICTION;
      p.px = p.x - vx;
      p.y = floor;
      if (p.py > p.y) p.py = p.y;
    }
    if (p.x < FIELD.LEFT + p.r) { p.x = FIELD.LEFT + p.r; }
    if (p.x > FIELD.RIGHT - p.r) { p.x = FIELD.RIGHT - p.r; }
    if (p.y < p.r) { p.y = p.r; if (p.py < p.y) p.py = p.y; }
  }
}

function computeStress(state, fx) {
  for (const L of state.links) {
    if (L.broken) { L.stress = 0; continue; }
    const d = Math.hypot(L.b.x - L.a.x, L.b.y - L.a.y);
    L.stress = Math.abs(d - L.rest) / L.rest;
    if (fx.playing && L.stress > BREAK[L.mat]) {
      L.broken = true;
      if (fx.onBreak) fx.onBreak(L);
    }
  }
}
