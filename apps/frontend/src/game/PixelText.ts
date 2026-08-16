import Phaser from 'phaser';

/**
 * Renderer for the generated 5x7 scoreboard typeface.
 *
 * The font ships as a plain 8x8 spritesheet of white glyphs (ASCII 32..95 in code
 * order) rather than a Phaser bitmap-font descriptor, so one texture can be tinted
 * per use — amber for the scoreboard, white for HUD labels, dim for inactive rows.
 */

const CHAR_START = 32;
const CHAR_END = 95;
const GLYPH_ADVANCE = 6;
const LINE_ADVANCE = 9;

export interface PixelTextOptions {
  /** Integer upscale of the 8px cell. */
  scale?: number;
  color?: number;
  /** Draw a 1px offset copy underneath for contrast over busy backdrops. */
  shadow?: boolean;
  shadowColor?: number;
}

export class PixelText extends Phaser.GameObjects.Container {
  private readonly pixelScale: number;
  private readonly color: number;
  private readonly shadow: boolean;
  private readonly shadowColor: number;
  private value = '';

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    text = '',
    options: PixelTextOptions = {},
  ) {
    super(scene, x, y);
    this.pixelScale = options.scale ?? 1;
    this.color = options.color ?? 0xffffff;
    this.shadow = options.shadow ?? false;
    this.shadowColor = options.shadowColor ?? 0x000000;
    scene.add.existing(this);
    this.setText(text);
  }

  get text(): string {
    return this.value;
  }

  setText(value: string): this {
    if (value === this.value && this.list.length > 0) return this;
    this.value = value;
    this.removeAll(true);

    const step = GLYPH_ADVANCE * this.pixelScale;
    let column = 0;
    let line = 0;

    for (const char of value.toUpperCase()) {
      if (char === '\n') {
        line += 1;
        column = 0;
        continue;
      }
      const code = char.charCodeAt(0);
      // Unsupported characters fall back to a space rather than a missing glyph box.
      const frame = code >= CHAR_START && code <= CHAR_END ? code - CHAR_START : 0;
      if (frame !== 0) {
        const x = column * step;
        const y = line * LINE_ADVANCE * this.pixelScale;
        if (this.shadow) {
          const back = this.scene.add.image(
            x + this.pixelScale,
            y + this.pixelScale,
            'font',
            frame,
          );
          back.setOrigin(0, 0).setScale(this.pixelScale).setTint(this.shadowColor);
          this.add(back);
        }
        const glyph = this.scene.add.image(x, y, 'font', frame);
        glyph.setOrigin(0, 0).setScale(this.pixelScale).setTint(this.color);
        this.add(glyph);
      }
      column += 1;
    }
    return this;
  }

  /** Rendered width in pixels, useful for right-aligning scoreboard columns. */
  get textWidth(): number {
    const longestLine = this.value.split('\n').reduce((max, line) => Math.max(max, line.length), 0);
    return longestLine * GLYPH_ADVANCE * this.pixelScale;
  }
}
