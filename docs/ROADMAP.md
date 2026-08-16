# Roadmap

## Phase 0 — Foundation (current)

- pnpm workspace, React/Vite/Phaser shell, Fastify service boundary.
- Headless engine package and baseline quality gates.
- Architecture and agent guidance.

## Phase 1 — Delivery and Batting Practice

- Vec2/Vec3 math, seeded random source, fixed-step clock.
- Release, gravity, pitch collision, and one bounce.
- Pixel-art pseudo-3D behind-bowler practice camera with reproducible scenarios.
- **Active renderer:**
  - `BattingPracticeScene` (Phaser) renders the generated pixel-art assets through a
    broadcast-style camera positioned behind the bowler's end looking toward the
    striker — bowler and umpire read from behind, batter and keeper face the camera —
    with an original front/back-facing sprite rig built for it. Complete, tested,
    documented. See [ART_DIRECTION.md](ART_DIRECTION.md#cameras),
    [ASSET_PIPELINE.md](ASSET_PIPELINE.md), and
    [decisions/0005-broadcast-camera-original-rig.md](decisions/0005-broadcast-camera-original-rig.md).

## Phase 2 — Bowling and batting

- Delivery intent, line/length/pace, release quality.
- Batter intent, footwork, bat path, timing, direction, loft, and edges.

## Phase 3 — Cricket loop

- Stumps, boundaries, fielders, catches, running, scoring, overs, and innings.

## Phase 4 — Quick match

- Fictional teams, pitch presets, AI, match flow, scorecard, and replay viewing.

## Deferred until single-player is fun

Multiplayer, accounts, persistence, ranking, career, tournaments, monetization, and licensed content.
