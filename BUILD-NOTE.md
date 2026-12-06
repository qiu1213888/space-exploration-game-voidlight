# BUILD NOTE — VOIDLIGHT: Survey of the Aurelia Reach

Entry for make.fun bounty `best-space-exploration-game-20261204-1200`
($175, 50 paid places, entries close 2026-12-07 20:00 CST).
Built 2026-12-06. Status: **built and locally verified; NOT submitted**
(submission step is suspended pending the user's decision — no CLI submit,
no wallet signature, no transcript upload was performed).

## The game

Original 2D space exploration game, plain static files, offline in desktop
Chrome, zero network requests, canvas 2D + system fonts, no libraries.

You are the survey pilot of the scout ship *Voidlight*, charting the
Aurelia Reach. Chart all 6 worlds, then dock at Beacon Station to complete
the survey.

- **Star map flight**: inertial thrust physics with drift and engine-flame
  particles; steer with keyboard or click a navigation target for
  autopilot. Fuel burns on thrust — every route is a decision.
- **Worlds worth reaching**: 6 planets, each with its own palette, story
  and reward — Kethra (desert, fossil reefs), Thessa (ice, dark ocean),
  Pyrrhos (lava, clockwork eruptions), Mirell (unbroken ocean), Veyl
  (silent ruins), Jorunn (gas giant, skim its edge for free fuel) — plus
  Beacon Station, the Wreck of the Meridian and the Whisper Anomaly.
- **Scan and land**: fly close and press E to scan (progress ring, log
  entry, survey % and credits); land the rover on 4 worlds to collect
  surface samples (Q returns to orbit).
- **Resources**: Fuel, Hull, Survey %, Credits, Samples, Rover Battery.
  Refuel at Beacon Station (20 credits), skim Jorunn for free at the cost
  of hull, or run dry between stars. Asteroid belt collisions damage
  the hull.
- **Discovery log**: side panel with recent finds; L opens the full log
  (Sol time, discovery text, credit reward). Mission clock counts Sols.
- **Win / lose**: win by charting all 6 worlds and docking at Beacon
  Station; lose if the hull reaches zero or fuel runs out with nowhere
  to go.

### Controls

| Input | Action |
|---|---|
| `W A S D` / arrow keys | Thrust (ship) / drive (rover) |
| `S` / `Space` | Brake |
| Mouse click | Set navigation target / select a world |
| `E` | Scan / land / dock / collect |
| `Q` | Return to orbit (from a surface) |
| `L` | Discovery log |
| `M` | Mute |
| `Enter` | Start, `R` restart after win / loss |

## Layout

- `main.ts` — entry program (Node 22, stdlib only): copies `game/` and
  `screenshots/` to `/output`, writes `/output/dossier.json` via
  `buildDossier` from `vendor/makefun-game.ts`.
- `vendor/makefun-game.ts` — kit copy, unchanged
  (sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`,
  matches `kit.json`).
- `game/` — the playable game: `index.html` (643 B) + `src/*.js`
  (1,986 lines, 63,352 bytes total):

  | File | Lines | Job |
  |---|---|---|
  | `index.html` | 32 | Page shell, loads `src/main.js` |
  | `src/config.js` | 239 | Tuning + planet/site data |
  | `src/random.js` | 19 | Seeded RNG (mulberry32) |
  | `src/world.js` | 169 | Seeded world + surface terrain gen |
  | `src/input.js` | 93 | Keyboard + mouse input |
  | `src/render.js` | 692 | All canvas drawing (map, surface, HUD, log, title) |
  | `src/main.js` | 586 | Loop, states, physics, scanning, log |
  | `src/shots.js` | 156 | Deterministic `?shot=` scenes for screenshots |
- `screenshots/` — 4 real renders of the game's own code (see below).
- `serve.ts` — tiny local static server (`node serve.ts` → :8080).
- `tools/shots.py` — headless-Chromium screenshot driver;
  `tools/playtest.py` — interactive smoke test (real key presses).

## Screenshots (all 1280×720 JPEG, each ≤ 256 KiB)

| File | Size | sha256 | Scene |
|---|---|---|---|
| `1-map.jpg` (cover) | 88,906 B | `910c070b37eec50a3198bfdce5dd0267345519a2a02095944729bf733f880e42` | Star map flight: ship beside Pyrrhos, scan ring 45%, HUD, discovery log |
| `2-surface.jpg` | 63,118 B | `8e28f3a0cdb38478c439b7460f07ad7d948de5251011711a1e7a9c22a3e4e9ec` | Rover survey on Thessa: lander, sample nodes, craters, rover HUD |
| `3-log.jpg` | 81,984 B | `875ffab1bbb7e58c749b4857d56d27b6c01bcee43326cadeb8a40fb72a6201e6` | Full discovery log open over the star map (6 entries) |
| `4-start.jpg` | 66,150 B | `76ca5243830a04c6d99f717a2dc9dfa213dd37c2e81e1db4289299e67fb8e9a2` | Title screen over the dimmed star map |

Taken with headless Chromium 159 (Playwright) from `game/` served on
localhost; `?shot=<scene>&seed=1` stages each deterministic scene. No
page errors during capture. Screenshots are unedited renders of the
game's own code.

## Determinism — two runs of main.ts

```sh
rm -rf /tmp/out1 /tmp/out2
MAKEFUN_OUTPUT_DIR=/tmp/out1 node main.ts   # exit 0
MAKEFUN_OUTPUT_DIR=/tmp/out2 node main.ts   # exit 0
diff -r /tmp/out1 /tmp/out2                 # identical
```

Two runs are **byte-identical**: every file's sha256 matches across runs,
including `dossier.json`
(`81639e622ba423633567feb97904120de154ba1133a3e769eaba89afe1333fad`).

## Local gate checks (RULES.txt scorer rows) — all pass

- **game_files**: game/ is 10 entries (cap 993), 63,352 bytes (cap 48 MiB),
  no symlinks; `index.html` 643 B (cap 1 MiB); `/output` is 17 entries,
  830,339 bytes (caps 1,000 / 64 MiB).
- **references**: no network references in `game/` (grep for `http:`,
  `https:`, `//host`, external `src`/`href` — zero hits). All imports are
  relative `./src/*.js` inside `game/`; `index.html` loads only
  `./src/main.js`.
- **screenshots**: 4 files (need 3–4), all JPEG 1280×720 (long side 1280,
  short side 720 ≥ 480), largest 88,906 B (cap 262,144 B).
- **dossier_matches**: `dossier.json` is 466,829 bytes (cap 1.5 MiB),
  written by `buildDossier`; byte-identical across two runs.
- **js_parses**: all 7 `.js` files parse as ES modules
  (`node --input-type=module --check`).

Kit CLI `check` (read-only, `--worktree`, no transcripts supplied):
`competition_open` pass, `snapshot` pass (19 files, 441,018 bytes),
`license_osi` pass (MIT), `entrypoint` pass (main.ts → node22).
`transcripts_present` fails as expected — no transcript bundle was made,
because submission is suspended. The repo/owner/commit checks are
submission-time checks and were not run (no public repo created yet).

## Play-test (real input, not staged)

`tools/playtest.py`: opened the game with no `?shot=`, pressed Enter,
thrust with W+A for 1.5 s, braked, toggled the log with L — no page
errors. Observed live: fuel burned 78 → 73, an asteroid strike logged
("Hull took 9 damage in the belt"), "Press E to scan Pyrrhos" prompt
appeared on approach, log panel updated.

## Bugs found in screenshots and fixed

1. Surface scene rendered empty (sky only): `drawSurface` used
   `p.groundColor`, a field no planet defined → `addColorStop(undefined)`
   threw and aborted the frame. Fixed by adding `groundColor` per planet
   in `config.js` and using `terrain.groundColor || colorDark`.
2. HUD title/objective clipped off the left edge in map and surface
   modes: `textAlign` leaked as `'center'` from planet labels into
   `drawHUD`. Fixed by resetting `textAlign = 'left'` at the start of
   `drawHUD` (and defensively in `drawLogPanel`).
3. Log reward lines printed on top of wrapped description text (side
   panel and full log): `wrapText` returns the last line's baseline, and
   callers advanced by only 6–10 px. Fixed by advancing a full line
   height; the full log now puts the reward right after the title on the
   same line so all 6 entries fit.
4. Title text unreadable over the bright star/planet labels: added a
   `rgba(2,4,10,0.66)` dim overlay at the start of `drawTitle`.
5. Surface header hidden behind the HUD top bar: moved the surface
   title/subtitle below the bar (y 120/146). Staged rover moved to
   (700, 600) so it clears the rover-battery bar.

## Not done (suspended by instruction)

- No public GitHub repo created, no commit pushed.
- No transcript bundle, no `makefun submit`, no wallet signature.
- No reward claim.

Next step when the user says go: create the public repo
`space-exploration-game-voidlight` under qiu1213888, push this directory,
bundle transcripts, run `check`, then `submit`.
