// Animation banks for the front/back broadcast camera (see rig-facing.mjs).
//
// `bowler_back` and `umpire_back` are drawn from behind — this is the "back of the
// bowler and umpire" half of the composition. `batter_front` and `keeper_front` face
// the camera — the "front of the batsman and keeper" half.

import { Pixels } from '../lib/pixels.mjs';
import { buildClips } from '../lib/sheet.mjs';
import { CELL, drawFacingFigure } from './rig-facing.mjs';
import { KITS, PALETTE } from './palette.mjs';

function makeKit(base, overrides = {}) {
  return {
    cap: null,
    ...base,
    batWillow: PALETTE.bat.willow,
    batShade: PALETTE.bat.willowShade,
    batEdge: PALETTE.bat.willowEdge,
    batGrip: PALETTE.bat.grip,
    ball: PALETTE.ball.red,
    ballDark: PALETTE.ball.redDark,
    ballHighlight: PALETTE.ball.seam,
    ...overrides,
  };
}

export const BATTER_FRONT_KIT = makeKit(KITS.batting);
export const BOWLER_BACK_KIT = makeKit(KITS.fielding, {
  cap: PALETTE.team.blue,
  capShade: PALETTE.team.blueShade,
});
export const KEEPER_FRONT_KIT = makeKit(KITS.fielding, {
  cap: PALETTE.team.blue,
  capShade: PALETTE.team.blueShade,
  pad: PALETTE.kit.pad,
  padShade: PALETTE.kit.padShade,
  glove: PALETTE.kit.glove,
  gloveShade: PALETTE.kit.gloveShade,
});
export const UMPIRE_BACK_KIT = makeKit(KITS.umpire, { cap: '#ffffff', capShade: '#ccccbb' });

function frame(pose, kit, facing) {
  const px = new Pixels(CELL, CELL);
  drawFacingFigure(px, pose, kit, facing);
  px.outline(kit.outline);
  return px;
}

const clip = (name, frameRate, poses, kit, facing, repeat = -1) => ({
  name,
  frameRate,
  repeat,
  frames: poses.map((pose) => frame(pose, kit, facing)),
});

const bat = (angle, reach = 15) => ({ kind: 'bat', from: 'grip', angle, reach });
const bowlingArm = (angle, side, reach = 12, holdsBall = false) => ({
  kind: 'arm',
  from: 'shoulder',
  side,
  angle,
  reach,
  holdsBall,
});

// ---------------------------------------------------------------------------
// Batter — faces the camera. Bat angle is a clock-hand in the plane the camera
// looks straight at, so the same numbers used by the old side rig still read as a
// backlift -> downswing -> impact -> follow-through pendulum: 200 -> 300 -> 20 -> 130.
// ---------------------------------------------------------------------------

const BATTER_CLIPS = [
  [
    'idle',
    4,
    [
      {
        legL: { lift: 0, spread: 3 },
        legR: { lift: 0, spread: 3.4 },
        armR: { raise: 0.1, swing: 0.3 },
        swing: bat(196, 14),
      },
      {
        hipY: 26,
        legL: { lift: 0, spread: 3.2 },
        legR: { lift: 0, spread: 3.2 },
        armR: { raise: 0.12, swing: 0.3 },
        swing: bat(188, 14),
      },
    ],
  ],
  [
    'defendFront',
    9,
    [
      {
        legL: { lift: 0.15, spread: 4.2 },
        legR: { lift: 0, spread: 3 },
        armR: { raise: 0.2, swing: 0.2 },
        swing: bat(205, 14),
      },
      {
        legL: { lift: 0.3, spread: 5 },
        legR: { lift: 0, spread: 2.6 },
        armR: { raise: 0.3, swing: 0.15 },
        swing: bat(10, 14),
      },
      {
        legL: { lift: 0.15, spread: 5 },
        legR: { lift: 0, spread: 2.6 },
        armR: { raise: 0.28, swing: 0.15 },
        swing: bat(2, 14),
      },
    ],
    0,
  ],
  [
    'driveFront',
    12,
    [
      {
        legL: { lift: 0, spread: 3.4 },
        legR: { lift: 0.05, spread: 2.6 },
        armR: { raise: 0.4, swing: 0.4 },
        swing: bat(205, 15),
      },
      {
        legL: { lift: 0.35, spread: 5.5 },
        legR: { lift: 0, spread: 2.4 },
        armR: { raise: 0.4, swing: 0.35 },
        swing: bat(300, 15),
      },
      {
        legL: { lift: 0.2, spread: 6 },
        legR: { lift: 0, spread: 2.2 },
        armR: { raise: 0.55, swing: 0.5 },
        swing: bat(20, 15),
      },
      {
        legL: { lift: 0.1, spread: 5.5 },
        legR: { lift: 0, spread: 2.4 },
        armR: { raise: 0.35, swing: -0.5 },
        swing: bat(130, 15),
      },
    ],
    0,
  ],
  [
    'cutBack',
    12,
    [
      {
        legR: { lift: 0.1, spread: 4.4 },
        legL: { lift: 0, spread: 2.6 },
        armR: { raise: 0.45, swing: -0.5 },
        swing: bat(255, 14),
      },
      {
        legR: { lift: 0.15, spread: 5 },
        legL: { lift: 0, spread: 2.4 },
        armR: { raise: 0.5, swing: 0.5 },
        swing: bat(90, 14),
      },
      {
        legR: { lift: 0.05, spread: 5 },
        legL: { lift: 0, spread: 2.4 },
        armR: { raise: 0.3, swing: 0.55 },
        swing: bat(120, 14),
      },
    ],
    0,
  ],
  [
    'pull',
    12,
    [
      {
        hipY: 26,
        legR: { lift: 0.2, spread: 5 },
        legL: { lift: 0, spread: 2.8 },
        armR: { raise: 0.55, swing: -0.3 },
        swing: bat(200, 15),
      },
      {
        legR: { lift: 0.3, spread: 5.6 },
        legL: { lift: 0.05, spread: 2.6 },
        armR: { raise: 0.5, swing: 0.4 },
        swing: bat(300, 15),
      },
      {
        legR: { lift: 0.15, spread: 5.6 },
        legL: { lift: 0.05, spread: 2.6 },
        armR: { raise: 0.4, swing: 0.5 },
        swing: bat(240, 15),
      },
    ],
    0,
  ],
  [
    'loft',
    12,
    [
      {
        legL: { lift: 0, spread: 3.6 },
        legR: { lift: 0.05, spread: 2.6 },
        armR: { raise: 0.5, swing: 0.4 },
        swing: bat(200, 15),
      },
      {
        legL: { lift: 0.35, spread: 5.8 },
        legR: { lift: 0, spread: 2.2 },
        armR: { raise: 0.55, swing: 0.4 },
        swing: bat(300, 16),
      },
      {
        legL: { lift: 0.2, spread: 6 },
        legR: { lift: 0, spread: 2.2 },
        armR: { raise: 0.7, swing: 0.5 },
        swing: bat(15, 16),
      },
      {
        hipY: 25,
        legL: { lift: 0.1, spread: 5.6 },
        legR: { lift: 0, spread: 2.4 },
        armR: { raise: 0.85, swing: 0.55 },
        swing: bat(345, 17),
      },
    ],
    0,
  ],
  [
    'leave',
    5,
    [
      {
        legL: { lift: 0.08, spread: 4 },
        legR: { lift: 0, spread: 3 },
        armR: { raise: 0.15, swing: 0.1 },
        swing: bat(195, 13),
      },
    ],
    0,
  ],
  [
    'run',
    10,
    [
      {
        hipY: 26,
        bob: -1,
        legL: { lift: 0.85, spread: 4.5 },
        legR: { lift: 0.1, spread: 2 },
        armL: { raise: 0.5, swing: -0.4 },
        armR: { raise: 0.4, swing: 0.4 },
        swing: bat(188, 12),
      },
      {
        bob: 0,
        legL: { lift: 0.1, spread: 2 },
        legR: { lift: 0.85, spread: 4.5 },
        armL: { raise: 0.4, swing: 0.4 },
        armR: { raise: 0.5, swing: -0.4 },
        swing: bat(188, 12),
      },
    ],
  ],
  [
    'bowled',
    6,
    [
      {
        hipY: 28,
        legL: { lift: 0.2, spread: 5 },
        legR: { lift: 0.1, spread: 4 },
        armL: { raise: 0.7, swing: -0.6 },
        armR: { raise: 0.7, swing: 0.6 },
        swing: bat(60, 10),
      },
      {
        hipY: 29,
        legL: { lift: 0.3, spread: 5.6 },
        legR: { lift: 0.15, spread: 4.4 },
        armL: { raise: 0.85, swing: -0.7 },
        armR: { raise: 0.85, swing: 0.7 },
        swing: bat(45, 10),
      },
    ],
    0,
  ],
];

// ---------------------------------------------------------------------------
// Fast bowler — back view. The bowling arm windmills through the same clock-hand
// plane the camera looks straight at: 200 (top of backswing) -> 60 (release,
// reaching high and forward) -> 340 (follow-through down past the hip).
// ---------------------------------------------------------------------------

const BOWLER_BACK_CLIPS = [
  [
    'runup',
    12,
    [
      {
        bob: -1,
        legL: { lift: 0.85, spread: 4.5 },
        legR: { lift: 0.15, spread: 2 },
        armL: { raise: 0.5, swing: 0.4 },
        armR: { raise: 0.4, swing: -0.4 },
      },
      {
        bob: 0,
        legL: { lift: 0.1, spread: 2 },
        legR: { lift: 0.5, spread: 3 },
        armL: { raise: 0.3, swing: -0.1 },
        armR: { raise: 0.3, swing: 0.1 },
      },
      {
        bob: -1,
        legL: { lift: 0.15, spread: 2 },
        legR: { lift: 0.85, spread: 4.5 },
        armL: { raise: 0.4, swing: -0.4 },
        armR: { raise: 0.5, swing: 0.4 },
      },
      {
        bob: 0,
        legL: { lift: 0.5, spread: 3 },
        legR: { lift: 0.1, spread: 2 },
        armL: { raise: 0.3, swing: 0.1 },
        armR: { raise: 0.3, swing: -0.1 },
      },
    ],
  ],
  [
    'delivery',
    13,
    [
      {
        hipY: 26,
        legL: { lift: 0.1, spread: 5.5 },
        legR: { lift: 0.4, spread: 3 },
        armL: { raise: 0.2, swing: -0.3 },
        swing: bowlingArm(205, 1, 12, true),
      },
      {
        hipY: 25,
        legL: { lift: 0, spread: 6 },
        legR: { lift: 0.25, spread: 3.4 },
        armL: { raise: 0.6, swing: -0.5 },
        swing: bowlingArm(65, 1, 13, true),
      },
      {
        hipY: 27,
        legL: { lift: 0, spread: 5.6 },
        legR: { lift: 0.1, spread: 3.2 },
        armL: { raise: 0.3, swing: 0.3 },
        swing: bowlingArm(340, 1, 12, false),
      },
    ],
    0,
  ],
  [
    'follow',
    10,
    [
      {
        hipY: 27,
        legL: { lift: 0.3, spread: 5 },
        legR: { lift: 0, spread: 3.4 },
        armL: { raise: 0.3, swing: 0.3 },
        armR: { raise: 0.5, swing: -0.4 },
      },
      {
        hipY: 27,
        legL: { lift: 0.1, spread: 4 },
        legR: { lift: 0.05, spread: 3 },
        armL: { raise: 0.2, swing: 0.15 },
        armR: { raise: 0.3, swing: -0.2 },
      },
    ],
    0,
  ],
];

// ---------------------------------------------------------------------------
// Umpire — back view, standing just beyond the bowling crease.
// ---------------------------------------------------------------------------

const UMPIRE_BACK_CLIPS = [
  [
    'idle',
    3,
    [
      {
        legL: { lift: 0, spread: 2.6 },
        legR: { lift: 0, spread: 2.6 },
        armL: { raise: 0.1, swing: 0 },
        armR: { raise: 0.1, swing: 0 },
      },
      {
        hipY: 26,
        legL: { lift: 0, spread: 2.4 },
        legR: { lift: 0, spread: 2.4 },
        armL: { raise: 0.08, swing: 0 },
        armR: { raise: 0.08, swing: 0 },
      },
    ],
  ],
  [
    'signal',
    6,
    [
      {
        legL: { lift: 0, spread: 2.6 },
        legR: { lift: 0, spread: 2.6 },
        armR: { raise: 0.9, swing: 0.1 },
      },
      {
        legL: { lift: 0, spread: 2.6 },
        legR: { lift: 0, spread: 2.6 },
        armR: { raise: 0.95, swing: 0.15 },
      },
    ],
    0,
  ],
];

// ---------------------------------------------------------------------------
// Keeper — front view, crouched behind the striker's stumps.
// ---------------------------------------------------------------------------

const KEEPER_FRONT_CLIPS = [
  [
    'crouch',
    3,
    [
      {
        hipY: 33,
        legL: { lift: 0.35, spread: 5.5 },
        legR: { lift: 0.35, spread: 5.5 },
        armL: { raise: 0.15, swing: 0.5 },
        armR: { raise: 0.15, swing: -0.5 },
      },
      {
        hipY: 34,
        legL: { lift: 0.38, spread: 5.6 },
        legR: { lift: 0.38, spread: 5.6 },
        armL: { raise: 0.18, swing: 0.5 },
        armR: { raise: 0.18, swing: -0.5 },
      },
    ],
  ],
  [
    'take',
    9,
    [
      {
        hipY: 32,
        legL: { lift: 0.3, spread: 5.2 },
        legR: { lift: 0.3, spread: 5.2 },
        armL: { raise: 0.55, swing: 0.6 },
        armR: { raise: 0.55, swing: -0.6 },
      },
      {
        hipY: 30,
        legL: { lift: 0.2, spread: 4.6 },
        legR: { lift: 0.2, spread: 4.6 },
        armL: { raise: 0.7, swing: 0.65 },
        armR: { raise: 0.7, swing: -0.65 },
      },
    ],
    0,
  ],
  [
    'rise',
    8,
    [
      {
        hipY: 29,
        legL: { lift: 0.15, spread: 4 },
        legR: { lift: 0.15, spread: 4 },
        armL: { raise: 0.25, swing: 0.2 },
        armR: { raise: 0.25, swing: -0.2 },
      },
    ],
    0,
  ],
];

function assemble(clips, kit, facing) {
  return buildClips(
    clips.map(([name, frameRate, poses, repeat]) =>
      clip(name, frameRate, poses, kit, facing, repeat ?? -1),
    ),
  );
}

export const buildBatterFront = (kit = BATTER_FRONT_KIT) => assemble(BATTER_CLIPS, kit, 'front');
export const buildBowlerBack = (kit = BOWLER_BACK_KIT) => assemble(BOWLER_BACK_CLIPS, kit, 'back');
export const buildUmpireBack = (kit = UMPIRE_BACK_KIT) => assemble(UMPIRE_BACK_CLIPS, kit, 'back');
export const buildKeeperFront = (kit = KEEPER_FRONT_KIT) =>
  assemble(KEEPER_FRONT_CLIPS, kit, 'front');
