# Browser Cricket

Original browser cricket game: pseudo-3D pixel-art broadcast presentation, timing-led gameplay, and a deterministic TypeScript simulation.

## Workspace

- `apps/frontend` — React, Vite, and Phaser pseudo-3D broadcast presentation.
- `apps/backend` — Node/Fastify API boundary; future authoritative multiplayer host.
- `packages/cricket-engine` — deterministic, renderer-agnostic simulation.
- `tools/asset-forge` — dependency-free generator for all sprites, backdrops, UI, font and audio.
- `assets` — generated, committed game assets. Never hand-edited.
- `docs` — product decisions and development guidance.

## Start

```powershell
corepack enable
pnpm install
pnpm dev
```

Open `http://localhost:5173`. The backend health endpoint is at `http://localhost:3000/health`.

## Assets

All art, type and audio are generated from code — there are no binary source files to
edit and nothing is taken from another game.

```powershell
pnpm assets
```

`pnpm dev` and `pnpm build` run this first, so a fresh clone needs no extra step. See
[Asset pipeline](docs/ASSET_PIPELINE.md) before changing anything under `assets/`.

## Quality checks

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Read [AGENTS.md](AGENTS.md) before changing game code.

## Documentation

- [Game design](GAME_DESIGN.md)
- [Architecture](ARCHITECTURE.md)
- [Roadmap](docs/ROADMAP.md)
- [Testing strategy](docs/TESTING.md)
- [Art direction](docs/ART_DIRECTION.md)
- [Asset pipeline](docs/ASSET_PIPELINE.md)
- [Contribution guide](CONTRIBUTING.md)
- [Architecture decisions](docs/decisions/README.md)
