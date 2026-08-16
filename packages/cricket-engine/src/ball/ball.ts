import { addVec3, scaleVec3, type Vec3 } from '../math/vec3.js';

export type BallPhase = 'airbornePreBounce' | 'bounced';

export interface BallState {
  position: Vec3;
  velocity: Vec3;
  ageSeconds: number;
  bounceCount: number;
  phase: BallPhase;
}

export interface BallConfig {
  gravityMetresPerSecondSquared: number;
  pitchHeightMetres: number;
  restitution: number;
  longitudinalRetention: number;
}

export interface BallEvent {
  type: 'BallReleased' | 'BallBounced';
  tick: number;
  position: Vec3;
}

export const DEFAULT_BALL_CONFIG: BallConfig = {
  gravityMetresPerSecondSquared: 9.81,
  pitchHeightMetres: 0,
  restitution: 0.52,
  longitudinalRetention: 0.88,
};

export function createReleasedBall(position: Vec3, velocity: Vec3): BallState {
  return {
    position: { ...position },
    velocity: { ...velocity },
    ageSeconds: 0,
    bounceCount: 0,
    phase: 'airbornePreBounce',
  };
}

export function stepBall(
  state: BallState,
  deltaSeconds: number,
  config = DEFAULT_BALL_CONFIG,
): {
  state: BallState;
  bounced: boolean;
} {
  const velocity = {
    ...state.velocity,
    y: state.velocity.y - config.gravityMetresPerSecondSquared * deltaSeconds,
  };
  const position = addVec3(state.position, scaleVec3(velocity, deltaSeconds));
  let bounced = false;

  if (state.bounceCount === 0 && position.y <= config.pitchHeightMetres) {
    position.y = config.pitchHeightMetres;
    velocity.y = Math.abs(velocity.y) * config.restitution;
    velocity.x *= config.longitudinalRetention;
    velocity.z *= config.longitudinalRetention;
    bounced = true;
  }

  return {
    state: {
      position,
      velocity,
      ageSeconds: state.ageSeconds + deltaSeconds,
      bounceCount: state.bounceCount + Number(bounced),
      phase: bounced ? 'bounced' : state.phase,
    },
    bounced,
  };
}
