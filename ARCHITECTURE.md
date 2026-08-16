# Architecture

## Package boundaries

```text
packages/cricket-engine  → deterministic cricket simulation
            ↑
apps/frontend            → React UI + Phaser pseudo-3D pixel presentation/input adapter
apps/backend             → API boundary + future authoritative match host
```

`cricket-engine` owns game state, rules, deterministic random sources, replay inputs, and fixed-step simulation. It has no renderer, UI, browser, networking, database, or Node-only dependency.

The frontend owns routes, menus, canvas mounting, presentation, input collection, and accessibility. Phaser renders the state supplied by the engine; it never changes canonical score, ball state, or outcomes.

The backend currently exposes an operational health endpoint. It is deliberately not a multiplayer implementation. If online play is introduced later, it will host the same engine authoritatively and accept intent messages only.

## Simulation contract

- Units: metres, seconds, radians, and metres/second where applicable.
- Coordinates: `x` lateral across pitch, `y` vertical, `z` along pitch.
- Advance state at a fixed timestep; interpolate only for rendering.
- Use an injected seeded PRNG. `Math.random()` is forbidden in canonical simulation.
- Replays are `engine version + data version + initial state + seed + intent stream`.

## Dependency direction

Allowed: `engine → adapters → apps`.

Forbidden: `engine → React`, `engine → Three.js`, `engine → Phaser`, `engine → DOM`, `engine → WebSocket`, `engine → database`, or `engine → Node-specific API`.

## Current topology

| Location                  | Responsibility                                    |
| ------------------------- | ------------------------------------------------- |
| `apps/frontend`           | Browser client and Phaser pseudo-3D broadcast match scene |
| `apps/backend`            | HTTP service boundary and health endpoint         |
| `packages/cricket-engine` | Portable simulation public API                    |
| `docs/decisions`          | Stable architectural choices                      |
| `assets`                  | Future original art/audio only                    |
