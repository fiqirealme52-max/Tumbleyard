// Mouse + keyboard: tool selection, ghost preview, grab/erase, sliders.
// Beam tools are two-click (first click sets the anchor, second spans the
// beam); bodies place with one click; Grab drags a joint; Eraser deletes.
import { FIELD } from './config.js';
import { TOOLS, toolByKey, toolById } from './materials.js';
import { jointAt, placeLink, placeBody, eraseAt, undo, setPlaying } from './world.js';

export function createInput(world, canvas, hooks) {
  const input = {
    tool: 'wood',
    mouse: { x: 640, y: 300, inside: false },
    pending: null,          // first beam anchor {x,y}
    dragPoint: null,
    hover: null,
    showHelp: false,
  };

  function toGame(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * FIELD.W,
      y: ((e.clientY - r.top) / r.height) * FIELD.H,
    };
  }

  function selectTool(id) {
    const t = toolById(id);
    if (!t) return;
    input.tool = id;
    input.pending = null;
    input.dragPoint = null;
    if (hooks.onTool) hooks.onTool(t);
  }
  input.selectTool = selectTool;

  canvas.addEventListener('pointerdown', (e) => {
    const p = toGame(e);
    if (world.screen === 'title') return;
    if (input.tool === 'grab') {
      // Grab the nearest non-pinned point (never a pad).
      let best = null, bestD = 30;
      for (const pt of world.points) {
        if (pt.pinned || pt.dead) continue;
        const d = Math.hypot(pt.x - p.x, pt.y - p.y) - pt.r;
        if (d < bestD) { bestD = d; best = pt; }
      }
      input.dragPoint = best;
      return;
    }
    if (input.tool === 'erase') { eraseAt(world, p.x, p.y); return; }
    const tool = toolById(input.tool);
    if (!tool) return;
    if (tool.kind === 'beam') {
      const snap = jointAt(world, p.x, p.y, true);
      const at = snap ? { x: snap.x, y: snap.y } : { x: p.x, y: p.y };
      if (!input.pending) { input.pending = at; return; }
      placeLink(world, input.pending.x, input.pending.y, at.x, at.y, tool.mat);
      input.pending = at; // chain: keep building from the last joint
      if (hooks.onPlace) hooks.onPlace();
      return;
    }
    if (tool.kind === 'body') {
      if (tool.id === 'bomb' && world.playing) {
        // Click a live bomb in PLAY to detonate it.
        let best = null, bestD = 26;
        for (const pt of world.points) {
          if (pt.kind !== 'bomb' || pt.dead) continue;
          const d = Math.hypot(pt.x - p.x, pt.y - p.y);
          if (d < bestD) { bestD = d; best = pt; }
        }
        if (best) { hooks.onDetonate && hooks.onDetonate(best); return; }
      }
      placeBody(world, tool.id, p.x, p.y);
      if (hooks.onPlace) hooks.onPlace();
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = toGame(e);
    input.mouse = { x: p.x, y: p.y, inside: true };
    if (input.dragPoint) {
      const pt = input.dragPoint;
      pt.x = p.x; pt.y = p.y; pt.px = p.x; pt.py = p.y;
    }
  });

  canvas.addEventListener('pointerup', () => { input.dragPoint = null; });
  canvas.addEventListener('pointerleave', () => { input.mouse.inside = false; });
  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const p = toGame(e);
    eraseAt(world, p.x, p.y);
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    const t = toolByKey(e.key);
    if (t) { selectTool(t.id); return; }
    if (e.code === 'Space') { e.preventDefault(); setPlaying(world, !world.playing); hooks.onPlay && hooks.onPlay(); }
    else if (e.key === 'u' || e.key === 'U') undo(world);
    else if (e.key === 'Escape') { input.pending = null; input.dragPoint = null; }
    else if (e.key === 'h' || e.key === 'H') { input.showHelp = !input.showHelp; }
    else if (e.key === 'r' || e.key === 'R') { hooks.onReset && hooks.onReset(); }
  });

  return input;
}

export { TOOLS };
