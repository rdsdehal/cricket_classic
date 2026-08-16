# Agent Instructions — Browser Cricket

Read this file and relevant ADRs before making changes.

## Product

Build an original browser cricket game with an oblique, pseudo-3D pixel-art broadcast match view: camera behind the bowler looking toward the striker, visible depth from release to bat, and an intentionally low-detail early-1990s cricket-game presentation. The target is the feel of timing-led classic cricket games, never a copy of proprietary assets, code, team marks, player likenesses, commentary, data, animation, or physics code.

## Non-negotiable player experience

1. The delivery visibly travels through simulated 3D space from bowler to batter, bounces, deviates, and arrives at the bat with readable pace.
2. Batting is input- and timing-led: footwork, shot family, direction, loft, line, length, and bat-ball contact determine outcomes.
3. The first camera is a broadcast end-on view behind the bowler. A scene is not acceptable if it looks like a top-down board, flat side view, or debug lab.
4. Visual inspiration is low-poly/pseudo-3D early-1990s cricket presentation, rendered with original art—not pixel-for-pixel imitation of any game.
5. No feature is called ready until it is manually exercised in the running browser and visually checked.

## Architecture rules

1. `packages/cricket-engine` is canonical gameplay authority. It must remain headless, deterministic, and portable between browser and server.
2. The engine must never import React, Three.js, Phaser, DOM/browser APIs, networking, databases, or Node-only APIs.
3. React owns menus, route UI, and overlays. Phaser owns original pixel-art rendering, animation, camera, audio, and input collection—not match decisions. Three.js is not the match renderer.
4. Canonical simulation uses a fixed timestep. Never use wall-clock time or `Math.random()` in engine code.
5. Gameplay outcomes come from input, geometry, attributes, rules, and seeded variation. Keep tuning values declarative and centralized.
6. AI must use the same intent/input contracts as human players.
7. Keep changes small, focused, tested, and replay-compatible.

## Asset rules

1. `assets/` is **generated output**, not source. It is wiped and rewritten by
   `pnpm assets`; anything hand-written there is lost on the next build.
2. To change art, type or audio, edit `tools/asset-forge`, run `pnpm assets`, and commit
   the regenerated `assets/` in the same change.
3. Never add an asset taken from another game, an image search, a font foundry, or a
   real-world recording (broadcast commentary, crowd mic, stump mic, stadium
   ambience). "The game is free to play" is not a licence — copyright applies
   regardless of whether money changes hands. If it cannot be generated from code in
   this repository, it does not go in. This has been asked for directly before
   (real match audio); the answer is still no — build a synthesised original instead.
4. The forge is dependency-free Node ESM and must stay that way. No `Math.random()` —
   asset builds are deterministic for the same reason the engine is.
5. Scene code must project world coordinates through the camera model in
   `assets/environment/view_bowling.json`. Do not hardcode screen positions for pitch
   features; the backdrop is drawn from those same numbers.
6. Sprite cell sizes and frame indices live in `apps/frontend/src/game/assets.ts` and in
   each sheet's `.json` sidecar. `assets/manifest.json` is the tiebreaker.

Full detail: [docs/ASSET_PIPELINE.md](docs/ASSET_PIPELINE.md) and
[docs/ART_DIRECTION.md](docs/ART_DIRECTION.md).

## Required workflow

1. Inspect nearby code and ADRs before editing.
2. Add or update deterministic tests for engine/rules/physics changes.
3. Run relevant checks, then `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` before handoff when dependencies are installed.
4. Report files changed, checks run, and any remaining limitation.

## Agent roles

- **Codex**: implementation, tests, and careful architectural enforcement.
- **Claude**: design/architecture review, requirement challenges, and clear implementation briefs.
- **Wayfinder** (local role): examine repository structure and docs before proposing a change; identify the smallest coherent path.
- **Grill-me** (local role): adversarially review assumptions, boundaries, tests, edge cases, and acceptance criteria before declaring a slice done.
- **Caveman**: use terse communication only when explicitly requested; do not sacrifice clarity for safety-critical or multi-step instructions.
- **Frontend**: use the project’s visual direction—original low-poly/pseudo-3D retro sports, broadcast camera clarity, keyboard-accessible UI, responsive layouts, and reduced-motion support.

## Guardrails

- Do not add multiplayer, persistence, auth, paid services, or licensed content unless the task explicitly calls for it.
- Do not rewrite unrelated files or delete user work.
- Use plain TypeScript for engine math and prefer named units (`seconds`, `metres`, `radians`).
- Keep a clear dependency direction: `engine -> adapters -> apps`; never reverse it.
- Do not present a placeholder, debug scene, or generated-art test as the requested playable prototype.
