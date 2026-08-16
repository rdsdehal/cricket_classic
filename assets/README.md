# assets/

**Generated directory — do not hand-edit.** Every file here is produced by
`tools/asset-forge` and overwritten by:

```bash
pnpm assets
```

To change an asset, change the generator and rebuild. See
[docs/ASSET_PIPELINE.md](../docs/ASSET_PIPELINE.md) for the full pipeline, the sprite
rig, the camera model and the rules for agents.

## Originality

All art, type and audio here is synthesised from original code in this repository.
No sprites, palettes, fonts, samples, team marks or player likenesses are taken from
any existing game or third-party source (master plan §3, `AGENTS.md`).

## Contents

| Path | What it is |
|---|---|
| `manifest.json` | Every file with kind, byte size, sha256 prefix and metadata |
| `palette/` | House palette as a swatch PNG and JSON |
| `sprites/` | Fixed-cell sheets (`.png`) with frame + animation sidecars (`.json`) |
| `environment/` | Backdrops and tiles; `view_bowling.json` carries the camera model |
| `ui/` | Nine-slice panel, icon sheet, 5x7 font, timing meter |
| `audio/` | 22050 Hz mono 16-bit WAV effects |

## Conventions

- Character cells are 48x48; the figure is 41px tall with feet at y=45.
  Anchor sprites at origin `(0.5, 45/48)`.
- Stumps rest at y=44 of a 32x48 cell — origin `(0.5, 44/48)`.
- The font sheet is white and meant to be tinted; glyphs are ASCII 32..95 in code order.
- Left-handed sprite banks are mirrored exports of the right-handed ones.
- Internal render resolution is 640x360, upscaled with nearest-neighbour filtering.
