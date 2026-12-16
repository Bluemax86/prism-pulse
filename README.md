# PRISM PULSE — Neon Synthwave Geometry Runner

A fast-paced, Geometry Dash–inspired neon rhythm platformer built entirely with vanilla HTML5 Canvas, CSS, ES-module JavaScript, and a procedural Web Audio API synthesizer—zero external dependencies, zero audio files, and no build step required.

## Levels

| # | Level | Difficulty | Tempo | World & Highlights |
| --- | --- | --- | --- | --- |
| 1 | **NEON HORIZON** | Normal | 128 BPM | Classic synthwave sunset & mountains; Cube, Wave, Gravity Portals, Speed Rings & Beat Pillars. |
| 2 | **PRISM TUNNEL** | Hard | 138 BPM | Beat-reactive underground neon subway train that rides with the player; tight ring chains, Gravity Flips & Wave tunnels. |
| 3 | **HYPERCORE** | Insane | 148 BPM | High-FPS rotating 4D neon tesseract pulsing to the beat; fast chains, Beat Pillars & precision Wave corridors. |
| 4 | **ARACHNID VELOCITY** | Spider | 142 BPM | Neon spiderwebs & moving spiders; Spider Mode instant floor-to-ceiling teleport warps with warp trails, speed-change chain launch pads, and inverted Wave. |
| 5 | **MIRROR SWING** | Swing | 136 BPM | Beveled hall of mirrors reflecting the player live; Ball & Swingcopter modes with `R ↔ L` Mirror Portals that smoothly flip direction. |

## Key Features

- **5 Gameplay Modes:**
  - **Cube** — Classic jumps and mid-air jump-ring chains.
  - **Spider** — Instant floor-to-ceiling teleport warps with vertical warp trails.
  - **Wave** — 45° hold-to-climb, release-to-dive zigzag flight.
  - **Ball** — Grounded gravity-roll flips.
  - **Swing** — Anytime mid-air gravity-flip flight.
- **Portals & Hazards:** Gravity Flips, Speed Portals & Launch Pads, `R ↔ L` Mirror Portals, BPM-synced Beat Pillars, and moving platforms.
- **Checkpoints & Modes:** Every color-change gate acts as an automatic checkpoint in both **Normal** and **Practice** modes, plus manual checkpoints (`C` / `X`) in Practice Mode.
- **Escalating Tiers:** Every level increases in difficulty tier with each completion, with a one-click reset back to Tier 1 (`↺ T1` / `RESET TO TIER 1`).
- **Toggleable Ghost Guide:** Press `G` (or use the HUD, Menu, or Pause toggle) to replay your best run live alongside you.
- **15 Secret Prism Coins & 7 Avatar Skins:** Collect 3 Secret Prism Coins per level to unlock bonus skins (Skins 4, 5, and 6 unlock at 3, 6, and 9 coins).

## Controls

| Key / Input | Action |
| --- | --- |
| `Space` / `↑` / `W` / Click / Tap | Jump (Cube), Warp floor↔ceiling (Spider), Hold to climb / Release to dive (Wave), Flip gravity (Ball / Swing), Trigger Jump Rings |
| `C` / `X` | Drop / Remove manual checkpoint (Practice Mode) |
| `G` | Toggle Ghost Guide on/off |
| `M` | Toggle audio mute |
| `R` | Quick restart |
| `Esc` / `P` | Pause menu |

## Running Locally

Because the game uses ES modules (`<script type="module">`), serve it over HTTP rather than opening `index.html` via `file://`:

```bash
python3 -m http.server 8123
```

Then open `http://localhost:8123/` in your browser.

## Playing Online (Optional GitHub Pages)

To host the game directly from this repository, open **Settings → Pages**, set **Source** to **Deploy from a branch**, and select `main` / `/ (root)`.

## Project Structure

- `index.html` — Game canvas, HUD, level select menu, and pause/completion overlays
- `styles.css` — Synthwave neon UI styling and responsive level cards
- `src/main.js` — App initialization, input bindings, UI updates, and 120 Hz loop
- `src/engine.js` — Fixed-timestep physics, 5 gameplay modes, checkpoints, tiers, and ghost replay
- `src/levels.js` — All 5 handcrafted levels, portals, coins, and tier scaling
- `src/renderer.js` — Canvas 2D renderer, beat-synced backgrounds, mirror flips, and avatars
- `src/audio.js` — Procedural Web Audio synth tracks, sound effects, and beat/equalizer telemetry
- `src/constants.js` — Physics tuning, speed modes, entity types, and skin unlock thresholds
