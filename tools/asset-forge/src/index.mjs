#!/usr/bin/env node
// Browser Cricket asset forge.
//
// Regenerates every game-ready asset from source code. Run from the repo root:
//   pnpm assets
//
// Output is written to `assets/` (canonical, committed) and mirrored into
// `apps/frontend/public/assets` (gitignored) so Vite can serve it.

import { createHash } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { encodePng } from './lib/png.mjs';
import { Pixels } from './lib/pixels.mjs';
import { packSheet } from './lib/sheet.mjs';
import { PALETTE, TEAMS, flattenPalette } from './art/palette.mjs';
import {
  BATTER_KIT,
  FIELDER_KIT,
  KEEPER_KIT,
  UMPIRE_KIT,
  buildBatter,
  buildFastBowler,
  buildFielder,
  buildKeeper,
  buildSpinBowler,
  buildUmpire,
  mirrorBank,
  teamKit,
} from './art/characters.mjs';
import {
  buildBatterFront,
  buildBowlerBack,
  buildKeeperFront,
  buildUmpireBack,
} from './art/characters-facing.mjs';
import { buildBall, buildMarker, buildShadows, buildStumps } from './art/props.mjs';
import {
  buildBowlingView,
  buildFieldView,
  buildPitchStrip,
  buildStandTile,
  buildTurfTile,
} from './art/environment.mjs';
import { projectionMetadata } from './art/projection.mjs';
import { buildIcons, buildPanel, buildTimingMeter } from './art/ui.mjs';
import { buildFont } from './art/font.mjs';
import { SAMPLE_RATE, SFX, encodeWav } from './audio/sfx.mjs';

export const FORGE_VERSION = '0.1.0';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../../..');
const primaryOut = join(repoRoot, 'assets');
const mirrorOut = join(repoRoot, 'apps/frontend/public/assets');

/** @type {{path: string, bytes: number, sha256: string, kind: string, meta?: object}[]} */
const manifestEntries = [];

function write(relPath, buffer, kind, meta) {
  for (const root of [primaryOut, mirrorOut]) {
    const target = join(root, relPath);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, buffer);
  }
  manifestEntries.push({
    path: relPath.split('\\').join('/'),
    kind,
    bytes: buffer.length,
    sha256: createHash('sha256').update(buffer).digest('hex').slice(0, 16),
    ...(meta ? { meta } : {}),
  });
}

/** @param {Pixels} pixels */
function writePng(relPath, pixels, kind, meta) {
  write(relPath, encodePng(pixels.width, pixels.height, pixels.data), kind, {
    width: pixels.width,
    height: pixels.height,
    ...meta,
  });
}

function writeJson(relPath, value) {
  write(relPath, Buffer.from(`${JSON.stringify(value, null, 2)}\n`, 'utf8'), 'json');
}

/** Sprite sheet + sidecar atlas describing frames and animation clips. */
function writeBank(name, bank, { columns = 8 } = {}) {
  const { pixels, meta } = packSheet(bank.frames, { columns });
  const imagePath = `sprites/${name}.png`;
  // Frame geometry and clip names are repeated into the manifest so a single file
  // answers "what is in this repo and how do I use it".
  writePng(imagePath, pixels, 'spritesheet', {
    frameWidth: meta.frameWidth,
    frameHeight: meta.frameHeight,
    columns: meta.columns,
    frameCount: meta.frameCount,
    animations: Object.keys(bank.animations ?? {}),
  });
  writeJson(`sprites/${name}.json`, {
    image: `${name}.png`,
    ...meta,
    animations: bank.animations ?? {},
  });
  return meta;
}

function writeStaticSheet(name, frames, { columns = 8 } = {}) {
  writeBank(name, { frames, animations: {} }, { columns });
}

/** Reference swatch chart — handy when hand-checking new art against the palette. */
function buildPaletteChart() {
  const flat = Object.entries(flattenPalette());
  const cols = 8;
  const cell = 24;
  const rows = Math.ceil(flat.length / cols);
  const px = new Pixels(cols * cell, rows * cell);
  flat.forEach(([, hex], index) => {
    const x = (index % cols) * cell;
    const y = Math.floor(index / cols) * cell;
    px.rect(x, y, cell, cell, hex);
    px.rectOutline(x, y, cell, cell, PALETTE.ink.outline);
  });
  return px;
}

function forgeSprites() {
  const batter = buildBatter(BATTER_KIT);
  writeBank('batter_right', batter);
  writeBank('batter_left', mirrorBank(batter));

  const fast = buildFastBowler(FIELDER_KIT);
  writeBank('bowler_fast_right', fast);
  writeBank('bowler_fast_left', mirrorBank(fast));

  const spin = buildSpinBowler(FIELDER_KIT);
  writeBank('bowler_spin_right', spin);
  writeBank('bowler_spin_left', mirrorBank(spin));

  for (const team of TEAMS) {
    writeBank(`fielder_${team.id}`, buildFielder(teamKit(FIELDER_KIT, team)));
  }

  writeBank('keeper', buildKeeper(KEEPER_KIT));
  writeBank('umpire', buildUmpire(UMPIRE_KIT));

  // Front/back-facing banks for the broadcast camera behind the bowler's end: the
  // bowler and umpire are seen from behind, the batter and keeper face the camera.
  writeBank('batter_front', buildBatterFront());
  writeBank('bowler_back', buildBowlerBack());
  writeBank('umpire_back', buildUmpireBack());
  writeBank('keeper_front', buildKeeperFront());

  writeStaticSheet('ball', buildBall(), { columns: 5 });
  writeStaticSheet('stumps', buildStumps(), { columns: 4 });
  writeStaticSheet('shadow', buildShadows(), { columns: 4 });
  writeStaticSheet('marker', buildMarker(), { columns: 2 });
}

function forgeEnvironment() {
  writePng('environment/view_bowling.png', buildBowlingView(), 'backdrop', { camera: 'bowling' });
  // The renderer reads this instead of hardcoding screen positions, so sprites land
  // exactly on the creases the backdrop was drawn with.
  writeJson('environment/view_bowling.json', {
    image: 'view_bowling.png',
    width: 640,
    height: 360,
    ...projectionMetadata(),
  });
  writePng('environment/view_field.png', buildFieldView(), 'backdrop', { camera: 'field' });
  writePng('environment/turf_tile.png', buildTurfTile(), 'tile', { tileable: 'xy' });
  writePng('environment/stand_tile.png', buildStandTile(), 'tile', { tileable: 'x' });
  writePng('environment/pitch_strip.png', buildPitchStrip(), 'texture');
}

function forgeUi() {
  writePng('ui/panel.png', buildPanel(), 'nineslice', { corner: 8 });
  writeStaticSheet('ui_icons', buildIcons(), { columns: 5 });

  const timing = buildTimingMeter();
  writePng('ui/timing_meter.png', timing.meter, 'sprite');
  writePng('ui/timing_needle.png', timing.needle, 'sprite');

  const font = buildFont('#ffffff');
  writePng('ui/font.png', font.pixels, 'font');
  writeJson('ui/font.json', { image: 'font.png', ...font.meta });
}

function forgeAudio() {
  for (const { name, build } of SFX) {
    const samples = build();
    write(`audio/${name}.wav`, encodeWav(samples), 'audio', {
      sampleRate: SAMPLE_RATE,
      channels: 1,
      bitDepth: 16,
      durationMs: Math.round((samples.length / SAMPLE_RATE) * 1000),
    });
  }
}

function forgePalette() {
  writePng('palette/palette.png', buildPaletteChart(), 'reference');
  writeJson('palette/palette.json', {
    note: 'Every channel is a multiple of 0x11 (12-bit safe). Original to this project.',
    groups: PALETTE,
    flat: flattenPalette(),
    teams: TEAMS,
  });
}

/**
 * `assets/` is wiped and rewritten on every run, so its README has to be generated
 * too — a hand-written one would be deleted by the next build.
 */
function forgeReadme() {
  const text = `# assets/

**Generated directory — do not hand-edit.** Every file here is produced by
\`tools/asset-forge\` and overwritten by:

\`\`\`bash
pnpm assets
\`\`\`

To change an asset, change the generator and rebuild. See
[docs/ASSET_PIPELINE.md](../docs/ASSET_PIPELINE.md) for the full pipeline, the sprite
rig, the camera model and the rules for agents.

## Originality

All art, type and audio here is synthesised from original code in this repository.
No sprites, palettes, fonts, samples, team marks or player likenesses are taken from
any existing game or third-party source (master plan §3, \`AGENTS.md\`).

## Contents

| Path | What it is |
|---|---|
| \`manifest.json\` | Every file with kind, byte size, sha256 prefix and metadata |
| \`palette/\` | House palette as a swatch PNG and JSON |
| \`sprites/\` | Fixed-cell sheets (\`.png\`) with frame + animation sidecars (\`.json\`) |
| \`environment/\` | Backdrops and tiles; \`view_bowling.json\` carries the camera model |
| \`ui/\` | Nine-slice panel, icon sheet, 5x7 font, timing meter |
| \`audio/\` | 22050 Hz mono 16-bit WAV effects |

## Conventions

- Character cells are 48x48; the figure is 41px tall with feet at y=45.
  Anchor sprites at origin \`(0.5, 45/48)\`.
- Stumps rest at y=44 of a 32x48 cell — origin \`(0.5, 44/48)\`.
- The font sheet is white and meant to be tinted; glyphs are ASCII 32..95 in code order.
- Left-handed sprite banks are mirrored exports of the right-handed ones.
- Internal render resolution is 640x360, upscaled with nearest-neighbour filtering.
`;
  for (const root of [primaryOut, mirrorOut]) {
    mkdirSync(root, { recursive: true });
    writeFileSync(join(root, 'README.md'), Buffer.from(text, 'utf8'));
  }
}

function main() {
  // Clean rebuild so renamed assets never linger.
  for (const root of [primaryOut, mirrorOut]) rmSync(root, { recursive: true, force: true });

  forgeReadme();
  forgePalette();
  forgeSprites();
  forgeEnvironment();
  forgeUi();
  forgeAudio();

  manifestEntries.sort((a, b) => a.path.localeCompare(b.path));
  const manifest = {
    generator: 'tools/asset-forge',
    forgeVersion: FORGE_VERSION,
    internalResolution: { width: 640, height: 360 },
    spriteCell: { width: 48, height: 48 },
    originality:
      'All assets are generated from original code in this repository. No third-party game data, sprites, audio or fonts are used.',
    files: manifestEntries,
  };
  const manifestBuffer = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  for (const root of [primaryOut, mirrorOut]) {
    writeFileSync(join(root, 'manifest.json'), manifestBuffer);
  }

  const totalBytes = manifestEntries.reduce((sum, entry) => sum + entry.bytes, 0);
  process.stdout.write(
    `asset-forge ${FORGE_VERSION}: ${manifestEntries.length} files, ${(totalBytes / 1024).toFixed(1)} KiB\n` +
      `  canonical -> ${relative(repoRoot, primaryOut)}\n` +
      `  mirror    -> ${relative(repoRoot, mirrorOut)}\n`,
  );
}

main();
