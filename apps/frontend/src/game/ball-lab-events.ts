export interface BallLabControls {
  speedKph: number;
  lateralVelocity: number;
  verticalVelocity: number;
  restitution: number;
}

export const BALL_LAB_UPDATE_EVENT = 'ball-lab:update';

export const DEFAULT_BALL_LAB_CONTROLS: BallLabControls = {
  speedKph: 135,
  lateralVelocity: 0,
  verticalVelocity: 1.8,
  restitution: 0.52,
};
