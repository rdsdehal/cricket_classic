import type { Vec3 } from '../math/vec3.js';

export interface BatContactInput {
  ball: Vec3;
  batCentre: Vec3;
  lofted: boolean;
  direction: -1 | 0 | 1;
}

export interface BatContactResult {
  connected: boolean;
  quality: 'perfect' | 'good' | 'edge' | 'miss';
  outgoingVelocity: Vec3 | null;
  runs: 0 | 1 | 2 | 4 | 6;
}

/** Pure 3D bat-zone contact. The renderer supplies world-space bat and ball centres. */
export function resolveBatContact(input: BatContactInput): BatContactResult {
  const lateral = input.ball.x - input.batCentre.x;
  const longitudinal = input.ball.z - input.batCentre.z;
  const height = input.ball.y - input.batCentre.y;
  const distance = Math.hypot(lateral, longitudinal, height * 0.8);
  if (distance > 1.05 || input.ball.y > 1.55) {
    return { connected: false, quality: 'miss', outgoingVelocity: null, runs: 0 };
  }
  const quality = distance < 0.32 ? 'perfect' : distance < 0.66 ? 'good' : 'edge';
  const speed = quality === 'perfect' ? 30 : quality === 'good' ? 20 : 11;
  const lift = input.lofted ? 13 : quality === 'perfect' ? 4.5 : 2.2;
  return {
    connected: true,
    quality,
    outgoingVelocity: { x: input.direction * speed * 0.58, y: lift, z: speed },
    runs: quality === 'perfect' ? (input.lofted ? 6 : 4) : quality === 'good' ? 2 : 1,
  };
}
