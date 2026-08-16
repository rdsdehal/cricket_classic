# Contributing

## Before you start

Read [AGENTS.md](AGENTS.md), [ARCHITECTURE.md](ARCHITECTURE.md), and the relevant ADRs. Keep every change inside one small, reviewable vertical slice.

## Local setup

Use Node 20.10+ and pnpm 11.

```powershell
pnpm install
pnpm dev
```

Run the full check suite before opening a pull request:

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Change rules

- Add deterministic tests for engine, rules, physics, and replay changes.
- Put canonical gameplay in `packages/cricket-engine`; do not import React, Phaser, browser APIs, or server code there.
- Put rendering and input collection in `apps/frontend`; it may submit intent but cannot decide match results.
- Record durable architectural decisions as ADRs under `docs/decisions`.
- Keep all assets, teams, players, text, and audio original or properly licensed.

## Pull request checklist

- [ ] Scope is focused and unrelated changes are excluded.
- [ ] Gameplay behavior is deterministic for the same input and seed.
- [ ] New behavior has tests or a documented reason it cannot.
- [ ] No `Math.random()` was added to canonical simulation.
- [ ] Lint, typecheck, tests, and build pass.
- [ ] UI changes are keyboard accessible and respect reduced-motion preferences where motion is used.
