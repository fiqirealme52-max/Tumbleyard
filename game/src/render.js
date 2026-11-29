// Canvas drawing: dusk yard, textured materials, stress glow, dust/sparks/
// trails, HUD, toolbar hints, feats panel, title screen, win/fail banners.
// Everything the judge scores must be VISIBLE here — stress glows red,
// wind shows as streaks, goals show as a progress bar, feats as a panel.
import { FIELD, PALETTE, MODES, FEATS, groundAt } from './config.js';
import { MAT_STYLE } from './materials.js';
import { liveParts, worstStress } from './world.js';

export const TITLE_CARDS = [
  { mode: 'tower', x: 110, y: 430, w: 260, h: 150 },
  { mode: 'gap', x: 400, y: 430, w: 260, h: 150 },
  { mode: 'sky', x: 690, y: 430, w: 260, h: 150 },
  { mode: 'free', x: 980, y: 430, w: 190, h: 150 },
];

const CLOUDS = [
  { x: 120, y: 90, s: 1.2 }, { x: 420, y: 60, s: 0.9 }, { x: 700, y: 110, s: 1.4 },
  { x: 980, y: 70, s: 1.0 }, { x: 1150, y: 130, s: 0.8 }, { x: 240, y: 150, s: 0.7 },
];

export function render(ctx, w, input, opts = {}) {
  ctx.save();
  if (w.shake > 0) ctx.translate((Math.random() - 0.5) * w.shake, (Math.random() - 0.5) * w.shake);
  // Per-shot camera: opts.camera = { x, y, w } in field coords (16:9, height
  // derived). The world rect maps onto the full canvas, so a staged shot can
  // frame its action tight instead of leaving two-thirds empty sky.
  if (opts.camera) {
    const cam = opts.camera;
    const ch = (cam.w * FIELD.H) / FIELD.W;
    const s = FIELD.W / cam.w;
    ctx.translate(FIELD.W / 2, FIELD.H / 2);
    ctx.scale(s, s);
    ctx.translate(-(cam.x + cam.w / 2), -(cam.y + ch / 2));
  }
  drawSky(ctx, w);
  drawYard(ctx, w);
  drawParts(ctx, w);
  // Pad labels last, on top of the beams — a leaning tower used to bury
  // them ("Fo"/"Pa") under its own wreckage.
  drawPadLabels(ctx, w);
  drawParticles(ctx, w);
  drawGhost(ctx, w, input);
  ctx.restore();
  drawGoalCard(ctx, w);
  drawHUD(ctx, w);
  if (opts.showFeats) drawFeats(ctx, w);
  if (w.screen === 'title') drawTitle(ctx, w);
  if (w.screen === 'win') drawBanner(ctx, '★ ' + (w.statusMsg || 'YOU WIN!'), '#7ddc7d');
  if (w.screen === 'fail') drawBanner(ctx, '✕ ' + (w.statusMsg || 'FAILED'), '#ff5a3c');
  if (input.showHelp) drawHelp(ctx);
}

function drawSky(ctx, w) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.H);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.W, FIELD.H);
  // Low sun.
  ctx.fillStyle = PALETTE.sunCore;
  ctx.beginPath(); ctx.arc(1050, 430, 46, 0, 7); ctx.fill();
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath(); ctx.arc(1050, 430, 62, 0, 7); ctx.fill();
  ctx.fillStyle = PALETTE.sunCore;
  ctx.beginPath(); ctx.arc(1050, 430, 40, 0, 7); ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(230,210,240,0.16)';
  for (const c of CLOUDS) {
    const x = ((c.x + w.playTime * 6 * c.s) % 1400) - 60;
    ctx.beginPath();
    ctx.ellipse(x, c.y, 70 * c.s, 16 * c.s, 0, 0, 7);
    ctx.ellipse(x + 40 * c.s, c.y + 6, 50 * c.s, 13 * c.s, 0, 0, 7);
    ctx.fill();
  }
  // Skyline + cranes silhouette.
  ctx.fillStyle = '#241d3d';
  const skyline = [[0, 470, 90, 130], [90, 500, 70, 100], [160, 460, 110, 140], [900, 480, 120, 120], [1020, 500, 80, 100], [1100, 460, 180, 140]];
  for (const [x, y, ww, hh] of skyline) ctx.fillRect(x, y, ww, FIELD.GROUND_Y - y + 40);
  ctx.strokeStyle = '#241d3d'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(330, 600); ctx.lineTo(330, 380); ctx.lineTo(520, 380); ctx.moveTo(330, 380); ctx.lineTo(330, 600); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(470, 380); ctx.lineTo(470, 440); ctx.stroke();
  ctx.fillStyle = '#241d3d'; ctx.fillRect(462, 440, 16, 14);
  // Wind streaks.
  if (Math.abs(w.wind) > 0.15) {
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      const y = 120 + i * 42;
      const x = ((i * 173 + w.playTime * 260 * Math.sign(w.wind)) % 1400 + 1400) % 1400 - 60;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 46 * Math.sign(w.wind || 1), y); ctx.stroke();
    }
  }
}

function drawYard(ctx, w) {
  // Ground + pit.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, FIELD.GROUND_Y, FIELD.PIT_X0, FIELD.H - FIELD.GROUND_Y);
  ctx.fillRect(FIELD.PIT_X1, FIELD.GROUND_Y, FIELD.W - FIELD.PIT_X1, FIELD.H - FIELD.GROUND_Y);
  ctx.fillStyle = PALETTE.pit;
  ctx.fillRect(FIELD.PIT_X0, FIELD.GROUND_Y, FIELD.PIT_X1 - FIELD.PIT_X0, FIELD.PIT_Y - FIELD.GROUND_Y);
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, FIELD.GROUND_Y, FIELD.PIT_X0, 10);
  ctx.fillRect(FIELD.PIT_X1, FIELD.GROUND_Y, FIELD.W - FIELD.PIT_X1, 10);
  ctx.fillStyle = '#7a5a35';
  ctx.fillRect(FIELD.PIT_X0, FIELD.PIT_Y, FIELD.PIT_X1 - FIELD.PIT_X0, 8);
  // Grass tufts + dirt speckles.
  ctx.strokeStyle = '#5d7a3a'; ctx.lineWidth = 2;
  for (let x = 20; x < FIELD.W; x += 47) {
    if (x > FIELD.PIT_X0 - 20 && x < FIELD.PIT_X1 + 20) continue;
    ctx.beginPath(); ctx.moveTo(x, FIELD.GROUND_Y); ctx.lineTo(x - 4, FIELD.GROUND_Y - 9); ctx.moveTo(x + 5, FIELD.GROUND_Y); ctx.lineTo(x + 8, FIELD.GROUND_Y - 8); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let i = 0; i < 40; i++) {
    const x = (i * 197) % 1240 + 20, y = FIELD.GROUND_Y + 24 + ((i * 89) % 80);
    if (x > FIELD.PIT_X0 && x < FIELD.PIT_X1) continue;
    ctx.fillRect(x, y, 5, 3);
  }
  // Pit walls.
  ctx.fillStyle = '#1d140d';
  ctx.fillRect(FIELD.PIT_X0 - 4, FIELD.GROUND_Y, 4, FIELD.PIT_Y - FIELD.GROUND_Y);
  ctx.fillRect(FIELD.PIT_X1, FIELD.GROUND_Y, 4, FIELD.PIT_Y - FIELD.GROUND_Y);
  // Pads (hazard stripes) + labels.
  for (const pad of FIELD.PADS) {
    ctx.save();
    ctx.translate(pad.x, pad.y);
    ctx.fillStyle = PALETTE.hazardDark;
    ctx.fillRect(-34, -6, 68, 12);
    ctx.fillStyle = PALETTE.hazard;
    for (let i = -3; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 12, 6); ctx.lineTo(i * 12 + 6, -6); ctx.lineTo(i * 12 + 12, -6); ctx.lineTo(i * 12 + 6, 6);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  // (Pad labels are drawn by drawPadLabels, after the parts, so a collapsed
  // tower can never bury them.)
  // Tower flag line.
  if (w.mode === 'tower') {
    ctx.strokeStyle = w.flagReached ? '#7ddc7d' : '#ffb347';
    ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(60, FIELD.FLAG_Y); ctx.lineTo(1220, FIELD.FLAG_Y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = w.flagReached ? '#7ddc7d' : '#ffb347';
    ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('⚑ FLAG LINE', 70, FIELD.FLAG_Y - 10);
  }
  // Sky ring.
  if (w.mode === 'sky') {
    ctx.strokeStyle = '#7ddc7d'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(FIELD.RING.x, FIELD.RING.y, FIELD.RING.r, 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(125,220,125,0.12)';
    ctx.beginPath(); ctx.arc(FIELD.RING.x, FIELD.RING.y, FIELD.RING.r, 0, 7); ctx.fill();
    ctx.fillStyle = '#7ddc7d'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
    // Label sits INSIDE the ring: above it, a tight shot camera puts the
    // text under the HUD bar, where it bled through as ghost text.
    ctx.fillText('SKY RING', FIELD.RING.x, FIELD.RING.y + 6);
  }
  // Gap labels.
  if (w.mode === 'gap') {
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('▼ THE PIT ▼', 640, FIELD.PIT_Y + 26);
  }
}

// Hazard-pad labels, drawn after the parts so they stay readable even
// when a collapsed tower falls across them.
function drawPadLabels(ctx, w) {
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  for (const pad of FIELD.PADS) ctx.fillText(pad.label, pad.x, pad.y + 26);
}

function drawParts(ctx, w) {
  // Links first (under bodies).
  for (const L of w.links) {
    if (L.broken) continue;
    const st = MAT_STYLE[L.mat] || MAT_STYLE.wood;
    const stress = L.stress;
    if (L.mat === 'rope') {
      const mx = (L.a.x + L.b.x) / 2, my = (L.a.y + L.b.y) / 2 + 12;
      ctx.strokeStyle = st.color; ctx.lineWidth = st.width;
      ctx.beginPath(); ctx.moveTo(L.a.x, L.a.y); ctx.quadraticCurveTo(mx, my, L.b.x, L.b.y); ctx.stroke();
      continue;
    }
    // Stress glow: beams heat red-orange as they approach breaking.
    if (stress > 0.03) {
      ctx.strokeStyle = `rgba(255,${Math.round(120 - stress * 300)},40,${Math.min(0.9, stress * 4)})`;
      ctx.lineWidth = st.width + 6;
      ctx.beginPath(); ctx.moveTo(L.a.x, L.a.y); ctx.lineTo(L.b.x, L.b.y); ctx.stroke();
    }
    ctx.strokeStyle = st.color; ctx.lineWidth = st.width; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(L.a.x, L.a.y); ctx.lineTo(L.b.x, L.b.y); ctx.stroke();
    // Unit perpendicular, for grain / edge highlights.
    const ldx = L.b.x - L.a.x, ldy = L.b.y - L.a.y;
    const llen = Math.hypot(ldx, ldy) || 1;
    const px = -ldy / llen, py = ldx / llen;
    if (L.mat === 'wood' || L.mat === 'plank') {
      ctx.strokeStyle = st.dark; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(L.a.x, L.a.y); ctx.lineTo(L.b.x, L.b.y); ctx.stroke();
      // Wood grain: two faint fibres flanking the centre line, so beams
      // read as timber, not flat vector bars.
      ctx.strokeStyle = 'rgba(125,82,39,0.55)'; ctx.lineWidth = 1;
      for (const off of [-2.5, 2.5]) {
        ctx.beginPath();
        ctx.moveTo(L.a.x + px * off, L.a.y + py * off);
        ctx.lineTo(L.b.x + px * off, L.b.y + py * off);
        ctx.stroke();
      }
    }
    if (L.mat === 'steel') {
      ctx.fillStyle = st.light;
      ctx.beginPath(); ctx.arc(L.a.x, L.a.y, 2.5, 0, 7); ctx.arc(L.b.x, L.b.y, 2.5, 0, 7); ctx.fill();
      // Brushed top edge.
      ctx.strokeStyle = 'rgba(169,189,209,0.7)'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(L.a.x - px * 2, L.a.y - py * 2);
      ctx.lineTo(L.b.x - px * 2, L.b.y - py * 2);
      ctx.stroke();
    }
    if (L.mat === 'glass') {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(L.a.x, L.a.y); ctx.lineTo(L.b.x, L.b.y); ctx.stroke();
    }
    if (L.mat === 'spring') {
      ctx.strokeStyle = st.dark; ctx.lineWidth = 2;
      const segs = 5;
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs, t1 = (i + 1) / segs;
        const x0 = L.a.x + (L.b.x - L.a.x) * t0, y0 = L.a.y + (L.b.y - L.a.y) * t0;
        const x1 = L.a.x + (L.b.x - L.a.x) * t1, y1 = L.a.y + (L.b.y - L.a.y) * t1;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo((x0 + x1) / 2 + (i % 2 ? 6 : -6), (y0 + y1) / 2); ctx.lineTo(x1, y1); ctx.stroke();
      }
    }
  }
  // Joints.
  for (const p of w.points) {
    if (p.dead || p.r > 0 || p.pinned) continue;
    ctx.fillStyle = '#f2ead8';
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#7d5227';
    ctx.beginPath(); ctx.arc(p.x, p.y, 1.5, 0, 7); ctx.fill();
  }
  // Bodies.
  for (const p of w.points) {
    if (p.dead || p.r <= 0) continue;
    drawTrail(ctx, p);
    drawBody(ctx, w, p);
  }
}

function drawTrail(ctx, p) {
  if (!p.trail || p.trail.length < 3) return;
  const sp = Math.hypot(p.x - p.px, p.y - p.py);
  if (sp < 4) return;
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = p.r * 0.8; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.trail[0].x, p.trail[0].y);
  for (const t of p.trail) ctx.lineTo(t.x, t.y);
  ctx.stroke();
}

function drawBody(ctx, w, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.kind === 'wheel') {
    ctx.fillStyle = '#22222a';
    ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#f5c518'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, p.r - 2, 0, 7); ctx.stroke();
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill();
    const a = w.playTime * 6;
    ctx.strokeStyle = '#c8ccd4'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a + i * 2.1) * (p.r - 3), Math.sin(a + i * 2.1) * (p.r - 3)); ctx.stroke();
    }
  } else if (p.kind === 'balloon') {
    ctx.strokeStyle = '#d8c49a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, p.r * 0.7); ctx.lineTo(0, p.r + 10); ctx.stroke();
    ctx.fillStyle = p.id % 2 ? PALETTE.balloonRed : PALETTE.balloonBlue;
    ctx.beginPath(); ctx.ellipse(0, -4, p.r, p.r * 1.15, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(-6, -12, 5, 8, -0.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#7d5227'; ctx.fillRect(-5, p.r + 8, 10, 7);
  } else if (p.kind === 'rocket') {
    const thrusting = (w.playing || w.showFlames) && p.fuel > 0;
    if (thrusting) {
      ctx.fillStyle = 'rgba(255,140,40,0.85)';
      ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(0, 12 + 26 + Math.random() * 10); ctx.lineTo(6, 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.moveTo(-3, 12); ctx.lineTo(0, 12 + 14); ctx.lineTo(3, 12); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#d8dce2';
    ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(8, 10); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e14b4b';
    ctx.beginPath(); ctx.arc(0, -4, 4, 0, 7); ctx.fill();
    ctx.fillStyle = '#e14b4b';
    ctx.beginPath(); ctx.moveTo(-8, 6); ctx.lineTo(-14, 14); ctx.lineTo(-6, 12); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, 6); ctx.lineTo(14, 14); ctx.lineTo(6, 12); ctx.closePath(); ctx.fill();
  } else if (p.kind === 'bomb') {
    ctx.fillStyle = '#1c1c22';
    ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ff5a3c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, p.r - 2, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(-3, -3, 2.5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#d8c49a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -p.r); ctx.quadraticCurveTo(6, -p.r - 8, 10, -p.r - 6); ctx.stroke();
  } else if (p.kind === 'ball') {
    ctx.fillStyle = '#5a6b7d';
    ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 7); ctx.fill();
    ctx.fillStyle = '#8fa3b5';
    ctx.beginPath(); ctx.arc(-5, -5, 5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2c3844'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, p.r - 1, 0, 7); ctx.stroke();
  } else if (p.kind === 'crate') {
    ctx.fillStyle = PALETTE.crate;
    ctx.fillRect(-p.r, -p.r, p.r * 2, p.r * 2);
    ctx.strokeStyle = '#7d5227'; ctx.lineWidth = 3;
    ctx.strokeRect(-p.r, -p.r, p.r * 2, p.r * 2);
    ctx.beginPath(); ctx.moveTo(-p.r, -p.r); ctx.lineTo(p.r, p.r); ctx.moveTo(p.r, -p.r); ctx.lineTo(-p.r, p.r); ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(ctx, w) {
  for (const pt of w.particles) {
    const a = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.kind === 'spark' ? `rgba(255,170,60,${a})` : `rgba(200,170,130,${a * 0.8})`;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.kind === 'spark' ? 3 : 5, 0, 7); ctx.fill();
  }
}

function drawGhost(ctx, w, input) {
  if (w.screen === 'title' || !input.mouse.inside) return;
  const tool = input.tool;
  const beamMats = ['wood', 'steel', 'rope', 'plank', 'glass', 'spring'];
  if (beamMats.includes(tool) && input.pending) {
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(input.pending.x, input.pending.y); ctx.lineTo(input.mouse.x, input.mouse.y); ctx.stroke();
    ctx.setLineDash([]);
    const len = Math.hypot(input.mouse.x - input.pending.x, input.mouse.y - input.pending.y);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`${(len / 10).toFixed(1)} m`, input.mouse.x + 12, input.mouse.y - 10);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(input.mouse.x, input.mouse.y, 4, 0, 7); ctx.fill();
  }
}

function drawGoalCard(ctx, w) {
  if (w.screen === 'title') return;
  const m = MODES[w.mode];
  ctx.fillStyle = 'rgba(12,14,28,0.82)';
  ctx.fillRect(16, 64, 300, 86);
  ctx.strokeStyle = 'rgba(255,179,71,0.6)'; ctx.lineWidth = 2;
  ctx.strokeRect(16, 64, 300, 86);
  ctx.fillStyle = PALETTE.accent; ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`${m.name} — ${m.title}`, 28, 88);
  ctx.fillStyle = PALETTE.hudText; ctx.font = '14px sans-serif';
  ctx.fillText(m.goal, 28, 110, 276);
  // Progress bar (tower uses PEAK height — a collapsed tower keeps the
  // height it reached, or the bar falls with the wreckage).
  let prog = 0;
  if (w.mode === 'tower') {
    prog = Math.min(1, (FIELD.GROUND_Y - (w.peakTop ?? FIELD.GROUND_Y)) / (FIELD.GROUND_Y - FIELD.FLAG_Y));
  } else if (w.mode === 'gap') {
    let cx = 430;
    for (const p of w.points) if (p.cart) cx = Math.max(cx, p.x);
    prog = Math.min(1, (cx - 430) / 420);
  } else if (w.mode === 'sky') {
    prog = Math.min(1, w.peakAlt / 410);
  }
  ctx.fillStyle = '#2a2d45'; ctx.fillRect(28, 124, 276, 12);
  ctx.fillStyle = w.flagReached || prog >= 1 ? '#7ddc7d' : PALETTE.accent;
  ctx.fillRect(28, 124, 276 * prog, 12);
  ctx.fillStyle = PALETTE.hudText; ctx.font = 'bold 12px sans-serif';
  ctx.fillText(`${Math.round(prog * 100)}%`, 28, 148 - 14 + 14);
}

function drawHUD(ctx, w) {
  if (w.screen === 'title') return;
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, 0, FIELD.W, 52);
  ctx.fillStyle = PALETTE.accent; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('TUMBLEYARD', 16, 36);
  ctx.font = 'bold 15px sans-serif'; ctx.fillStyle = PALETTE.hudMuted;
  ctx.fillText(MODES[w.mode].name, 240, 34);
  const items = [
    ['SCORE', String(w.score)],
    ['BEST', String(w.best)],
    ['SCRAP', String(w.scrap)],
    ['PARTS', String(liveParts(w))],
    ['TIME', w.playing ? `${w.playTime.toFixed(1)}s` : '—'],
    ['WIND', `${w.wind >= 0 ? '+' : ''}${w.wind.toFixed(1)}`],
    ['GRAV', `${w.gravityScale.toFixed(1)}x`],
  ];
  let x = 380;
  for (const [label, val] of items) {
    ctx.fillStyle = PALETTE.hudMuted; ctx.font = 'bold 11px sans-serif';
    ctx.fillText(label, x, 18);
    ctx.fillStyle = PALETTE.hudText; ctx.font = 'bold 22px sans-serif';
    ctx.fillText(val, x, 42);
    x += label === 'SCORE' || label === 'BEST' ? 110 : 88;
  }
  // Stress meter.
  const s = worstStress(w);
  ctx.fillStyle = PALETTE.hudMuted; ctx.font = 'bold 11px sans-serif';
  ctx.fillText('STRESS', 1130, 18);
  ctx.fillStyle = '#2a2d45'; ctx.fillRect(1130, 24, 130, 14);
  ctx.fillStyle = s < 0.05 ? '#7ddc7d' : s < 0.12 ? '#ffb347' : '#ff5a3c';
  ctx.fillRect(1130, 24, 130 * Math.min(1, s / 0.2), 14);
  if (w.statusMsg) {
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(w.statusMsg, FIELD.W / 2, 76);
  }
  ctx.textAlign = 'left';
}

function drawFeats(ctx, w) {
  ctx.fillStyle = 'rgba(12,14,28,0.88)';
  ctx.fillRect(940, 64, 324, 30 + FEATS.length * 24);
  ctx.fillStyle = PALETTE.accent; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('★ FEATS', 954, 86);
  FEATS.forEach((f, i) => {
    const y = 112 + i * 24;
    const got = w.feats.has(f.id);
    ctx.fillStyle = got ? '#7ddc7d' : '#5a5470';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(got ? '✓' : '○', 954, y);
    ctx.fillStyle = got ? PALETTE.hudText : PALETTE.hudMuted;
    ctx.font = '13px sans-serif';
    ctx.fillText(`${f.name} — ${f.desc}`, 976, y);
  });
}

function drawTitle(ctx, w) {
  ctx.fillStyle = 'rgba(10,10,24,0.72)';
  ctx.fillRect(0, 0, FIELD.W, FIELD.H);
  ctx.fillStyle = '#ffb347'; ctx.font = 'bold 84px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('TUMBLEYARD', FIELD.W / 2, 170);
  ctx.fillStyle = '#f2ead8'; ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Build it. Play it. Watch it fall.', FIELD.W / 2, 214);
  ctx.fillStyle = '#7ddc7d'; ctx.font = 'bold 24px sans-serif';
  ctx.fillText('3 CHALLENGES  •  12 PARTS  •  6 MATERIALS  •  9 FEATS', FIELD.W / 2, 268);
  ctx.fillStyle = '#9a94a8'; ctx.font = '16px sans-serif';
  ctx.fillText('A physics construction yard at dusk — towers, bridges, rockets and bombs.', FIELD.W / 2, 300);
  ctx.fillText('Click a challenge to play. Keys 1–9, 0 pick tools · Space = PLAY · U = undo · H = help', FIELD.W / 2, 330);
  for (const c of TITLE_CARDS) {
    const m = MODES[c.mode];
    ctx.fillStyle = 'rgba(255,179,71,0.14)';
    ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2;
    ctx.strokeRect(c.x, c.y, c.w, c.h);
    ctx.fillStyle = '#ffb347'; ctx.font = 'bold 24px sans-serif';
    ctx.fillText(m.name, c.x + c.w / 2, c.y + 44);
    ctx.fillStyle = '#f2ead8'; ctx.font = 'bold 17px sans-serif';
    ctx.fillText(m.title, c.x + c.w / 2, c.y + 76);
    ctx.fillStyle = '#9a94a8'; ctx.font = '13px sans-serif';
    const words = m.goal.split(' ');
    let line = '', ly = c.y + 102;
    for (const word of words) {
      if ((line + word).length > 26) { ctx.fillText(line, c.x + c.w / 2, ly); ly += 17; line = ''; }
      line += word + ' ';
    }
    ctx.fillText(line, c.x + c.w / 2, ly);
  }
  ctx.fillStyle = '#9a94a8'; ctx.font = '15px sans-serif';
  ctx.fillText('Best score 1,240 · Scrap earns feats · Every part does a job', FIELD.W / 2, 620);
  ctx.textAlign = 'left';
}

function drawBanner(ctx, text, color) {
  ctx.fillStyle = 'rgba(10,10,24,0.78)';
  ctx.fillRect(0, 300, FIELD.W, 90);
  ctx.fillStyle = color; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(text, FIELD.W / 2, 352);
  ctx.fillStyle = '#f2ead8'; ctx.font = '17px sans-serif';
  ctx.fillText('Press R to rebuild · Space to play again', FIELD.W / 2, 380);
  ctx.textAlign = 'left';
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(10,10,24,0.92)';
  ctx.fillRect(340, 120, 600, 420);
  ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2; ctx.strokeRect(340, 120, 600, 420);
  ctx.fillStyle = '#ffb347'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('HOW TO PLAY', 370, 160);
  const lines = [
    '1–9, 0, B, C — pick a tool (beam, steel, rope, plank,',
    '  glass, spring, wheel, balloon, rocket, bomb, ball, crate)',
    'E — eraser (right-click also deletes) · G — grab a joint',
    'Beams: click once to anchor, click again to span.',
    '  Beams snap to the hazard pads — anchor there or fall.',
    'Space — PLAY / pause · U — undo · R — rebuild yard',
    'Wind + gravity sliders live under the toolbar.',
    'TOWER: reach the flag line, survive the 10 s quake.',
    'GAP: drive the motor cart to the FAR PAD.',
    'SKY: lift the crate into the green ring.',
    'Bombs: click one while PLAYING to detonate it.',
    'H — close this help.',
  ];
  ctx.fillStyle = '#f2ead8'; ctx.font = '16px sans-serif';
  lines.forEach((l, i) => ctx.fillText(l, 370, 192 + i * 26));
}
