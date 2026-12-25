import { FIXED_DT, MAX_FRAME_DT } from '../data/config.ts';

export class FixedLoop {
  private rafId = 0;
  private running = false;
  private lastTime = 0;
  private accumulator = 0;
  private hitstopTimer = 0;
  private readonly onTick: (dt: number) => void;
  private readonly onRender: () => void;

  constructor(onTick: (dt: number) => void, onRender: () => void) {
    this.onTick = onTick;
    this.onRender = onRender;
  }

  public addHitstop(durationSec: number): void {
    this.hitstopTimer = Math.max(this.hitstopTimer, durationSec);
  }

  public isFrozen(): boolean {
    return this.hitstopTimer > 0;
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame((now) => this.frame(now));
  }

  public stop(): void {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  private frame(now: number): void {
    if (!this.running) return;

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const clampedDt = Math.min(Math.max(rawDt, 0), MAX_FRAME_DT);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - clampedDt);
    } else {
      this.accumulator += clampedDt;
      let steps = 0;
      while (this.accumulator >= FIXED_DT && steps < 4) {
        this.onTick(FIXED_DT);
        this.accumulator -= FIXED_DT;
        steps++;
      }
    }

    this.onRender();
    this.rafId = requestAnimationFrame((next) => this.frame(next));
  }
}
