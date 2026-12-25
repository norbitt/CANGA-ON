import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../data/config.ts';

export class Camera {
  public x = 0;
  public y = 0;
  public shakeX = 0;
  public shakeY = 0;
  private shakeIntensity = 0;
  private shakeDuration = 0;
  private shakeTimer = 0;
  private worldWidth = VIRTUAL_WIDTH;
  private worldHeight = VIRTUAL_HEIGHT;

  public setBounds(width: number, height: number): void {
    this.worldWidth = Math.max(width, VIRTUAL_WIDTH);
    this.worldHeight = Math.max(height, VIRTUAL_HEIGHT);
  }

  public snapTo(targetX: number, targetY: number): void {
    this.x = this.clampX(targetX - VIRTUAL_WIDTH * 0.5);
    this.y = this.clampY(targetY - VIRTUAL_HEIGHT * 0.55);
  }

  public shake(intensity: number, duration = 0.16): void {
    if (intensity >= this.shakeIntensity || this.shakeTimer <= 0) {
      this.shakeIntensity = Math.min(12, Math.max(this.shakeIntensity, intensity));
      this.shakeDuration = Math.max(duration, 0.05);
      this.shakeTimer = Math.max(this.shakeTimer, duration);
    }
  }

  public update(targetX: number, targetY: number, facing: number, dt: number): void {
    const desiredX = this.clampX(targetX + facing * 28 - VIRTUAL_WIDTH * 0.5);
    const desiredY = this.clampY(targetY - VIRTUAL_HEIGHT * 0.56);

    const smooth = 1 - Math.exp(-7.5 * dt);
    this.x += (desiredX - this.x) * smooth;
    this.y += (desiredY - this.y) * smooth;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = this.shakeTimer / Math.max(this.shakeDuration, 0.01);
      const mag = this.shakeIntensity * decay;
      this.shakeX = Math.round((Math.random() * 2 - 1) * mag);
      this.shakeY = Math.round((Math.random() * 2 - 1) * mag);
      if (this.shakeTimer === 0) {
        this.shakeIntensity = 0;
        this.shakeX = 0;
        this.shakeY = 0;
      }
    }
  }

  public getRenderOffset(): { ox: number; oy: number } {
    return {
      ox: Math.round(this.x) + this.shakeX,
      oy: Math.round(this.y) + this.shakeY,
    };
  }

  private clampX(x: number): number {
    return Math.max(0, Math.min(this.worldWidth - VIRTUAL_WIDTH, x));
  }

  private clampY(y: number): number {
    return Math.max(0, Math.min(this.worldHeight - VIRTUAL_HEIGHT, y));
  }
}
