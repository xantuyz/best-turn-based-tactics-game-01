// Storm Spirit AI: utility scoring for targets and positions, Breaker wave telegraphs.
import { manhattan } from './config.js';
import { kindDef, rangeOf } from './units.js';
import { terrainAt, floodsNext, isFlooded } from './terrain.js';
import { forecastAttack, applyDamage } from './combat.js';
import { reachableTiles } from './pathfinding.js';
import { isLit, logLine, nameOf } from './state.js';

function targetScore(state, spirit, keeper) {
  const f = forecastAttack(state, spirit, keeper);
  let score = f.dmg * (f.hit / 100) * 10;
  if (f.dmg >= keeper.hp + keeper.shield) score += 60;
  score += (keeper.maxHp - keeper.hp) * 1.2;
  if (keeper.kind === 'bell') score += 6;
  if (!isLit(state, spirit)) score += 4;
  return score;
}

function positionScore(state, spirit, x, y) {
  const t = terrainAt(state.map, x, y);
  let score = t.cover * 0.35;
  if (floodsNext(state, x, y)) score -= 50;
  if (isFlooded(state, x, y)) score -= 100;
  const keepers = state.units.filter((u) => u.alive && u.side === 'keeper');
  const nearest = Math.min(...keepers.map((k) => Math.abs(k.x - x) + Math.abs(k.y - y)));
  const [minR, maxR] = rangeOf(state, spirit);
  if (nearest >= minR && nearest <= maxR) score += 26;
  else score -= Math.abs(nearest - maxR) * 7;
  if (spirit.kind === 'volt' && nearest < 2) score -= 30;
  if (spirit.kind === 'reef' && t.cover) score += 10;
  const litHere = keepers.some((k) => Math.abs(k.x - x) + Math.abs(k.y - y) <= 2);
  if (litHere) score -= 8;
  return score;
}

// One AI decision step: returns an action the controller animates and applies.
export function chooseSpiritAction(state, spirit) {
  const keepers = state.units.filter((u) => u.alive && u.side === 'keeper');
  if (!keepers.length || spirit.ap <= 0) return { type: 'done' };
  if (spirit.kind === 'breaker' && spirit.telegraph) return { type: 'wave' };
  const [minR, maxR] = rangeOf(state, spirit);
  const inRange = keepers.filter((k) => {
    const d = manhattan(spirit, k);
    return d >= minR && d <= maxR;
  });
  if (inRange.length) {
    const best = inRange.sort((a, b) => targetScore(state, spirit, b) - targetScore(state, spirit, a))[0];
    return { type: 'attack', target: best };
  }
  if (spirit.kind === 'breaker' && spirit.ap === 2) {
    const row = bestWaveRow(state, spirit);
    if (row) return { type: 'telegraph', tiles: row };
  }
  if (spirit.rooted > 0) return { type: 'done', note: nameOf(spirit) + ' strains against the net — rooted!' };
  const reach = reachableTiles(state, spirit, kindDef(spirit).move);
  let bestTile = null, bestScore = positionScore(state, spirit, spirit.x, spirit.y);
  for (const k of reach.dist.keys()) {
    const [x, y] = k.split(',').map(Number);
    const s = positionScore(state, spirit, x, y);
    if (s > bestScore) { bestScore = s; bestTile = { x, y }; }
  }
  if (bestTile) return { type: 'move', to: bestTile, reach };
  return { type: 'done' };
}

function bestWaveRow(state, spirit) {
  let best = null, bestHits = 0;
  for (const dy of [-1, 0, 1]) {
    const y = spirit.y + dy;
    if (y < 0 || y > 7) continue;
    const tiles = [];
    for (let x = Math.max(0, spirit.x - 4); x < spirit.x; x++) tiles.push({ x, y });
    const hits = state.units.filter((u) => u.alive && u.side === 'keeper' &&
      tiles.some((t) => t.x === u.x && t.y === u.y)).length;
    if (hits > bestHits) { bestHits = hits; best = tiles; }
  }
  return bestHits ? best : null;
}

export function fireWave(state, spirit, events) {
  const tiles = spirit.telegraph || [];
  spirit.telegraph = null;
  logLine(state, '🌊 Breaker wave crashes across the telegraphed line!');
  for (const t of tiles) events.push({ type: 'splash', x: t.x, y: t.y, color: '#7fb2e5' });
  for (const u of state.units) {
    if (u.alive && u.side === 'keeper' && tiles.some((t) => t.x === u.x && t.y === u.y)) {
      logLine(state, nameOf(u) + ' is smashed by the wave for 5.');
      applyDamage(state, u, 5, events, 'wave ');
    }
  }
}

export function armTelegraph(state, spirit, tiles, events) {
  spirit.telegraph = tiles;
  logLine(state, '⚠ Breaker telegraphs a wave line — move out of the red tiles!');
  events.push({ type: 'float', x: spirit.x, y: spirit.y, text: 'WAVE INCOMING', color: '#ff6b5e' });
}
