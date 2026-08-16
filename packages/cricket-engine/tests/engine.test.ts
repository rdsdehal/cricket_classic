import { describe, expect, it } from 'vitest';
import { ENGINE_VERSION } from '../src/index.js';

describe('cricket engine foundation', () => {
  it('exposes a versioned public API', () => {
    expect(ENGINE_VERSION).toBe('0.1.0');
  });
});
