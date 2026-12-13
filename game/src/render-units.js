// Unit silhouettes: four hooded Keepers and four Storm Spirits drawn as bold vector shapes.
import { BOARD, tileCenter } from './config.js';
import { kindDef } from './units.js';

function body(ctx, cx, cy, color, dark) {
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.ellipse(cx, cy + 27, 24, 8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx - 17, cy + 27); ctx.quadraticCurveTo(cx - 19, cy - 8, cx - 8, cy - 20);
  ctx.lineTo(cx + 8, cy - 20); ctx.quadraticCurveTo(cx + 19, cy - 8, cx + 17, cy + 27);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(8,20,32,0.85)'; ctx.lineWidth = 2.5; ctx.stroke();
}
function face(ctx, cx, cy, skin) {
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(cx, cy - 16, 10, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(8,20,32,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#14222f';
  ctx.beginPath(); ctx.arc(cx - 3.5, cy - 17, 1.7, 0, 7); ctx.arc(cx + 3.5, cy - 17, 1.7, 0, 7); ctx.fill();
}

const DRAW = {
  wick(ctx, cx, cy, time) {
    body(ctx, cx, cy, '#b45a2d', 'rgba(0,0,0,0.35)');
    face(ctx, cx, cy, '#f2c99b');
    ctx.fillStyle = '#7a3c1c';
    ctx.beginPath(); ctx.arc(cx, cy - 19, 13, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#4a2c14'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + 15, cy + 26); ctx.lineTo(cx + 21, cy - 34); ctx.stroke();
    const glow = ctx.createRadialGradient(cx + 21, cy - 38, 2, cx + 21, cy - 38, 34);
    glow.addColorStop(0, 'rgba(255,220,140,0.95)'); glow.addColorStop(1, 'rgba(255,180,60,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx + 21, cy - 38, 34, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd88a'; ctx.fillRect(cx + 15, cy - 46, 12, 16);
    ctx.strokeStyle = '#4a2c14'; ctx.lineWidth = 2.5; ctx.strokeRect(cx + 15, cy - 46, 12, 16);
  },
  signal(ctx, cx, cy) {
    body(ctx, cx, cy, '#1f7a74', 'rgba(0,0,0,0.35)');
    face(ctx, cx, cy, '#e8b58a');
    ctx.fillStyle = '#14524e';
    ctx.beginPath(); ctx.arc(cx, cy - 19, 13, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#57d6c9'; ctx.fillRect(cx - 26, cy - 30, 11, 34);
    ctx.strokeStyle = '#0d3835'; ctx.lineWidth = 2.5; ctx.strokeRect(cx - 26, cy - 30, 11, 34);
    ctx.fillStyle = '#ffd88a'; ctx.beginPath(); ctx.arc(cx - 20, cy - 34, 6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#24313d'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + 8, cy + 4); ctx.lineTo(cx + 30, cy - 8); ctx.stroke();
    ctx.fillStyle = '#ffb84d'; ctx.beginPath(); ctx.arc(cx + 32, cy - 9, 5, 0, 7); ctx.fill();
  },
  bell(ctx, cx, cy) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 27, 26, 8, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#8a6d2f';
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy + 27); ctx.quadraticCurveTo(cx - 24, cy - 22, cx, cy - 30);
    ctx.quadraticCurveTo(cx + 24, cy - 22, cx + 24, cy + 27); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(8,20,32,0.85)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#c9a44a'; ctx.fillRect(cx - 24, cy + 18, 48, 8);
    face(ctx, cx, cy + 2, '#f2c99b');
    ctx.fillStyle = '#ffd88a'; ctx.beginPath(); ctx.arc(cx, cy - 34, 6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#5e4a1e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy - 30); ctx.lineTo(cx, cy - 22); ctx.stroke();
  },
  net(ctx, cx, cy) {
    body(ctx, cx, cy, '#3f7a3a', 'rgba(0,0,0,0.35)');
    face(ctx, cx, cy, '#c98d5f');
    ctx.fillStyle = '#2c5729';
    ctx.beginPath(); ctx.arc(cx, cy - 19, 13, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#d8e8c8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx + 24, cy - 12, 17, 0, 7); ctx.stroke();
    ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(216,232,200,0.8)';
    for (const d of [-11, 0, 11]) {
      ctx.beginPath(); ctx.moveTo(cx + 24 + d, cy - 28); ctx.lineTo(cx + 24 + d, cy + 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 8, cy - 12 + d); ctx.lineTo(cx + 40, cy - 12 + d); ctx.stroke();
    }
  },
  gust(ctx, cx, cy, time) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 27, 22, 7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#cfc4f2';
    for (let i = 0; i < 4; i++) {
      const w = 26 - i * 5, yy = cy - 24 + i * 14;
      ctx.beginPath(); ctx.ellipse(cx + Math.sin(time / 220 + i) * 3, yy, w, 11, 0, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(70,55,120,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy - 4, 17, 0.4, 4.6); ctx.stroke();
    ctx.fillStyle = '#2c2350';
    ctx.beginPath(); ctx.arc(cx - 6, cy - 22, 3.4, 0, 7); ctx.arc(cx + 7, cy - 22, 3.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#8f7fd6';
    ctx.beginPath(); ctx.moveTo(cx - 4, cy + 30); ctx.lineTo(cx + 8, cy + 30); ctx.lineTo(cx + 2, cy + 40); ctx.fill();
  },
  reef(ctx, cx, cy) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 26, 28, 8, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a4638'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(cx + s * 16, cy + 12 + i * 5);
      ctx.lineTo(cx + s * 32, cy + 20 + i * 6); ctx.stroke();
    }
    ctx.fillStyle = '#c45a44';
    ctx.beginPath(); ctx.ellipse(cx, cy + 4, 27, 20, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(60,20,14,0.8)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#e08a7a';
    ctx.beginPath(); ctx.ellipse(cx, cy - 4, 19, 12, 0, 0, 7); ctx.fill();
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#d96a52';
      ctx.beginPath(); ctx.arc(cx + s * 30, cy - 16, 12, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f2e3d5';
      ctx.beginPath(); ctx.moveTo(cx + s * 30, cy - 16); ctx.lineTo(cx + s * 42, cy - 26); ctx.lineTo(cx + s * 38, cy - 8); ctx.fill();
    }
    ctx.fillStyle = '#2c140e';
    ctx.beginPath(); ctx.arc(cx - 7, cy - 8, 3.4, 0, 7); ctx.arc(cx + 7, cy - 8, 3.4, 0, 7); ctx.fill();
  },
  volt(ctx, cx, cy, time) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 28, 20, 6, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(140,210,255,0.9)'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    for (const dx of [-14, -5, 5, 14]) {
      ctx.beginPath(); ctx.moveTo(cx + dx, cy + 8);
      ctx.quadraticCurveTo(cx + dx + 7, cy + 20, cx + dx - 3, cy + 34); ctx.stroke();
    }
    const g = ctx.createRadialGradient(cx, cy - 14, 4, cx, cy - 8, 30);
    g.addColorStop(0, 'rgba(220,245,255,0.98)'); g.addColorStop(1, 'rgba(110,180,255,0.75)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy - 6, 24, Math.PI, 0); ctx.lineTo(cx + 24, cy + 8);
    ctx.quadraticCurveTo(cx, cy + 16, cx - 24, cy + 8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(30,80,140,0.8)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy - 26); ctx.lineTo(cx - 7, cy - 8); ctx.lineTo(cx, cy - 8);
    ctx.lineTo(cx - 4, cy + 4); ctx.lineTo(cx + 9, cy - 12); ctx.lineTo(cx + 2, cy - 12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#173a5e';
    ctx.beginPath(); ctx.arc(cx - 11, cy - 14, 3, 0, 7); ctx.arc(cx + 13, cy - 14, 3, 0, 7); ctx.fill();
  },
  breaker(ctx, cx, cy, time) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 28, 28, 8, 0, 0, 7); ctx.fill();
    const g = ctx.createLinearGradient(cx, cy - 44, cx, cy + 28);
    g.addColorStop(0, '#bfe4ff'); g.addColorStop(0.5, '#4d8fc9'); g.addColorStop(1, '#24507e');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy + 28); ctx.quadraticCurveTo(cx - 28, cy - 18, cx - 6, cy - 34);
    ctx.quadraticCurveTo(cx + 16, cy - 48, cx + 26, cy - 30);
    ctx.quadraticCurveTo(cx + 14, cy - 22, cx + 20, cy - 8);
    ctx.quadraticCurveTo(cx + 28, cy + 12, cx + 24, cy + 28);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(10,40,70,0.85)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    for (const [dx, dy, r] of [[-16, -26, 8], [0, -36, 10], [16, -28, 8], [24, -12, 6]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#0d2c4a';
    ctx.beginPath(); ctx.arc(cx - 7, cy - 10, 3.6, 0, 7); ctx.arc(cx + 8, cy - 10, 3.6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#0d2c4a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy + 4, 8, 0.2, Math.PI - 0.2); ctx.stroke();
  },
};

export function drawUnits(ctx, state, ui, time) {
  const sorted = [...state.units].sort((a, b) => a.y - b.y);
  for (const u of sorted) {
    if (!u.alive) continue;
    const c = tileCenter(u.px ?? u.x, u.py ?? u.y);
    const cx = c.px, cy = c.py + 4;
    const isActive = ui.active && ui.active.id === u.id;
    ctx.fillStyle = u.side === 'keeper' ? 'rgba(255,184,77,0.9)' : 'rgba(150,130,230,0.9)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 29, 27, 9, 0, 0, 7); ctx.fill();
    if (isActive) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.ellipse(cx, cy + 29, 31 + Math.sin(time / 200) * 2, 11, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('▼', cx, cy - 52 + Math.sin(time / 240) * 3);
    }
    if (u.shield > 0) {
      ctx.strokeStyle = 'rgba(143,208,255,0.95)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy - 4, 34, 0, 7); ctx.stroke();
    }
    DRAW[u.kind](ctx, cx, cy, time);
    if (u.flash > 0) {
      ctx.fillStyle = 'rgba(255,255,255,' + u.flash * 0.55 + ')';
      ctx.beginPath(); ctx.arc(cx, cy - 6, 30, 0, 7); ctx.fill();
    }
    drawHealthBar(ctx, u, cx, cy);
    drawStatusTags(ctx, u, cx, cy);
  }
}

function drawHealthBar(ctx, u, cx, cy) {
  const w = 56, x = cx - w / 2, y = cy + 36;
  ctx.fillStyle = 'rgba(5,14,22,0.85)'; ctx.fillRect(x - 1, y - 1, w + 2, 11);
  const frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = u.side === 'keeper' ? '#7fe08a' : '#ff8a7a';
  ctx.fillRect(x, y, w * frac, 9);
  if (u.shield > 0) { ctx.fillStyle = '#8fd0ff'; ctx.fillRect(x + w * frac, y, Math.min(w * (1 - frac), u.shield * 3), 9); }
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(u.hp + '/' + u.maxHp, cx, y + 9);
}

function drawStatusTags(ctx, u, cx, cy) {
  const tags = [];
  if (u.marked > 0) tags.push(['MARKED', '#ffb84d']);
  if (u.rooted > 0) tags.push(['ROOTED', '#9fe08a']);
  if (u.weakened > 0) tags.push(['WEAK', '#ffd88a']);
  if (u.telegraph) tags.push(['WAVE!', '#ff6b5e']);
  tags.forEach(([text, color], i) => {
    ctx.font = 'bold 12px system-ui, sans-serif';
    const w = ctx.measureText(text).width + 10;
    const x = cx - w / 2, y = cy - 66 - i * 17;
    ctx.fillStyle = 'rgba(5,14,22,0.88)'; ctx.fillRect(x, y, w, 15);
    ctx.fillStyle = color; ctx.textAlign = 'center';
    ctx.fillText(text, cx, y + 12);
  });
}

export function drawEffects(ctx, state, time) {
  for (const b of state.beams) {
    const a = tileCenter(b.from.x, b.from.y), c = tileCenter(b.to.x, b.to.y);
    const alpha = Math.max(0, 1 - (time - b.at) / 420);
    ctx.strokeStyle = b.color; ctx.globalAlpha = alpha; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.px, a.py - 14); ctx.lineTo(c.px, c.py - 10); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(c.px, c.py - 10, 8 * alpha + 2, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  for (const f of state.floats) {
    const age = (time - f.at) / 1150;
    if (age > 1) continue;
    const c = tileCenter(f.x, f.y);
    ctx.globalAlpha = 1 - age * age;
    ctx.font = 'bold 21px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(5,14,22,0.9)';
    const yy = c.py - 44 - age * 34;
    ctx.strokeText(f.text, c.px, yy);
    ctx.fillStyle = f.color; ctx.fillText(f.text, c.px, yy);
    ctx.globalAlpha = 1;
  }
}
export { kindDef };
