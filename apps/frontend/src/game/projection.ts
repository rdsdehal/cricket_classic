/**
 * Screen projection for the end-on bowling camera.
 *
 * The numbers are NOT defined here — they are read from
 * `assets/environment/view_bowling.json`, which `tools/asset-forge` emits from the
 * same camera model it used to draw the backdrop. That keeps sprite placement and
 * painted creases from drifting apart when the art is retuned.
 */

export interface BowlingCamera {
  centerX: number;
  horizonY: number;
  focalPixels: number;
  cameraHeightMetres: number;
  cameraBehindBowlerMetres: number;
}

export interface PitchGeometry {
  lengthMetres: number;
  halfWidthMetres: number;
  poppingCreaseOffsetMetres: number;
  creaseHalfSpanMetres: number;
  returnCreaseHalfWidthMetres: number;
  squareOvershootMetres: number;
}

export interface ProjectionMetadata {
  camera: BowlingCamera;
  pitch: PitchGeometry;
}

export interface ProjectedPoint {
  x: number;
  y: number;
  /** Screen pixels per world metre at this depth. */
  pixelsPerMetre: number;
  /** Metres from the camera. */
  depth: number;
}

/** Height in pixels of a figure in the 48px character cells. */
export const SPRITE_FIGURE_HEIGHT = 41;
/** Real-world height the character sprites represent. */
export const FIGURE_HEIGHT_METRES = 1.8;

export class BowlingProjection {
  readonly camera: BowlingCamera;
  readonly pitch: PitchGeometry;

  constructor(metadata: ProjectionMetadata) {
    this.camera = metadata.camera;
    this.pitch = metadata.pitch;
  }

  /**
   * World point to screen from behind the bowler. Art-space z runs 0 at the
   * striker's stumps to +20.12 at the bowler's stumps.
   */
  project(x: number, y: number, z: number): ProjectedPoint {
    const depth = this.pitch.lengthMetres - z + this.camera.cameraBehindBowlerMetres;
    const pixelsPerMetre = this.camera.focalPixels / Math.max(0.1, depth);
    return {
      x: this.camera.centerX + x * pixelsPerMetre,
      y: this.camera.horizonY + (this.camera.cameraHeightMetres - y) * pixelsPerMetre,
      pixelsPerMetre,
      depth,
    };
  }

  /** Scale that renders a character sprite at true size for this depth. */
  spriteScale(z: number, heightMetres = FIGURE_HEIGHT_METRES): number {
    const { pixelsPerMetre } = this.project(0, 0, z);
    return (heightMetres * pixelsPerMetre) / SPRITE_FIGURE_HEIGHT;
  }

  /**
   * Adapt the ball-lab engine's axis to art space.
   *
   * The engine releases at z = -10 and runs toward +z, with the striker near +10.
   * Art-space z is 20.12 at the bowler's end and 0 at the striker's end.
   */
  fromEngineZ(engineZ: number): number {
    return 10 - engineZ;
  }
}
