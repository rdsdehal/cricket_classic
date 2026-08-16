# Testing Strategy

## Test layers

| Layer                    | Tool                 | Purpose                                                |
| ------------------------ | -------------------- | ------------------------------------------------------ |
| Engine unit tests        | Vitest               | Math, rules, clock, randomness, and physics invariants |
| Replay fixtures          | Vitest               | Exact result reproduction from seed and input stream   |
| Frontend component tests | Vitest               | UI behavior that does not need a real browser          |
| Browser tests            | Playwright (planned) | Controls, route loading, and critical game flows       |

## Engine requirements

Every engine change should assert:

1. Same seed and inputs produce the same events and state.
2. Relevant physical/rules invariants hold.
3. Different host frame-delta patterns advance the same fixed number of simulation ticks.
4. Important bug fixes gain a named replay or unit fixture.

Avoid snapshot-only tests for physics. Assert locations, velocities, events, scores, wickets, and legal transitions with clear tolerances where necessary.

## Commands

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```
