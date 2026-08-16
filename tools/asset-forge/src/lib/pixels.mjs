// Tiny software pixel surface. Everything the art pipeline draws goes through here
// so every asset is produced by deterministic integer maths.

/** @typedef {[number, number, number, number]} Rgba */

const colorCache = new Map();

/**
 * @param {string | Rgba} color `#rgb`, `#rrggbb`, `#rrggbbaa`, or an RGBA tuple.
 * @returns {Rgba}
 */
export function parseColor(color) {
  if (Array.isArray(color)) return color;
  const cached = colorCache.get(color);
  if (cached) return cached;

  let hex = color.replace('#', '');
  if (hex.length === 3) hex = hex.replace(/./g, (c) => c + c);
  if (hex.length === 6) hex += 'ff';
  const value = /** @type {Rgba} */ ([
    parseInt(hex.slice(0, 2), 16),
    parseInt(hex.slice(2, 4), 16),
    parseInt(hex.slice(4, 6), 16),
    parseInt(hex.slice(6, 8), 16),
  ]);
  colorCache.set(color, value);
  return value;
}

/** @param {string | Rgba} color @param {number} alpha 0..1 */
export function withAlpha(color, alpha) {
  const [r, g, b] = parseColor(color);
  return /** @type {Rgba} */ ([r, g, b, Math.max(0, Math.min(255, Math.round(alpha * 255)))]);
}

/** @param {string | Rgba} color @param {number} amount -1..1 */
export function shade(color, amount) {
  const [r, g, b, a] = parseColor(color);
  const mix = (channel) => {
    const target = amount < 0 ? 0 : 255;
    return Math.round(channel + (target - channel) * Math.abs(amount));
  };
  return /** @type {Rgba} */ ([mix(r), mix(g), mix(b), a]);
}

const DEG = Math.PI / 180;

/** Polar helper: angle 0 points down (+y), positive rotates toward +x. */
export function polar(length, angleDegrees) {
  const a = angleDegrees * DEG;
  return { x: Math.sin(a) * length, y: Math.cos(a) * length };
}

export class Pixels {
  /** @param {number} width @param {number} height */
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.data = new Uint8Array(width * height * 4);
  }

  /** @param {number} x @param {number} y */
  inside(x, y) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  /** Source-over blend of a single pixel. */
  plot(x, y, color) {
    const px = Math.round(x);
    const py = Math.round(y);
    if (!this.inside(px, py)) return;
    const [r, g, b, a] = parseColor(color);
    if (a === 0) return;
    const i = (py * this.width + px) * 4;
    if (a === 255) {
      this.data[i] = r;
      this.data[i + 1] = g;
      this.data[i + 2] = b;
      this.data[i + 3] = 255;
      return;
    }
    const sa = a / 255;
    const da = this.data[i + 3] / 255;
    const outA = sa + da * (1 - sa);
    if (outA === 0) return;
    this.data[i] = Math.round((r * sa + this.data[i] * da * (1 - sa)) / outA);
    this.data[i + 1] = Math.round((g * sa + this.data[i + 1] * da * (1 - sa)) / outA);
    this.data[i + 2] = Math.round((b * sa + this.data[i + 2] * da * (1 - sa)) / outA);
    this.data[i + 3] = Math.round(outA * 255);
  }

  /** Overwrite (no blending) — used for erasing back to transparent. */
  set(x, y, color) {
    const px = Math.round(x);
    const py = Math.round(y);
    if (!this.inside(px, py)) return;
    const [r, g, b, a] = parseColor(color);
    const i = (py * this.width + px) * 4;
    this.data[i] = r;
    this.data[i + 1] = g;
    this.data[i + 2] = b;
    this.data[i + 3] = a;
  }

  /** @returns {Rgba} */
  get(x, y) {
    if (!this.inside(x, y)) return [0, 0, 0, 0];
    const i = (y * this.width + x) * 4;
    return [this.data[i], this.data[i + 1], this.data[i + 2], this.data[i + 3]];
  }

  opaque(x, y) {
    return this.get(x, y)[3] > 8;
  }

  fill(color) {
    this.rect(0, 0, this.width, this.height, color);
    return this;
  }

  rect(x, y, w, h, color) {
    for (let py = y; py < y + h; py += 1) {
      for (let px = x; px < x + w; px += 1) this.plot(px, py, color);
    }
    return this;
  }

  rectOutline(x, y, w, h, color) {
    this.hline(x, x + w - 1, y, color);
    this.hline(x, x + w - 1, y + h - 1, color);
    this.vline(x, y, y + h - 1, color);
    this.vline(x + w - 1, y, y + h - 1, color);
    return this;
  }

  hline(x0, x1, y, color) {
    const from = Math.min(x0, x1);
    const to = Math.max(x0, x1);
    for (let x = from; x <= to; x += 1) this.plot(x, y, color);
    return this;
  }

  vline(x, y0, y1, color) {
    const from = Math.min(y0, y1);
    const to = Math.max(y0, y1);
    for (let y = from; y <= to; y += 1) this.plot(x, y, color);
    return this;
  }

  line(x0, y0, x1, y1, color) {
    let x = Math.round(x0);
    let y = Math.round(y0);
    const ex = Math.round(x1);
    const ey = Math.round(y1);
    const dx = Math.abs(ex - x);
    const dy = -Math.abs(ey - y);
    const sx = x < ex ? 1 : -1;
    const sy = y < ey ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.plot(x, y, color);
      if (x === ex && y === ey) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
    return this;
  }

  disc(cx, cy, radius, color) {
    const r = Math.max(0.4, radius);
    const min = Math.floor(-r);
    const max = Math.ceil(r);
    for (let dy = min; dy <= max; dy += 1) {
      for (let dx = min; dx <= max; dx += 1) {
        if (dx * dx + dy * dy <= r * r) this.plot(cx + dx, cy + dy, color);
      }
    }
    return this;
  }

  ellipse(cx, cy, rx, ry, color) {
    for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy += 1) {
      for (let dx = -Math.ceil(rx); dx <= Math.ceil(rx); dx += 1) {
        if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1) this.plot(cx + dx, cy + dy, color);
      }
    }
    return this;
  }

  /** Tapered capsule — the workhorse for limbs, bats and stumps. */
  capsule(x0, y0, x1, y1, r0, r1, color) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(2, Math.ceil(dist * 2));
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      this.disc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r0 + (r1 - r0) * t, color);
    }
    return this;
  }

  /** @param {{x:number,y:number}[]} points */
  polygon(points, color) {
    const ys = points.map((p) => p.y);
    const top = Math.floor(Math.min(...ys));
    const bottom = Math.ceil(Math.max(...ys));
    for (let y = top; y <= bottom; y += 1) {
      const crossings = [];
      for (let i = 0; i < points.length; i += 1) {
        const a = points[i];
        const b = points[(i + 1) % points.length];
        if (a.y === b.y) continue;
        const lo = Math.min(a.y, b.y);
        const hi = Math.max(a.y, b.y);
        if (y + 0.5 < lo || y + 0.5 >= hi) continue;
        crossings.push(a.x + ((y + 0.5 - a.y) / (b.y - a.y)) * (b.x - a.x));
      }
      crossings.sort((p, q) => p - q);
      for (let i = 0; i + 1 < crossings.length; i += 2) {
        this.hline(Math.round(crossings[i]), Math.round(crossings[i + 1]), y, color);
      }
    }
    return this;
  }

  /** @param {Pixels} src */
  blit(src, dx, dy) {
    for (let y = 0; y < src.height; y += 1) {
      for (let x = 0; x < src.width; x += 1) {
        const [r, g, b, a] = src.get(x, y);
        if (a > 0) this.plot(dx + x, dy + y, [r, g, b, a]);
      }
    }
    return this;
  }

  sub(x, y, w, h) {
    const out = new Pixels(w, h);
    for (let py = 0; py < h; py += 1) {
      for (let px = 0; px < w; px += 1) out.set(px, py, this.get(x + px, y + py));
    }
    return out;
  }

  mirrorX() {
    const out = new Pixels(this.width, this.height);
    for (let y = 0; y < this.height; y += 1) {
      for (let x = 0; x < this.width; x += 1) out.set(this.width - 1 - x, y, this.get(x, y));
    }
    return out;
  }

  /** Chunky 1px silhouette outline — the signature look of 16-bit sports sprites. */
  outline(color, { diagonal = false } = {}) {
    const neighbours = diagonal
      ? [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ]
      : [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ];
    const additions = [];
    for (let y = 0; y < this.height; y += 1) {
      for (let x = 0; x < this.width; x += 1) {
        if (this.opaque(x, y)) continue;
        if (neighbours.some(([nx, ny]) => this.opaque(x + nx, y + ny))) additions.push([x, y]);
      }
    }
    for (const [x, y] of additions) this.set(x, y, color);
    return this;
  }

  scale(factor) {
    const out = new Pixels(this.width * factor, this.height * factor);
    for (let y = 0; y < out.height; y += 1) {
      for (let x = 0; x < out.width; x += 1) {
        out.set(x, y, this.get(Math.floor(x / factor), Math.floor(y / factor)));
      }
    }
    return out;
  }
}
