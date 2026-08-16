# Art Direction

## Visual target

Original, sprite-based cricket presentation: limited animation frames, high readability, calm stadiums, clear ball visibility, and low visual clutter. It may evoke the clarity of late-1980s/early-1990s sports games without copying their assets or branding.

## Working rules

- Make every production sprite, palette, icon, stadium, sound, and type treatment original or properly licensed.
- Prioritize contrast and player/ball legibility over decorative detail.
- Begin with programmer art; physics and playability must not wait for final assets.
- Keep game-critical information readable at desktop and responsive browser sizes.
- Avoid generic dashboard UI. The frontend should feel like a cricket broadcast/control room with a restrained pixel-sports character.

---

## Realised style guide

The rules above are implemented by `tools/asset-forge`. See
[ASSET_PIPELINE.md](ASSET_PIPELINE.md) for how to change any of it, and
[decisions/0004-generated-original-assets.md](decisions/0004-generated-original-assets.md)
for why assets are generated.

### Resolution and scaling

- Internal render resolution **640x360** (master plan §31.2), upscaled with
  nearest-neighbour filtering (`pixelArt: true`, `roundPixels: true`).
- No CRT filters, scanlines, blur, or artificial input lag. Retro is the aesthetic, not
  an inconvenience.

### Palette

A 48-colour house palette in `tools/asset-forge/src/art/palette.mjs`, rendered as a
swatch chart at `assets/palette/palette.png`.

Every channel is a multiple of `0x11` — a 12-bit-safe constraint that produces the
home-computer character honestly, rather than post-processing a modern palette down.

Groups: `ink`, `sky`, `turf`, `pitch`, `kit`, `skin`, `ball`, `bat`, `helmet`, `team`,
`stand`, `crowd`, `ui`.

Contrast decisions worth keeping:

- Fielder skin is a deeper tone than the batter's. Bare arms have to separate from a
  white shirt with no outline between them.
- Bat willow is lighter than any skin tone and carries a dark edge line, so a bat never
  reads as a forearm.
- Boots get a dark sole line, so white boots do not dissolve into white trousers.
- Every sprite gets a 1px silhouette outline in `ink.outline` — the signature
  readability trick of 16-bit sports sprites.

### Characters

48x48 cells; the figure is 41px sole to crown with feet at y=45. At the bowler's end
(near the camera) that renders around 85-100px tall; at the striker's end (far) around
30-35px.

Two rigs, because the broadcast camera creates two different silhouette problems:

- **Side profile** (`rig.mjs`) — outfield fielders. Poses are joint **angles**: 0 points
  down, 90 screen-right, 180 up, 270 screen-left; a positive `lean` tips the torso the
  way the figure faces.
- **Front/back** (`rig-facing.mjs`) — the bowler and umpire (back), the batter and
  keeper (front). Both legs and both arms are visible at once, so motion reads through
  lateral `spread` and vertical `lift`/`raise` rather than a walk-cycle silhouette. The
  one swinging limb — a bat, or the bowling arm — still uses the same angle-based
  clock-hand technique, because it rotates in the plane the camera is already looking
  straight at.

Faces carry exactly one dark pixel for an eye, or a helmet grille. At 48px that is
enough to establish which way a player is facing, and more detail becomes noise.

The front/back rig goes beyond a flat lit/shade split: a mirrored highlight column
opposite the shade column, fold lines down the shirt, shoulder-seam and knee creases,
rim light on the near leg, a toe-cap highlight — all derived from kit colours via
`shade()`, no new palette entries. This is what separates a shaded capsule from a flat
one at this resolution.

### Animation

Few strong key poses per action, never dense in-betweens (master plan §31.4). The
simulation owns contact timing; the art must not encode it. Clip frame rates live in the
sprite sidecar JSON so they can be retuned without touching frontend code.

### Cameras

Two fixed cameras, both baked at 640x360:

- **Bowling** (`view_bowling.png`) — a broadcast-style camera positioned close behind
  the bowler's end, elevated, looking down the pitch toward the striker, tuned to a
  steep angle — sky/stand takes a thin sliver at the top of frame rather than a third of
  it, and the size falloff from near (bowler, large) to far (striker, small) is
  pronounced. This is the standard cricket-broadcast and cricket-video-game framing: the
  bowler and umpire read from behind, the batter and keeper face the camera. Boundary
  rope bowing toward the viewer at the square edges, mow bands cut in world metres so
  perspective compresses them for free. Ground texture is layered — organic sun/shade
  blotches under fine speckle, four-tone pitch stripes, worn patches at realistic
  good-length/footmark positions, faint running channels either side of the pitch — not
  a flat two-tone dither. See
  [decisions/0005-broadcast-camera-original-rig.md](decisions/0005-broadcast-camera-original-rig.md)
  and
  [decisions/0006-camera-steepness-and-detail-pass.md](decisions/0006-camera-steepness-and-detail-pass.md)
  for why this framing and detail level, and not a closer visual match to any specific
  reference game.
- **Field** (`view_field.png`) — top-down oval for the ball-in-play phase.

The bowling backdrop is drawn through a pinhole camera whose parameters ship in
`view_bowling.json`. Scene code must project world coordinates through that model rather
than hardcoding screen positions.

### UI

- Dark navy nine-slice panels with a lit top-left bevel; amber ink on dark, in the
  spirit of a scoreboard rather than a web dashboard.
- Original 5x7 typeface on an 8x8 grid, shipped white and tinted per use.
- The timing meter's zone widths mirror the grading bands in master plan §13.5, so the
  art and the tuning table describe the same thing.

### Audio

Contact quality must be audible, not just visible: `bat_middle` is crisp, `bat_edge` is
thin and high-passed, `bat_mishit` is dull and low-passed. They are three different
timbres, not one sample at three volumes.

### Accessibility

- Colour is never the only signal — timing feedback is also worded text.
- The scoreboard font renders with an optional 1px shadow for contrast over busy
  backdrops.
- Sounds only play from input handlers, respecting browser autoplay policy.
- Reduced-motion support and remappable controls remain open work (master plan §50).
