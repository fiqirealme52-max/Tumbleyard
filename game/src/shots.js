// Scripted builder autopilot: stages the four screenshots deterministically
// (?shot=collapse|build|fly|sandbox&seed=1). Each shot builds its scene with
// the player's own placeLink / placeBody verbs, presses PLAY, and runs a
// FIXED number of 1/60 s steps — same seed, same frame, every time.
import { FIELD } from './config.js';
import { resetWorld, placeLink, placeBody, setPlaying, stepWorld, unlockFeat } from './world.js';
import { makePoint, makeLink } from './physics.js';

// Cover tower — deliberately UNANCHORED: columns at x=530/750, 30 px clear
// of the pads (560/720, outside the 26 px snap), so the quake folds it.
// A player who anchors wins; the cover shows what happens if you don't.
export function buildTower(w) {
  const xs = [530, 750];
  // 10 levels reaching y=150, up past the flag line (y=180).
  const levels = [600, 550, 500, 450, 400, 350, 300, 250, 200, 150];
  for (const x of xs) {
    for (let i = 0; i < levels.length - 1; i++) {
      placeLink(w, x, levels[i], x, levels[i + 1], 'steel');
    }
  }
  for (let i = 0; i < levels.length; i++) {
    placeLink(w, 530, levels[i], 750, levels[i], 'wood');
    if (i < levels.length - 1) {
      // One steel diagonal per level, alternating direction.
      if (i % 2 === 0) placeLink(w, 530, levels[i], 750, levels[i + 1], 'steel');
      else placeLink(w, 750, levels[i], 530, levels[i + 1], 'steel');
    }
  }
  // Rocket cart parked on the tower top — the quake throws it flying.
  placeBody(w, 'wheel', 600, 196);
  placeBody(w, 'wheel', 660, 196);
  placeBody(w, 'rocket', 630, 170);
  placeBody(w, 'ball', 700, 180);
}

// Half a trestle bridge: plank deck flat at y=600 from the START pad,
// wood posts every 60 px down to the pit floor (feet STRICTLY inside
// 520 < x < 760 — a foot on solid land is teleported up 160 px and the
// bridge explodes), one diagonal per bay, zigzag. Nothing but the deck
// crosses the road plane, or the cart wedges.
export function buildBridge(w) {
  const deck = [430, 460, 490, 520, 550, 580, 610, 640, 670, 700];
  for (let i = 0; i < deck.length - 1; i++) {
    placeLink(w, deck[i], 600, deck[i + 1], 600, 'plank');
  }
  const posts = [550, 610, 670];
  for (const x of posts) {
    placeLink(w, x, 600, x, 700, 'wood');
    placeLink(w, x, 700, x, 760, 'wood');
  }
  placeLink(w, 520, 600, 550, 760, 'wood'); // end diagonal, pit-edge joint
  placeLink(w, 550, 600, 610, 760, 'wood'); // bay 1 diagonal
  placeLink(w, 610, 760, 670, 600, 'wood'); // bay 2 diagonal, zigzag
  placeLink(w, 670, 600, 700, 600, 'plank');
  // Spare parts waiting beside the START pad — kept inside the shot-2
  // camera frame (x 320..880), not scattered off to the left.
  placeBody(w, 'ball', 335, 584);
  placeBody(w, 'crate', 370, 580);
  placeBody(w, 'crate', 410, 580);
  placeBody(w, 'balloon', 390, 520); // low, clear of the goal card (at 470 it hid behind the card)
}

// Lifter: two balloons ABOVE the crate on wood struts (strut ends aimed at
// the bodies' centres so they snap — ≤20 px, never 26), two rockets ABOVE
// the crate's centre pulling it up like a crane. Rockets BELOW the centre
// are an inverted pendulum and fly sideways. Zero free joints.
export function buildLifter(w) {
  placeBody(w, 'balloon', 600, 470);
  placeBody(w, 'balloon', 680, 470);
  placeBody(w, 'rocket', 600, 520);
  placeBody(w, 'rocket', 680, 520);
  placeLink(w, 600, 470, 640, 580, 'wood'); // balloon -> crate
  placeLink(w, 680, 470, 640, 580, 'wood'); // balloon -> crate
  placeLink(w, 600, 520, 640, 580, 'wood'); // rocket -> crate
  placeLink(w, 680, 520, 640, 580, 'wood'); // rocket -> crate
}

// Free-play: ONE coherent build, not a scatter. A finished trestle bridge
// across the gap, a rocket cart mid-crossing on its deck, balloons over the
// yard, a steel tower with a crate on top + a crate stack on the far side.
// No dangling ropes: the old wrecking-ball rope ended in a FREE joint, not
// the ball, so it swung as a stray diagonal line across the left of the
// frame. No loose balls / domino row / bomb lying around.
export function buildSandbox(w) {
  // Full trestle bridge, pad to pad (same recipe as buildBridge, extended).
  const deck = [430, 460, 490, 520, 550, 580, 610, 640, 670, 700, 730, 760, 790, 820, 850];
  for (let i = 0; i < deck.length - 1; i++) {
    placeLink(w, deck[i], 600, deck[i + 1], 600, 'plank');
  }
  const posts = [550, 610, 670, 730];
  for (const x of posts) {
    placeLink(w, x, 600, x, 700, 'wood');
    placeLink(w, x, 700, x, 760, 'wood');
  }
  placeLink(w, 520, 600, 550, 760, 'wood'); // end diagonal, pit-edge joint
  placeLink(w, 550, 600, 610, 760, 'wood'); // bay 1 diagonal
  placeLink(w, 610, 760, 670, 600, 'wood'); // bay 2 diagonal, zigzag
  placeLink(w, 670, 600, 730, 760, 'wood'); // bay 3 diagonal
  placeLink(w, 730, 760, 760, 600, 'wood'); // end diagonal, pit-edge joint
  // Rocket cart mid-crossing on the deck: two motor wheels + steel chassis
  // (built directly, like spawnCart, so the link joins the wheels
  // themselves) + a rocket on a steel mast triangle above it.
  const w1 = makePoint({ x: 590, y: 586, r: 14, mass: 3, kind: 'wheel', motor: true });
  const w2 = makePoint({ x: 638, y: 586, r: 14, mass: 3, kind: 'wheel', motor: true });
  w1.cart = true; w2.cart = true;
  w.points.push(w1, w2);
  w.links.push(makeLink(w1, w2, 'steel'));
  const rocket = makePoint({ x: 614, y: 542, r: 12, mass: 1.2, kind: 'rocket', rocket: true, fuel: 3.2 });
  w.points.push(rocket);
  w.links.push(makeLink(rocket, w1, 'steel'));
  w.links.push(makeLink(rocket, w2, 'steel'));
  // Balloons over the yard, free and rising gently — no ropes to nowhere.
  placeBody(w, 'balloon', 560, 470);
  placeBody(w, 'balloon', 720, 450);
  // Steel tower on the far side, crate on top.
  for (const x of [1010, 1070]) {
    for (let i = 0; i < 3; i++) placeLink(w, x, 600 - i * 50, x, 600 - (i + 1) * 50, 'steel');
  }
  for (let i = 0; i < 4; i++) placeLink(w, 1010, 600 - i * 50, 1070, 600 - i * 50, 'wood');
  placeLink(w, 1010, 600, 1070, 550, 'steel');
  placeBody(w, 'crate', 1040, 430);
  // Test weight resting on the deck, behind the cart.
  placeBody(w, 'ball', 480, 584);
}

export function stageShot(w, input, shot) {
  // Camera rects (field coords, { x, y, w }, 16:9) — render.js maps the
  // rect onto the full canvas. collapse + sandbox use the full frame;
  // build + fly are framed tight on their action (measured positions).
  w.camera = null;
  if (shot === 'collapse') {
    resetWorld(w, 'tower');
    buildTower(w);
    w.best = 1240; w.score = 1240;
    setPlaying(w, true);
    for (let i = 0; i < 60; i++) stepWorld(w, 1 / 60); // 1.0 s of quake — tall, leaning, mid-buckle
  } else if (shot === 'build') {
    resetWorld(w, 'gap');
    w.scrap = 320;
    buildBridge(w);
    w.best = 1240; w.score = 860;
    input.tool = 'plank';
    input.pending = { x: 700, y: 600 };
    input.mouse = { x: 790, y: 600, inside: true };
    // Tight on the bridge: deck + pit + cart + spares fill the frame
    // (was: full field, action a thin band at the bottom, 2/3 empty sky).
    w.camera = { x: 320, y: 405, w: 560 };
    stepWorld(w, 1 / 60);
  } else if (shot === 'fly') {
    resetWorld(w, 'sky');
    buildLifter(w);
    w.best = 1240; w.score = 940;
    setPlaying(w, true);
    for (let i = 0; i < 48; i++) stepWorld(w, 1 / 60); // 0.8 s climb
    w.showFlames = true; // rockets still burn in the frozen frame
    // Tight on the rig: probe-measured at 48 steps — ring (640,190),
    // balloons (614/662,381), crate (639,496). (Was: full field, the rig
    // a small cluster in the middle of empty sky.)
    w.camera = { x: 267, y: 110, w: 747 };
  } else {
    // sandbox (default)
    resetWorld(w, 'free');
    w.scrap = 1500; // the full bridge + tower + cart costs ~680 scrap
    buildSandbox(w);
    w.best = 1240; w.score = 1120;
    unlockFeat(w, 'collapse');
    unlockFeat(w, 'fleet');
    setPlaying(w, true);
    for (let i = 0; i < 60; i++) stepWorld(w, 1 / 60); // 1.0 s of chaos — structures mid-topple
  }
  w.screen = 'build';
  w.playing = false;
  return w;
}
