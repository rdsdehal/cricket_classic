// Camera model shared by the generated backdrop and the runtime renderer.
//
// The bowling backdrop is not drawn "by eye": its pitch edges, creases and mow bands
// are projected through the pinhole camera below. The same numbers are written into
// `assets/environment/view_bowling.json`, so `apps/frontend` positions sprites with
// the exact geometry the art was drawn with and nothing drifts.
//
// World axes follow master plan §8.1:
//   x = lateral (+x is screen right, 0 = middle stump)
//   y = height above the pitch surface
//   z = down the pitch; 0 at the striker's stumps, +20.12 at the bowler's stumps

export const BOWLING_CAMERA = {
  centerX: 320,
  // A low horizon anchor is what actually reads as "steep/elevated" here — with a
  // low camera height, sky ate a third of the frame; pushing height up and pulling
  // the anchor down leaves almost none, matching a high, steeply-angled broadcast
  // camera instead of an eye-level one.
  horizonY: 20,
  /** Pixels per metre at one metre of depth. */
  focalPixels: 480,
  cameraHeightMetres: 5,
  /** Camera sits this far behind the bowler's stumps, facing the striker. */
  cameraBehindBowlerMetres: 9,
};

export const PITCH = {
  lengthMetres: 20.12,
  halfWidthMetres: 1.525,
  /** Popping crease sits this far in front of the stumps at each end. */
  poppingCreaseOffsetMetres: 1.22,
  creaseHalfSpanMetres: 1.83,
  returnCreaseHalfWidthMetres: 1.32,
  /** Prepared square extends a little past the stumps at both ends. */
  squareOvershootMetres: 2.6,
};

export const GROUND = {
  /** Boundary distance measured as camera depth, not a z coordinate — the rope runs
   * all the way round, and "far" is a different z sign depending on which side of
   * the pitch you're looking at. Depth is unambiguous. */
  boundaryDepthMetres: 88,
  /** Extra depth the rope gains toward the screen edges, in metres. */
  boundaryEdgeBulgeMetres: -18,
};

/** Project a world point to screen space. */
export function project(x, y, z, cam = BOWLING_CAMERA) {
  const depth = PITCH.lengthMetres - z + cam.cameraBehindBowlerMetres;
  return projectAtDepth(x, y, depth, cam);
}

/** Project using camera depth directly — for points defined by "how far away", not a pitch-relative z (e.g. the boundary rope). */
export function projectAtDepth(x, y, depth, cam = BOWLING_CAMERA) {
  const pixelsPerMetre = cam.focalPixels / depth;
  return {
    x: cam.centerX + x * pixelsPerMetre,
    y: cam.horizonY + (cam.cameraHeightMetres - y) * pixelsPerMetre,
    pixelsPerMetre,
    depth,
  };
}

/** Inverse of `project` for ground points: which z does this screen row sit at? */
export function zAtScreenY(screenY, cam = BOWLING_CAMERA) {
  const rows = screenY - cam.horizonY;
  if (rows <= 0) return Infinity;
  const depth = (cam.cameraHeightMetres * cam.focalPixels) / rows;
  return PITCH.lengthMetres + cam.cameraBehindBowlerMetres - depth;
}

/** Half-width of the pitch in pixels at a given z. */
export function pitchHalfWidthPixels(z, cam = BOWLING_CAMERA) {
  return (
    PITCH.halfWidthMetres *
    (cam.focalPixels / (PITCH.lengthMetres - z + cam.cameraBehindBowlerMetres))
  );
}

/**
 * Sprite scale that makes a `heightMetres`-tall figure occupy the right number of
 * pixels at depth `z`, given a sprite bank whose art is `spriteHeightPixels` tall.
 */
export function spriteScale(z, heightMetres = 1.8, spriteHeightPixels = 41, cam = BOWLING_CAMERA) {
  const pixelsPerMetre = cam.focalPixels / (PITCH.lengthMetres - z + cam.cameraBehindBowlerMetres);
  return (heightMetres * pixelsPerMetre) / spriteHeightPixels;
}

/** Everything the runtime needs, serialised next to the backdrop image. */
export function projectionMetadata() {
  const keyPoints = {
    strikerStumps: project(0, 0, 0),
    strikerCrease: project(0, 0, PITCH.poppingCreaseOffsetMetres),
    bowlerStumps: project(0, 0, PITCH.lengthMetres),
    bowlerCrease: project(0, 0, PITCH.lengthMetres - PITCH.poppingCreaseOffsetMetres),
    typicalReleasePoint: project(0, 2.1, PITCH.lengthMetres - 1.5),
  };
  return {
    camera: BOWLING_CAMERA,
    pitch: PITCH,
    ground: GROUND,
    axes: {
      x: 'lateral metres, +x is screen right, 0 = middle stump',
      y: 'metres above the pitch surface',
      z: 'metres down the pitch, 0 = striker stumps, 20.12 = bowler stumps',
    },
    formula: {
      depth: 'depth = pitch.lengthMetres - z + camera.cameraBehindBowlerMetres',
      pixelsPerMetre: 'camera.focalPixels / depth',
      screenX: 'camera.centerX + x * pixelsPerMetre',
      screenY: 'camera.horizonY + (camera.cameraHeightMetres - y) * pixelsPerMetre',
      spriteScale: '(heightMetres * pixelsPerMetre) / spriteHeightPixels, spriteHeightPixels = 41',
    },
    keyPoints: Object.fromEntries(
      Object.entries(keyPoints).map(([name, point]) => [
        name,
        {
          x: Number(point.x.toFixed(2)),
          y: Number(point.y.toFixed(2)),
          pixelsPerMetre: Number(point.pixelsPerMetre.toFixed(3)),
        },
      ]),
    ),
  };
}
