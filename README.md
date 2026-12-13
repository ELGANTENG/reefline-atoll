# Reefline Atoll

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/ELGANTENG/reefline-atoll/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/ELGANTENG/reefline-atoll/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A bright midday fishing game on a tropical coral atoll. One little outrigger
boat, a glassy lagoon full of visible fish shadows, fourteen reef species,
and one fishing day that runs from morning to sunset.

## How to play

- **Mouse** aims the cast along the lagoon; **hold and release** charges
  power and casts. Land the bobber beside a fish shadow for a fast bite.
- **Click / Space** the instant the bobber dips to hook the fish.
- **Hold** to reel, **release** to ease off: keep the tension needle out of
  the red or the line snaps; leave too much slack and the fish escapes.
- Every catch is counted and priced. **Tab** opens the catch journal and day
  ledger; **B** opens the dockside shop (rod, line and bait upgrades that
  really change cast, tension tolerance and rare-fish odds).
- Quests pay bonuses, the sea state shifts between calm, breeze and chop,
  and at sunset the day summary shows exactly what the day was worth.
- **H** help, **P** pause, **M** mute, **R** restart. `?seed=7` stocks a
  reproducible lagoon.

Species run from clownfish and blue tang through parrotfish, mahi-mahi and
yellowfin tuna to the sailfish, reef shark and the legendary golden
Sunscale — each drawn in code with its own shape, colours and markings.

## Run it

Static files, no build step, no network requests, no external assets:

```sh
node serve.ts        # then open http://localhost:8080
```

Hand-in (copies `game/` and `screenshots/` to `/output` and writes the
dossier): `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

## Source layout

- `game/src/config.js` — lagoon geometry, day palettes, upgrades
- `game/src/species.js` — the 14-species table and code-drawn fish
- `game/src/world.js` — casting, bite, tension fight, journal, shop, quests
- `game/src/render.js` — sky, island, reef, boat, line and bobber painting
- `game/src/panels.js` — HUD, tension meter, catch card, journal, shop
- `game/src/input.js` — mouse and keyboard controls
- `game/src/audio.js` — WebAudio cast, splash, reel and catch sounds
- `game/src/shots.js` — deterministic `?shot=` screenshot scenes
- `game/src/random.js` — seeded RNG; `game/src/main.js` — boot and loop

MIT licensed. Built for the make.fun best-fishing-game bounty.
