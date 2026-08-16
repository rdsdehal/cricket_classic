# ADR 0005: Broadcast bowling camera with an original front/back rig

## Status

Accepted.

## Context

The requested visual reference was a screenshot of Ian Botham's Cricket (1992): a
single camera near the bowler's end, looking down the pitch toward the striker, so the
bowler and umpire are seen from behind and the batter and keeper face the camera. The
request was to make the game's art "exactly match" that screenshot.

Master plan §2 and §3, and `AGENTS.md`, explicitly exclude Ian Botham's Cricket assets
and forbid extracting, redistributing, converting or closely imitating a reference
game's copyrighted expression. Pixel-matching a commercial game's sprite art would
violate both.

The camera _composition_ itself — near the bowler's end, elevated, looking toward the
striker so the bowling action reads from behind and the batting action reads face-on —
is not unique to that game. It mirrors real cricket broadcast coverage and appears in
essentially every cricket video game (Cricket 07, Brian Lara Cricket, Don Bradman
Cricket, EA Cricket, RealCricket, and others). A camera angle is a functional idea, not
protectable expression, so building it does not carry the same risk as copying sprites.

## Decision

Implement the requested camera composition with wholly original art:

- The bowling camera (`BOWLING_CAMERA` in `art/projection.mjs`) was repositioned
  behind the bowler's end rather than behind the striker's end.
- A new rig (`art/rig-facing.mjs`) and pose tables (`art/characters-facing.mjs`)
  produce front-facing and back-facing character banks — `batter_front`,
  `bowler_back`, `umpire_back`, `keeper_front` — distinct from the side-profile rig
  used for outfield fielders.
- No pixels, proportions, palette values, or specific poses were taken from or
  referenced against the screenshot. The rig was designed from first principles
  (forward kinematics, `spread`/`lift`/`raise` parameters, a `polar(length, angle)`
  clock-hand swing for the bat and bowling arm) and tuned by rendering the result and
  iterating on readability.

This was confirmed with the requester before implementation: proceed with original art
in the same composition, rather than attempting a closer visual match.

## Consequences

**Good.** The game now has the intended broadcast framing — the whole point of the
request — without originality risk. The front/back rig is a genuinely different
technique from the side-profile rig (limb spread and lift instead of a walk-cycle
silhouette), which is a useful capability on its own for any future camera that looks
along an axis rather than across one.

**Costs.** Two rigs now exist side by side (`rig.mjs` / `rig-facing.mjs`), which is
more surface area than one. They solve different silhouette problems and are not
easily unified; duplicated concepts (the `polar` bat/arm swing) are deliberately
shared via `lib/pixels.mjs`'s `polar()` helper rather than duplicated logic.

**Follow-up.** Ring fielders, close catchers and a "spin bowler, back view" clip are
not yet built for this camera — `BattingPracticeScene` currently shows only the
bowler, umpire, batter and keeper. The side-profile fielder banks remain for a future
top-down field camera.
