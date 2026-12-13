// Terrain definitions: cover, elevation, movement cost and the rising tide schedule.
export const TERRAIN = {
  '.': { name: 'Sand', elev: 1, cost: 1, cover: 0, fill: '#bda678', edge: '#a98f5f' },
  '~': { name: 'Shallows', elev: 0, cost: 2, cover: 0, fill: '#3e7ea6', edge: '#2c5f80', wet: true },
  R: { name: 'Reef cover', elev: 1, cost: 1, cover: 25, fill: '#8d7d68', edge: '#6d5f4c' },
  H: { name: 'High rock', elev: 2, cost: 2, cover: 10, fill: '#7e8b96', edge: '#5c6873', high: true },
  K: { name: 'Kelp bed', elev: 1, cost: 1, cover: 20, fill: '#4d7d5a', edge: '#38603f' },
  '#': { name: 'Sea stack', elev: 3, cost: 99, cover: 0, fill: '#55626e', edge: '#3c4650', blocked: true },
  L: { name: 'Lighthouse', elev: 3, cost: 99, cover: 0, fill: '#d8cfb8', edge: '#9a8f74', blocked: true },
};

export function terrainAt(map, x, y) {
  if (y < 0 || y >= map.rows.length || x < 0 || x >= map.rows[y].length) return TERRAIN['#'];
  return TERRAIN[map.rows[y][x]] || TERRAIN['.'];
}
export function isFlooded(state, x, y) {
  return terrainAt(state.map, x, y).elev <= state.tideLevel;
}
export function floodsNext(state, x, y) {
  return state.tideIn === 1 && terrainAt(state.map, x, y).elev === state.tideLevel + 1;
}
export function passableFor(state, x, y, self) {
  const t = terrainAt(state.map, x, y);
  if (t.blocked || isFlooded(state, x, y)) return false;
  return !state.units.some((u) => u.alive && u !== self && u.x === x && u.y === y);
}
export function coverOf(state, unit) {
  return terrainAt(state.map, unit.x, unit.y).cover;
}
export function describeTile(state, x, y) {
  const t = terrainAt(state.map, x, y);
  const bits = [t.name];
  if (t.cover) bits.push('cover -' + t.cover + '% to be hit');
  if (t.high) bits.push('+1 range, +10% aim');
  if (t.wet) bits.push('slow, push-in hurts');
  if (isFlooded(state, x, y)) bits.push('FLOODED');
  else if (floodsNext(state, x, y)) bits.push('floods next round!');
  return bits.join(' · ');
}
