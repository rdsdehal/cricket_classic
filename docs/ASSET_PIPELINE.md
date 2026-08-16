# Asset Pipeline

Every game-ready asset in this repository is **generated from code** by
`tools/asset-forge`. There are no binary source files to hand-edit, no third-party
sprites, fonts, or audio, and no manual export step.

```bash
pnpm assets      # regenerate everything (also runs as part of `pnpm dev` and `pnpm build`)
```

## Why generated instead of hand-drawn

- **Originality is provable.** Master plan §3 and `AGENTS.md` forbid copying assets from
  reference games. Art produced by committed code has an auditable origin.
- **Determinism.** The forge never calls `Math.random()`; it uses the same seeded PRNG
  discipline as the engine, so a rebuild is byte-identical and diffs stay meaningful.
- **Retuning is cheap.** Changing the palette, a limb length, or the camera focal length
  updates every affected frame at once instead of requiring dozens of redraws.
- **Zero dependencies.** The forge is plain Node ESM (`.mjs`) using only `node:zlib`,
  `node:fs` and `node:crypto`. It has its own PNG and WAV encoders, so `pnpm assets`
  works on a machine that has never run `pnpm install`.

The trade-off is deliberate: this is not final shipping art. It is a coherent,
consistent, replaceable art bed that unblocks gameplay (master plan §102) and can be
replaced sprite-by-sprite later without changing any loader code.

## Output layout

`assets/` is the committed source of truth. `apps/frontend/public/assets/` is a
gitignored mirror written by the same run so Vite can serve it.

```
assets/
├── manifest.json                 every file with kind, size, sha256 prefix and metadata
├── palette/
│   ├── palette.png               swatch chart for eyeballing new art
│   └── palette.json              named colours + team colourways
├── sprites/
│   ├── <bank>.png                fixed-cell sprite sheet
│   └── <bank>.json               frame names + animation clips
├── environment/
│   ├── view_bowling.png/.json    end-on backdrop + its camera model
│   ├── view_field.png            top-down ground
│   ├── pitch_strip.png           standalone top-down strip
│   ├── turf_tile.png             tileable in x and y
│   └── stand_tile.png            tileable in x
├── ui/
│   ├── panel.png                 24x24 nine-slice, 8px corners
│   ├── font.png/.json            5x7 typeface on an 8x8 grid
│   ├── timing_meter.png
│   └── timing_needle.png
└── audio/*.wav                   22050 Hz mono 16-bit
```

## Source layout

```
tools/asset-forge/src/
├── index.mjs               orchestrator: writes files, mirrors, builds the manifest
├── lib/
│   ├── pixels.mjs          software pixel surface (plot/line/disc/capsule/polygon/outline)
│   ├── png.mjs             PNG encoder (RGBA, filter 0, zlib)
│   ├── sheet.mjs           fixed-cell packing + animation clip metadata
│   └── rng.mjs             seeded PRNG (no Math.random anywhere in the forge)
├── art/
│   ├── palette.mjs         house palette, kits, team colourways
│   ├── rig.mjs             side-profile forward-kinematic rig (outfield fielders)
│   ├── characters.mjs      side-profile pose tables -> animation banks
│   ├── rig-facing.mjs      front/back-facing rig (broadcast camera)
│   ├── characters-facing.mjs  front/back pose tables -> animation banks
│   ├── props.mjs           ball, stumps, shadows, target marker
│   ├── projection.mjs      camera model shared by backdrop and renderer
│   ├── environment.mjs     backdrops and tiles
│   ├── ui.mjs              panel, icons, timing meter
│   └── font.mjs            5x7 glyph table
└── audio/sfx.mjs           synthesis + WAV encoder
```

## Sprite banks

All character banks use a **48x48 cell**; the figure is 41px from sole to crown and
its feet sit at y=45, which is why the renderer anchors characters at
`origin (0.5, 45/48)`.

The broadcast camera (§ below) needs two different silhouette problems solved, so
there are two rigs and two sets of banks:

| Bank                                 | Facing                | Clips                                                                                    |
| ------------------------------------ | --------------------- | ---------------------------------------------------------------------------------------- |
| `batter_front`                       | camera (`rig-facing`) | `idle` `defendFront` `driveFront` `cutBack` `pull` `loft` `leave` `run` `bowled`         |
| `bowler_back`                        | away (`rig-facing`)   | `runup` `delivery` `follow`                                                              |
| `umpire_back`                        | away (`rig-facing`)   | `idle` `signal`                                                                          |
| `keeper_front`                       | camera (`rig-facing`) | `crouch` `rise` `take`                                                                   |
| `batter_right` / `batter_left`       | side profile (`rig`)  | `idle` `ready` `defendFront` `driveFront` `cutBack` `pull` `loft` `leave` `run` `bowled` |
| `bowler_fast_right` / `_left`        | side profile (`rig`)  | `runup` `leap` `delivery` `follow`                                                       |
| `bowler_spin_right` / `_left`        | side profile (`rig`)  | `runup` `delivery` `follow`                                                              |
| `fielder_{navy,crimson,gold,forest}` | side profile (`rig`)  | `idle` `run` `dive` `pickup` `catchLow` `catchChest` `catchHigh` `throw`                 |
| `keeper`                             | side profile (`rig`)  | `crouch` `rise` `dive` `take` `stump`                                                    |
| `umpire`                             | side profile (`rig`)  | `idle` `out` `wide` `four` `six`                                                         |

`batter_front` / `bowler_back` / `umpire_back` / `keeper_front` are what
`BattingPracticeScene` actually renders today. The side-profile banks remain for
ambient outfield fielders and a future top-down field camera; left-handed variants of
those are mirrored exports of the right-handed ones, per master plan §68.

Non-animated sheets: `ball` (5 depth sizes, 10x10), `stumps` (4 states, 32x48),
`shadow` (4 sizes, 26x12), `marker` (2 frames, 28x14), `ui_icons` (10 icons, 16x16).

Each `<bank>.json` carries the clip table:

```json
{
  "image": "batter_front.png",
  "frameWidth": 48,
  "frameHeight": 48,
  "columns": 8,
  "frameCount": 22,
  "animations": { "driveFront": { "frames": [2, 3, 4, 5], "frameRate": 12, "repeat": 0 } }
}
```

`apps/frontend/src/game/assets.ts` reads these and registers Phaser animations keyed
`bank.clip` (for example `batter_front.driveFront`). Adding a clip in the forge makes it
available in the game with no frontend change.

## The rigs

### `rig.mjs` — side profile

Poses a figure from joint **angles**, not pixel coordinates. Angle 0 points straight
down, 90 is screen-right, 180 is up, 270 is screen-left. A positive `lean` tips the
torso toward +x (the direction the figure faces).

```js
{ lean: 16, thighF: -34, shinF: -24, armF: -6, foreF: 8, bat: 20 }
```

A bat swing reads as a pendulum through the bottom of its arc:
`200` (backlift) -> `300` (downswing) -> `20` (impact) -> `130` (follow-through).

### `rig-facing.mjs` — front/back

Solves a different problem: the camera looks straight at the figure's front or back,
so both legs and both arms are visible at once and read through **spread** (lateral
stance width) and **lift/raise** (0..1, how bent/raised a limb is) rather than a
silhouette. A pose merges into a neutral stance, so only the joints that move for a
given frame need to be specified:

```js
{ legL: { lift: 0.35, spread: 5.5 }, armR: { raise: 0.4, swing: 0.35 }, swing: bat(300, 15) }
```

The one limb that swings through a full arc — a bat, or the bowling arm — rotates in
the plane the camera is already looking straight at, so it reuses the exact same
`polar(length, angle)` clock-hand technique as the side rig: a bat swing is still
`200 -> 300 -> 20 -> 130`, and a bowling action is `205 -> 65 -> 340`
(backswing -> release -> follow-through). `bat(angle, reach)` and
`bowlingArm(angle, side, reach, holdsBall)` in `characters-facing.mjs` build that
`swing` object.

**Shading passes** (`drawTorso`, `drawLeg`, `drawArm`, `drawBoot` in `rig-facing.mjs`)
go beyond the base lit/shade split with `shade(color, amount)` from `lib/pixels.mjs`
(negative darkens, positive lightens): a mirrored highlight column opposite the shade
column on the torso, two fold lines down the shirt, a shoulder-seam crease, a knee
crease, a rim-light line down the near leg, and a toe-cap highlight on the boot. None
of this touches the palette — it's derived shades of the same kit colours, computed at
draw time. If a figure needs to read with more form, add a shade-derived detail here
rather than adding a new fixed palette colour.

To add an animation to either rig, append a clip to the relevant `*_CLIPS` table and
run `pnpm assets`. Nothing else needs to change.

## Camera and projection

The camera sits close behind the **bowler's end**, elevated, looking down the pitch
toward the striker — this is the "broadcast" framing: the bowler and umpire read from
behind (near the camera, larger), the batter and keeper face the camera (far, smaller).
`art/projection.mjs` defines this pinhole camera and the pitch geometry, and
`buildBowlingView()` draws the backdrop's pitch edges, creases, mow bands and boundary
rope **through that camera**. The same numbers are serialised to
`assets/environment/view_bowling.json`, which `apps/frontend/src/game/projection.ts`
loads at runtime.

```
depth          = pitch.lengthMetres - z + camera.cameraBehindBowlerMetres
pixelsPerMetre = camera.focalPixels / depth
screenX        = camera.centerX + x * pixelsPerMetre
screenY        = camera.horizonY + (camera.cameraHeightMetres - y) * pixelsPerMetre
spriteScale    = (heightMetres * pixelsPerMetre) / 41
```

World axes match master plan §8.1: `x` lateral (0 = middle stump), `y` height above the
pitch, `z` down the pitch with **0 at the striker's stumps and 20.12 at the bowler's**.
Points defined by "how far from the camera" rather than a pitch-relative z (the
boundary rope, which runs all the way round) use `projectAtDepth(x, y, depth)` instead
of `project(x, y, z)` — do not repurpose `boundaryDepthMetres` as a z coordinate, that
was a real bug caught while building this (it produced a stray arc across the sky).

**Steepness is a tuning problem, not a formula problem.** The camera reads as
"elevated/steep" versus "eye-level" purely from `BOWLING_CAMERA`'s four constants —
there is no separate tilt/rotation model. A low `horizonY` (how much of the frame is
sky/stand before the ground starts) combined with a taller `cameraHeightMetres`
produces a much larger vertical spread between the near (bowler's end) and far
(striker's end) ground positions, which is what actually reads as "steep." If a future
reference wants an even steeper angle, retune these four numbers and re-render before
reaching for anything more complex — see
[decisions/0006-camera-steepness-and-detail-pass.md](decisions/0006-camera-steepness-and-detail-pass.md).

> The ball-lab engine currently releases at `z = -10` and travels toward `+z`.
> `BowlingProjection.fromEngineZ()` converts between the two conventions in one place.
> When the engine adopts the art convention, delete that method — do not scatter the
> offset through the renderer.

**Never hardcode screen coordinates for pitch features in scene code.** Read the
metadata and project. That is the whole reason it is exported.

### Ground texture

`buildBowlingView()`'s outfield and pitch are layered, not a single dither pass:

1. Mow-band stripes (unchanged from the original pass — cut in world metres via
   `zAtScreenY`, so perspective compresses them for free).
2. Broad organic sun/shade **blotches** (`blotch()` — several jittered, randomly-scaled
   overlapping ellipses rather than one clean ellipse) as a base layer under the fine
   speckle. This is the difference between flat dither and turf that looks mown and
   lived-on.
3. Fine three-tone speckle on top.
4. Two faint worn running channels either side of the pitch, sampled along the crease
   line — where batters actually run leaves a mark in real turf.

The pitch itself uses four tint tones in its stripe cycle (not two), plus organic
worn-patch blotches at realistic **good-length** and **footmark** positions — landing
zones and the exact spot the front foot lands at the bowling crease, not decorative
ellipses. `blotch()` is the reusable primitive for all of this; reach for it before
adding another single-ellipse patch anywhere in the forge.

### Why this camera, and not the reference screenshot

The camera composition — bowler and umpire seen from behind, batter and keeper facing
the camera — matches how cricket broadcasts and virtually every cricket video game
frame the delivery. That framing is a generic, functional idea, not anyone's protected
expression. What it does **not** do is reproduce any specific game's pixel art: the
rig, proportions, palette and every pose here are original to this repository. See
[decisions/0004-generated-original-assets.md](decisions/0004-generated-original-assets.md).

## Audio

Seventeen effects are synthesised (additive partials + filtered noise + exponential
envelopes, plus a sub-bass layer on the biggest hit) and written as 22.05 kHz mono
16-bit WAV, all in `tools/asset-forge/src/audio/sfx.mjs`.

**Bat contact** — four timbres by outcome quality, not one sample at different volumes
(master plan §35 wants contact quality audible):

- `bat_middle` — 1.18 kHz body, bright transient, crisp
- `bat_six` — bigger and more resonant than `bat_middle`, with an added 95 Hz sub-bass
  thump under the crack — the "that's gone all the way" contact
- `bat_edge` — high-passed, thin, quieter
- `bat_mishit` — 300 Hz body, low-passed noise, dull

**Crowd** — four reactions, scaled to what happened, not one cheer reused everywhere:

- `crowd_four` — short, punchy ripple (~1.1 s)
- `crowd_cheer` — the biggest roar, for a six
- `crowd_wicket` — a sharp gasp that swells into a roar (~2.1 s) — distinct attack from
  `crowd_cheer`, not just louder
- `crowd_appeal` — a rising non-verbal swell that holds rather than resolving into a
  cheer, for an edge/close shout
- `crowd_murmur` — ambient bed, loops cleanly via a cross-faded tail

**Field** — `ball_bounce`, `rope_thump` (ball meeting the boundary boards, softer/lower
than a bat sound), `footstep` (short turf scuff for running), `stumps_shatter`
(staggered wooden clacks — ball then bails), `catch`.

**UI** — `ui_select`, `ui_move`, `umpire_cue`.

All of these are wired into gameplay: `BattingPracticeScene.playOutcomeSound()` (Phaser)
and `ThreeMatch`'s `playContactSound()` (Three.js, via plain `Audio()` — Three.js has no
built-in sound manager) both layer bat + crowd + rope/footstep sounds off the engine's
shot-quality result, with a short `setTimeout` stagger so a boundary sounds like bat →
crowd → rope, not everything firing on one frame.

Browsers keep the AudioContext (or `<audio>` playback) suspended until a user gesture —
only trigger sounds from input handlers or after one has occurred.

**Do not replace these with real recordings.** Broadcast commentary, crowd mic audio,
stump mic audio and stadium ambience sampled from real matches are copyrighted by the
boards/broadcasters that recorded them, and a free-to-play game distributing them is
still infringing — "free" is not a licence. This has come up as a direct request twice
now; the synthesis approach here is the answer both times, not a placeholder for it.
"Find free assets" was also proposed as an alternative and is deliberately not what
happened either — even properly-licensed third-party binaries would break ADR-0004's
generated-only, deterministic-rebuild guarantee. If a sound needs to feel more
realistic, extend `audio/sfx.mjs` (more partials, layered noise bands, longer
envelopes, more variety) rather than sourcing a sample from anywhere.

## Rules for agents changing assets

1. Change the **generator**, never the PNG/WAV output. Generated files are build
   artefacts that happen to be committed.
2. Run `pnpm assets` and commit the regenerated `assets/` directory in the same change.
3. Keep the forge dependency-free and free of `Math.random()`.
4. Never add an asset sourced from another game, an image search, a font foundry, or a
   real-world recording (match commentary, crowd/stump mic audio, broadcast SFX). A
   free-to-play game is still bound by copyright. If you cannot generate it here, do
   not add it — see the Audio section above.
5. If you change the camera model, the backdrop and `view_bowling.json` update together
   automatically — but re-check sprite placement in `MatchScene`.
6. Cell sizes are mirrored in `apps/frontend/src/game/assets.ts`. Change both, and let
   `assets/manifest.json` be the tiebreaker.
