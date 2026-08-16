import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { BattingPracticeScene } from './BattingPracticeScene';

export function PhaserMount() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hostRef.current) return;

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: hostRef.current,
      // The art is authored at this internal resolution (master plan §31.2) and
      // upscaled with nearest-neighbour filtering, so pixels stay crisp squares.
      width: 640,
      height: 360,
      backgroundColor: '#3377cc',
      pixelArt: true,
      roundPixels: true,
      scene: BattingPracticeScene,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    });

    return () => game.destroy(true);
  }, []);

  return <div className="game-canvas" ref={hostRef} />;
}
