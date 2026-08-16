// Forward-kinematic sprite rig.
//
// Poses are authored as joint angles rather than hand-placed pixels so that a
// pose reads the same at every cell size and animations stay editable. Angle 0
// points straight down; positive angles rotate toward screen-right.

import { polar } from '../lib/pixels.mjs';

export const CELL = 48;

export const METRICS = {
  thigh: 9,
  shin: 9,
  torso: 12,
  neck: 3,
  headRadius: 4.5,
  upperArm: 7,
  forearm: 6,
  batLength: 15,
};

const DEFAULT_POSE = {
  x: 24,
  y: 27,
  lean: 0,
  headTilt: 0,
  thighB: 6,
  shinB: 6,
  thighF: -6,
  shinF: -4,
  armB: 10,
  foreB: 14,
  armF: -10,
  foreF: -14,
  bat: null,
  batLength: METRICS.batLength,
  batTwoHanded: true,
  ball: null,
  cap: null,
  squash: 1,
};

const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });

/** Resolve a pose object into world-space joint positions inside the cell. */
export function solve(partial) {
  const p = { ...DEFAULT_POSE, ...partial };
  const s = p.squash;
  const hip = { x: p.x, y: p.y };
  // `180 - angle` so that a positive lean tips the torso toward +x, matching the
  // direction the figure faces. Getting this backwards makes every stride look
  // like the player is falling over away from the shot.
  const up = (length, angle) => polar(length * s, 180 - angle);

  const chest = add(hip, up(METRICS.torso, p.lean));
  const neck = add(chest, up(METRICS.neck, p.lean));
  const head = add(neck, up(METRICS.headRadius, p.lean + p.headTilt));

  const shoulderB = { x: chest.x - 1, y: chest.y + 1 };
  const shoulderF = { x: chest.x + 1, y: chest.y + 1 };
  const hipB = { x: hip.x - 1, y: hip.y };
  const hipF = { x: hip.x + 1, y: hip.y };

  const elbowB = add(shoulderB, polar(METRICS.upperArm * s, p.armB));
  const handB = add(elbowB, polar(METRICS.forearm * s, p.foreB));
  const elbowF = add(shoulderF, polar(METRICS.upperArm * s, p.armF));
  const handF = add(elbowF, polar(METRICS.forearm * s, p.foreF));

  const kneeB = add(hipB, polar(METRICS.thigh * s, p.thighB));
  const footB = add(kneeB, polar(METRICS.shin * s, p.shinB));
  const kneeF = add(hipF, polar(METRICS.thigh * s, p.thighF));
  const footF = add(kneeF, polar(METRICS.shin * s, p.shinF));

  const bat =
    p.bat === null
      ? null
      : { grip: handF, tip: add(handF, polar(p.batLength, p.bat)), angle: p.bat };

  return {
    pose: p,
    hip,
    chest,
    neck,
    head,
    elbowB,
    handB,
    elbowF,
    handF,
    kneeB,
    footB,
    kneeF,
    footF,
    bat,
  };
}

function drawBoot(px, foot, kit) {
  px.ellipse(foot.x + 1, foot.y, 3, 1.6, kit.boot);
  px.ellipse(foot.x + 1, foot.y + 1, 3, 1, kit.bootShade);
  // A dark sole keeps white boots from dissolving into white trousers.
  px.hline(Math.round(foot.x - 2), Math.round(foot.x + 4), Math.round(foot.y + 2), kit.outline);
}

function drawLeg(px, hip, knee, foot, kit, { back }) {
  const trouser = back ? kit.trouserShade : kit.trouser;
  const padded = kit.pad ? (back ? kit.padShade : kit.pad) : trouser;
  px.capsule(hip.x, hip.y, knee.x, knee.y, 2.8, 2.3, trouser);
  px.capsule(knee.x, knee.y, foot.x, foot.y, kit.pad ? 2.6 : 2.1, kit.pad ? 2.2 : 1.8, padded);
  if (kit.pad) {
    // Three strap lines read as pads even at 48px.
    for (let i = 1; i <= 3; i += 1) {
      const t = i / 4;
      const sx = knee.x + (foot.x - knee.x) * t;
      const sy = knee.y + (foot.y - knee.y) * t;
      px.line(sx - 2, sy, sx + 2, sy, back ? kit.trouserShade : kit.padShade);
    }
  }
  drawBoot(px, foot, kit);
}

function drawArm(px, shoulder, elbow, hand, kit, { back }) {
  const sleeve = back ? kit.shirtShade : kit.shirt;
  const flesh = back ? kit.skinShade : kit.skin;
  px.capsule(shoulder.x, shoulder.y, elbow.x, elbow.y, 2.4, 1.9, sleeve);
  px.capsule(elbow.x, elbow.y, hand.x, hand.y, 1.9, 1.5, flesh);
  const gloveColor = kit.glove ? (back ? kit.gloveShade : kit.glove) : flesh;
  px.disc(hand.x, hand.y, kit.glove ? 2.2 : 1.7, gloveColor);
}

function drawTorso(px, hip, chest, kit) {
  px.capsule(hip.x, hip.y, chest.x, chest.y, 4.6, 4.2, kit.shirt);
  px.capsule(hip.x + 2.4, hip.y, chest.x + 2.4, chest.y, 2, 1.8, kit.shirtShade);
  if (kit.accent) {
    // Collar / shoulder trim carries the team colourway.
    px.capsule(chest.x - 3, chest.y - 1, chest.x + 3, chest.y - 1, 1.2, 1.2, kit.accent);
  }
}

/** Fill the crown of the head only, leaving the face below it visible. */
function drawCrown(px, head, color, { from = -6, to = -1 } = {}) {
  for (let dy = from; dy <= to; dy += 1) {
    for (let dx = -6; dx <= 6; dx += 1) {
      if (dx * dx * 0.85 + dy * dy <= 30) px.plot(head.x + dx, head.y + dy, color);
    }
  }
}

function drawHead(px, neck, head, kit, pose) {
  px.capsule(neck.x, neck.y, head.x, head.y, 1.9, 1.9, kit.skinShade);
  px.disc(head.x, head.y, METRICS.headRadius, kit.skin);
  px.plot(head.x - 3, head.y + 1, kit.skinShade);
  px.plot(head.x - 3, head.y + 2, kit.skinShade);

  const capColor = pose.cap || kit.cap;

  if (kit.helmet) {
    drawCrown(px, head, kit.helmet);
    // Back plate, then peak, then two grille bars across the exposed face.
    px.capsule(head.x - 4, head.y - 2, head.x - 4, head.y + 2, 1.9, 1.6, kit.helmetShade);
    px.rect(Math.round(head.x + 1), Math.round(head.y - 5), 6, 2, kit.helmetShade);
    px.line(head.x, head.y + 1, head.x + 5, head.y + 1, kit.grille);
    px.line(head.x, head.y + 3, head.x + 5, head.y + 3, kit.grille);
    px.plot(head.x + 5, head.y + 2, kit.grille);
  } else if (capColor) {
    drawCrown(px, head, capColor, { from: -6, to: -2 });
    px.rect(Math.round(head.x + 1), Math.round(head.y - 4), 6, 2, kit.capShade || capColor);
    // One dark pixel for the eye is all a 48px face needs to face the right way.
    px.plot(head.x + 2, head.y, kit.outline);
  } else {
    px.plot(head.x + 2, head.y, kit.outline);
  }
}

function drawBat(px, bat, kit) {
  const dx = bat.tip.x - bat.grip.x;
  const dy = bat.tip.y - bat.grip.y;
  const length = Math.hypot(dx, dy) || 1;
  const ux = dx / length;
  const uy = dy / length;
  const shoulderX = bat.grip.x + ux * length * 0.42;
  const shoulderY = bat.grip.y + uy * length * 0.42;

  px.capsule(bat.grip.x, bat.grip.y, shoulderX, shoulderY, 1.2, 1.2, kit.batGrip);
  px.capsule(shoulderX, shoulderY, bat.tip.x, bat.tip.y, 2, 2.3, kit.batWillow);
  // Perpendicular offset gives the blade a lit face and a dark edge, which is what
  // separates the bat from bare forearms at this palette range.
  px.capsule(
    shoulderX - uy * 1.5,
    shoulderY + ux * 1.5,
    bat.tip.x - uy * 1.5,
    bat.tip.y + ux * 1.5,
    0.9,
    1,
    kit.batShade,
  );
  px.capsule(
    shoulderX + uy * 1.6,
    shoulderY - ux * 1.6,
    bat.tip.x + uy * 1.6,
    bat.tip.y - ux * 1.6,
    0.5,
    0.6,
    kit.batEdge,
  );
}

function drawBall(px, at, kit) {
  px.disc(at.x, at.y, 2.2, kit.ballDark);
  px.disc(at.x - 0.5, at.y - 0.5, 1.6, kit.ball);
  px.plot(at.x - 1, at.y - 1, kit.ballHighlight);
}

/**
 * Draw one posed figure into `px`.
 * @param {import('../lib/pixels.mjs').Pixels} px
 * @param {object} pose
 * @param {object} kit
 */
export function drawFigure(px, pose, kit) {
  const j = solve(pose);
  const p = j.pose;

  drawLeg(px, { x: j.hip.x - 1, y: j.hip.y }, j.kneeB, j.footB, kit, { back: true });
  drawArm(px, { x: j.chest.x - 1, y: j.chest.y + 1 }, j.elbowB, j.handB, kit, { back: true });
  drawTorso(px, j.hip, j.chest, kit);
  drawLeg(px, { x: j.hip.x + 1, y: j.hip.y }, j.kneeF, j.footF, kit, { back: false });
  drawHead(px, j.neck, j.head, kit, p);
  drawArm(px, { x: j.chest.x + 1, y: j.chest.y + 1 }, j.elbowF, j.handF, kit, { back: false });

  if (j.bat) drawBat(px, j.bat, kit);
  if (p.ball) {
    const at = p.ball === 'F' ? j.handF : p.ball === 'B' ? j.handB : p.ball;
    drawBall(px, at, kit);
  }

  return j;
}
