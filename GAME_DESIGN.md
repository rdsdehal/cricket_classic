# Game Design

## Product statement

**Browser Cricket** is an original browser game with an oblique pseudo-3D pixel-art broadcast presentation and modern timing-led cricket gameplay. Its identity is _simple pixels, serious cricket_.

## Player promise

Every meaningful result should be understandable. A player should know whether a shot was early, late, mistimed, on the wrong foot, edged, or well executed—and why.

## Design pillars

1. **Retro visually, serious mechanically.** Presentation is clear and intentional; depth lives in timing, line, length, footwork, trajectory, and tactics.
2. **Player agency first.** Outcomes arise primarily from input, geometry, player attributes, pitch conditions, and cricket rules; uncertainty is controlled and limited.
3. **Readable failure.** Give useful feedback rather than unexplained outcomes.
4. **Deterministic simulation.** Identical initial state, input stream, data version, and seed must reproduce the same result.
5. **Gameplay before breadth.** Make one over satisfying before building career, tournaments, online modes, or content volume.

## Initial playable scope

The first playable milestone is a batting lab:

- One bowler and one batter.
- Configurable pace, line, length, and release.
- Front/back-foot choice, shot choice, direction, loft, and timing.
- Gravity, pitch bounce, bat contact, clear feedback, and resettable seeded scenarios.
- No multiplayer, player licensing, career, authentication, persistence, or official branding.

## Acceptance signals

Before feature expansion, a player must be able to deliberately target six scoring regions; see meaningful early/late timing differences; distinguish ground and lofted shots; and understand why an edge or dismissal occurred.

The complete source specification remains [browser_cricket_master_plan.md](browser_cricket_master_plan.md).
