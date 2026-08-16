import { describe, expect, it } from 'vitest';
import { FixedStepClock } from '../src/index.js';

describe('FixedStepClock', () => {
  it('runs the same ticks for different host frame patterns', () => {
    const first = new FixedStepClock(120);
    const second = new FixedStepClock(120);
    let firstTicks = 0;
    let secondTicks = 0;

    for (let index = 0; index < 60; index += 1)
      first.advance(1 / 60, () => {
        firstTicks += 1;
      });
    for (let index = 0; index < 120; index += 1)
      second.advance(1 / 120, () => {
        secondTicks += 1;
      });

    expect(firstTicks).toBe(120);
    expect(secondTicks).toBe(120);
  });
});
