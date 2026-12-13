# Lantern Tide

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![make.fun rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/xantuyz/best-turn-based-tactics-game-01/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![make.fun reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/xantuyz/best-turn-based-tactics-game-01/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A turn-based tactics game about four lighthouse keepers defending three
storm-beaten isles from the Storm Spirits — while the tide rises and floods
the low ground beneath the battle.

## How to play

Open `game/index.html` through any static server (or run `node serve.ts`
and visit http://localhost:8080). Keyboard and mouse both play fully.

- **Turn order is individual** — fastest unit first, shown in the strip.
- Each activation has **2 AP**: move (blue tiles) and/or act, in any order.
- Hover any spirit for a **forecast**: hit chance, damage range, cover,
  lantern-light and mark modifiers, push outcome, and counterattack.
- Spirits inside amber **lantern light** take +2 damage; reef and kelp
  cover make shots miss, and the battle log explains every miss.
- **Combos**: Wickkeeper flare-marks (+2 damage from everyone) →
  Signalier push-shots spirits into the shallows (+3 crash) →
  Netweaver roots a spirit where the tide is about to flood →
  Bellwarden shields the front line.
- The **Breaker** telegraphs a red wave line a turn ahead. Move out.
- Every few rounds the **tide rises**: shallows flood first, then sand.
  Blue-hatched tiles flood next round.
- Win all **3 isles** (First Light, Reef of Bells, Storm Crown); keepers
  heal half their wounds between isles and earn a lantern rating.

Keys: WASD/arrows + Enter, `1` ability, `Space` end turn, `Esc` cancel,
`H` help, `M` mute. Sound is synthesized Web Audio; there are no assets,
no network requests, and no libraries — canvas 2D and hand-written modules.

## Layout

- `main.ts` — hand-in program: copies `game/` + `screenshots/`, writes `dossier.json`.
- `game/src/` — one module per job: config, terrain, units, maps, state,
  pathfinding, combat forecasts, enemy AI, board/unit rendering, HUD,
  input, audio, screenshot staging.
- `screenshots/` — four real renders of the game (`?shot=cover|ability|enemy|victory`).
- `serve.ts` — local play-test server.

MIT licensed. Original names, art, sounds and maps.
