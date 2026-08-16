# ADR 0003: React and Phaser separation

## Status

Accepted.

## Decision

React owns application UI such as routes, menus, settings, scorecards, and overlays. Phaser owns match rendering, animation, audio, camera, and input collection. Both consume or submit to the engine; neither becomes canonical gameplay authority.

## Consequences

The game can present a smooth canvas without tying simulation correctness to React renders. UI work and gameplay work remain independently testable.
