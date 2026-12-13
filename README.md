# makefun-best-fishing-game-20261213-1200

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/vienridehcm-art/makefun-best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/vienridehcm-art/makefun-best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Lantern Tide — 120 Species, 8 Waters, 12 Baits, 60 Medals** — a complete original fishing game: **120 species** (24 common, 30 uncommon, 32 rare, 22 epic, 12 legendary — each with its own weight range, price, home waters, favourite hours, favourite bait and fight behaviour), **8 fishing spots** (Lantern Lake, Willow River, Coral Bay, Mist Marsh, Thunder Falls, Pine Reservoir, Golden Estuary, Starlight Deep), **12 baits** (Garden Worm, Sweet Corn, Bread Flake, Boilie, Shrimp, Silver Spinner, Stinkbait, Live Minnow, Crab Chunk, Trolling Lure, Glow Squid, Crystal Fly), **10 rods**, **8 line/hook rigs**, **60 medals**, a **6-phase day cycle** (dawn to night) and **4 weathers** (clear, rain, wind, fog) that all feed the bite model. All art is drawn in code on canvas and all sound is WebAudio oscillators — no files, no network, no libraries. Progress saves to localStorage.

Competition page: https://make.fun/bounty/best-fishing-game-20261213-1200

## Run it

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome, press Start fishing
```

## How to play

- **Goal:** fill the catch log with all 120 species and land a Legendary — the goal, today's catch count and its worth are always on screen
- **Cast:** hold mouse / SPACE to charge power (dotted trajectory preview), A/D sets the angle, release to cast — far casts reach rarer fish
- **Bite:** small bobber dips are nibbles — wait. The big dip + **!** + splash is the bite; strike within a heartbeat for a Perfect Hook (up to +25% value, up to +18% weight, capped at the catalogue max)
- **Fight:** hold to reel, release when the fish surges, and keep the tension needle in the green safe zone — too high snaps the line, too slack lets it shake free. Dashers run, jumpers leap, deep divers drag, spinners roll, lurkers wait then explode
- **Time & weather:** dawn, dusk and rain bite best; noon sun and fog slow things; night brings the legends. Wait 1h [T] to skip ahead
- **Shop & log:** sell your basket at the fish market, buy better rods/rigs/baits, chase 60 medals and angler levels
- **Keys:** 1 spots · 2 shop · 3 log · B bait · T wait · H help · M sound · Esc close

## Source layout

- `game/src/species-catalog.js` — all 120 species as data: rarity, weight, price, spots, hours, behaviour, colours, pattern, shape
- `game/src/fishing-spots.js` — the 8 waters with palettes, scenery kinds and bite character
- `game/src/tackle-shop.js` — 12 baits, 10 rods, 8 rigs and their real stats
- `game/src/fish-behaviour.js` — who bites (weighted by spot/hour/weather/bait/cast depth) and the tension fight model
- `game/src/cast-and-reel.js` — cast physics, hook-timing judgement, catch banking (basket, log, XP, medals)
- `game/src/day-cycle-weather.js` — 6 times of day, 4 weathers, bite multipliers
- `game/src/catch-log-medals.js` — the 60 medals checked against the save
- `game/src/render-water-sky.js` — sky, hills, water, weather, pier/boat, angler, rod, line, bobber
- `game/src/render-fish-species.js` — every species drawn from its catalog row
- `game/src/hud-panels.js` — HUD, title, spot picker, shop, catch log + medals, catch card, tension meter
- `game/src/sound-synth.js` — WebAudio cast/bite/reel/catch effects
- `game/src/save-progress.js` — localStorage persistence
- `game/src/main.js` — state machine, input, update loop, deterministic `?shot=cover|bite|fight|shop-log&seed=N` screenshot staging

---

<sub>Entered on [make.fun](https://make.fun/?ref=vckb6aay&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
