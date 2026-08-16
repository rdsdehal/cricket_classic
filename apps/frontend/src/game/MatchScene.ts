import Phaser from 'phaser';
import {
  createReleasedBall,
  FixedStepClock,
  stepBall,
  vec3,
  type BallState,
} from '@browser-cricket/cricket-engine';
import {
  BALL_LAB_UPDATE_EVENT,
  DEFAULT_BALL_LAB_CONTROLS,
  type BallLabControls,
} from './ball-lab-events';
import { FRAMES, loadGameAssets, registerAnimations } from './assets';
import { PixelText } from './PixelText';
import { BowlingProjection, type ProjectionMetadata } from './projection';

/**
 * MVP-0 ball laboratory, rendered with the generated retro art.
 *
 * The scene owns nothing but presentation. Ball motion still comes from
 * `@browser-cricket/cricket-engine` on a fixed timestep; everything here converts
 * that world state into screen space via the camera model the backdrop was drawn
 * with (see `projection.ts`) and picks sprite frames from depth.
 */

const VIEW_WIDTH = 640;
const VIEW_HEIGHT = 360;

/** Feet sit at y=45 of the 48px character cell; stumps rest at y=44 of theirs. */
const FOOT_ORIGIN = 45 / 48;
const STUMP_ORIGIN = 44 / 48;

/** Depth bands used to pick ball and shadow frames, in metres from the camera. */
const BALL_DEPTH_BANDS = [30, 24, 18, 12];

export class MatchScene extends Phaser.Scene {
  private controls = DEFAULT_BALL_LAB_CONTROLS;
  private ball!: BallState;
  private clock = new FixedStepClock();
  private projection!: BowlingProjection;

  private ballSprite!: Phaser.GameObjects.Sprite;
  private ballShadow!: Phaser.GameObjects.Sprite;
  private trail!: Phaser.GameObjects.Graphics;
  private trailPoints: { x: number; y: number }[] = [];
  private readouts!: { tick: PixelText; position: PixelText; velocity: PixelText; seed: PixelText };
  private bounceFlash!: PixelText;
  private tick = 0;

  constructor() {
    super('match');
  }

  preload(): void {
    loadGameAssets(this.load);
  }

  create(): void {
    registerAnimations(this);
    const metadata = this.cache.json.get('view_bowling_projection') as
      ProjectionMetadata | undefined;
    if (!metadata) throw new Error('view_bowling.json projection metadata failed to load');
    this.projection = new BowlingProjection(metadata);

    this.buildGround();
    this.buildBallObjects();
    this.buildHud();

    window.addEventListener(BALL_LAB_UPDATE_EVENT, this.handleControlsUpdate);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener(BALL_LAB_UPDATE_EVENT, this.handleControlsUpdate);
    });
    this.resetBall();
  }

  // --- scene construction --------------------------------------------------

  /** Place a character sprite standing at a world position, scaled by depth. */
  private character(key: string, clip: string, x: number, z: number, flip = false): void {
    const point = this.projection.project(x, 0, z);
    const sprite = this.add.sprite(point.x, point.y, key);
    sprite.setOrigin(0.5, FOOT_ORIGIN).setScale(this.projection.spriteScale(z)).setFlipX(flip);
    sprite.play(`${key}.${clip}`);
  }

  private stumpsAt(z: number): void {
    const point = this.projection.project(0, 0, z);
    // Stumps are 0.71 m tall and the sprite art is 28px from base to bail.
    const scale = (0.71 * point.pixelsPerMetre) / 28;
    this.add
      .image(point.x, point.y, 'stumps', FRAMES.stumps.intact)
      .setOrigin(0.5, STUMP_ORIGIN)
      .setScale(scale);
  }

  private buildGround(): void {
    this.add.image(0, 0, 'view_bowling').setOrigin(0, 0);

    const { lengthMetres } = this.projection.pitch;

    // Bowler's end first so nearer objects paint over it.
    this.stumpsAt(lengthMetres);
    this.character('umpire', 'idle', -2.6, lengthMetres + 1.6);
    this.character('bowler_fast_right', 'runup', 0.5, lengthMetres - 2.2);

    // Ring fielders, roughly a standard one-day field.
    this.character('fielder_navy', 'idle', -13, 26, true);
    this.character('fielder_crimson', 'idle', 15, 24);
    this.character('fielder_navy', 'idle', -20, 8, true);
    this.character('fielder_crimson', 'idle', 22, 6);

    // Striker's end. The batter stands in front of the stumps, so the stumps are
    // nearer the camera and must paint last.
    this.character('batter_right', 'idle', -0.9, 0.9);
    this.stumpsAt(0);
  }

  private buildBallObjects(): void {
    this.trail = this.add.graphics();
    this.ballShadow = this.add.sprite(320, 320, 'shadow', FRAMES.shadow.smallest);
    this.ballSprite = this.add.sprite(320, 300, 'ball', FRAMES.ball.farthest);
  }

  private buildHud(): void {
    const panel = this.add.nineslice(8, 8, 'ui_panel', undefined, 232, 74, 8, 8, 8, 8);
    panel.setOrigin(0, 0).setAlpha(0.9);

    new PixelText(this, 18, 16, 'BALL LAB', { scale: 2, color: 0xffcc44 });
    this.readouts = {
      tick: new PixelText(this, 18, 34, '', { scale: 1, color: 0xffddaa }),
      position: new PixelText(this, 18, 44, '', { scale: 1, color: 0xffddaa }),
      velocity: new PixelText(this, 18, 54, '', { scale: 1, color: 0xbb9966 }),
      seed: new PixelText(this, 18, 64, '', { scale: 1, color: 0xbb9966 }),
    };
    this.add.image(228, 20, 'ui_icons', FRAMES.icon.ball).setScale(1);

    this.bounceFlash = new PixelText(this, 20, 90, '', {
      scale: 2,
      color: 0x66dd77,
      shadow: true,
    });

    new PixelText(this, VIEW_WIDTH - 232, VIEW_HEIGHT - 16, 'ORIGINAL ART - ASSET FORGE 0.1.0', {
      scale: 1,
      color: 0xbb9966,
      shadow: true,
    });
  }

  // --- frame loop ----------------------------------------------------------

  update(_time: number, deltaMilliseconds: number): void {
    let bouncedThisFrame = false;

    this.clock.advance(Math.min(deltaMilliseconds / 1_000, 0.1), (deltaSeconds) => {
      const result = stepBall(this.ball, deltaSeconds, {
        gravityMetresPerSecondSquared: 9.81,
        pitchHeightMetres: 0,
        restitution: this.controls.restitution,
        longitudinalRetention: 0.88,
      });
      this.ball = result.state;
      bouncedThisFrame = bouncedThisFrame || result.bounced;
      this.tick += 1;
    });

    this.renderBall();
    this.renderReadouts();

    if (bouncedThisFrame) {
      const z = this.projection.fromEngineZ(this.ball.position.z);
      this.bounceFlash.setText(`PITCHED ${z.toFixed(1)}M FROM STRIKER`);
      this.sound.play('ball_bounce', { volume: 0.5 });
    }

    if (this.ball.position.z > 13 || this.ball.position.z < -20) this.resetBall();
  }

  private renderBall(): void {
    const artZ = this.projection.fromEngineZ(this.ball.position.z);
    const air = this.projection.project(this.ball.position.x, this.ball.position.y, artZ);
    const ground = this.projection.project(this.ball.position.x, 0, artZ);

    const band = BALL_DEPTH_BANDS.filter((edge) => air.depth < edge).length;
    this.ballSprite.setPosition(air.x, air.y).setFrame(band);
    this.ballShadow
      .setPosition(ground.x, ground.y)
      .setFrame(Math.max(0, FRAMES.shadow.smallest - band))
      // Shadows tighten as the ball climbs.
      .setAlpha(Phaser.Math.Clamp(1 - this.ball.position.y / 4, 0.25, 1));

    this.trailPoints.push({ x: air.x, y: air.y });
    if (this.trailPoints.length > 90) this.trailPoints.shift();
    this.trail.clear();
    this.trailPoints.forEach((point, index) => {
      const strength = index / this.trailPoints.length;
      this.trail.fillStyle(0xffcc44, strength * 0.5);
      this.trail.fillRect(point.x, point.y, 1, 1);
    });
  }

  private renderReadouts(): void {
    const p = this.ball.position;
    const v = this.ball.velocity;
    this.readouts.tick.setText(`TICK ${this.tick}  PHASE ${this.ball.phase.toUpperCase()}`);
    this.readouts.position.setText(`POS ${p.x.toFixed(2)} ${p.y.toFixed(2)} ${p.z.toFixed(2)} M`);
    this.readouts.velocity.setText(`VEL ${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.z.toFixed(1)} M/S`);
    this.readouts.seed.setText(`BOUNCES ${this.ball.bounceCount}  SEED 58291031`);
  }

  // --- controls ------------------------------------------------------------

  private handleControlsUpdate = (event: Event): void => {
    this.controls = (event as CustomEvent<BallLabControls>).detail;
    this.resetBall();
  };

  private resetBall(): void {
    const speedMetresPerSecond = this.controls.speedKph / 3.6;
    this.ball = createReleasedBall(
      vec3(0, 2.1, -10),
      vec3(this.controls.lateralVelocity, this.controls.verticalVelocity, speedMetresPerSecond),
    );
    this.clock.reset();
    this.trailPoints = [];
    this.bounceFlash.setText('');
    this.tick = 0;
  }
}
