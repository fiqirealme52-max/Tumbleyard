// Part / material catalogue — every part has a job, a cost and a look.
// 12 parts, 6 materials. Tools are keyed 1–9, 0 plus G (grab) and E (eraser).
import { COST } from './config.js';

export const TOOLS = [
  { id: 'wood',    key: '1', name: 'Wood Beam',  kind: 'beam', mat: 'wood',  cost: COST.wood,    tip: 'Cheap beam — click, click to span' },
  { id: 'steel',   key: '2', name: 'Steel Beam', kind: 'beam', mat: 'steel', cost: COST.steel,   tip: 'Strong, heavy — anchor towers' },
  { id: 'rope',    key: '3', name: 'Rope',       kind: 'beam', mat: 'rope',  cost: COST.rope,    tip: 'Pulls only, sags, never pushes' },
  { id: 'plank',   key: '4', name: 'Plank',      kind: 'beam', mat: 'plank', cost: COST.plank,   tip: 'Wide wood — decks and floors' },
  { id: 'glass',   key: '5', name: 'Glass Pane', kind: 'beam', mat: 'glass', cost: COST.glass,   tip: 'Weak, shatters into shards' },
  { id: 'spring',  key: '6', name: 'Spring',     kind: 'beam', mat: 'spring',cost: COST.spring,  tip: 'Bounces — stores and releases force' },
  { id: 'wheel',   key: '7', name: 'Motor Wheel',kind: 'body', mat: 'wheel', cost: COST.wheel,   tip: 'Rolls — drives forward on PLAY' },
  { id: 'balloon', key: '8', name: 'Balloon',    kind: 'body', mat: 'balloon',cost: COST.balloon,tip: 'Lifts — pops under sharp stress' },
  { id: 'rocket',  key: '9', name: 'Rocket',     kind: 'body', mat: 'rocket',cost: COST.rocket,  tip: 'Thrust up while fuel lasts' },
  { id: 'bomb',    key: '0', name: 'Bomb',       kind: 'body', mat: 'bomb',  cost: COST.bomb,    tip: 'Click in PLAY to detonate' },
  { id: 'ball',    key: 'B', name: 'Steel Ball', kind: 'body', mat: 'ball',  cost: COST.ball,    tip: 'Heavy wrecking ball / test weight' },
  { id: 'crate',   key: 'C', name: 'Crate',      kind: 'body', mat: 'crate', cost: COST.crate,   tip: 'Stackable cargo — deliver it' },
  { id: 'erase',   key: 'E', name: 'Eraser',     kind: 'tool', mat: null,    cost: 0,            tip: 'Delete a part (refunds half)' },
  { id: 'grab',    key: 'G', name: 'Grab',       kind: 'tool', mat: null,    cost: 0,            tip: 'Drag a joint (paused) / the world (playing)' },
];

export function toolById(id) { return TOOLS.find((t) => t.id === id); }
export function toolByKey(key) {
  return TOOLS.find((t) => t.key.toUpperCase() === String(key).toUpperCase());
}

// Body specs: radius, mass, and the physics flags a point needs.
export const BODY_SPEC = {
  wheel:   { r: 14, mass: 3,   motor: true },
  balloon: { r: 18, mass: 0.6, lift: true },
  rocket:  { r: 12, mass: 1.2, rocket: true, fuel: 3.2 },
  bomb:    { r: 11, mass: 1.5 },
  ball:    { r: 16, mass: 4 },
  crate:   { r: 20, mass: 2.5 },
};

export const MAT_STYLE = {
  wood:   { width: 7,  color: '#a4713b', dark: '#7d5227', light: '#c08d4e' },
  steel:  { width: 6,  color: '#7d8ea3', dark: '#55677c', light: '#a9bdd1' },
  plank:  { width: 11, color: '#b98a4e', dark: '#8a652f', light: '#d3a869' },
  rope:   { width: 3,  color: '#d8c49a', dark: '#a8936a', light: '#efe0b8' },
  glass:  { width: 6,  color: '#9fd8e8', dark: '#5fa8bd', light: '#d8f2fa' },
  spring: { width: 4,  color: '#e8b13c', dark: '#a87c1e', light: '#ffd76a' },
};
