// Fixed-cell sprite sheet packing + Phaser-friendly atlas metadata.

import { Pixels } from './pixels.mjs';

/**
 * @param {{name: string, pixels: Pixels}[]} frames
 * @param {{columns?: number}} [options]
 */
export function packSheet(frames, { columns } = {}) {
  if (frames.length === 0) throw new Error('packSheet requires at least one frame');
  const cellWidth = frames[0].pixels.width;
  const cellHeight = frames[0].pixels.height;
  const cols = columns ?? Math.min(8, frames.length);
  const rows = Math.ceil(frames.length / cols);

  const sheet = new Pixels(cols * cellWidth, rows * cellHeight);
  frames.forEach((frame, index) => {
    if (frame.pixels.width !== cellWidth || frame.pixels.height !== cellHeight) {
      throw new Error(`frame "${frame.name}" has a mismatched cell size`);
    }
    const col = index % cols;
    const row = Math.floor(index / cols);
    sheet.blit(frame.pixels, col * cellWidth, row * cellHeight);
  });

  return {
    pixels: sheet,
    meta: {
      frameWidth: cellWidth,
      frameHeight: cellHeight,
      columns: cols,
      rows,
      frameCount: frames.length,
      frameNames: frames.map((frame) => frame.name),
    },
  };
}

/**
 * Turn a list of named animation clips into a flat frame list plus an animation map
 * of absolute frame indices.
 * @param {{name: string, frameRate: number, repeat?: number, frames: Pixels[]}[]} clips
 */
export function buildClips(clips) {
  /** @type {{name: string, pixels: Pixels}[]} */
  const frames = [];
  /** @type {Record<string, {frames: number[], frameRate: number, repeat: number}>} */
  const animations = {};

  for (const clip of clips) {
    const indices = [];
    clip.frames.forEach((pixels, i) => {
      indices.push(frames.length);
      frames.push({ name: `${clip.name}.${i}`, pixels });
    });
    animations[clip.name] = {
      frames: indices,
      frameRate: clip.frameRate,
      repeat: clip.repeat ?? -1,
    };
  }

  return { frames, animations };
}
