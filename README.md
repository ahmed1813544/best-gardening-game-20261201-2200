# Sunnypatch Garden

[![Make.fun bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/ahmed1813544/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/ahmed1813544/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A complete, original gardening game for the [Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200) bounty. Grow a garden across three seasons — Spring, Summer, Autumn — and reach **500 coins by Day 30** to win the Harvest Festival.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). Keyboard + mouse, no network, no build step.

- **🪏 Plant** — pick a seed (keys 1–5) and click a free bed. Five crops on different schedules: Carrot (2 days), Lettuce (2), Tomato (3), Sunflower (4), Pumpkin (5).
- **🚿 Water** — press W, click a bed. Watered crops grow overnight; dry beds stay put. Rain waters everything for free.
- **✋ Harvest** — press H, click ripe crops for coins. Weeds block growth and aphids nibble crops back a stage — click them to clear.
- **🌱 Seed shop** — click `+` on a seed row to buy more seeds with coins.
- **⭐ Season star** — each season's star crop pays double (Lettuce in Spring, Tomato in Summer, Pumpkin in Autumn).
- **⏭ End Day** — press N (or the button) to sleep and wake to a new morning with fresh weather, weeds and pests.
- **P** pause · **M** sound on/off. All sounds and the gentle garden tune are synthesised with WebAudio — no audio files.

## The season calendar

The strip under the top bar shows all 30 days, coloured by season, with today ringed in gold — so you can plan what to plant now and what the season rewards.

## Files

- `game/index.html` — the page; `game/src/` is the game, one job per file:
  - `config.js` — crops, seasons, tuning, palette
  - `world.js` — the rules: planting, watering, growth, weeds, pests, days, seasons
  - `render.js` — the canvas painter: HUD, calendar, beds, sidebar, screens
  - `plants.js` — the plant art: every crop at every growth stage, weeds, pests, the can
  - `input.js` — keyboard + pointer
  - `audio.js` — synthesised sound effects and music
  - `shots.js` — the staged screenshot scenes
  - `main.js` — boot and the game loop
- `screenshots/` — real renders of the game in a browser
- `main.ts` — the hand-in program (copies `game/` + `screenshots/` to `/output`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
