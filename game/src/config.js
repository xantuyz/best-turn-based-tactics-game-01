// Lantern Tide board geometry, palette and timing constants for the whole game.
export const BOARD = { cols: 11, rows: 8, tile: 76, ox: 26, oy: 92 };
export const VIEW = { w: 1280, h: 800 };
export const PANEL_X = 884;

export const COLORS = {
  ink: '#0b1622', panel: '#132536', panelEdge: '#2c4a63', paper: '#f4ead2',
  dim: '#a9bfd2', amber: '#ffb84d', amberSoft: '#ffd88a', teal: '#57d6c9',
  moveBlue: 'rgba(64,156,255,0.34)', rangeRed: 'rgba(255,84,84,0.30)',
  storm: '#b9a7e6', danger: '#ff6b5e', good: '#7fe08a', shield: '#8fd0ff',
};

export const TIMING = { slideMs: 260, aiStepMs: 620, floatMs: 1100, bannerMs: 1400 };

export function tileCenter(x, y) {
  return { px: BOARD.ox + x * BOARD.tile + BOARD.tile / 2, py: BOARD.oy + y * BOARD.tile + BOARD.tile / 2 };
}
export function tileAtPixel(px, py) {
  const x = Math.floor((px - BOARD.ox) / BOARD.tile);
  const y = Math.floor((py - BOARD.oy) / BOARD.tile);
  return x >= 0 && y >= 0 && x < BOARD.cols && y < BOARD.rows ? { x, y } : null;
}
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const keyOf = (x, y) => x + ',' + y;
