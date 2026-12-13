// The four Lantern Keepers and four Storm Spirits: stats, ranges and combinable abilities.
export const KEEPERS = {
  wick: {
    name: 'Wickkeeper', short: 'Wick', hp: 16, move: 3, speed: 6, dmg: 5, range: [1, 1], light: 2,
    color: '#ffb84d', role: 'Melee lantern · marks prey',
    attackName: 'Lantern Swing',
    ability: { name: 'Flare Mark', key: '1', range: 3, cd: 2, text: 'Mark a spirit: +2 damage from everyone, and your light widens.' },
  },
  signal: {
    name: 'Signalier', short: 'Signal', hp: 12, move: 3, speed: 7, dmg: 4, range: [2, 4], light: 1,
    color: '#57d6c9', role: 'Flare gunner · pushes spirits',
    attackName: 'Flare Shot',
    ability: { name: 'Push Shot', key: '1', range: 4, cd: 2, text: 'Shoot and shove 1 tile. Into shallows or reef: +3 crash damage.' },
  },
  bell: {
    name: 'Bellwarden', short: 'Bell', hp: 15, move: 3, speed: 4, dmg: 3, range: [1, 2], light: 2,
    color: '#ffd88a', role: 'Fog bell · shields allies',
    attackName: 'Bell Toll Hit',
    ability: { name: 'Toll Shield', key: '1', range: 0, cd: 2, text: 'Allies within 2 gain 5 shield and shake off root. No target needed.' },
  },
  net: {
    name: 'Netweaver', short: 'Net', hp: 13, move: 4, speed: 8, dmg: 3, range: [1, 3], light: 1,
    color: '#9fe08a', role: 'Net caster · roots spirits',
    attackName: 'Net Cast',
    ability: { name: 'Snare', key: '1', range: 3, cd: 2, text: 'Root a spirit: it cannot move next turn. Strand it where the tide will rise!' },
  },
};

export const SPIRITS = {
  gust: {
    name: 'Gustling', short: 'Gust', hp: 9, move: 4, speed: 9, dmg: 3, range: [1, 1],
    color: '#cfc4f2', role: 'Fast melee whirlwind', attackName: 'Gust Slash',
  },
  reef: {
    name: 'Reefclaw', short: 'Claw', hp: 18, move: 2, speed: 3, dmg: 5, range: [1, 1],
    color: '#e08a7a', role: 'Armoured crab, loves cover', attackName: 'Claw Crush',
  },
  volt: {
    name: 'Voltjelly', short: 'Volt', hp: 10, move: 3, speed: 5, dmg: 4, range: [2, 3],
    color: '#a7d8ff', role: 'Ranged jelly, keeps distance', attackName: 'Arc Sting',
  },
  breaker: {
    name: 'Breaker', short: 'Breaker', hp: 20, move: 2, speed: 2, dmg: 5, range: [1, 2],
    color: '#7fb2e5', role: 'Telegraphs a wave line, then floods it', attackName: 'Wave Slam',
  },
};

export function kindDef(unit) {
  return unit.side === 'keeper' ? KEEPERS[unit.kind] : SPIRITS[unit.kind];
}
export function rangeOf(state, unit) {
  const d = kindDef(unit);
  let max = d.range[1];
  const rows = state.map.rows;
  if (rows[unit.y] && rows[unit.y][unit.x] === 'H' && max > 1) max += 1;
  return [d.range[0], max];
}
