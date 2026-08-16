// HUD chrome: nine-slice panel, icon set and the batting timing meter.

import { Pixels, withAlpha } from '../lib/pixels.mjs';
import { PALETTE } from './palette.mjs';

export const PANEL_CORNER = 8;

/** 24x24 nine-slice: 8px corners, 8px stretchable centre. */
export function buildPanel() {
  const S = PANEL_CORNER * 3;
  const px = new Pixels(S, S);
  px.rect(0, 0, S, S, PALETTE.ui.panel);
  px.rect(1, 1, S - 2, S - 2, PALETTE.ui.panel);
  px.rectOutline(0, 0, S, S, PALETTE.ui.border);
  px.rectOutline(1, 1, S - 2, S - 2, PALETTE.ui.panelLow);
  // Bevel: lit top/left, shadowed bottom/right.
  px.hline(2, S - 3, 2, PALETTE.ui.panelHi);
  px.vline(2, 2, S - 3, PALETTE.ui.panelHi);
  px.hline(2, S - 3, S - 3, PALETTE.ui.panelLow);
  px.vline(S - 3, 2, S - 3, PALETTE.ui.panelLow);
  return px;
}

const ICON = 16;

function icon(draw) {
  const px = new Pixels(ICON, ICON);
  draw(px);
  return px;
}

export function buildIcons() {
  const ink = PALETTE.ui.ink;
  const dim = PALETTE.ui.inkDim;

  const wicket = icon((px) => {
    [4, 8, 12].forEach((x) => px.rect(x - 1, 4, 2, 9, ink));
    px.rect(3, 2, 4, 2, dim);
    px.rect(9, 2, 4, 2, dim);
    px.hline(2, 13, 13, dim);
  });

  const ball = icon((px) => {
    px.disc(8, 8, 5, PALETTE.ball.redDark);
    px.disc(7, 7, 4, PALETTE.ball.red);
    px.line(4, 10, 12, 6, PALETTE.ball.seam);
    px.plot(6, 6, PALETTE.ball.redLight);
  });

  const bat = icon((px) => {
    px.capsule(11, 2, 8, 6, 1.2, 1.2, PALETTE.bat.grip);
    px.capsule(8, 6, 4, 13, 2.4, 2.6, PALETTE.bat.willow);
    px.capsule(9, 7, 5, 13, 1, 1, PALETTE.bat.willowShade);
  });

  const helmet = icon((px) => {
    px.disc(8, 7, 5, PALETTE.helmet.navy);
    px.rect(9, 3, 5, 2, PALETTE.helmet.navyShade);
    px.hline(8, 12, 8, PALETTE.helmet.grille);
    px.hline(8, 12, 10, PALETTE.helmet.grille);
  });

  const glove = icon((px) => {
    px.rect(4, 6, 8, 7, PALETTE.kit.glove);
    px.rect(4, 4, 2, 3, PALETTE.kit.glove);
    px.rect(7, 3, 2, 4, PALETTE.kit.glove);
    px.rect(10, 4, 2, 3, PALETTE.kit.glove);
    px.hline(4, 11, 12, PALETTE.kit.gloveShade);
  });

  const target = icon((px) => {
    for (let a = 0; a < 360; a += 8) {
      const r = (a * Math.PI) / 180;
      px.plot(8 + Math.cos(r) * 6, 8 + Math.sin(r) * 4, ink);
    }
    px.hline(5, 11, 8, PALETTE.ui.accent);
    px.vline(8, 5, 11, PALETTE.ui.accent);
  });

  const chevronUp = icon((px) => {
    px.line(3, 10, 8, 5, ink);
    px.line(8, 5, 13, 10, ink);
    px.line(3, 12, 8, 7, dim);
    px.line(8, 7, 13, 12, dim);
  });

  const chevronDown = icon((px) => {
    px.line(3, 5, 8, 10, ink);
    px.line(8, 10, 13, 5, ink);
    px.line(3, 3, 8, 8, dim);
    px.line(8, 8, 13, 3, dim);
  });

  const pause = icon((px) => {
    px.rect(4, 3, 3, 10, ink);
    px.rect(9, 3, 3, 10, ink);
  });

  const boundary = icon((px) => {
    for (let x = 1; x < 15; x += 1)
      px.plot(x, 11 - Math.round(Math.sin((x / 14) * Math.PI) * 5), ink);
    px.hline(1, 14, 13, dim);
  });

  return [
    { name: 'icon.wicket', pixels: wicket },
    { name: 'icon.ball', pixels: ball },
    { name: 'icon.bat', pixels: bat },
    { name: 'icon.helmet', pixels: helmet },
    { name: 'icon.glove', pixels: glove },
    { name: 'icon.target', pixels: target },
    { name: 'icon.chevronUp', pixels: chevronUp },
    { name: 'icon.chevronDown', pixels: chevronDown },
    { name: 'icon.pause', pixels: pause },
    { name: 'icon.boundary', pixels: boundary },
  ];
}

/**
 * Timing meter. Zone widths mirror the grading bands in master plan §13.5, so the
 * art and the tuning table stay describing the same thing.
 */
export function buildTimingMeter() {
  const W = 128;
  const H = 14;
  const px = new Pixels(W, H);
  px.rect(0, 0, W, H, PALETTE.ui.panel);
  px.rectOutline(0, 0, W, H, PALETTE.ui.border);

  const zones = [
    [0.0, 0.16, PALETTE.ui.warn],
    [0.16, 0.32, '#dd8844'],
    [0.32, 0.42, PALETTE.ui.accent],
    [0.42, 0.58, PALETTE.ui.good],
    [0.58, 0.68, PALETTE.ui.accent],
    [0.68, 0.84, '#dd8844'],
    [0.84, 1.0, PALETTE.ui.warn],
  ];
  for (const [from, to, color] of zones) {
    px.rect(Math.round(2 + from * (W - 4)), 2, Math.round((to - from) * (W - 4)), H - 4, color);
  }
  px.hline(2, W - 3, 2, withAlpha(PALETTE.ui.white, 0.35));
  px.hline(2, W - 3, H - 3, withAlpha(PALETTE.ink.night, 0.35));

  const needle = new Pixels(5, 20);
  needle.rect(2, 0, 1, 20, PALETTE.ui.white);
  needle.rect(1, 0, 3, 3, PALETTE.ui.white);
  needle.rect(1, 17, 3, 3, PALETTE.ui.white);
  needle.outline(PALETTE.ink.outline);

  return { meter: px, needle };
}
