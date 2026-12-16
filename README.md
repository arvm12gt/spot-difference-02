# TWIN ATLAS — Mirror-Mark Hunt · 12 Scenes, 119 Differences

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/arvm12gt/spot-difference-02/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/arvm12gt/spot-difference-02/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

A spot-the-difference hunt across twelve illustrated atlas plates — Harbor
Dawn, Lantern Market, Observatory Hill, the Glasshouse, Night Train, Bakery
Row, Coral Reef, Desert Caravan, Snow Village, Grand Library, Carnival Pier
and Orbital Dock. Each plate hangs as two near-identical pictures; the twin
has been tampered with in **8–12 places per scene, 119 differences in all**:
things vanish, change colour, turn around, grow, shrink, go dark, or swap
their mark.

Click a difference on **either** picture and both twins are mirror-marked at
once, numbered, with a burst of sparks. A live counter in the divider shows
how many remain.

## How it plays

- **Combo scoring** — chained finds pay 100, 125, 150…; a wrong mark costs
  40 points and 8 seconds and breaks the chain.
- **3 hints a scene** — a dashed ring pulses around a hiding place (−150).
- **Magnifier lens** — ×1.9 glass over either plate, with your gaze mirrored
  as a ring on the other plate (L).
- **Countdown per plate** in Timed mode; Relaxed drops the clock, Expert
  shortens it. Time left converts to bonus points.
- **Stars** — ★★★ for a clean plate (no mistakes, no hints), 36 in all.
- **Atlas map** — replay any of the twelve plates, progress saved locally.
- **Keyboard** — arrows move a mirrored crosshair, Enter marks, H hint,
  L lens, P pause, M mute, A atlas.
- Synthesized music-box loop and chimes (WebAudio, no audio files).

## Run it

Serve `game/` with any static server and open `index.html` — it plays
offline in a desktop browser with no network requests:

```sh
python3 -m http.server -d game 8080   # then open http://localhost:8080
```

Hand-in program (Node 22): copies `game/` and `screenshots/` to `/output`
and writes the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page shell
- `game/src/themes.js` — the twelve plates: palettes, vocabularies, clocks
- `game/src/layout.js` — seeded scene construction + difference planting
- `game/src/paint.js` — every brush stroke: backdrops, structures, props, cats
- `game/src/audio.js` — synthesized sound bank
- `game/src/main.js` — hunt state, HUD, markers, lens, overlays, input
- `vendor/makefun-game.ts` — make.fun kit library, unchanged
- `screenshots/` — four real renders of the game

MIT licensed. Original art, names and sounds; the atlas cats are ours.
