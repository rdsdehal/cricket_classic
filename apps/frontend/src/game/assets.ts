/**
 * Asset registry for the Phaser layer.
 *
 * Everything here is produced by `tools/asset-forge` (`pnpm assets`) and served from
 * `apps/frontend/public/assets`, which is a generated mirror of the committed
 * `assets/` directory. Cell sizes mirror the constants in the forge; if you change
 * one there, change it here too — `assets/manifest.json` records the authoritative
 * values for every file.
 */

export const ASSET_BASE = '/assets';

export const CHARACTER_CELL = { frameWidth: 48, frameHeight: 48 } as const;

export interface SheetSpec {
  /** Texture key used everywhere in the scene code. */
  key: string;
  /** Path below `ASSET_BASE`, without extension. */
  path: string;
  frameWidth: number;
  frameHeight: number;
  /** Whether a `.json` sidecar with animation clips sits next to the image. */
  animated: boolean;
}

const character = (key: string, path = `sprites/${key}`): SheetSpec => ({
  key,
  path,
  ...CHARACTER_CELL,
  animated: true,
});

export const SPRITE_SHEETS: SheetSpec[] = [
  // Broadcast camera (bowler's end looking toward the striker): bowler and umpire
  // face away from the camera, batter and keeper face it. See rig-facing.mjs.
  character('batter_front'),
  character('bowler_back'),
  character('umpire_back'),
  character('keeper_front'),
  // Side-profile banks: kept for the top-down field camera and outfield fielders.
  character('batter_right'),
  character('batter_left'),
  character('bowler_fast_right'),
  character('bowler_fast_left'),
  character('bowler_spin_right'),
  character('bowler_spin_left'),
  character('fielder_navy'),
  character('fielder_crimson'),
  character('fielder_gold'),
  character('fielder_forest'),
  character('keeper'),
  character('umpire'),
  { key: 'ball', path: 'sprites/ball', frameWidth: 10, frameHeight: 10, animated: false },
  { key: 'stumps', path: 'sprites/stumps', frameWidth: 32, frameHeight: 48, animated: false },
  { key: 'shadow', path: 'sprites/shadow', frameWidth: 26, frameHeight: 12, animated: false },
  { key: 'marker', path: 'sprites/marker', frameWidth: 28, frameHeight: 14, animated: false },
  { key: 'ui_icons', path: 'sprites/ui_icons', frameWidth: 16, frameHeight: 16, animated: false },
  { key: 'font', path: 'ui/font', frameWidth: 8, frameHeight: 8, animated: false },
];

export const IMAGES = [
  { key: 'view_bowling', path: 'environment/view_bowling' },
  { key: 'view_field', path: 'environment/view_field' },
  { key: 'turf_tile', path: 'environment/turf_tile' },
  { key: 'stand_tile', path: 'environment/stand_tile' },
  { key: 'pitch_strip', path: 'environment/pitch_strip' },
  { key: 'ui_panel', path: 'ui/panel' },
  { key: 'timing_meter', path: 'ui/timing_meter' },
  { key: 'timing_needle', path: 'ui/timing_needle' },
] as const;

export const SOUNDS = [
  'bat_middle',
  'bat_edge',
  'bat_mishit',
  'bat_six',
  'ball_bounce',
  'rope_thump',
  'footstep',
  'stumps_shatter',
  'catch',
  'crowd_cheer',
  'crowd_four',
  'crowd_wicket',
  'crowd_appeal',
  'crowd_murmur',
  'ui_select',
  'ui_move',
  'umpire_cue',
] as const;

/** Frame indices inside the static sheets, named so scene code never uses magic numbers. */
export const FRAMES = {
  stumps: { intact: 0, bailLeft: 1, bailRight: 2, shattered: 3 },
  /** Ball sizes run small (far) to large (near) — pick from simulated depth. */
  ball: { farthest: 0, far: 1, mid: 2, near: 3, nearest: 4 },
  shadow: { largest: 0, large: 1, small: 2, smallest: 3 },
  marker: { idle: 0, pulse: 1 },
  icon: {
    wicket: 0,
    ball: 1,
    bat: 2,
    helmet: 3,
    glove: 4,
    target: 5,
    chevronUp: 6,
    chevronDown: 7,
    pause: 8,
    boundary: 9,
  },
} as const;

interface AtlasClip {
  frames: number[];
  frameRate: number;
  repeat: number;
}

interface AtlasMeta {
  frameWidth: number;
  frameHeight: number;
  frameCount: number;
  frameNames: string[];
  animations: Record<string, AtlasClip>;
}

/** Queue every generated asset. Call from a scene's `preload`. */
export function loadGameAssets(loader: Phaser.Loader.LoaderPlugin): void {
  for (const sheet of SPRITE_SHEETS) {
    loader.spritesheet(sheet.key, `${ASSET_BASE}/${sheet.path}.png`, {
      frameWidth: sheet.frameWidth,
      frameHeight: sheet.frameHeight,
    });
    if (sheet.animated) loader.json(`${sheet.key}_atlas`, `${ASSET_BASE}/${sheet.path}.json`);
  }
  for (const image of IMAGES) loader.image(image.key, `${ASSET_BASE}/${image.path}.png`);
  for (const sound of SOUNDS) loader.audio(sound, `${ASSET_BASE}/audio/${sound}.wav`);
  // Camera model the bowling backdrop was drawn with — see game/projection.ts.
  loader.json('view_bowling_projection', `${ASSET_BASE}/environment/view_bowling.json`);
}

/**
 * Turn each sheet's sidecar clips into Phaser animations keyed `sheet.clip`
 * (for example `batter_right.driveFront`).
 */
export function registerAnimations(scene: Phaser.Scene): void {
  for (const sheet of SPRITE_SHEETS) {
    if (!sheet.animated) continue;
    const atlas = scene.cache.json.get(`${sheet.key}_atlas`) as AtlasMeta | undefined;
    if (!atlas) continue;
    for (const [clipName, clip] of Object.entries(atlas.animations)) {
      const animKey = `${sheet.key}.${clipName}`;
      if (scene.anims.exists(animKey)) continue;
      scene.anims.create({
        key: animKey,
        frames: clip.frames.map((frame) => ({ key: sheet.key, frame })),
        frameRate: clip.frameRate,
        repeat: clip.repeat,
      });
    }
  }
}
