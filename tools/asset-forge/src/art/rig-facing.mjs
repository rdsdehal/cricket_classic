// Front/back-facing sprite rig, for the broadcast camera that sits near the bowler's
// end looking down the pitch: the bowler and umpire are seen from behind, the batter
// and keeper face the camera. This is a different silhouette problem from the
// side-profile rig in `rig.mjs` (still used for ambient outfield fielders) — both
// legs and both arms are visible at once, so motion reads through limb spread and
// vertical lift rather than a walk-cycle silhouette.
//
// One thing carries over exactly: a swung limb (a bat, a bowling arm) rotates in the
// plane the camera is already looking straight at, so it is still posed with the same
// `polar(length, angle)` clock-hand technique as the side rig — 0 down, 90
// screen-right, 180 up, 270 screen-left.

import { polar, shade } from '../lib/pixels.mjs';

export const CELL = 48;

const HIP = { x: 24, y: 27 };

const METRICS = {
  thigh: 9,
  shin: 9,
  torsoHeight: 12,
  neck: 2,
  headRadius: 4.4,
  shoulderHalfWidth: 5.5,
  hipHalfWidth: 3,
  upperArm: 6.5,
  forearm: 5.5,
};

const DEFAULT_LEG = { lift: 0, spread: 3 };
const DEFAULT_ARM = { raise: 0.15, swing: 0 };

const DEFAULT_POSE = {
  hipY: HIP.y,
  bob: 0,
  legL: DEFAULT_LEG,
  legR: DEFAULT_LEG,
  armL: DEFAULT_ARM,
  armR: DEFAULT_ARM,
  /** The one limb that swings through a full arc: a bat or a bowling arm. */
  swing: null, // { side: -1 | 1, from: 'shoulder' | 'grip', angle, reach, holdsBall }
  cap: null,
  helmet: false,
};

function mergeLeg(leg) {
  return { ...DEFAULT_LEG, ...leg };
}
function mergeArm(arm) {
  return { ...DEFAULT_ARM, ...arm };
}

/** Resolve a pose into world joint positions inside the 48x48 cell. */
export function solve(partial) {
  const p = { ...DEFAULT_POSE, ...partial };
  const legL = mergeLeg(p.legL);
  const legR = mergeLeg(p.legR);
  const armL = mergeArm(p.armL);
  const armR = mergeArm(p.armR);

  const hip = { x: HIP.x, y: p.hipY + p.bob };
  const chest = { x: hip.x, y: hip.y - METRICS.torsoHeight };
  const neck = { x: chest.x, y: chest.y - METRICS.neck };
  const head = { x: neck.x, y: neck.y - METRICS.headRadius };

  const leg = (side, l) => {
    const hipPt = { x: hip.x + side * METRICS.hipHalfWidth, y: hip.y };
    const knee = {
      x: hipPt.x + side * l.spread * 0.3,
      y: hipPt.y + METRICS.thigh * (1 - 0.55 * l.lift),
    };
    const foot = {
      x: hipPt.x + side * l.spread,
      y: knee.y + METRICS.shin * (1 - 0.88 * l.lift),
    };
    return { hip: hipPt, knee, foot };
  };

  const arm = (side, a) => {
    const shoulder = { x: chest.x + side * METRICS.shoulderHalfWidth, y: chest.y + 1 };
    const elbow = {
      x: shoulder.x + side * 1.5 + a.swing * 2.2,
      y: shoulder.y + METRICS.upperArm * (1 - 0.62 * a.raise),
    };
    const hand = {
      x: elbow.x + side * 1 + a.swing * 3.2,
      y: elbow.y + METRICS.forearm * (1 - 0.72 * a.raise),
    };
    return { shoulder, elbow, hand };
  };

  const legLJ = leg(-1, legL);
  const legRJ = leg(1, legR);
  const armLJ = arm(-1, armL);
  const armRJ = arm(1, armR);

  let swingJoint = null;
  if (p.swing) {
    const origin =
      p.swing.from === 'grip'
        ? { x: chest.x, y: chest.y - 4 }
        : p.swing.side < 0
          ? armLJ.shoulder
          : armRJ.shoulder;
    swingJoint = {
      origin,
      tip: {
        x: origin.x + polar(p.swing.reach, p.swing.angle).x,
        y: origin.y + polar(p.swing.reach, p.swing.angle).y,
      },
      angle: p.swing.angle,
      holdsBall: p.swing.holdsBall,
    };
  }

  return {
    pose: p,
    hip,
    chest,
    neck,
    head,
    legL: legLJ,
    legR: legRJ,
    armL: armLJ,
    armR: armRJ,
    swing: swingJoint,
  };
}

function drawBoot(px, foot, kit) {
  px.ellipse(foot.x, foot.y, 2.6, 1.5, kit.boot);
  px.ellipse(foot.x, foot.y + 0.8, 2.6, 0.9, kit.bootShade);
  // Toe-cap highlight — the extra tone that keeps a boot from reading as a flat blob.
  px.plot(Math.round(foot.x - 1), Math.round(foot.y - 0.5), shade(kit.boot, 0.3));
  px.hline(
    Math.round(foot.x - 2.4),
    Math.round(foot.x + 2.4),
    Math.round(foot.y + 1.8),
    kit.outline,
  );
}

function drawLeg(px, joint, kit, { lit }) {
  const trouser = lit ? kit.trouser : kit.trouserShade;
  const padded = kit.pad ? (lit ? kit.pad : kit.padShade) : trouser;
  px.capsule(joint.hip.x, joint.hip.y, joint.knee.x, joint.knee.y, 2.6, 2.2, trouser);
  px.capsule(
    joint.knee.x,
    joint.knee.y,
    joint.foot.x,
    joint.foot.y,
    kit.pad ? 2.5 : 2,
    kit.pad ? 2.1 : 1.7,
    padded,
  );
  if (lit) {
    // A thin rim light down the near leg reads as a fold/seam catching light —
    // the difference between a flat-shaded capsule and one with real form.
    const rim = shade(padded, 0.28);
    px.line(joint.knee.x - 1, joint.knee.y, joint.foot.x - 1, joint.foot.y, rim);
  }
  // Knee crease — a single dark pixel is enough to break the capsule into two forms.
  px.plot(Math.round(joint.knee.x), Math.round(joint.knee.y), shade(trouser, -0.22));
  drawBoot(px, joint.foot, kit);
}

function drawArm(px, joint, kit, { lit }) {
  const sleeve = lit ? kit.shirt : kit.shirtShade;
  const flesh = lit ? kit.skin : kit.skinShade;
  px.capsule(joint.shoulder.x, joint.shoulder.y, joint.elbow.x, joint.elbow.y, 2.2, 1.8, sleeve);
  px.capsule(joint.elbow.x, joint.elbow.y, joint.hand.x, joint.hand.y, 1.8, 1.4, flesh);
  if (lit) {
    px.plot(Math.round(joint.shoulder.x + 1), Math.round(joint.shoulder.y + 1), shade(sleeve, 0.3));
  }
  const glove = kit.glove ? (lit ? kit.glove : kit.gloveShade) : flesh;
  px.disc(joint.hand.x, joint.hand.y, kit.glove ? 2 : 1.5, glove);
}

function drawTorso(px, hip, chest, kit, facing) {
  const halfHip = METRICS.hipHalfWidth + 1.2;
  const halfShoulder = METRICS.shoulderHalfWidth;
  px.polygon(
    [
      { x: hip.x - halfHip, y: hip.y + 1 },
      { x: hip.x + halfHip, y: hip.y + 1 },
      { x: chest.x + halfShoulder, y: chest.y - 1 },
      { x: chest.x - halfShoulder, y: chest.y - 1 },
    ],
    kit.shirt,
  );
  // One-sided shade column keeps the torso from reading as a flat cutout.
  px.polygon(
    [
      { x: hip.x + halfHip * 0.15, y: hip.y + 1 },
      { x: hip.x + halfHip, y: hip.y + 1 },
      { x: chest.x + halfShoulder, y: chest.y - 1 },
      { x: chest.x + halfShoulder * 0.2, y: chest.y - 1 },
    ],
    kit.shirtShade,
  );
  // Mirrored highlight column on the opposite side, plus two fold lines — together
  // these are what separate a shaded cylinder from a flat-filled one at this size.
  const highlight = shade(kit.shirt, 0.24);
  px.polygon(
    [
      { x: hip.x - halfHip, y: hip.y + 1 },
      { x: hip.x - halfHip * 0.25, y: hip.y + 1 },
      { x: chest.x - halfShoulder * 0.35, y: chest.y - 1 },
      { x: chest.x - halfShoulder, y: chest.y - 1 },
    ],
    highlight,
  );
  const foldShade = shade(kit.shirt, -0.16);
  px.line(hip.x - halfHip * 0.4, hip.y - 1, hip.x - halfHip * 0.2, chest.y + 3, foldShade);
  px.line(hip.x + halfHip * 0.4, hip.y - 1, hip.x + halfHip * 0.2, chest.y + 3, foldShade);
  // Shoulder-seam crease, both sides — this is what stops the collar looking pasted on.
  px.plot(Math.round(chest.x - halfShoulder + 1), Math.round(chest.y), foldShade);
  px.plot(Math.round(chest.x + halfShoulder - 1), Math.round(chest.y), foldShade);

  if (facing === 'front' && kit.accent) {
    px.line(chest.x, chest.y - 1, chest.x, chest.y + 4, kit.accent);
    px.line(chest.x - 2, chest.y + 1, chest.x, chest.y - 1, kit.accent);
    px.line(chest.x + 2, chest.y + 1, chest.x, chest.y - 1, kit.accent);
  }
  if (facing === 'back' && kit.accent) {
    px.hline(
      Math.round(chest.x - 2.5),
      Math.round(chest.x + 2.5),
      Math.round(chest.y + 5),
      kit.accent,
    );
  }
}

function drawCrown(px, head, color, span) {
  for (let dy = -6; dy <= span; dy += 1) {
    for (let dx = -6; dx <= 6; dx += 1) {
      if (dx * dx * 0.82 + dy * dy <= 30) px.plot(head.x + dx, head.y + dy, color);
    }
  }
}

function drawHead(px, neck, head, kit, pose, facing) {
  px.capsule(neck.x, neck.y, head.x, head.y, 2, 2, kit.skinShade);
  px.disc(head.x, head.y, METRICS.headRadius, kit.skin);

  if (kit.helmet && facing === 'front') {
    drawCrown(px, head, kit.helmet, 1);
    px.rect(Math.round(head.x - 3), Math.round(head.y - 5), 6, 2, kit.helmetShade);
    px.line(head.x - 2.5, head.y + 1, head.x + 2.5, head.y + 1, kit.grille);
    px.line(head.x - 2.5, head.y + 3, head.x + 2.5, head.y + 3, kit.grille);
    px.plot(head.x, head.y - 1, kit.outline);
    return;
  }

  const capColor = pose.cap || kit.cap;
  if (capColor) {
    drawCrown(px, head, capColor, facing === 'front' ? -1 : 1);
    if (facing === 'front') {
      px.rect(Math.round(head.x - 3), Math.round(head.y - 3), 6, 2, kit.capShade || capColor);
      px.plot(head.x, head.y, kit.outline);
    } else {
      // Back of the head: a shaded seam under the brim and a jaw sliver of skin
      // keep the cap from reading as a flat disc glued to the shoulders.
      px.hline(
        Math.round(head.x - 3),
        Math.round(head.x + 3),
        Math.round(head.y + 1),
        kit.capShade || capColor,
      );
      px.disc(head.x, head.y + 3, 1.6, kit.skin);
      px.plot(head.x - 1, head.y + 4, kit.skinShade);
    }
    return;
  }

  if (facing === 'front') px.plot(head.x, head.y, kit.outline);
}

function drawSwingBat(px, swing, kit) {
  const { origin, tip } = swing;
  const dx = tip.x - origin.x;
  const dy = tip.y - origin.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const gripEnd = { x: origin.x + ux * len * 0.4, y: origin.y + uy * len * 0.4 };

  px.capsule(origin.x, origin.y, gripEnd.x, gripEnd.y, 1.3, 1.3, kit.batGrip);
  px.capsule(gripEnd.x, gripEnd.y, tip.x, tip.y, 2, 2.4, kit.batWillow);
  px.capsule(
    gripEnd.x - uy * 1.5,
    gripEnd.y + ux * 1.5,
    tip.x - uy * 1.5,
    tip.y + ux * 1.5,
    0.9,
    1,
    kit.batShade,
  );
}

function drawSwingArm(px, swing, kit) {
  const { origin, tip, holdsBall } = swing;
  const mid = { x: origin.x + (tip.x - origin.x) * 0.5, y: origin.y + (tip.y - origin.y) * 0.5 };
  px.capsule(origin.x, origin.y, mid.x, mid.y, 2.1, 1.7, kit.shirt);
  px.capsule(mid.x, mid.y, tip.x, tip.y, 1.7, 1.3, kit.skin);
  px.disc(tip.x, tip.y, 1.4, kit.skin);
  if (holdsBall) {
    px.disc(tip.x, tip.y - 1.6, 1.6, kit.ballDark);
    px.disc(tip.x - 0.3, tip.y - 1.9, 1.1, kit.ball);
  }
}

/**
 * Draw one posed figure facing the camera ('front') or away from it ('back').
 * @param {import('../lib/pixels.mjs').Pixels} px
 * @param {object} pose
 * @param {object} kit
 * @param {'front'|'back'} facing
 */
export function drawFacingFigure(px, pose, kit, facing) {
  const j = solve(pose);
  const backLit = facing === 'back';

  // Far-side limbs first so the near-side ones overlap them, per facing direction.
  const farLeg = backLit ? j.legR : j.legL;
  const nearLeg = backLit ? j.legL : j.legR;
  const farArm = backLit ? j.armR : j.armL;
  const nearArm = backLit ? j.armL : j.armR;

  drawLeg(px, farLeg, kit, { lit: false });
  drawLeg(px, nearLeg, kit, { lit: true });
  drawTorso(px, j.hip, j.chest, kit, facing);
  drawArm(px, farArm, kit, { lit: false });
  drawHead(px, j.neck, j.head, kit, j.pose, facing);

  if (j.swing) {
    if (j.pose.swing.kind === 'bat') drawSwingBat(px, j.swing, kit);
    else drawSwingArm(px, j.swing, kit);
  }
  drawArm(px, nearArm, kit, { lit: true });

  return j;
}
