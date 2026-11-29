// TUMBLEYARD — every tuning number and colour in one place.
// Field: 1280x720 canvas. Ground at y=600, with a pit 520<x<760 down to y=760.
export const FIELD = {
  W: 1280, H: 720,
  GROUND_Y: 600,
  PIT_X0: 520, PIT_X1: 760, PIT_Y: 760,
  LEFT: 0, RIGHT: 1280,
  FLAG_Y: 180,
  RING: { x: 640, y: 190, r: 48 },
  // Pinned anchor pads (hazard-striped plates the player builds from).
  PADS: [
    { x: 560, y: 600, label: 'PAD' },
    { x: 720, y: 600, label: 'PAD' },
    { x: 430, y: 600, label: 'START' },
    { x: 850, y: 600, label: 'FAR PAD' },
  ],
};

export const SIM = {
  STEP: 1 / 60,
  SUBSTEPS: 2,
  ITERATIONS: 10,
  GRAVITY: 900,          // px/s^2 at 1x
  GROUND_FRICTION: 0.995, // per substep, applied to points resting on ground
  AIR_DRAG: 0.999,
  WHEEL_MOTOR: 520,      // px/s^2 drive while PLAY is on
  BALLOON_LIFT: 1080,    // px/s^2 upward
  ROCKET_THRUST: 2600,   // px/s^2 along the rocket axis (up)
  ROCKET_FUEL: 3.2,      // seconds of thrust per rocket
  QUAKE_FORCE: 320,      // px/s^2 horizontal shake during TOWER play
  QUAKE_TIME: 10,        // seconds the quake lasts
  SNAP_DIST: 26,         // px: beams snap to a joint this close
  JOINT_MASS: 1,
};

export const BREAK = {
  wood: 0.16,
  steel: 0.10,
  plank: 0.25,
  rope: 0.35,
  glass: 0.09,
  spring: 0.45,
};

// Scrap cost per part / tool.
export const COST = {
  wood: 8, steel: 20, rope: 8, plank: 12, glass: 15,
  wheel: 40, balloon: 60, rocket: 70, spring: 20, bomb: 30,
  ball: 25, crate: 20,
};

// Scrap a fresh yard starts with — enough for a full 10-level steel tower
// (columns + rungs + diagonals ≈ 620) so the win path is affordable.
export const START_SCRAP = 800;

export const PALETTE = {
  skyTop: '#1b1e3f', skyMid: '#3a2f5e', skyLow: '#c96f3f',
  sun: '#ffb347', sunCore: '#ffe9a8',
  ground: '#4a3220', groundTop: '#6b4a2c', dirtDark: '#33241a',
  pit: '#241a12',
  wood: '#a4713b', woodDark: '#7d5227', woodLight: '#c08d4e',
  steel: '#7d8ea3', steelDark: '#55677c', steelLight: '#a9bdd1',
  plank: '#b98a4e',
  rope: '#d8c49a',
  glass: '#9fd8e8',
  hazard: '#f5c518', hazardDark: '#1c1c1c',
  hudBg: 'rgba(12,14,28,0.88)', hudText: '#f2ead8', hudMuted: '#9a94a8',
  accent: '#ffb347', danger: '#ff5a3c', ok: '#7ddc7d',
  crate: '#c98a3d', balloonRed: '#e14b4b', balloonBlue: '#4b7de1',
};

export const MODES = {
  tower: { name: 'TOWER', title: 'Reach the flag', goal: 'Build to the flag line y=180, then survive the 10 s quake.' },
  gap: { name: 'GAP RUNNER', title: 'Cross the gap', goal: 'Get the motor cart to the FAR PAD across the pit.' },
  sky: { name: 'SKY HOOK', title: 'Lift the crate', goal: 'Lift the crate into the sky ring at (640,190).' },
  free: { name: 'FREE PLAY', title: 'No goal, no timer', goal: 'Pure sandbox — build anything, break everything.' },
};

export const FEATS = [
  { id: 'collapse', name: 'First Collapse', desc: 'Any beam snaps', scrap: 20 },
  { id: 'tower20', name: '20-Part Tower', desc: 'Tower of 20+ parts standing', scrap: 30 },
  { id: 'bridge', name: 'Bridge Crossed', desc: 'Cart crosses the gap', scrap: 40 },
  { id: 'flight500', name: '500 m Flight', desc: 'Crate peaks above y=120', scrap: 40 },
  { id: 'bombsquad', name: 'Bomb Squad', desc: 'One bomb breaks 10 joints', scrap: 50 },
  { id: 'fleet', name: 'Balloon Fleet', desc: '3 balloons aloft at once', scrap: 30 },
  { id: 'steelspine', name: 'Steel Spine', desc: '12+ steel beams stand after a quake', scrap: 60 },
  { id: 'speedrun', name: 'Speed Run', desc: 'Gap crossed in under 12 s', scrap: 50 },
  { id: 'master', name: 'Master Builder', desc: 'Win all three challenges', scrap: 100 },
];

export function groundAt(x) {
  return (x > FIELD.PIT_X0 && x < FIELD.PIT_X1) ? FIELD.PIT_Y : FIELD.GROUND_Y;
}
