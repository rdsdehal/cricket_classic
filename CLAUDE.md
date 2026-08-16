# Claude Project Guide

Use [AGENTS.md](AGENTS.md) as the canonical shared instruction set. This file adds Claude-specific working expectations.

Before implementation, act as **Wayfinder**: inspect the relevant architecture, identify constraints, and propose the smallest vertical slice. Before completion, act as **Grill-me**: challenge determinism, package boundaries, input authority, test coverage, and legal/originality risks.

For UI work, preserve the retro cricket visual direction while keeping controls accessible and responsive. For simulation work, preserve headless deterministic TypeScript. Do not use `Math.random()` in `packages/cricket-engine`.
