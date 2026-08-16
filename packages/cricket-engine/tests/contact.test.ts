import { describe, expect, it } from 'vitest';
import { resolveBatContact } from '../src/index.js';

describe('3D bat contact', () => {
  it('returns a boundary launch for centre-bat contact', () => {
    expect(
      resolveBatContact({
        ball: { x: 0, y: 0.8, z: 0.7 },
        batCentre: { x: 0, y: 0.8, z: 0.7 },
        lofted: false,
        direction: 0,
      }),
    ).toMatchObject({ connected: true, quality: 'perfect', runs: 4 });
  });

  it('misses when ball is outside the bat zone', () => {
    expect(
      resolveBatContact({
        ball: { x: 4, y: 0.8, z: 0.7 },
        batCentre: { x: 0, y: 0.8, z: 0.7 },
        lofted: false,
        direction: 0,
      }),
    ).toMatchObject({ connected: false, quality: 'miss' });
  });
});
