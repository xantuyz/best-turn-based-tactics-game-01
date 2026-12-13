// Grid pathfinding: reachable tiles with terrain costs, preview paths, push resolution.
import { BOARD, keyOf } from './config.js';
import { terrainAt, passableFor, isFlooded } from './terrain.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function reachableTiles(state, unit, budget) {
  const dist = new Map([[keyOf(unit.x, unit.y), 0]]);
  const prev = new Map();
  const queue = [{ x: unit.x, y: unit.y, d: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.d - b.d);
    const cur = queue.shift();
    if (cur.d > dist.get(keyOf(cur.x, cur.y))) continue;
    for (const [dx, dy] of DIRS) {
      const x = cur.x + dx, y = cur.y + dy;
      if (x < 0 || y < 0 || x >= BOARD.cols || y >= BOARD.rows) continue;
      if (!passableFor(state, x, y, unit)) continue;
      const nd = cur.d + terrainAt(state.map, x, y).cost;
      if (nd > budget) continue;
      const k = keyOf(x, y);
      if (nd < (dist.get(k) ?? 99)) {
        dist.set(k, nd);
        prev.set(k, keyOf(cur.x, cur.y));
        queue.push({ x, y, d: nd });
      }
    }
  }
  dist.delete(keyOf(unit.x, unit.y));
  return { dist, prev };
}

export function pathTo(reach, unit, x, y) {
  const path = [];
  let k = keyOf(x, y);
  if (!reach.dist.has(k)) return path;
  while (k && k !== keyOf(unit.x, unit.y)) {
    const [px, py] = k.split(',').map(Number);
    path.unshift({ x: px, y: py });
    k = reach.prev.get(k);
  }
  return path;
}

// Where a pushed unit ends up, and the crash damage for what it hits.
export function pushOutcome(state, attacker, target) {
  const dx = Math.sign(target.x - attacker.x);
  const dy = Math.sign(target.y - attacker.y);
  const stepX = Math.abs(target.x - attacker.x) >= Math.abs(target.y - attacker.y) ? dx : 0;
  const stepY = stepX === 0 ? dy : 0;
  const nx = target.x + stepX, ny = target.y + stepY;
  const inside = nx >= 0 && ny >= 0 && nx < BOARD.cols && ny < BOARD.rows;
  if (!inside) return { x: target.x, y: target.y, crash: 3, note: 'slammed into the shore +3' };
  const t = terrainAt(state.map, nx, ny);
  const occupied = state.units.some((u) => u.alive && u !== target && u.x === nx && u.y === ny);
  if (t.blocked || occupied) return { x: target.x, y: target.y, crash: 3, note: 'crashes into ' + (occupied ? 'another spirit' : t.name.toLowerCase()) + ' +3' };
  if (isFlooded(state, nx, ny) || t.wet) return { x: nx, y: ny, crash: 3, note: 'pushed into the shallows +3' };
  return { x: nx, y: ny, crash: 0, note: 'pushed back 1 tile' };
}

export function tilesInRange(unit, min, max) {
  const out = [];
  for (let y = 0; y < BOARD.rows; y++) for (let x = 0; x < BOARD.cols; x++) {
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d >= min && d <= max) out.push({ x, y });
  }
  return out;
}
