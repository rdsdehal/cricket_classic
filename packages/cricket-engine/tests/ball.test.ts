import { describe, expect, it } from 'vitest';
import { createReleasedBall, stepBall, vec3 } from '../src/index.js';

const simulateUntilBounce = (restitution = 0.52) => {
  let ball = createReleasedBall(vec3(0, 2, -8), vec3(0.4, 1, 22));
  for (let index = 0; index < 2_000; index += 1) {
    const result = stepBall(ball, 1 / 120, {
      gravityMetresPerSecondSquared: 9.81,
      pitchHeightMetres: 0,
      restitution,
      longitudinalRetention: 0.88,
    });
    ball = result.state;
    if (result.bounced) return ball;
  }
  throw new Error('Ball did not bounce');
};

describe('ball simulation', () => {
  it('is repeatable for identical inputs', () => {
    expect(simulateUntilBounce()).toEqual(simulateUntilBounce());
  });

  it('accelerates downward under gravity', () => {
    const initial = createReleasedBall(vec3(0, 2, -8), vec3(0, 3, 22));
    expect(stepBall(initial, 1 / 120).state.velocity.y).toBeLessThan(initial.velocity.y);
  });

  it('bounces once at the pitch plane with upward velocity', () => {
    const bounced = simulateUntilBounce();
    expect(bounced.position.y).toBe(0);
    expect(bounced.velocity.y).toBeGreaterThan(0);
    expect(bounced.bounceCount).toBe(1);
  });

  it('uses restitution to control bounce height', () => {
    expect(simulateUntilBounce(0.8).velocity.y).toBeGreaterThan(
      simulateUntilBounce(0.3).velocity.y,
    );
  });
});
