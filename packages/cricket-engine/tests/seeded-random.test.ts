import { describe, expect, it } from 'vitest';
import { SeededRandom } from '../src/index.js';

describe('SeededRandom', () => {
  it('produces the same sequence for the same seed', () => {
    const first = new SeededRandom(58_291_031);
    const second = new SeededRandom(58_291_031);
    expect([first.nextFloat(), first.nextFloat(), first.nextInt(1, 6)]).toEqual([
      second.nextFloat(),
      second.nextFloat(),
      second.nextInt(1, 6),
    ]);
  });
});
