import Phaser from 'phaser';
import {
  createReleasedBall,
  FixedStepClock,
  resolveShot,
  stepBall,
  vec3,
  type BallState,
  type ShotStyle,
} from '@browser-cricket/cricket-engine';
import { FRAMES, loadGameAssets, registerAnimations } from './assets';
import { PixelText } from './PixelText';
import { BowlingProjection, type ProjectionMetadata } from './projection';

const VIEW_HEIGHT = 360;

export class BattingPracticeScene extends Phaser.Scene {
  private clock = new FixedStepClock();
  private projection!: BowlingProjection;
  private ball!: BallState;
  private ballSprite!: Phaser.GameObjects.Sprite;
  private batter!: Phaser.GameObjects.Sprite;
  private bowler!: Phaser.GameObjects.Sprite;
  private scoreText!: PixelText;
  private messageText!: PixelText;
  private instructionText!: PixelText;
  private score = 0;
  private balls = 0;
  private lockedUntil = 0;

  constructor() {
    super('batting-practice');
  }

  preload(): void {
    loadGameAssets(this.load);
  }

  create(): void {
    registerAnimations(this);
    const metadata = this.cache.json.get('view_bowling_projection') as ProjectionMetadata;
    this.projection = new BowlingProjection(metadata);
    this.createGround();
    this.ballSprite = this.add.sprite(320, 160, 'ball', FRAMES.ball.farthest);

    this.add.nineslice(8, 8, 'ui_panel', undefined, 258, 44, 8, 8, 8, 8).setOrigin(0, 0);
    this.scoreText = new PixelText(this, 18, 17, '', { scale: 2, color: 0xffcc44, shadow: true });
    this.messageText = new PixelText(this, 18, 58, 'WAIT FOR THE DELIVERY', {
      scale: 2,
      color: 0xffffff,
      shadow: true,
    });
    this.instructionText = new PixelText(
      this,
      12,
      VIEW_HEIGHT - 32,
      'S FRONT FOOT  D BACK FOOT  ARROWS DIRECTION  SHIFT LOFT  A LEAVE',
      { scale: 1, color: 0xffddaa, shadow: true },
    );
    this.input.keyboard?.on('keydown', this.handleKeyDown, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.input.keyboard?.off('keydown', this.handleKeyDown, this),
    );
    this.resetDelivery();
  }

  update(time: number, deltaMilliseconds: number): void {
    if (time < this.lockedUntil) return;
    this.clock.advance(Math.min(deltaMilliseconds / 1_000, 0.1), (deltaSeconds) => {
      this.ball = stepBall(this.ball, deltaSeconds).state;
    });
    this.renderBall();
    if (this.ball.position.z > 7 && this.ball.position.z < 10.6) {
      this.messageText.setText('PLAY NOW!  S OR D + ARROW');
    }
    if (this.ball.position.z > 11.4) this.finishBall('DOT BALL');
  }

  private createGround(): void {
    this.add.image(0, 0, 'view_bowling').setOrigin(0, 0);
    // Camera sits close behind the bowler's end, looking toward the striker: the
    // bowler and umpire read from behind (near, large), the batter and keeper face
    // the camera (far, small) — see docs/ART_DIRECTION.md.
    this.bowler = this.placeCharacter('bowler_back', 'runup', 0.5, 18.5);
    this.placeCharacter('umpire_back', 'idle', -2.7, 21.2);
    this.batter = this.placeCharacter('batter_front', 'idle', -0.8, 0.8);
    this.placeCharacter('keeper_front', 'crouch', 0.2, -1.6);
    this.placeStumps(0);
    this.placeStumps(20.12);
  }

  private placeCharacter(
    key: string,
    animation: string,
    x: number,
    z: number,
    flip = false,
  ): Phaser.GameObjects.Sprite {
    const point = this.projection.project(x, 0, z);
    const sprite = this.add
      .sprite(point.x, point.y, key)
      .setOrigin(0.5, 45 / 48)
      .setScale(this.projection.spriteScale(z))
      .setFlipX(flip)
      .play(`${key}.${animation}`);
    return sprite;
  }

  private placeStumps(z: number): void {
    const point = this.projection.project(0, 0, z);
    this.add
      .image(point.x, point.y, 'stumps', FRAMES.stumps.intact)
      .setOrigin(0.5, 44 / 48)
      .setScale((0.71 * point.pixelsPerMetre) / 28);
  }

  private renderBall(): void {
    const artZ = this.projection.fromEngineZ(this.ball.position.z);
    const point = this.projection.project(this.ball.position.x, this.ball.position.y, artZ);
    const frame =
      point.depth < 9 ? FRAMES.ball.near : point.depth < 16 ? FRAMES.ball.mid : FRAMES.ball.far;
    this.ballSprite.setPosition(point.x, point.y).setFrame(frame);
    this.scoreText.setText(`PRACTICE  ${this.score}/${this.balls}`);
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (performance.now() < this.lockedUntil) return;
    const key = event.key.toLowerCase();
    if (key === 'a') {
      this.playShot('leave', event);
      return;
    }
    if (key === 's') this.playShot('frontFoot', event);
    if (key === 'd') this.playShot('backFoot', event);
  }

  private playShot(style: ShotStyle, event: KeyboardEvent): void {
    const keys = this.input.keyboard;
    const left = keys?.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT).isDown;
    const right = keys?.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT).isDown;
    const lofted = event.shiftKey;
    const direction = left ? 'offSide' : right ? 'legSide' : 'straight';
    const outcome = resolveShot(this.ball.position.z, this.ball.position.y, {
      style,
      direction,
      lofted,
    });
    this.animateBatter(style, direction, lofted);
    this.score += outcome.runs;
    this.balls += 1;
    this.messageText.setText(outcome.wicket ? 'BOWLED!' : outcome.feedback);
    this.playOutcomeSound(outcome);
    this.finishBall(outcome.wicket ? 'WICKET' : outcome.feedback);
  }

  private playOutcomeSound(outcome: ReturnType<typeof resolveShot>): void {
    if (outcome.wicket) {
      this.sound.play('stumps_shatter', { volume: 0.7 });
      this.time.delayedCall(120, () => this.sound.play('crowd_wicket', { volume: 0.75 }));
      return;
    }
    if (outcome.quality === 'perfect') {
      this.sound.play(outcome.runs === 6 ? 'bat_six' : 'bat_middle', { volume: 0.7 });
      this.time.delayedCall(90, () =>
        this.sound.play(outcome.runs === 6 ? 'crowd_cheer' : 'crowd_four', { volume: 0.7 }),
      );
      this.time.delayedCall(280, () => this.sound.play('rope_thump', { volume: 0.4 }));
      return;
    }
    if (outcome.quality === 'edge') {
      this.sound.play('bat_edge', { volume: 0.6 });
      this.time.delayedCall(80, () => this.sound.play('crowd_appeal', { volume: 0.45 }));
      return;
    }
    if (outcome.quality === 'good') {
      this.sound.play('bat_middle', { volume: 0.65 });
      this.sound.play('footstep', { volume: 0.4 });
      this.time.delayedCall(160, () => this.sound.play('footstep', { volume: 0.4 }));
      return;
    }
    this.sound.play('bat_mishit', { volume: 0.5 });
  }

  private animateBatter(
    style: ShotStyle,
    direction: 'offSide' | 'straight' | 'legSide',
    lofted: boolean,
  ): void {
    const animation =
      style === 'leave'
        ? 'leave'
        : lofted
          ? 'loft'
          : style === 'frontFoot'
            ? direction === 'offSide'
              ? 'cutBack'
              : 'driveFront'
            : direction === 'legSide'
              ? 'pull'
              : 'cutBack';
    this.batter.play(`batter_front.${animation}`, true);
    this.time.delayedCall(520, () => this.batter.play('batter_front.idle', true));
  }

  private finishBall(message: string): void {
    this.messageText.setText(message);
    this.lockedUntil = performance.now() + 1_100;
    this.time.delayedCall(1_100, () => this.resetDelivery());
  }

  private resetDelivery(): void {
    this.ball = createReleasedBall(vec3(0.2, 2.1, -10), vec3(-0.25, -4.6, 29));
    this.clock.reset();
    this.lockedUntil = 0;
    this.bowler.play('bowler_back.runup', true);
    this.batter.play('batter_front.idle', true);
    this.messageText.setText('PLAY S OR D WITH ARROW DIRECTION');
  }
}
