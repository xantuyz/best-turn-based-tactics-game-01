// Battle state: units, initiative order, action points, tide clock, win and loss.
import { MAPS } from './maps.js';
import { KEEPERS, SPIRITS } from './units.js';
import { makeRng } from './random.js';
import { terrainAt } from './terrain.js';

let nextId = 1;
function spawn(side, kind, x, y, carryHp) {
  const d = side === 'keeper' ? KEEPERS[kind] : SPIRITS[kind];
  const hp = carryHp && carryHp[kind] ? Math.min(d.hp, carryHp[kind]) : d.hp;
  return {
    id: nextId++, side, kind, x, y, hp, maxHp: d.hp, alive: hp > 0,
    ap: 0, shield: 0, marked: 0, rooted: 0, weakened: 0, cooldown: 0,
    flare: 0, acted: false, px: x, py: y, flash: 0, telegraph: null,
  };
}

export function createBattle(mapIndex, seed, carryHp) {
  const map = MAPS[mapIndex];
  const state = {
    mapIndex, map, seed, rng: makeRng(seed + mapIndex * 7919),
    units: [], round: 1, tideLevel: -1, tideIn: map.tideEvery,
    order: [], turnIdx: 0, phase: 'play', log: [], floats: [], beams: [],
    banner: '', bannerUntil: 0, fallenKeepers: 0, startedAt: 0,
  };
  for (const [kind, x, y] of map.keepers) state.units.push(spawn('keeper', kind, x, y, carryHp));
  for (const [kind, x, y] of map.spirits) state.units.push(spawn('spirit', kind, x, y, null));
  logLine(state, map.name + ' — ' + map.objective);
  logLine(state, 'Tide rises in ' + state.tideIn + ' rounds. Shallows flood first.');
  startRound(state);
  return state;
}

export function logLine(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

export function initiativeOrder(state) {
  const speed = (u) => (u.side === 'keeper' ? KEEPERS[u.kind].speed : SPIRITS[u.kind].speed);
  return state.units.filter((u) => u.alive)
    .sort((a, b) => speed(b) - speed(a) || a.id - b.id).map((u) => u.id);
}

export function startRound(state) {
  state.order = initiativeOrder(state);
  state.turnIdx = 0;
  for (const u of state.units) u.acted = false;
  beginActivation(state);
}

export function activeUnit(state) {
  while (state.turnIdx < state.order.length) {
    const u = state.units.find((v) => v.id === state.order[state.turnIdx]);
    if (u && u.alive) return u;
    state.turnIdx++;
  }
  return null;
}

export function beginActivation(state) {
  const u = activeUnit(state);
  if (!u) return null;
  u.ap = 2;
  if (u.cooldown > 0) u.cooldown--;
  if (u.marked > 0) u.marked--;
  if (u.flare > 0) u.flare--;
  return u;
}

// Advance after an activation ends; handles round end, tide rise and flooding.
export function endActivation(state, events) {
  const u = activeUnit(state);
  if (u) { u.acted = true; if (u.rooted > 0) u.rooted--; if (u.weakened > 0) u.weakened--; }
  state.turnIdx++;
  if (checkEnd(state)) return;
  if (!activeUnit(state)) {
    state.round++;
    state.tideIn--;
    if (state.tideIn <= 0) riseTide(state, events);
    if (checkEnd(state)) return;
    startRound(state);
    events.push({ type: 'round', round: state.round });
  } else {
    beginActivation(state);
  }
}

export function riseTide(state, events) {
  state.tideLevel++;
  state.tideIn = state.map.tideEvery;
  logLine(state, '🌊 The tide rises! Low ground floods.');
  events.push({ type: 'tide', level: state.tideLevel });
  for (const u of state.units) {
    if (!u.alive) continue;
    if (terrainAt(state.map, u.x, u.y).elev <= state.tideLevel) {
      u.hp -= 4;
      logLine(state, nameOf(u) + ' is caught by the flood: -4 HP.');
      events.push({ type: 'float', x: u.x, y: u.y, text: 'FLOOD -4', color: '#7fd0ff' });
      const dry = nearestDry(state, u);
      if (dry) { u.x = dry.x; u.y = dry.y; }
      if (u.hp <= 0) killUnit(state, u, events);
    }
  }
}

function nearestDry(state, unit) {
  let best = null, bestD = 99;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 11; x++) {
    const t = terrainAt(state.map, x, y);
    if (t.blocked || t.elev <= state.tideLevel) continue;
    if (state.units.some((v) => v.alive && v !== unit && v.x === x && v.y === y)) continue;
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d < bestD) { bestD = d; best = { x, y }; }
  }
  return best;
}

export function killUnit(state, unit, events) {
  if (!unit.alive) return;
  unit.alive = false; unit.hp = 0; unit.telegraph = null;
  if (unit.side === 'keeper') state.fallenKeepers++;
  logLine(state, nameOf(unit) + (unit.side === 'keeper' ? ' falls — the lantern dims.' : ' dissolves into spray.'));
  events.push({ type: 'float', x: unit.x, y: unit.y, text: 'DOWN', color: '#ffffff' });
}

export function checkEnd(state) {
  if (state.phase !== 'play') return true;
  const spirits = state.units.some((u) => u.alive && u.side === 'spirit');
  const keepers = state.units.some((u) => u.alive && u.side === 'keeper');
  if (!spirits) { state.phase = 'won'; return true; }
  if (!keepers) { state.phase = 'lost'; return true; }
  if (state.tideLevel >= 2) { state.phase = 'lost'; logLine(state, 'The isle drowns. The light goes out.'); return true; }
  return false;
}

export function nameOf(unit) {
  return unit.side === 'keeper' ? KEEPERS[unit.kind].name : SPIRITS[unit.kind].name;
}

export function lightRadius(state, unit) {
  const d = KEEPERS[unit.kind];
  return d ? d.light + (unit.flare > 0 ? 1 : 0) : 0;
}
export function isLit(state, unit) {
  return state.units.some((k) => k.alive && k.side === 'keeper' &&
    Math.abs(k.x - unit.x) + Math.abs(k.y - unit.y) <= lightRadius(state, k));
}
