// Scripted builder autopilot: stages the four screenshots deterministically
// (?shot=collapse|build|fly|sandbox&seed=1). Each shot builds its scene with
// the player's own placeLink / placeBody verbs, presses PLAY, and runs a
// FIXED number of 1/60 s steps — same seed, same frame, every time.
import { FIELD } from './config.js';
import { resetWorld, placeLink, placeBody, setPlaying, stepWorld, unlockFeat } from './world.js';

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
  // Spare parts waiting beside the START pad.
  placeBody(w, 'ball', 350, 584);
  placeBody(w, 'crate', 300, 580);
  placeBody(w, 'crate', 340, 580);
  placeBody(w, 'balloon', 380, 420);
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

// Free-play chaos: wrecking ball vs glass wall, tethered balloons, domino
// crates, a rocket cart, balls bouncing.
export function buildSandbox(w) {
  // Glass wall with wood buttresses, wrecking ball on a rope.
  for (let i = 0; i < 3; i++) {
    placeLink(w, 500, 600 - i * 55, 500, 600 - (i + 1) * 55, 'glass');
    placeLink(w, 500, 600 - i * 55, 560, 600 - i * 55, 'wood');
  }
  placeLink(w, 560, 600, 500, 435, 'wood');
  // Wrecking ball on a rope, hung from a PINNED anchor joint (a free joint
  // would just fall — the rope needs something to swing from).
  const ropeLink = placeLink(w, 340, 300, 460, 430, 'rope');
  if (ropeLink) ropeLink.a.pinned = true;
  placeBody(w, 'ball', 460, 440);
  // Domino crates.
  for (let i = 0; i < 5; i++) placeBody(w, 'crate', 700 + i * 46, 580);
  placeBody(w, 'ball', 660, 560);
  // Balloons lifting a plank.
  placeBody(w, 'balloon', 850, 380);
  placeBody(w, 'balloon', 950, 360);
  placeLink(w, 850, 380, 900, 520, 'rope');
  placeLink(w, 950, 360, 900, 520, 'rope');
  placeLink(w, 860, 520, 940, 520, 'plank');
  // Rocket cart + loose balls.
  placeBody(w, 'wheel', 180, 584);
  placeBody(w, 'wheel', 228, 584);
  placeBody(w, 'rocket', 204, 540);
  placeBody(w, 'ball', 1100, 300);
  placeBody(w, 'ball', 1150, 200);
  placeBody(w, 'bomb', 1000, 584);
}

export function stageShot(w, input, shot) {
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
    stepWorld(w, 1 / 60);
  } else if (shot === 'fly') {
    resetWorld(w, 'sky');
    buildLifter(w);
    w.best = 1240; w.score = 940;
    setPlaying(w, true);
    for (let i = 0; i < 48; i++) stepWorld(w, 1 / 60); // 0.8 s climb
    w.showFlames = true; // rockets still burn in the frozen frame
  } else {
    // sandbox (default)
    resetWorld(w, 'free');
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
