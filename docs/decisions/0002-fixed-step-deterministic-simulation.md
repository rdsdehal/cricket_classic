# ADR 0002: Fixed-step deterministic simulation

## Status

Accepted.

## Decision

Canonical gameplay advances at a fixed simulation timestep. Host-frame timing is accumulated, simulation steps run while enough time exists, and rendering interpolates between states. Canonical uncertainty comes from injected seeded random sources, never `Math.random()`.

## Consequences

Gameplay is testable, replayable, and consistent across normal rendering frame rates. New engine code must receive time and randomness through explicit contracts.
