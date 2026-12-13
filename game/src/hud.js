// HUD rendering: title bar, turn-order strip, unit and forecast panels, log, end screens.
import { BOARD, COLORS, PANEL_X } from './config.js';
import { kindDef } from './units.js';
import { nameOf, isLit } from './state.js';
import { describeTile } from './terrain.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(13,30,46,0.94)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 2; ctx.stroke();
}
function text(ctx, str, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color; ctx.font = weight + ' ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align; ctx.fillText(str, x, y);
}
function wrap(ctx, str, x, y, maxW, size, color, lh = 20) {
  ctx.font = '600 ' + size + 'px system-ui, sans-serif';
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      text(ctx, line.trim(), x, yy, size, color); line = ''; yy += lh;
    }
    line += word + ' ';
  }
  if (line.trim()) text(ctx, line.trim(), x, yy, size, color);
  return yy + lh;
}

export function drawTopBar(ctx, state, campaign) {
  ctx.fillStyle = 'rgba(8,20,32,0.92)'; ctx.fillRect(0, 0, 1280, 76);
  ctx.fillStyle = COLORS.amber; ctx.fillRect(0, 76, 1280, 3);
  text(ctx, '🏮 LANTERN TIDE', 24, 36, 30, COLORS.paper, 'left', '800');
  text(ctx, state.map.name + '  ·  Round ' + state.round + '  ·  seed ' + state.seed, 24, 63, 16, COLORS.dim);
  const spirits = state.units.filter((u) => u.alive && u.side === 'spirit').length;
  text(ctx, '⚔ Spirits left: ' + spirits, 560, 36, 20, '#cfc4f2', 'left', '800');
  const tideText = state.tideIn === 1 ? '🌊 TIDE RISES NEXT ROUND!' : '🌊 Tide rises in ' + state.tideIn + ' rounds';
  text(ctx, tideText, 560, 63, 17, state.tideIn === 1 ? '#ff9a8a' : '#9fdcff', 'left', '800');
  text(ctx, 'Isle ' + (campaign.mapIndex + 1) + ' of 3', 1256, 36, 18, COLORS.amberSoft, 'right', '800');
  text(ctx, state.map.objective, 1256, 63, 14.5, COLORS.dim, 'right');
}

export function drawTurnOrder(ctx, state, ui) {
  const x = PANEL_X, y = 92, w = 372;
  panel(ctx, x, y, w, 118);
  text(ctx, 'TURN ORDER', x + 14, y + 26, 16, COLORS.amberSoft, 'left', '800');
  text(ctx, 'fastest acts first', x + w - 14, y + 26, 13, COLORS.dim, 'right');
  const ids = state.order.filter((id) => state.units.find((u) => u.id === id && u.alive));
  ids.slice(0, 11).forEach((id, i) => {
    const u = state.units.find((v) => v.id === id);
    const cx = x + 26 + i * 32, cy = y + 62;
    const isActive = ui.active && ui.active.id === id;
    const done = state.order.indexOf(id) < state.turnIdx;
    ctx.globalAlpha = done ? 0.35 : 1;
    ctx.fillStyle = u.side === 'keeper' ? '#8a5a1e' : '#463a75';
    ctx.beginPath(); ctx.arc(cx, cy, isActive ? 17 : 14, 0, 7); ctx.fill();
    ctx.strokeStyle = isActive ? '#ffffff' : kindDef(u).color; ctx.lineWidth = isActive ? 3.5 : 2; ctx.stroke();
    text(ctx, kindDef(u).short.slice(0, 2), cx, cy + 5, 12.5, '#ffffff', 'center', '800');
    ctx.globalAlpha = 1;
    if (isActive) text(ctx, '▼', cx, cy - 24, 14, '#ffffff', 'center', '800');
  });
  const active = ui.active;
  if (active) {
    const who = active.side === 'keeper' ? 'YOUR TURN' : 'STORM TURN';
    text(ctx, who + ': ' + nameOf(active) + '  ·  ' + active.ap + ' AP left',
      x + 14, y + 102, 17, active.side === 'keeper' ? COLORS.good : '#cfc4f2', 'left', '800');
  }
}

export function drawSidePanel(ctx, state, ui) {
  const x = PANEL_X, w = 372;
  ui.buttons = [];
  let y = 222;
  panel(ctx, x, y, w, 300);
  const focus = ui.forecastTarget || ui.hoverUnit || ui.active;
  if (focus) {
    const d = kindDef(focus);
    text(ctx, nameOf(focus).toUpperCase(), x + 14, y + 30, 21, d.color, 'left', '800');
    text(ctx, d.role, x + 14, y + 53, 14.5, COLORS.dim);
    text(ctx, 'HP ' + focus.hp + '/' + focus.maxHp + (focus.shield ? '  🛡' + focus.shield : '') +
      '   Move ' + d.move + '   Dmg ' + d.dmg + '   Range ' + d.range[0] + '–' + d.range[1],
      x + 14, y + 78, 15.5, COLORS.paper, 'left', '700');
    const tags = [];
    if (focus.side === 'spirit') tags.push(isLit(state, focus) ? '☀ lit: +2 dmg taken' : '🌑 outside the light');
    if (focus.marked > 0) tags.push('MARKED +2');
    if (focus.rooted > 0) tags.push('ROOTED');
    if (focus.weakened > 0) tags.push('WEAKENED -2 dmg');
    if (tags.length) text(ctx, tags.join('  ·  '), x + 14, y + 100, 14.5, COLORS.amberSoft, 'left', '700');
    if (focus.side === 'keeper') {
      y = wrap(ctx, '★ ' + d.ability.name + ': ' + d.ability.text, x + 14, y + 124, w - 28, 14.5, '#ffe2ae', 19);
    } else {
      y = wrap(ctx, 'Attack: ' + d.attackName + '. ' + d.role + '.', x + 14, y + 124, w - 28, 14.5, '#d8cff5', 19);
    }
  }
  if (ui.forecast) {
    const f = ui.forecast.f;
    const fy = 386;
    ctx.fillStyle = 'rgba(255,184,77,0.13)';
    ctx.beginPath(); ctx.roundRect(x + 10, fy, w - 20, 122, 9); ctx.fill();
    ctx.strokeStyle = COLORS.amber; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, '🎯 FORECAST — ' + ui.forecast.label, x + 20, fy + 26, 16.5, COLORS.amberSoft, 'left', '800');
    if (f.inRange) {
      text(ctx, f.hit + '% to hit · ' + f.dmgLo + '–' + f.dmgHi + ' damage' + (f.lethal ? ' · LETHAL!' : ''),
        x + 20, fy + 52, 18, '#ffffff', 'left', '800');
      let ry = fy + 74;
      for (const r of f.reasons.slice(0, 2)) { text(ctx, '• ' + r, x + 20, ry, 13.5, COLORS.dim); ry += 18; }
      if (f.push) text(ctx, '• ' + f.push.note, x + 20, ry, 13.5, '#ffe27a', 'left', '700');
      else if (f.counter) text(ctx, '• counter: ' + f.counter.name + ' hits back ~' + f.counter.dmg, x + 20, ry, 13.5, '#ff9a8a');
      else text(ctx, '• no counterattack', x + 20, ry, 13.5, COLORS.good);
    } else {
      text(ctx, 'Out of range (' + f.dist + ' tiles, need ' + f.minR + '–' + f.maxR + ')', x + 20, fy + 52, 16, '#ff9a8a', 'left', '700');
      text(ctx, 'Move closer first — blue tiles are reachable.', x + 20, fy + 76, 14, COLORS.dim);
    }
  } else if (ui.hoverTile) {
    text(ctx, 'Tile: ' + describeTile(state, ui.hoverTile.x, ui.hoverTile.y), x + 14, 412, 14.5, COLORS.dim);
    wrap(ctx, 'Blue = move · red diamonds = attack range · amber glow = lantern light. ' +
      'Combo: Flare-mark → Push into shallows → shoot from the light!',
      x + 14, 440, w - 28, 14.5, '#bcd2e6', 20);
  }
  drawActionButtons(ctx, state, ui, x, 534, w);
}

function drawActionButtons(ctx, state, ui, x, y, w) {
  const active = ui.active;
  const mine = active && active.side === 'keeper' && state.phase === 'play' && !ui.busy;
  const d = active ? kindDef(active) : null;
  const abilityReady = mine && d.ability && active.cooldown <= 0 && active.ap > 0;
  const buttons = [
    { id: 'ability', label: d && d.ability ? '★ ' + d.ability.name + (active.cooldown > 0 ? ' (cd ' + active.cooldown + ')' : ' [1]') : '★ Ability', enabled: !!abilityReady, hot: ui.abilityMode },
    { id: 'end', label: '⏭ End turn [Space]', enabled: !!mine },
    { id: 'help', label: '? Help [H]', enabled: true },
    { id: 'mute', label: ui.muted ? '🔇 Muted [M]' : '🔊 Sound [M]', enabled: true },
  ];
  buttons.forEach((b, i) => {
    const bx = x + (i % 2) * (w / 2 + 4), by = y + Math.floor(i / 2) * 52, bw = w / 2 - 4, bh = 44;
    ctx.fillStyle = b.hot ? '#8a5a1e' : b.enabled ? '#1d3d59' : 'rgba(20,36,52,0.6)';
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 9); ctx.fill();
    ctx.strokeStyle = b.hot ? COLORS.amber : COLORS.panelEdge; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, b.label, bx + bw / 2, by + 28, 15, b.enabled ? '#ffffff' : '#6d8299', 'center', '800');
    ui.buttons.push({ ...b, x: bx, y: by, w: bw, h: bh });
  });
  if (ui.abilityMode && d) {
    text(ctx, 'Choose a target for ' + d.ability.name + ' — Esc cancels', x + w / 2, y + 128, 15, COLORS.amberSoft, 'center', '800');
  } else if (mine) {
    text(ctx, 'Click blue tile to move · click spirit to attack', x + w / 2, y + 128, 14.5, COLORS.dim, 'center');
  }
}

export function drawLog(ctx, state) {
  const y = BOARD.oy + BOARD.rows * BOARD.tile + 16;
  panel(ctx, 18, y, 1280 - 36, 800 - y - 12);
  const lines = state.log.slice(-3);
  lines.forEach((line, i) => {
    const last = i === lines.length - 1;
    text(ctx, (last ? '▸ ' : '  ') + line, 36, y + 24 + i * 22, 15.5, last ? '#ffffff' : COLORS.dim, 'left', last ? '800' : '600');
  });
  text(ctx, 'WASD+Enter · 1 ability · Space end · H help', 1244, y + 24, 13.5, '#7d97ad', 'right');
}

export function drawBanner(ctx, state, time) {
  if (!state.banner || time > state.bannerUntil) return;
  ctx.fillStyle = 'rgba(6,16,26,0.82)';
  ctx.beginPath(); ctx.roundRect(270, 104, 560, 58, 14); ctx.fill();
  ctx.strokeStyle = COLORS.amber; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, state.banner, 550, 142, 28, '#ffffff', 'center', '800');
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(4,12,20,0.88)'; ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 290, 110, 700, 580);
  text(ctx, '🏮 HOW TO PLAY LANTERN TIDE', 640, 162, 28, COLORS.amberSoft, 'center', '800');
  const lines = [
    'You are the Lantern Keepers. Defeat every Storm Spirit on each',
    'of 3 isles before the rising tide floods the low ground.',
    '',
    '• Turn order is individual — fastest first (strip, top right).',
    '• Each activation: 2 AP. Move (blue tiles) and/or act, any order.',
    '• Hover a spirit for a FORECAST: hit %, damage, cover, counter.',
    '• Spirits in amber lantern light take +2 damage and are easier',
    '  to hit. Reef/kelp cover makes shots miss — the log says why.',
    '• Combos: Wickkeeper marks (+2 from all) → Signalier pushes',
    '  into shallows (+3 crash) → Netweaver roots a spirit where',
    '  the tide will flood → Bellwarden shields the front line.',
    '• Breaker telegraphs a red wave line one turn ahead. Move out!',
    '• Every few rounds the tide rises: shallows, then sand, flood.',
    '  Blue-hatched tiles flood next round. Do not stand there.',
    '',
    'Keys: WASD/arrows + Enter, 1 = ability, Space = end turn,',
    'Esc = cancel, H = help, M = mute. Mouse does everything too.',
  ];
  lines.forEach((line, i) => text(ctx, line, 340, 206 + i * 26, 17.5, COLORS.paper));
  text(ctx, 'Press H or click anywhere to close', 640, 664, 16, COLORS.dim, 'center', '700');
}

export function drawEndScreen(ctx, state, campaign, ui) {
  ctx.fillStyle = 'rgba(4,12,20,0.72)'; ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 300, 120, 680, 560);
  const won = state.phase === 'won';
  const finalIsle = campaign.mapIndex >= 2;
  text(ctx, won ? (finalIsle ? '🏆 THE STORM BREAKS!' : '🏮 ISLE SAVED!') : '🌊 THE LIGHT GOES OUT',
    640, 190, 36, won ? COLORS.amberSoft : '#9fdcff', 'center', '800');
  const rating = won ? Math.max(1, 3 - state.fallenKeepers - (state.round > 9 ? 1 : 0)) : 0;
  if (won) text(ctx, '🏮'.repeat(rating) + '☆'.repeat(3 - rating) + '  lantern rating', 640, 232, 24, '#ffffff', 'center', '800');
  text(ctx, 'Rounds: ' + state.round + '   ·   Keepers fallen: ' + state.fallenKeepers +
    '   ·   Spirits defeated: ' + state.units.filter((u) => u.side === 'spirit' && !u.alive).length,
    640, 272, 18, COLORS.paper, 'center', '700');
  // Campaign map: three isles.
  const names = ['First Light', 'Reef of Bells', 'Storm Crown'];
  names.forEach((name, i) => {
    const cx = 430 + i * 210, cy = 380;
    const done = i < campaign.mapIndex || (won && i === campaign.mapIndex);
    const current = i === campaign.mapIndex && !won;
    ctx.fillStyle = done ? '#8a5a1e' : current ? '#1d5d86' : '#22384d';
    ctx.beginPath(); ctx.ellipse(cx, cy, 78, 44, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = done ? COLORS.amber : COLORS.panelEdge; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, done ? '🏮' : current ? '⚔' : '🔒', cx, cy - 2, 30, '#ffffff', 'center');
    text(ctx, name, cx, cy + 28, 15, '#ffffff', 'center', '800');
    if (i < 2) {
      ctx.strokeStyle = COLORS.dim; ctx.lineWidth = 3; ctx.setLineDash([7, 7]);
      ctx.beginPath(); ctx.moveTo(cx + 82, cy); ctx.lineTo(cx + 128, cy); ctx.stroke(); ctx.setLineDash([]);
    }
  });
  text(ctx, won
    ? (finalIsle ? 'All three lighthouses burn bright. The fleet comes home.' : 'Keepers heal half their wounds and sail on.')
    : 'The storm takes this isle — but keepers always relight.',
    640, 486, 17, COLORS.dim, 'center');
  const label = won ? (finalIsle ? '▶ Play again from Isle 1' : '▶ Sail to the next isle') : '▶ Retry this isle';
  ctx.fillStyle = '#8a5a1e';
  ctx.beginPath(); ctx.roundRect(490, 530, 300, 58, 12); ctx.fill();
  ctx.strokeStyle = COLORS.amber; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, label, 640, 567, 20, '#ffffff', 'center', '800');
  ui.buttons.push({ id: 'next', x: 490, y: 530, w: 300, h: 58, enabled: true });
}
