// Combat forecasts and resolution: hit chance, cover, lantern light, marks, counters.
import { clamp, manhattan } from './config.js';
import { kindDef, rangeOf } from './units.js';
import { coverOf, terrainAt } from './terrain.js';
import { isLit, killUnit, logLine, nameOf } from './state.js';
import { pushOutcome } from './pathfinding.js';

// The full forecast shown before committing: damage, hit chance and every modifier.
export function forecastAttack(state, attacker, target, opts = {}) {
  const d = kindDef(attacker);
  const dist = manhattan(attacker, target);
  const [minR, maxR] = rangeOf(state, attacker);
  const reasons = [];
  let hit = 85;
  const cover = coverOf(state, target);
  if (cover) { hit -= cover; reasons.push(terrainAt(state.map, target.x, target.y).name + ' -' + cover + '% to hit'); }
  let dmg = d.dmg + (opts.dmgBonus || 0);
  if (attacker.side === 'keeper' && isLit(state, target)) {
    hit += 10; dmg += 2; reasons.push('in lantern light +10% aim, +2 dmg');
  }
  if (attacker.side === 'spirit' && isLit(state, attacker)) {
    hit -= 10; reasons.push('attacker dazzled by lantern light -10%');
  }
  if (target.marked > 0) { dmg += 2; reasons.push('Flare-marked +2 dmg'); }
  if (terrainAt(state.map, attacker.x, attacker.y).high && maxR > 1) {
    hit += 10; reasons.push('high rock +10% aim, +1 range');
  }
  if (attacker.weakened > 0) { dmg = Math.max(1, dmg - 2); reasons.push('bell-weakened -2 dmg'); }
  hit = clamp(hit, 30, 98);
  const inRange = dist >= minR && dist <= maxR;
  let counter = null;
  if (inRange && target.alive) {
    const [cMin, cMax] = rangeOf(state, target);
    if (dist >= cMin && dist <= cMax) {
      counter = { dmg: Math.max(1, Math.ceil(kindDef(target).dmg / 2)), name: nameOf(target) };
    }
  }
  let push = null;
  if (opts.push) push = pushOutcome(state, attacker, target);
  return {
    inRange, hit, dmgLo: Math.max(1, dmg - 1), dmgHi: dmg + 1, dmg,
    reasons, counter, push, dist, minR, maxR,
    lethal: dmg - 1 >= target.hp + target.shield,
  };
}

export function applyDamage(state, target, amount, events, label) {
  let left = amount;
  if (target.shield > 0) {
    const absorbed = Math.min(target.shield, left);
    target.shield -= absorbed; left -= absorbed;
    if (absorbed) events.push({ type: 'float', x: target.x, y: target.y, text: 'shield -' + absorbed, color: '#8fd0ff' });
  }
  target.hp -= left;
  target.flash = 1;
  events.push({ type: 'float', x: target.x, y: target.y, text: (label || '') + '-' + amount, color: target.side === 'keeper' ? '#ff9a8a' : '#ffd88a' });
  if (target.hp <= 0) killUnit(state, target, events);
  return left;
}

// Resolve one attack (or push shot); always explains itself in the battle log.
export function resolveAttack(state, attacker, target, events, opts = {}) {
  const f = forecastAttack(state, attacker, target, opts);
  events.push({ type: 'beam', from: { x: attacker.x, y: attacker.y }, to: { x: target.x, y: target.y }, color: kindDef(attacker).color });
  const roll = state.rng.int(1, 100);
  if (roll > f.hit) {
    const why = f.reasons.find((r) => r.includes('cover')) || 'the storm gusts aside';
    logLine(state, nameOf(attacker) + ' misses ' + nameOf(target) + ' — ' + why + ' (' + f.hit + '% to hit).');
    events.push({ type: 'float', x: target.x, y: target.y, text: 'MISS', color: '#cfe3f5' });
    return { hit: false, forecast: f };
  }
  const dmg = state.rng.int(f.dmgLo, f.dmgHi);
  logLine(state, nameOf(attacker) + ' hits ' + nameOf(target) + ' for ' + dmg + (f.reasons.length ? ' (' + f.reasons.join('; ') + ')' : '') + '.');
  applyDamage(state, target, dmg, events);
  if (opts.push && target.alive && f.push) {
    target.x = f.push.x; target.y = f.push.y;
    logLine(state, nameOf(target) + ' ' + f.push.note + '.');
    if (f.push.crash) applyDamage(state, target, f.push.crash, events, 'crash ');
  }
  if (opts.weaken && target.alive) { target.weakened = 2; logLine(state, nameOf(target) + ' is bell-weakened (-2 dmg).'); }
  if (target.alive && f.counter && !opts.noCounter) {
    const cHit = state.rng.chance(75);
    if (cHit) {
      logLine(state, nameOf(target) + ' counters ' + nameOf(attacker) + ' for ' + f.counter.dmg + '.');
      applyDamage(state, attacker, f.counter.dmg, events, 'counter ');
    } else {
      logLine(state, nameOf(target) + ' counters but misses.');
    }
  }
  return { hit: true, dmg, forecast: f };
}

export function resolveAbility(state, unit, target, events) {
  const def = kindDef(unit);
  unit.cooldown = def.ability.cd + 1;
  if (unit.kind === 'wick' && target) {
    target.marked = 3; unit.flare = 2;
    logLine(state, 'Wickkeeper flares: ' + nameOf(target) + ' is MARKED (+2 dmg from all), light widens.');
    events.push({ type: 'float', x: target.x, y: target.y, text: 'MARKED', color: '#ffb84d' });
    events.push({ type: 'beam', from: { x: unit.x, y: unit.y }, to: { x: target.x, y: target.y }, color: '#ffb84d' });
  } else if (unit.kind === 'signal' && target) {
    logLine(state, 'Signalier fires a Push Shot!');
    resolveAttack(state, unit, target, events, { push: true, dmgBonus: -1 });
  } else if (unit.kind === 'bell') {
    for (const ally of state.units) {
      if (ally.alive && ally.side === 'keeper' && manhattan(unit, ally) <= 2) {
        ally.shield = Math.max(ally.shield, 5);
        ally.rooted = 0;
        events.push({ type: 'float', x: ally.x, y: ally.y, text: 'SHIELD 5', color: '#8fd0ff' });
      }
    }
    logLine(state, 'Bellwarden tolls: nearby keepers gain shield 5.');
    events.push({ type: 'ring', x: unit.x, y: unit.y, color: '#ffd88a' });
  } else if (unit.kind === 'net' && target) {
    target.rooted = 2;
    logLine(state, 'Netweaver snares ' + nameOf(target) + ' — rooted, cannot move next turn.');
    events.push({ type: 'float', x: target.x, y: target.y, text: 'ROOTED', color: '#9fe08a' });
    events.push({ type: 'beam', from: { x: unit.x, y: unit.y }, to: { x: target.x, y: target.y }, color: '#9fe08a' });
    applyDamage(state, target, 1, events, 'net ');
  }
}
