export type ShotStyle = 'leave' | 'frontFoot' | 'backFoot';

export interface BattingInput {
  style: ShotStyle;
  direction: 'offSide' | 'straight' | 'legSide';
  lofted: boolean;
}

export type ShotQuality = 'leave' | 'perfect' | 'good' | 'mishit' | 'edge' | 'miss';

export interface ShotResolution {
  quality: ShotQuality;
  feedback: string;
  runs: 0 | 1 | 2 | 4 | 6;
  wicket: boolean;
}

/**
 * Resolves the first playable batting interaction from ball position at the moment
 * of input. It is deliberately deterministic: later skill/attribute variation can
 * be injected above this pure geometry-and-timing rule.
 */
export function resolveShot(
  ballZMetres: number,
  ballHeightMetres: number,
  input: BattingInput,
): ShotResolution {
  if (input.style === 'leave')
    return { quality: 'leave', feedback: 'LEFT ALONE', runs: 0, wicket: false };

  const timingError = Math.abs(ballZMetres - 9.8);
  const playableHeight = ballHeightMetres <= 1.35;

  // A keyboard action needs a forgiving first-playable window. At 29 m/s this is
  // roughly 100 ms either side of the bat; later difficulty can narrow it.
  if (!playableHeight || timingError > 2.9) {
    return {
      quality: 'miss',
      feedback: 'MISSED IT',
      runs: 0,
      wicket: ballZMetres > 9.95 && playableHeight,
    };
  }
  if (timingError <= 0.45) {
    return {
      quality: 'perfect',
      feedback: input.lofted ? 'PERFECT - SIX!' : 'MIDDLE OF THE BAT - FOUR!',
      runs: input.lofted ? 6 : 4,
      wicket: false,
    };
  }
  if (timingError <= 1.25) {
    return { quality: 'good', feedback: 'WELL TIMED - TWO RUNS', runs: 2, wicket: false };
  }
  if (input.direction === 'offSide') {
    return { quality: 'edge', feedback: 'OUTSIDE EDGE - SAFE', runs: 1, wicket: false };
  }
  return { quality: 'mishit', feedback: 'MISHIT - DOT BALL', runs: 0, wicket: false };
}
