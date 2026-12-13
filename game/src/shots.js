// Screenshot staging: deterministic mid-battle scenes built through the real game rules.
import { createBattle, logLine } from './state.js';
import { forecastAttack } from './combat.js';
import { reachableTiles, pathTo } from './pathfinding.js';

function unit(state, side, kind, nth = 0) {
  return state.units.filter((u) => u.side === side && u.kind === kind)[nth];
}
function place(u, x, y, hp) {
  u.x = x; u.y = y; u.px = x; u.py = y;
  if (hp !== undefined) u.hp = hp;
  return u;
}
function makeActive(state, u) {
  state.order = [u.id, ...state.order.filter((id) => id !== u.id)];
  state.turnIdx = 0;
  u.ap = 2;
  return u;
}

// Cover: Wickkeeper about to strike a marked Reefclaw, wave telegraphed, tide warning on.
export function stageCover(seed) {
  const state = createBattle(1, seed, null);
  state.round = 3; state.tideIn = 1;
  const wick = place(unit(state, 'keeper', 'wick'), 4, 4, 13);
  place(unit(state, 'keeper', 'signal'), 3, 5, 12);
  const bell = place(unit(state, 'keeper', 'bell'), 2, 4, 15);
  place(unit(state, 'keeper', 'net'), 4, 2, 10);
  const claw = place(unit(state, 'spirit', 'reef', 0), 5, 4, 11);
  claw.marked = 2;
  place(unit(state, 'spirit', 'reef', 1), 7, 1, 18);
  place(unit(state, 'spirit', 'gust', 0), 7, 4, 6);
  place(unit(state, 'spirit', 'volt'), 8, 2, 10);
  const breaker = place(unit(state, 'spirit', 'breaker'), 9, 5, 17);
  breaker.telegraph = [{ x: 5, y: 5 }, { x: 6, y: 5 }, { x: 7, y: 5 }, { x: 8, y: 5 }];
  place(unit(state, 'spirit', 'gust', 1), 8, 6, 9);
  bell.shield = 5;
  makeActive(state, wick);
  state.log = [
    'Wickkeeper flares: Reefclaw is MARKED (+2 dmg from all), light widens.',
    '⚠ Breaker telegraphs a wave line — move out of the red tiles!',
    '🌊 Tide rises next round: the shallows will flood.',
  ];
  const reach = reachableTiles(state, wick, 3);
  return {
    state, campaign: { mapIndex: 1 },
    ui: {
      hover: { x: 5, y: 4 }, hoverTile: { x: 5, y: 4 }, hoverUnit: claw,
      forecastTarget: claw,
      forecast: { f: forecastAttack(state, wick, claw), label: 'Lantern Swing' },
      reach, path: pathTo(reach, wick, 4, 6),
    },
  };
}

// Ability combo: Signalier Push Shot shoves a marked Gustling into the shallows.
export function stageAbility(seed) {
  const state = createBattle(0, seed, null);
  state.round = 2; state.tideIn = 2;
  place(unit(state, 'keeper', 'wick'), 4, 3, 16);
  const signal = place(unit(state, 'keeper', 'signal'), 6, 5, 12);
  const bell = place(unit(state, 'keeper', 'bell'), 5, 5, 14);
  place(unit(state, 'keeper', 'net'), 5, 3, 13);
  const gust = place(unit(state, 'spirit', 'gust', 0), 8, 5, 7);
  gust.marked = 2;
  place(unit(state, 'spirit', 'volt'), 9, 1, 8);
  place(unit(state, 'spirit', 'reef'), 8, 3, 15);
  place(unit(state, 'spirit', 'gust', 1), 9, 6, 9);
  place(unit(state, 'spirit', 'gust', 2), 7, 6, 5);
  signal.shield = 5; bell.shield = 5;
  makeActive(state, signal);
  state.log = [
    'Bellwarden tolls: nearby keepers gain shield 5.',
    'Wickkeeper marked the Gustling — combo ready!',
    'Push it east into the shallows for +3 crash damage.',
  ];
  const f = forecastAttack(state, signal, gust, { push: true, dmgBonus: -1 });
  return {
    state, campaign: { mapIndex: 0 },
    ui: {
      hover: { x: 8, y: 5 }, hoverTile: { x: 8, y: 5 }, hoverUnit: gust,
      forecastTarget: gust, abilityMode: true,
      forecast: { f, label: 'Push Shot' },
      reach: reachableTiles(state, signal, 3),
      pushPreview: { from: { x: 8, y: 5 }, to: { x: f.push.x, y: f.push.y } },
    },
  };
}

// Enemy turn: Voltjelly acts after the first flood, log explains a cover miss.
export function stageEnemy(seed) {
  const state = createBattle(1, seed, null);
  state.round = 4; state.tideLevel = 0; state.tideIn = 3;
  place(unit(state, 'keeper', 'wick'), 3, 4, 7);
  place(unit(state, 'keeper', 'signal'), 2, 3, 9);
  const bell = place(unit(state, 'keeper', 'bell'), 3, 5, 11);
  const net = place(unit(state, 'keeper', 'net'), 4, 4, 0);
  net.alive = false; state.fallenKeepers = 1;
  place(unit(state, 'spirit', 'reef', 0), 6, 2, 12);
  place(unit(state, 'spirit', 'gust', 0), 6, 4, 6);
  const volt = place(unit(state, 'spirit', 'volt'), 7, 3, 10);
  place(unit(state, 'spirit', 'reef', 1), 8, 4, 18);
  const breaker = place(unit(state, 'spirit', 'breaker'), 9, 5, 14);
  breaker.telegraph = [{ x: 6, y: 5 }, { x: 7, y: 5 }, { x: 8, y: 5 }];
  place(unit(state, 'spirit', 'gust', 1), 7, 6, 9);
  bell.shield = 3;
  makeActive(state, volt);
  state.banner = '⚡ STORM TURN — Voltjelly';
  state.bannerUntil = Number.MAX_SAFE_INTEGER;
  state.log = [
    '🌊 The tide rises! Low ground floods.',
    'Signalier misses Reefclaw — Reef cover -25% to hit (70% to hit).',
    'Voltjelly crackles, hunting the weakest keeper…',
  ];
  return {
    state, campaign: { mapIndex: 1 },
    ui: { hover: { x: 7, y: 3 }, hoverTile: { x: 7, y: 3 }, hoverUnit: volt },
  };
}

// Victory: isle saved, lantern rating and the three-isle campaign map.
export function stageVictory(seed) {
  const state = createBattle(1, seed, null);
  state.round = 6; state.phase = 'won'; state.fallenKeepers = 0;
  place(unit(state, 'keeper', 'wick'), 6, 4, 11);
  place(unit(state, 'keeper', 'signal'), 5, 5, 9);
  place(unit(state, 'keeper', 'bell'), 5, 3, 13);
  place(unit(state, 'keeper', 'net'), 7, 4, 8);
  for (const u of state.units) if (u.side === 'spirit') { u.alive = false; u.hp = 0; }
  state.log = ['Reefclaw dissolves into spray.', '🏮 Isle of Bells saved — the lantern burns bright!'];
  return { state, campaign: { mapIndex: 1 }, ui: {} };
}

export function stageShot(name, seed) {
  if (name === 'cover') return stageCover(seed);
  if (name === 'ability') return stageAbility(seed);
  if (name === 'enemy') return stageEnemy(seed);
  if (name === 'victory') return stageVictory(seed);
  return null;
}
export { logLine };
