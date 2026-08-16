import { describe, expect, it } from 'vitest';
import { resolveShot } from '../src/index.js';

describe('shot resolution', () => {
  it('rewards exact timing with a boundary', () => {
    expect(
      resolveShot(9.8, 0.6, { style: 'frontFoot', direction: 'offSide', lofted: false }),
    ).toMatchObject({ quality: 'perfect', runs: 4 });
  });

  it('makes a lofted perfect shot a six', () => {
    expect(
      resolveShot(9.8, 0.6, { style: 'frontFoot', direction: 'straight', lofted: true }),
    ).toMatchObject({ quality: 'perfect', runs: 6 });
  });

  it('creates an edge on a late off-side shot', () => {
    expect(
      resolveShot(11.4, 0.6, { style: 'backFoot', direction: 'offSide', lofted: false }),
    ).toMatchObject({ quality: 'edge', runs: 1 });
  });
});
