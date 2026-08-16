export const DEFAULT_SIMULATION_HZ = 120;

export class FixedStepClock {
  private accumulatorSeconds = 0;
  private readonly stepSeconds: number;

  constructor(hertz = DEFAULT_SIMULATION_HZ) {
    this.stepSeconds = 1 / hertz;
  }

  advance(frameDeltaSeconds: number, onTick: (deltaSeconds: number) => void): number {
    this.accumulatorSeconds += Math.max(0, frameDeltaSeconds);
    let ticks = 0;

    while (this.accumulatorSeconds + Number.EPSILON >= this.stepSeconds) {
      onTick(this.stepSeconds);
      this.accumulatorSeconds -= this.stepSeconds;
      ticks += 1;
    }

    return ticks;
  }

  reset(): void {
    this.accumulatorSeconds = 0;
  }
}
