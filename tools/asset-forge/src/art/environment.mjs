// Grounds and backdrops.
//
// Two fixed cameras, matching the master plan: an end-on bowling view (§33.1) and
// a top-down field view for the ball-in-play phase (§33.2). Both are baked at the
// 640x360 internal resolution and scaled with nearest-neighbour filtering.

import { Pixels, withAlpha } from '../lib/pixels.mjs';
import { createRandom } from '../lib/rng.mjs';
import { PALETTE } from './palette.mjs';
import {
  BOWLING_CAMERA,
  GROUND,
  PITCH,
  pitchHalfWidthPixels,
  project,
  projectAtDepth,
  zAtScreenY,
} from './projection.mjs';

export const VIEW_WIDTH = 640;
export const VIEW_HEIGHT = 360;
export const HORIZON_Y = BOWLING_CAMERA.horizonY;

/** Seamless outfield tile for anywhere a full backdrop would be overkill. */
export function buildTurfTile() {
  const px = new Pixels(32, 32).fill(PALETTE.turf.mid);
  const rng = createRandom(0x7a5f);
  for (let i = 0; i < 90; i += 1) {
    const x = rng.int(0, 31);
    const y = rng.int(0, 31);
    px.plot(x, y, rng.next() > 0.5 ? PALETTE.turf.light : PALETTE.turf.dark);
  }
  for (let y = 0; y < 32; y += 8) px.hline(0, 31, y, withAlpha(PALETTE.turf.light, 0.18));
  return px;
}

export const STAND_HEIGHT = 56;

/**
 * Paint a terrace of stands and crowd starting at `top`.
 * Called with the full 640px width for backdrops so the crowd never shows a tiling
 * seam, and with 64px for the reusable tile export.
 */
function paintStand(px, x0, width, top, rng) {
  px.rect(x0, top, width, 6, PALETTE.stand.roof);
  px.hline(x0, x0 + width - 1, top + 6, PALETTE.ink.outline);

  for (let row = 0; row < 8; row += 1) {
    const y = top + 8 + row * 6;
    const tone = row % 2 === 0 ? PALETTE.stand.mid : PALETTE.stand.dark;
    px.rect(x0, y, width, 6, tone);
    px.hline(x0, x0 + width - 1, y + 5, PALETTE.stand.roof);
    for (let x = x0 + 1; x < x0 + width; x += 4) {
      if (rng.next() < 0.72) {
        px.rect(x, y + 1, 2, 3, rng.pick(PALETTE.crowd));
        px.plot(x, y, PALETTE.skin.light);
        px.plot(x + 1, y, PALETTE.skin.lightShade);
      }
    }
  }
}

/** Horizontally tileable terrace, for scenes that build their own stadium. */
export function buildStandTile() {
  const px = new Pixels(64, STAND_HEIGHT);
  paintStand(px, 0, 64, 0, createRandom(0x51a4));
  return px;
}

/** Organic blotch: several jittered overlapping ellipses instead of one clean one. */
function blotch(px, cx, cy, rx, ry, color, alpha, rng, count = 5) {
  for (let i = 0; i < count; i += 1) {
    const jx = cx + rng.signed(rx * 0.5);
    const jy = cy + rng.signed(ry * 0.5);
    const scale = 0.55 + rng.next() * 0.55;
    px.ellipse(jx, jy, rx * scale, ry * scale, withAlpha(color, alpha * (0.5 + rng.next() * 0.4)));
  }
}

function skyGradient(px) {
  // The stands cover the lower part of the sky, so the gradient is spread across the
  // strip that is actually visible rather than the full horizon distance.
  const visible = HORIZON_Y - STAND_HEIGHT + 8;
  for (let y = 0; y < HORIZON_Y; y += 1) {
    const t = Math.min(1, y / visible);
    const band =
      t < 0.35
        ? PALETTE.sky.high
        : t < 0.62
          ? PALETTE.sky.mid
          : t < 0.86
            ? PALETTE.sky.low
            : PALETTE.sky.haze;
    px.hline(0, VIEW_WIDTH - 1, y, band);
  }
  // Ordered dither across each band boundary softens the steps without gradients.
  const boundaries = [
    Math.round(visible * 0.35),
    Math.round(visible * 0.62),
    Math.round(visible * 0.86),
  ];
  const above = [PALETTE.sky.high, PALETTE.sky.mid, PALETTE.sky.low];
  boundaries.forEach((y, i) => {
    for (let x = 0; x < VIEW_WIDTH; x += 1) {
      if ((x + y) % 2 === 0) px.plot(x, y, above[i]);
      if ((x + y) % 4 === 0) px.plot(x, y + 1, above[i]);
    }
  });
}

/** End-on bowling camera: sky, stands, sightscreen, outfield and the pitch in perspective. */
export function buildBowlingView() {
  const px = new Pixels(VIEW_WIDTH, VIEW_HEIGHT);
  const rng = createRandom(0x2c19);
  skyGradient(px);

  paintStand(px, 0, VIEW_WIDTH, HORIZON_Y - STAND_HEIGHT, createRandom(0x51a4));

  // Sightscreen beyond the striker's end. The camera itself sits close behind the
  // bowler, so the bowler's own sightscreen is behind the lens and out of shot; this
  // is the far-end screen the batsman sights the ball against.
  px.rect(252, HORIZON_Y - 46, 136, 46, PALETTE.stand.sightscreen);
  px.rectOutline(252, HORIZON_Y - 46, 136, 46, PALETTE.ink.outline);
  px.rect(252, HORIZON_Y - 4, 136, 4, PALETTE.stand.roof);

  // Outfield. Mow bands are cut in world metres, so perspective compresses them for
  // free instead of being faked with a screen-space curve.
  for (let y = HORIZON_Y + 1; y < VIEW_HEIGHT; y += 1) {
    const z = zAtScreenY(y);
    const band = Math.floor((z + 200) / 9) % 2 === 0 ? PALETTE.turf.dark : PALETTE.turf.mid;
    px.hline(0, VIEW_WIDTH - 1, y, band);
  }
  // Broad sun/shade blotches first — an organic base layer under the fine speckle,
  // the difference between a flat dither and turf that actually looks mown and lived-on.
  for (let i = 0; i < 26; i += 1) {
    const x = rng.int(0, VIEW_WIDTH - 1);
    const y = rng.int(HORIZON_Y + 4, VIEW_HEIGHT - 1);
    const r = rng.int(30, 90);
    const tone = rng.next() > 0.5 ? PALETTE.turf.light : PALETTE.turf.deep;
    blotch(px, x, y, r, r * 0.45, tone, 0.16, rng, 4);
  }
  for (let i = 0; i < 1600; i += 1) {
    const y = rng.int(HORIZON_Y + 2, VIEW_HEIGHT - 1);
    const tone = rng.next();
    px.plot(
      rng.int(0, VIEW_WIDTH - 1),
      y,
      tone > 0.66 ? PALETTE.turf.light : tone > 0.33 ? PALETTE.turf.shade : PALETTE.turf.deep,
    );
  }
  // Two faint worn channels either side of the pitch, where batters actually run.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 260; i += 1) {
      const z = rng.next() * PITCH.lengthMetres;
      const p = project(side * (PITCH.halfWidthMetres + 0.35 + rng.next() * 0.3), 0, z);
      if (p.y < HORIZON_Y + 2 || p.y >= VIEW_HEIGHT) continue;
      px.plot(p.x + rng.signed(2), p.y, withAlpha(PALETTE.pitch.worn, 0.22));
    }
  }

  // Boundary rope, positioned by camera depth (not pitch z) since it runs all the
  // way round. It bows toward the viewer at the screen edges because square
  // boundaries are shorter than the straight ones.
  for (let x = 0; x < VIEW_WIDTH; x += 1) {
    const across = Math.abs(x - BOWLING_CAMERA.centerX) / BOWLING_CAMERA.centerX;
    const depth = GROUND.boundaryDepthMetres + GROUND.boundaryEdgeBulgeMetres * across * across;
    const ropeY = Math.round(projectAtDepth(0, 0, depth).y);
    px.plot(x, ropeY, PALETTE.ui.white);
    px.plot(x, ropeY + 1, PALETTE.kit.whiteShade);
  }

  // Pitch surface, drawn row by row from the projected half-width. Four tones instead
  // of two mown stripes, so the strip reads as cut grass with grain, not a flat ramp.
  const nearZ = -PITCH.squareOvershootMetres;
  const farZ = PITCH.lengthMetres + PITCH.squareOvershootMetres;
  const pitchTones = [
    PALETTE.pitch.light,
    PALETTE.pitch.mid,
    PALETTE.pitch.mid,
    PALETTE.pitch.worn,
  ];
  for (let y = HORIZON_Y + 1; y < VIEW_HEIGHT; y += 1) {
    const z = zAtScreenY(y);
    if (z < nearZ || z > farZ) continue;
    const hw = pitchHalfWidthPixels(z);
    // JS `%` doesn't wrap negatives to positive, and z runs negative just past the
    // striker's stumps (the overshoot zone) — normalise or this indexes undefined.
    const stripe =
      ((Math.floor(z * 3.4) % pitchTones.length) + pitchTones.length) % pitchTones.length;
    px.hline(Math.round(320 - hw), Math.round(320 + hw), y, pitchTones[stripe]);
    px.plot(Math.round(320 - hw), y, PALETTE.pitch.dark);
    px.plot(Math.round(320 + hw), y, PALETTE.pitch.dark);
  }
  const pitchTopY = Math.round(project(0, 0, farZ).y);
  for (let i = 0; i < 2400; i += 1) {
    const y = rng.int(pitchTopY, VIEW_HEIGHT - 1);
    const hw = pitchHalfWidthPixels(zAtScreenY(y));
    const tone = rng.next();
    px.plot(
      rng.int(Math.round(320 - hw + 1), Math.round(320 + hw - 1)),
      y,
      tone > 0.7 ? PALETTE.pitch.dark : tone > 0.4 ? PALETTE.pitch.light : PALETTE.pitch.worn,
    );
  }

  // Worn patches, organic rather than clean ellipses: a broad good-length scuff at
  // each end (bowlers repeat a length) and a tight footmark cluster right at the
  // bowling crease (where the front foot actually lands, delivery after delivery).
  for (const z of [4.2, 15.6]) {
    const p = project(0, 0, z);
    blotch(
      px,
      p.x,
      p.y,
      1.5 * p.pixelsPerMetre,
      0.4 * p.pixelsPerMetre,
      PALETTE.pitch.worn,
      0.55,
      rng,
      6,
    );
  }
  for (const z of [1.0, 19.0]) {
    const p = project(rng.signed(0.4), 0, z);
    blotch(
      px,
      p.x,
      p.y,
      0.55 * p.pixelsPerMetre,
      0.3 * p.pixelsPerMetre,
      PALETTE.pitch.dark,
      0.4,
      rng,
      4,
    );
  }

  const creaseLine = (z) => {
    const left = project(-PITCH.creaseHalfSpanMetres, 0, z);
    const right = project(PITCH.creaseHalfSpanMetres, 0, z);
    const y = Math.round(left.y);
    const thickness = Math.max(1, Math.round(left.pixelsPerMetre * 0.05));
    for (let t = 0; t < thickness; t += 1) {
      px.hline(Math.round(left.x), Math.round(right.x), y + t, PALETTE.pitch.crease);
    }
  };
  const returnCrease = (z) => {
    for (const side of [-1, 1]) {
      const from = project(side * PITCH.returnCreaseHalfWidthMetres, 0, z);
      const to = project(side * PITCH.returnCreaseHalfWidthMetres, 0, z - 1.32);
      px.line(from.x, from.y, to.x, to.y, PALETTE.pitch.crease);
    }
  };

  // Both ends: bowling crease through the stumps, popping crease in front of it.
  for (const stumpZ of [0, PITCH.lengthMetres]) {
    const towardCamera = stumpZ === 0 ? -1 : 1;
    creaseLine(stumpZ);
    creaseLine(stumpZ + towardCamera * -PITCH.poppingCreaseOffsetMetres);
    returnCrease(stumpZ + (towardCamera === -1 ? 1.32 : 0));
  }

  return px;
}

/** Top-down field camera used once the ball is in play. */
export function buildFieldView() {
  const px = new Pixels(VIEW_WIDTH, VIEW_HEIGHT).fill(PALETTE.turf.shade);
  const rng = createRandom(0x6d3b);
  const cx = 320;
  const cy = 180;
  const rx = 300;
  const ry = 168;

  const insideOval = (x, y, sx = 1) =>
    ((x - cx) * (x - cx)) / (rx * sx * (rx * sx)) + ((y - cy) * (y - cy)) / (ry * sx * (ry * sx)) <=
    1;

  for (let y = 0; y < VIEW_HEIGHT; y += 1) {
    for (let x = 0; x < VIEW_WIDTH; x += 1) {
      if (!insideOval(x, y)) continue;
      px.plot(x, y, Math.floor(x / 40) % 2 === 0 ? PALETTE.turf.mid : PALETTE.turf.dark);
    }
  }
  for (let i = 0; i < 2600; i += 1) {
    const x = rng.int(0, VIEW_WIDTH - 1);
    const y = rng.int(0, VIEW_HEIGHT - 1);
    if (insideOval(x, y)) px.plot(x, y, rng.next() > 0.5 ? PALETTE.turf.light : PALETTE.turf.deep);
  }

  const dashedEllipse = (scale, color, dash) => {
    for (let a = 0; a < 3600; a += 4) {
      const rad = (a / 10) * (Math.PI / 180);
      if (dash > 1 && Math.floor(a / 40) % dash === 0) continue;
      const x = cx + Math.cos(rad) * rx * scale;
      const y = cy + Math.sin(rad) * ry * scale;
      px.plot(x, y, color);
      px.plot(x, y + 1, color);
    }
  };
  dashedEllipse(1, PALETTE.ui.white, 1);
  dashedEllipse(0.98, withAlpha(PALETTE.ink.outline, 0.35), 1);
  dashedEllipse(0.5, withAlpha(PALETTE.ui.white, 0.55), 3);

  // Pitch strip.
  px.rect(cx - 13, cy - 62, 26, 124, PALETTE.pitch.mid);
  for (let i = 0; i < 500; i += 1) {
    px.plot(
      rng.int(cx - 12, cx + 12),
      rng.int(cy - 61, cy + 61),
      rng.next() > 0.5 ? PALETTE.pitch.light : PALETTE.pitch.dark,
    );
  }
  px.rectOutline(cx - 13, cy - 62, 26, 124, PALETTE.pitch.dark);
  for (const y of [cy - 50, cy + 50]) {
    px.hline(cx - 17, cx + 17, y, PALETTE.pitch.crease);
    px.vline(cx - 9, y - 6, y + 6, PALETTE.pitch.crease);
    px.vline(cx + 9, y - 6, y + 6, PALETTE.pitch.crease);
  }
  px.ellipse(cx, cy - 20, 7, 12, withAlpha(PALETTE.pitch.worn, 0.5));
  px.ellipse(cx, cy + 20, 7, 12, withAlpha(PALETTE.pitch.worn, 0.5));

  return px;
}

/** Standalone top-down strip for the practice-nets / debug camera. */
export function buildPitchStrip() {
  const W = 64;
  const H = 256;
  const px = new Pixels(W, H).fill(PALETTE.pitch.mid);
  const rng = createRandom(0x1f77);
  for (let i = 0; i < 1800; i += 1) {
    px.plot(
      rng.int(0, W - 1),
      rng.int(0, H - 1),
      rng.next() > 0.5 ? PALETTE.pitch.light : PALETTE.pitch.dark,
    );
  }
  px.rectOutline(0, 0, W, H, PALETTE.pitch.dark);
  for (const y of [26, H - 27]) {
    px.hline(2, W - 3, y, PALETTE.pitch.crease);
    px.vline(18, y - 10, y + 10, PALETTE.pitch.crease);
    px.vline(W - 19, y - 10, y + 10, PALETTE.pitch.crease);
  }
  px.ellipse(32, 96, 10, 18, withAlpha(PALETTE.pitch.worn, 0.5));
  px.ellipse(32, H - 96, 10, 18, withAlpha(PALETTE.pitch.worn, 0.5));
  return px;
}
