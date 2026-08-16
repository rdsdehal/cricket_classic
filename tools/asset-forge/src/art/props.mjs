// Props: ball depth frames, stumps, contact shadows and the delivery target marker.

import { Pixels, withAlpha } from '../lib/pixels.mjs';
import { PALETTE } from './palette.mjs';

const WOOD = '#ddbb88';
const WOOD_SHADE = '#aa8855';
const WOOD_DARK = '#886644';

/**
 * Five ball sizes double as a cheap depth cue: the renderer picks a frame from the
 * ball's simulated z, so a ball leaving the hand genuinely grows as it arrives.
 */
export function buildBall() {
  const radii = [1.2, 1.8, 2.4, 3.1, 3.8];
  return radii.map((r, index) => {
    const px = new Pixels(10, 10);
    px.disc(5, 5, r + 0.4, PALETTE.ball.redDark);
    px.disc(4.7, 4.7, r, PALETTE.ball.red);
    if (r >= 2.4) {
      px.plot(4, 4, PALETTE.ball.redLight);
      px.line(5 - r, 5 + 1, 5 + r, 5 - 1, withAlpha(PALETTE.ball.seam, 0.85));
    } else {
      px.plot(4, 4, PALETTE.ball.redLight);
    }
    px.outline(PALETTE.ink.outline);
    return { name: `ball.${index}`, pixels: px };
  });
}

function drawStump(px, x, topY, baseY, lean = 0) {
  const drift = (y) => x + ((baseY - y) / (baseY - topY)) * lean;
  for (let y = topY; y <= baseY; y += 1) {
    const cx = drift(y);
    px.hline(Math.round(cx - 1), Math.round(cx + 1), y, WOOD);
    px.plot(Math.round(cx + 1), y, WOOD_SHADE);
  }
  px.hline(Math.round(drift(topY) - 1), Math.round(drift(topY) + 1), topY, '#ffddaa');
}

function drawBail(px, x, y, angle = 0) {
  const dx = Math.cos(angle) * 3.5;
  const dy = Math.sin(angle) * 3.5;
  px.capsule(x - dx, y - dy, x + dx, y + dy, 1, 1, WOOD);
  px.disc(x - dx, y - dy, 1, WOOD_DARK);
  px.disc(x + dx, y + dy, 1, WOOD_DARK);
}

export function buildStumps() {
  const W = 32;
  const H = 48;
  const TOP = 16;
  const BASE = 44;
  const xs = [10, 16, 22];

  const cell = (draw) => {
    const px = new Pixels(W, H);
    draw(px);
    px.outline(PALETTE.ink.outline);
    return px;
  };

  const intact = cell((px) => {
    xs.forEach((x) => drawStump(px, x, TOP, BASE));
    drawBail(px, 13, TOP - 2);
    drawBail(px, 19, TOP - 2);
  });

  const bailLeft = cell((px) => {
    xs.forEach((x, i) => drawStump(px, x, TOP, BASE, i === 0 ? -2 : 0));
    drawBail(px, 8, TOP - 6, -0.9);
    drawBail(px, 19, TOP - 2);
  });

  const bailRight = cell((px) => {
    xs.forEach((x, i) => drawStump(px, x, TOP, BASE, i === 2 ? 2 : 0));
    drawBail(px, 13, TOP - 2);
    drawBail(px, 25, TOP - 6, 0.9);
  });

  const shattered = cell((px) => {
    drawStump(px, 9, TOP + 3, BASE, -5);
    drawStump(px, 16, TOP + 1, BASE, 1);
    drawStump(px, 23, TOP + 3, BASE, 5);
    drawBail(px, 5, TOP - 8, -1.2);
    drawBail(px, 27, TOP - 9, 1.1);
  });

  return [
    { name: 'stumps.intact', pixels: intact },
    { name: 'stumps.bailLeft', pixels: bailLeft },
    { name: 'stumps.bailRight', pixels: bailRight },
    { name: 'stumps.shattered', pixels: shattered },
  ];
}

/** Soft contact shadows in four sizes — one per depth band. */
export function buildShadows() {
  const sizes = [
    [11, 4],
    [8, 3],
    [6, 2.4],
    [4, 1.6],
  ];
  return sizes.map(([rx, ry], index) => {
    const px = new Pixels(26, 12);
    px.ellipse(13, 6, rx, ry, withAlpha(PALETTE.ink.shadow, 0.34));
    px.ellipse(13, 6, rx * 0.62, ry * 0.62, withAlpha(PALETTE.ink.shadow, 0.22));
    return { name: `shadow.${index}`, pixels: px };
  });
}

/** Line/length target marker the bowler steers before release. */
export function buildMarker() {
  const make = (scale, color) => {
    const px = new Pixels(28, 14);
    px.ellipse(14, 7, 10 * scale, 4.4 * scale, withAlpha(color, 0.18));
    for (let a = 0; a < 360; a += 6) {
      const rad = (a * Math.PI) / 180;
      px.plot(14 + Math.cos(rad) * 10 * scale, 7 + Math.sin(rad) * 4.4 * scale, color);
    }
    px.hline(11, 17, 7, color);
    px.vline(14, 5, 9, color);
    return px;
  };
  return [
    { name: 'marker.idle', pixels: make(1, PALETTE.ui.accent) },
    { name: 'marker.pulse', pixels: make(0.82, PALETTE.ui.white) },
  ];
}
