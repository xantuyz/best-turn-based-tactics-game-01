// Lantern Tide controller: wires state, combat, AI, input and rendering into the game loop.
import { BOARD, clamp, manhattan } from './config.js';
import { createBattle, activeUnit, endActivation, checkEnd, logLine, nameOf } from './state.js';
import { kindDef, rangeOf } from './units.js';
import { reachableTiles, pathTo } from './pathfinding.js';
import { forecastAttack, resolveAttack, resolveAbility } from './combat.js';
import { chooseSpiritAction, fireWave, armTelegraph } from './enemy-ai.js';
import { drawSea, drawBoard } from './render-board.js';
import { drawUnits, drawEffects } from './render-units.js';
import { drawTopBar, drawTurnOrder, drawSidePanel, drawLog, drawBanner, drawHelp, drawEndScreen } from './hud.js';
import { attachInput, fitCanvasToWindow } from './input.js';
import { seedFromQuery } from './random.js';
import { stageShot } from './shots.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
fitCanvasToWindow(canvas);

const params = new URLSearchParams(location.search);
const seed = seedFromQuery(location.search);
let campaign = { mapIndex: 0, carryHp: null };
let state = createBattle(0, seed, null);
let shotMode = false;

const ui = {
  hover: null, hoverTile: null, hoverUnit: null, cursor: { x: 2, y: 2 },
  forecast: null, forecastTarget: null, abilityMode: false, busy: false,
  help: false, muted: false, buttons: [], reach: null, path: null,
  pushPreview: null, active: null,
};

const staged = params.get('shot') ? stageShot(params.get('shot'), seed) : null;
if (staged) {
  state = staged.state;
  campaign = { mapIndex: staged.campaign.mapIndex, carryHp: null };
  Object.assign(ui, staged.ui);
  shotMode = true;
}

function now() { return performance.now(); }

function applyEvents(events) {
  for (const e of events) {
    if (e.type === 'float') state.floats.push({ ...e, at: now() });
    if (e.type === 'beam') { state.beams.push({ ...e, at: now() }); sfx.flare(); }
    if (e.type === 'ring') sfx.bell();
    if (e.type === 'splash') sfx.splash();
    if (e.type === 'tide') { sfx.thunder(); showBanner('🌊 THE TIDE RISES'); }
    if (e.type === 'round') showBanner('Round ' + e.round + ' — tide in ' + state.tideIn);
  }
}
function showBanner(text) {
  state.banner = text;
  state.bannerUntil = now() + 1500;
}

function refreshUi() {
  ui.active = activeUnit(state);
  const a = ui.active;
  ui.reach = null; ui.path = null; ui.pushPreview = null;
  if (a && a.side === 'keeper' && a.ap > 0 && a.rooted <= 0 && state.phase === 'play' && !ui.busy) {
    ui.reach = reachableTiles(state, a, kindDef(a).move);
  }
  const focusTile = ui.hover || ui.cursor;
  ui.hoverTile = focusTile;
  ui.hoverUnit = focusTile
    ? state.units.find((u) => u.alive && u.x === focusTile.x && u.y === focusTile.y) || null
    : null;
  if (ui.reach && focusTile && !ui.hoverUnit) {
    ui.path = pathTo(ui.reach, a, focusTile.x, focusTile.y);
    if (!ui.path.length) ui.path = null;
  }
  ui.forecast = null; ui.forecastTarget = null;
  if (a && a.side === 'keeper' && ui.hoverUnit && ui.hoverUnit.side === 'spirit' && state.phase === 'play') {
    const target = ui.hoverUnit;
    ui.forecastTarget = target;
    if (ui.abilityMode) {
      const label = kindDef(a).ability.name;
      const opts = a.kind === 'signal' ? { push: true, dmgBonus: -1 } : {};
      const f = forecastAttack(state, a, target, opts);
      if (a.kind === 'wick' || a.kind === 'net') {
        f.inRange = manhattan(a, target) <= kindDef(a).ability.range;
        f.minR = 1; f.maxR = kindDef(a).ability.range; f.dist = manhattan(a, target);
      }
      ui.forecast = { f, label };
      if (f.push) ui.pushPreview = { from: { x: target.x, y: target.y }, to: { x: f.push.x, y: f.push.y } };
    } else {
      ui.forecast = { f: forecastAttack(state, a, target), label: kindDef(a).attackName };
    }
  }
}

function afterPlayerAction() {
  ui.abilityMode = false;
  checkEnd(state);
  if (state.phase === 'won') { sfx.win(); showBanner('🏮 ISLE SAVED!'); }
  if (state.phase === 'lost') { sfx.lose(); showBanner('🌊 THE LIGHT GOES OUT'); }
  refreshUi();
  const a = ui.active;
  if (state.phase === 'play' && a && a.side === 'keeper' && a.ap <= 0) {
    setTimeout(() => finishActivation(), 420);
  }
}

function finishActivation() {
  const events = [];
  endActivation(state, events);
  applyEvents(events);
  ui.abilityMode = false;
  refreshUi();
  maybeRunAi();
}

function maybeRunAi() {
  const a = activeUnit(state);
  if (state.phase !== 'play' || !a || a.side !== 'spirit' || shotMode) { refreshUi(); return; }
  ui.busy = true;
  showBanner('⚡ STORM TURN — ' + nameOf(a));
  refreshUi();
  setTimeout(() => aiStep(a), 700);
}

function aiStep(spirit) {
  if (state.phase !== 'play' || !spirit.alive) { ui.busy = false; finishActivation(); return; }
  const action = chooseSpiritAction(state, spirit);
  const events = [];
  if (action.type === 'attack') {
    spirit.ap--;
    const result = resolveAttack(state, spirit, action.target, events);
    if (result.hit) sfx.hit(); else sfx.miss();
  } else if (action.type === 'move') {
    spirit.ap--;
    spirit.x = action.to.x; spirit.y = action.to.y;
    sfx.move();
    logLine(state, nameOf(spirit) + ' drifts to a new position.');
  } else if (action.type === 'telegraph') {
    spirit.ap--;
    armTelegraph(state, spirit, action.tiles, events);
    sfx.thunder();
  } else if (action.type === 'wave') {
    spirit.ap--;
    fireWave(state, spirit, events);
    sfx.splash();
  } else {
    if (action.note) logLine(state, action.note);
    spirit.ap = 0;
  }
  applyEvents(events);
  checkEnd(state);
  refreshUi();
  if (state.phase !== 'play') { ui.busy = false; afterPlayerAction(); return; }
  if (spirit.ap > 0 && spirit.alive) setTimeout(() => aiStep(spirit), 720);
  else setTimeout(() => { ui.busy = false; finishActivation(); }, 560);
}

function playerMove(tile) {
  const a = ui.active;
  if (!ui.reach || !tile) return false;
  const k = tile.x + ',' + tile.y;
  if (!ui.reach.dist.has(k)) return false;
  a.x = tile.x; a.y = tile.y; a.ap--;
  sfx.move();
  logLine(state, nameOf(a) + ' moves (' + a.ap + ' AP left).');
  afterPlayerAction();
  return true;
}

function playerAttack(target) {
  const a = ui.active;
  const f = forecastAttack(state, a, target);
  if (!f.inRange) {
    logLine(state, nameOf(target) + ' is out of range — move closer (blue tiles).');
    refreshUi();
    return;
  }
  a.ap--;
  const events = [];
  const result = resolveAttack(state, a, target, events, { weaken: a.kind === 'bell' });
  if (result.hit) sfx.hit(); else sfx.miss();
  applyEvents(events);
  afterPlayerAction();
}

function playerAbility(target) {
  const a = ui.active;
  const def = kindDef(a);
  if (a.cooldown > 0 || a.ap <= 0) return;
  if (a.kind === 'bell') {
    a.ap--;
    const events = [];
    resolveAbility(state, a, null, events);
    applyEvents(events);
    afterPlayerAction();
    return;
  }
  if (!target || target.side !== 'spirit') { ui.abilityMode = true; refreshUi(); return; }
  if (manhattan(a, target) > def.ability.range) {
    logLine(state, def.ability.name + ' range is ' + def.ability.range + ' — too far.');
    refreshUi();
    return;
  }
  a.ap--;
  const events = [];
  resolveAbility(state, a, target, events);
  applyEvents(events);
  afterPlayerAction();
}

function nextIsle() {
  const won = state.phase === 'won';
  if (won && campaign.mapIndex < 2) {
    const carry = {};
    for (const u of state.units) {
      if (u.side === 'keeper') carry[u.kind] = u.alive ? Math.min(u.maxHp, u.hp + Math.ceil(u.maxHp / 2)) : Math.ceil(u.maxHp / 2);
    }
    campaign = { mapIndex: campaign.mapIndex + 1, carryHp: carry };
  } else if (won) {
    campaign = { mapIndex: 0, carryHp: null };
  }
  state = createBattle(campaign.mapIndex, seed, campaign.carryHp);
  ui.abilityMode = false; ui.busy = false; ui.hover = null;
  showBanner(state.map.name);
  refreshUi();
  maybeRunAi();
}

function handleTile(tile) {
  if (ui.help) { ui.help = false; return; }
  if (state.phase !== 'play' || ui.busy || shotMode) return;
  const a = ui.active;
  if (!a || a.side !== 'keeper' || !tile) return;
  ui.cursor = tile;
  const target = state.units.find((u) => u.alive && u.x === tile.x && u.y === tile.y);
  if (ui.abilityMode) {
    if (target && target.side === 'spirit') playerAbility(target);
    else { ui.abilityMode = false; refreshUi(); }
    return;
  }
  if (target && target.side === 'spirit') { if (a.ap > 0) playerAttack(target); return; }
  if (target && target.side === 'keeper' && target !== a) {
    logLine(state, nameOf(target) + ' waits for their turn in the order strip.');
    refreshUi();
    return;
  }
  if (a.ap > 0 && a.rooted <= 0) playerMove(tile);
  else if (a.rooted > 0) { logLine(state, nameOf(a) + ' is rooted and cannot move.'); refreshUi(); }
}

attachInput(canvas, {
  onHover(tile) {
    if (shotMode) return;
    ui.hover = tile;
    if (tile) ui.cursor = tile;
    refreshUi();
  },
  onClick(tile, px, py) {
    const button = ui.buttons.find((b) => b.enabled && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
    if (button) {
      if (button.id === 'ability') { sfx.select(); playerAbility(null); }
      else if (button.id === 'end') { if (!ui.busy && ui.active && ui.active.side === 'keeper') finishActivation(); }
      else if (button.id === 'help') ui.help = !ui.help;
      else if (button.id === 'mute') toggleMute();
      else if (button.id === 'next') nextIsle();
      refreshUi();
      return;
    }
    handleTile(tile);
  },
  onCursorMove(dx, dy) {
    ui.cursor = {
      x: clamp(ui.cursor.x + dx, 0, BOARD.cols - 1),
      y: clamp(ui.cursor.y + dy, 0, BOARD.rows - 1),
    };
    ui.hover = ui.cursor;
    refreshUi();
  },
  onConfirm() { handleTile(ui.cursor); },
  onEndTurn() {
    if (!ui.busy && state.phase === 'play' && ui.active && ui.active.side === 'keeper') finishActivation();
  },
  onAbility() {
    if (!ui.busy && ui.active && ui.active.side === 'keeper') { sfx.select(); playerAbility(null); }
  },
  onCancel() { ui.abilityMode = false; ui.help = false; refreshUi(); },
  onHelp() { ui.help = !ui.help; },
  onMute() { toggleMute(); },
  onCycleTarget(dir) {
    const spirits = state.units.filter((u) => u.alive && u.side === 'spirit');
    if (!spirits.length) return;
    const idx = spirits.findIndex((u) => ui.hoverUnit && u.id === ui.hoverUnit.id);
    const next = spirits[(idx + dir + spirits.length) % spirits.length];
    ui.cursor = { x: next.x, y: next.y };
    ui.hover = ui.cursor;
    refreshUi();
  },
});

function toggleMute() {
  ui.muted = !ui.muted;
  setMuted(ui.muted);
}

function render(time) {
  drawSea(ctx, shotMode ? 1200 : time);
  drawBoard(ctx, state, ui, shotMode ? 1200 : time);
  drawUnits(ctx, state, ui, shotMode ? 1200 : time);
  drawEffects(ctx, state, time);
  drawTopBar(ctx, state, campaign);
  drawTurnOrder(ctx, state, ui);
  drawSidePanel(ctx, state, ui);
  drawLog(ctx, state);
  drawBanner(ctx, state, shotMode ? 0 : time);
  if (state.phase !== 'play') drawEndScreen(ctx, state, campaign, ui);
  if (ui.help) drawHelp(ctx);
}

let last = performance.now();
function loop(time) {
  const dt = Math.min(50, time - last);
  last = time;
  for (const u of state.units) {
    const speed = dt / 240;
    u.px += clamp(u.x - u.px, -speed, speed);
    u.py += clamp(u.y - u.py, -speed, speed);
    if (u.flash > 0) u.flash = Math.max(0, u.flash - dt / 300);
  }
  state.floats = state.floats.filter((f) => time - f.at < 1200);
  state.beams = state.beams.filter((b) => time - b.at < 450);
  render(time);
  requestAnimationFrame(loop);
}

refreshUi();
if (!shotMode) {
  showBanner(state.map.name + ' — your move, ' + nameOf(ui.active));
  maybeRunAi();
}
document.body.dataset.ready = '1';
window.__lanternTide = { get state() { return state; }, ui, campaign: () => campaign };
requestAnimationFrame(loop);
export { isMuted };
