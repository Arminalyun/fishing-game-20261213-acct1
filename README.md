# DEEP CURRENT — Night Deep-Sea Fishing

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Arminalyun/fishing-game-20261213-acct1/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Arminalyun/fishing-game-20261213-acct1/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A complete, original fishing game that plays offline in a desktop browser.
You fish at night from a small lantern boat, seen in cross-section: moonlit
surface above, and three depth zones below — Moonlit Shallows, Twilight
Drift, and the Midnight Abyss where bioluminescent legends swim.

## How to play

- **↑ / ↓ (or W/S)** — lower and raise your glowing lure through the zones.
  Deeper water holds richer, harder-fighting fish.
- **← / → (or A/D)** — trim against the current, which strengthens with
  depth and bad weather.
- Watch the **sonar**: pings sweep out from the boat and briefly reveal fish
  as silhouettes (upgraded sonar tags species and rarity).
- When a fish bites (**!**), press **Space / click** fast — a quick hook is
  a *Perfect Hook* worth +25%.
- **Hold Space / mouse** to reel. Keep the tension needle in the green zone
  to drain the fish's stamina; release when it surges or the line snaps.

## Features

- 15 original species across 3 depth zones, each procedurally drawn with its
  own body plan, pattern and glow organs — up to the legendary Aurora
  Leviathan.
- Weight, length and coin value per catch; combo streaks multiply earnings.
- Weather (calm / wind / storm), depth currents, quests, a collection log
  with best weights, and a shop with four upgrade lines (rod, line, sonar,
  lure), each with real mechanical effects.
- Synthesized WebAudio: night surf, sonar pings, reel clicks, splashes and
  catch chimes. No audio files, no network, no build step.
- Progress (coins, upgrades, log) saves to `localStorage`. Seeded runs via
  `?seed=N`.

## Run it

Serve `game/` with any static file server and open `index.html`, e.g.
`npx serve game`. The entry hand-in program is `main.ts` (Node 22):
`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`.

Built for the make.fun bounty
[best-fishing-game-20261213-1200](https://make.fun/bounty/best-fishing-game-20261213-1200).
MIT licensed — see `LICENSE`.
