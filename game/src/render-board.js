// Board rendering: storm sea, terrain tiles, tide warnings, move/range overlays, lantern light.
import { BOARD, COLORS, tileCenter } from './config.js';
import { terrainAt, isFlooded, floodsNext } from './terrain.js';
import { lightRadius } from './state.js';
import { tilesInRange } from './pathfinding.js';
import { rangeOf } from './units.js';

function speck(seed) {
  let s = seed * 2654435761 % 4294967296;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

export function drawSea(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, 800);
  g.addColorStop(0, '#10283e'); g.addColorStop(0.55, '#0d2033'); g.addColorStop(1, '#081826');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 800);
  ctx.strokeStyle = 'rgba(120,190,230,0.13)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = 18 + i * 31;
    ctx.beginPath();
    for (let x = 0; x <= 1280; x += 32) {
      const yy = y + Math.sin(x / 90 + time / 1400 + i) * 4;
      x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  const rnd = speck(77);
  for (let i = 0; i < 90; i++) ctx.fillRect(rnd() * 1280, rnd() * 70, 2, 2);
}

function drawTile(ctx, state, x, y, time) {
  const t = terrainAt(state.map, x, y);
  const px = BOARD.ox + x * BOARD.tile, py = BOARD.oy + y * BOARD.tile, s = BOARD.tile;
  const flooded = isFlooded(state, x, y);
  ctx.fillStyle = flooded ? '#1d5d86' : t.fill;
  ctx.fillRect(px + 1, py + 1, s - 2, s - 2);
  ctx.strokeStyle = 'rgba(6,18,28,0.55)'; ctx.lineWidth = 1.5;
  ctx.strokeRect(px + 1, py + 1, s - 2, s - 2);
  const rnd = speck(x * 31 + y * 57 + 5);
  ctx.fillStyle = 'rgba(0,0,0,0.13)';
  for (let i = 0; i < 7; i++) ctx.fillRect(px + 6 + rnd() * (s - 12), py + 6 + rnd() * (s - 12), 3, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (let i = 0; i < 4; i++) ctx.fillRect(px + 6 + rnd() * (s - 12), py + 6 + rnd() * (s - 12), 3, 2);
  const c = tileCenter(x, y);
  if (!flooded && t.wet) {
    ctx.strokeStyle = 'rgba(220,245,255,0.75)'; ctx.lineWidth = 2.5;
    for (const dy of [-16, 2, 20]) {
      ctx.beginPath();
      ctx.arc(c.px - 14, c.py + dy, 9, Math.PI * 0.15, Math.PI * 0.85);
      ctx.arc(c.px + 8, c.py + dy, 9, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
  }
  if (t.name === 'Reef cover') {
    ctx.fillStyle = '#6d5f4c';
    for (const [dx, dy, r] of [[-18, 12, 13], [4, 16, 16], [20, 8, 11], [-4, -2, 10]]) {
      ctx.beginPath(); ctx.arc(c.px + dx, c.py + dy, r, Math.PI, 0); ctx.fill();
    }
    ctx.fillStyle = '#e8a0a0';
    ctx.beginPath(); ctx.arc(c.px - 14, c.py + 2, 5, 0, 7); ctx.arc(c.px + 16, c.py - 4, 4, 0, 7); ctx.fill();
  }
  if (t.high) {
    ctx.fillStyle = '#5c6873';
    ctx.beginPath();
    ctx.moveTo(px + 8, py + s - 8); ctx.lineTo(px + s / 2, py + 14); ctx.lineTo(px + s - 8, py + s - 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#aeb9c2';
    ctx.beginPath(); ctx.moveTo(px + s / 2, py + 14); ctx.lineTo(px + s - 8, py + s - 8); ctx.lineTo(px + s / 2, py + s - 8); ctx.fill();
    ctx.fillStyle = '#0b1622'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('▲ HIGH', c.px, py + s - 12);
  }
  if (t.name === 'Kelp bed') {
    ctx.strokeStyle = '#2f6b3c'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const dx of [-20, -7, 7, 20]) {
      ctx.beginPath(); ctx.moveTo(c.px + dx, py + s - 8);
      ctx.quadraticCurveTo(c.px + dx + 8, c.py, c.px + dx - 4, py + 12); ctx.stroke();
    }
  }
  if (t.blocked && t.name === 'Sea stack') {
    ctx.fillStyle = '#46525e';
    ctx.beginPath(); ctx.moveTo(px + 10, py + s - 6); ctx.lineTo(px + 24, py + 10);
    ctx.lineTo(px + 48, py + 6); ctx.lineTo(px + s - 10, py + s - 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(c.px, py + s - 8, 26, 6, 0, 0, 7); ctx.fill();
  }
  if (t.name === 'Lighthouse') drawLighthouse(ctx, c.px, c.py, time);
  if (flooded) {
    ctx.strokeStyle = 'rgba(220,245,255,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(c.px - 12, c.py, 11, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(c.px + 14, c.py + 12, 11, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
  }
  if (floodsNext(state, x, y) && !flooded) {
    const pulse = 0.35 + 0.2 * Math.sin(time / 260);
    ctx.fillStyle = 'rgba(40,140,220,' + pulse + ')';
    ctx.fillRect(px + 2, py + 2, s - 4, s - 4);
    ctx.strokeStyle = '#9fdcff'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.strokeRect(px + 4, py + 4, s - 8, s - 8); ctx.setLineDash([]);
    ctx.fillStyle = '#eaf7ff'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('FLOOD!', c.px, py + 18);
  }
}

export function drawLighthouse(ctx, cx, cy, time) {
  const glow = ctx.createRadialGradient(cx, cy - 18, 4, cx, cy - 18, 120);
  glow.addColorStop(0, 'rgba(255,200,90,0.55)'); glow.addColorStop(1, 'rgba(255,200,90,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy - 18, 120, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8e0c8';
  ctx.beginPath(); ctx.moveTo(cx - 15, cy + 32); ctx.lineTo(cx - 9, cy - 22); ctx.lineTo(cx + 9, cy - 22); ctx.lineTo(cx + 15, cy + 32); ctx.fill();
  ctx.fillStyle = '#c94f42';
  ctx.fillRect(cx - 12, cy + 4, 24, 11); ctx.fillRect(cx - 10, cy - 16, 20, 9);
  ctx.fillStyle = '#2c3e50'; ctx.fillRect(cx - 11, cy - 34, 22, 13);
  ctx.fillStyle = '#ffd88a'; ctx.beginPath(); ctx.arc(cx, cy - 27, 6 + Math.sin(time / 300), 0, 7); ctx.fill();
  ctx.fillStyle = '#2c3e50';
  ctx.beginPath(); ctx.moveTo(cx - 14, cy - 34); ctx.lineTo(cx, cy - 46); ctx.lineTo(cx + 14, cy - 34); ctx.fill();
}

export function drawBoard(ctx, state, ui, time) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#0a1a29';
  ctx.fillRect(BOARD.ox - 8, BOARD.oy - 8, BOARD.cols * BOARD.tile + 16, BOARD.rows * BOARD.tile + 16);
  ctx.restore();
  for (let y = 0; y < BOARD.rows; y++) for (let x = 0; x < BOARD.cols; x++) drawTile(ctx, state, x, y, time);

  // Lantern light pools.
  for (const u of state.units) {
    if (!u.alive || u.side !== 'keeper') continue;
    const c = tileCenter(u.x, u.y);
    const r = (lightRadius(state, u) + 0.55) * BOARD.tile;
    const g = ctx.createRadialGradient(c.px, c.py, 6, c.px, c.py, r);
    g.addColorStop(0, 'rgba(255,190,80,0.34)'); g.addColorStop(0.7, 'rgba(255,170,60,0.13)'); g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.px, c.py, r, 0, 7); ctx.fill();
  }

  const active = ui.active;
  if (active && active.alive && state.phase === 'play') {
    if (ui.reach && active.side === 'keeper') {
      for (const k of ui.reach.dist.keys()) {
        const [x, y] = k.split(',').map(Number);
        ctx.fillStyle = COLORS.moveBlue;
        ctx.fillRect(BOARD.ox + x * BOARD.tile + 3, BOARD.oy + y * BOARD.tile + 3, BOARD.tile - 6, BOARD.tile - 6);
        ctx.strokeStyle = 'rgba(140,205,255,0.9)'; ctx.lineWidth = 2;
        ctx.strokeRect(BOARD.ox + x * BOARD.tile + 3, BOARD.oy + y * BOARD.tile + 3, BOARD.tile - 6, BOARD.tile - 6);
      }
    }
    if (active.side === 'keeper' && active.ap > 0) {
      const [minR, maxR] = ui.abilityMode && active.kind !== 'bell'
        ? [1, { wick: 3, signal: 4, net: 3 }[active.kind]] : rangeOf(state, active);
      for (const t of tilesInRange(active, minR, maxR)) {
        const c = tileCenter(t.x, t.y);
        ctx.fillStyle = COLORS.rangeRed;
        ctx.beginPath();
        ctx.moveTo(c.px, c.py - 13); ctx.lineTo(c.px + 13, c.py); ctx.lineTo(c.px, c.py + 13); ctx.lineTo(c.px - 13, c.py);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,120,110,0.85)'; ctx.lineWidth = 1.6; ctx.stroke();
      }
    }
  }

  // Breaker telegraphs.
  for (const u of state.units) {
    if (!u.alive || !u.telegraph) continue;
    for (const t of u.telegraph) {
      const px = BOARD.ox + t.x * BOARD.tile, py = BOARD.oy + t.y * BOARD.tile;
      ctx.fillStyle = 'rgba(255,60,50,' + (0.3 + 0.14 * Math.sin(time / 180)) + ')';
      ctx.fillRect(px + 2, py + 2, BOARD.tile - 4, BOARD.tile - 4);
      ctx.strokeStyle = '#ff5040'; ctx.lineWidth = 3;
      ctx.strokeRect(px + 3, py + 3, BOARD.tile - 6, BOARD.tile - 6);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('🌊', px + BOARD.tile / 2, py + 26);
    }
  }

  if (ui.path && ui.path.length && active) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.setLineDash([9, 7]); ctx.lineCap = 'round';
    ctx.beginPath();
    const start = tileCenter(active.x, active.y); ctx.moveTo(start.px, start.py);
    for (const p of ui.path) { const c = tileCenter(p.x, p.y); ctx.lineTo(c.px, c.py); }
    ctx.stroke(); ctx.setLineDash([]);
  }
  if (ui.pushPreview) {
    const a = tileCenter(ui.pushPreview.from.x, ui.pushPreview.from.y);
    const b = tileCenter(ui.pushPreview.to.x, ui.pushPreview.to.y);
    ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath(); ctx.arc(b.px, b.py, 9, 0, 7); ctx.fill();
  }
  const focus = ui.hover || ui.cursor;
  if (focus && state.phase === 'play') {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.strokeRect(BOARD.ox + focus.x * BOARD.tile + 2, BOARD.oy + focus.y * BOARD.tile + 2, BOARD.tile - 4, BOARD.tile - 4);
  }
}
