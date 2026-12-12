# The Drowned Lantern — a roguelike deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/tpl11295/makefun-deckbuilder-01/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/tpl11295/makefun-deckbuilder-01/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

You are the last Keeper of a lighthouse that drowned a hundred years ago. Its lamp still
burns under the water, and something down there wants it out. Climb the flooded stairwell,
fight what lives in the dark, and light the great lamp again.

## How to play

- **Fight with cards.** Click a card, then click an enemy. Each card costs Flame — you
  get 3 every turn. Keys 1–9 play cards, Space ends your turn, Esc deselects, D opens
  your deck.
- **Kindle the Light.** Some cards raise your Light. Flare, Lantern Glow and Ember Slash
  grow stronger the more Light you hold — build a Light engine or go raw damage.
- **Read the intents.** Every enemy shows what it will do next: attack, block, curse,
  heal. Plan around it.
- **Climb the map.** Pick one room per floor: battles, elites, rest sites, shops and
  strange events — then face the Drowned Captain. Beat him and the run ends in victory.

## What's in the game

- 18 distinct cards (attacks, skills, one power), 6 enemy types + a boss, each with a
  readable intent pattern (attack, multi-hit, block, buff, Weak/Vulnerable, heal)
- A branching node map of 5 floors that ends the run (victory or defeat screens with
  run statistics)
- Deck / draw / discard / exhaust piles, card rewards after combat (pick 1 of 3 or skip),
  gold, a shop (buy cards, remove a card, heal), rest sites (heal or upgrade a card),
  events with real choices, and the Old Wick relic (+1 Light each combat)
- Original art (hand-drawn SVG enemies and card glyphs), synthesised WebAudio sounds,
  seeded runs so every seed replays the same map and draws

## Run it

```
node serve.ts        # serves game/ on http://localhost:8080
```

Open http://localhost:8080 in desktop Chrome. No network requests — everything is
local files. Deterministic screenshot scenes: `?shot=play|map|reward|end&seed=1`.

## Layout

- `game/index.html` — the page
- `game/css/style.css` — all styling
- `game/src/rng.js` — seeded RNG
- `game/src/cards.js` — the 18 card definitions
- `game/src/enemies.js` — enemy types, encounters, intent AI
- `game/src/map.js` — node map, events, shop stock
- `game/src/state.js` — run + combat rules (pure logic, no DOM)
- `game/src/render.js` — all DOM rendering
- `game/src/audio.js` — synthesised sound effects
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — bootstrap, input, headless self-test (`?selftest=1`)

## License

MIT — see LICENSE.
