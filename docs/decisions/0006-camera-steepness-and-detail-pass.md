# ADR 0006: Camera steepness and art detail pass, not reference-matching

## Status

Accepted.

## Context

A second reference screenshot was provided — again a screenshot of an existing
commercial cricket video game, this time with the explicit instruction to make our
assets "exactly look like this: players models, pitch and ball/bat/ground." As with
ADR 0005, this is a request to reproduce copyrighted sprite art and is declined for the
same reasons (master plan §2–3, `AGENTS.md`).

Unlike the first reference, the compositional gap here was real and worth closing:

- **Camera angle.** The reference camera reads as steeper/more elevated than ours —
  almost no sky visible, ground filling most of the frame. Ours showed roughly a third
  sky/stand.
- **Ground texture.** The reference pitch and outfield look organically worn and
  mottled; ours used a flatter two-tone dither.
- **Sprite shading.** The reference characters carry more shading passes (fold lines,
  rim light, highlight columns) than our flat lit/shade split.

None of these are "how do we copy this game" problems — they are "how do we make our
own art read as more finished" problems, answerable with more original work in the
existing generator, not a new reference-matching effort.

## Decision

Closed the gap with three changes, all in `tools/asset-forge`, none touching the
reference image, none adding a dependency:

1. **Retuned the existing camera formula's four constants** (`horizonY`,
   `cameraHeightMetres`, `cameraBehindBowlerMetres`, `focalPixels`) rather than
   introducing a tilted/rotated camera model. The existing linear projection already
   has enough degrees of freedom to read as dramatically steeper — a lower horizon
   anchor combined with a taller camera height was sufficient. A full pitch-rotation
   camera was considered and rejected as unnecessary complexity for the visual result
   actually needed; see docs/ASSET_PIPELINE.md's "Ground texture" note for the
   reasoning to retune-first before reaching for a bigger model.
2. **Layered ground texture**: organic jittered blotches (`blotch()`) under the
   existing fine speckle, four pitch tint tones instead of two, and worn patches moved
   to realistic good-length/footmark positions instead of two decorative ellipses.
3. **Shading passes on the front/back rig**: highlight columns, fold lines, seam and
   knee creases, and rim lighting, all computed from existing kit colours via
   `shade()` — no new palette entries.

## Consequences

**Good.** The composition now reads much closer to the requested visual bar while
remaining fully original — every pixel is still generated from this repository's own
code, still deterministic, still auditable. The retune approach means the camera model
in `projection.mjs` stayed simple; a tilt-rotation camera remains available as a later
option if retuning ever stops being enough (see ASSET_PIPELINE.md).

**Costs.** Every character bank and the backdrop needed regenerating and re-verifying
placement together, since sprite scale, stump scale, and pitch geometry all derive from
the same camera constants. This is the expected cost of the shared-projection design
(ADR on `projection.mjs`/`view_bowling.json`) — one retune, one rebuild, everything
stays in sync, rather than drifting.

**Recurring pattern.** This is the second time a "make it look exactly like this
existing game" request has come in. Both times the resolution was the same: decline the
literal copy, extract the legitimate non-copyrightable signal (a camera concept, a
detail/fidelity bar), and execute that with original work. Future requests of this shape
should follow the same pattern rather than re-litigating the copyright question from
scratch — see ADR 0005 for the first instance.
