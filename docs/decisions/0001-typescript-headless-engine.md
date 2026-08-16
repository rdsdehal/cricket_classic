# ADR 0001: TypeScript headless engine

## Status

Accepted.

## Decision

Canonical cricket rules and simulation live in `@browser-cricket/cricket-engine`, written in TypeScript. The package must be headless and independent of React, Phaser, browser APIs, networking, persistence, and Node-only APIs.

## Consequences

The same simulation can power browser play, tests, replay reconstruction, AI, and a future authoritative server. Presentation code cannot directly decide match outcomes.
