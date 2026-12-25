export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
  fade?: boolean;
  kind?: 'pixel' | 'ring' | 'spark';
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale?: number;
}

export interface SlashEffect {
  x: number;
  y: number;
  facing: number;
  step: number;
  life: number;
  maxLife: number;
  color: string;
  isLauncher?: boolean;
}

export class ParticleSystem {
  public particles: Particle[] = [];
  public texts: FloatingText[] = [];
  public slashes: SlashEffect[] = [];

  public clear(): void {
    this.particles.length = 0;
    this.texts.length = 0;
    this.slashes.length = 0;
  }

  public burst(
    x: number,
    y: number,
    count: number,
    colors: string[],
    speedMin: number,
    speedMax: number,
    gravity = 280,
    size = 2,
    life = 0.35,
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      const color = colors[Math.floor(Math.random() * colors.length)];
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 35,
        life: life * (0.65 + Math.random() * 0.65),
        maxLife: life * 1.2,
        size: Math.max(1, size + (Math.random() > 0.6 ? 1 : 0)),
        color,
        gravity,
        kind: 'pixel',
      });
    }
  }

  public dust(x: number, y: number, count = 5, color = '#d8bc82'): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y - Math.random() * 3,
        vx: (Math.random() - 0.5) * 45,
        vy: -12 - Math.random() * 28,
        life: 0.24 + Math.random() * 0.2,
        maxLife: 0.44,
        size: Math.random() > 0.4 ? 2 : 3,
        color,
        gravity: 35,
        kind: 'pixel',
      });
    }
  }

  public muzzleFlash(x: number, y: number, dirX: number, dirY: number, color = '#fff7d6'): void {
    for (let i = 0; i < 6; i++) {
      const spread = (Math.random() - 0.5) * 0.8;
      const base = Math.atan2(dirY, dirX) + spread;
      const spd = 60 + Math.random() * 110;
      this.particles.push({
        x,
        y,
        vx: Math.cos(base) * spd,
        vy: Math.sin(base) * spd,
        life: 0.08 + Math.random() * 0.09,
        maxLife: 0.17,
        size: i < 2 ? 3 : 2,
        color: i % 2 === 0 ? color : '#ff9933',
        gravity: 0,
        kind: 'spark',
      });
    }
  }

  public explosion(x: number, y: number, radius = 58): void {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: 0.28,
      maxLife: 0.28,
      size: radius,
      color: '#fff7d6',
      gravity: 0,
      kind: 'ring',
    });
    this.burst(x, y, 22, ['#fff7d6', '#f0b842', '#ff7d2e', '#b83227'], 65, 220, 220, 3, 0.52);
    this.burst(x, y, 12, ['#4a372a', '#2b1e16', '#6b5344'], 30, 110, -45, 4, 0.72);
  }

  public slash(x: number, y: number, facing: number, step: number, color: string, isLauncher = false): void {
    this.slashes.push({
      x,
      y,
      facing,
      step,
      life: 0.15,
      maxLife: 0.15,
      color,
      isLauncher,
    });
  }

  public floatText(x: number, y: number, text: string, color = '#fff7d6', scale = 1): void {
    this.texts.push({
      x,
      y,
      vy: -36,
      text,
      color,
      life: 0.7,
      maxLife: 0.7,
      scale,
    });
  }

  public update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.kind !== 'ring') {
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= 0.94;
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.life -= dt;
      if (s.life <= 0) this.slashes.splice(i, 1);
    }
  }

  public render(ctx: CanvasRenderingContext2D, ox: number, oy: number): void {
    for (const p of this.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      const px = Math.round(p.x - ox);
      const py = Math.round(p.y - oy);

      if (p.kind === 'ring') {
        const progress = 1 - alpha;
        const r = Math.max(2, Math.round(p.size * progress));
        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = progress < 0.35 ? '#fff7d6' : '#ff7d2e';
        ctx.lineWidth = Math.max(1, Math.round(4 * alpha));
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(px, py, p.size, p.size);
      ctx.restore();
    }

    for (const s of this.slashes) {
      const alpha = Math.max(0, s.life / s.maxLife);
      const sx = Math.round(s.x - ox);
      const sy = Math.round(s.y - oy);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(s.facing, 1);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.isLauncher ? 4 : 3;
      ctx.beginPath();
      if (s.isLauncher) {
        ctx.arc(4, 2, 22, -Math.PI * 0.95, Math.PI * 0.15);
      } else if (s.step === 1) {
        ctx.arc(2, 0, 20, -Math.PI * 0.55, Math.PI * 0.35);
      } else if (s.step === 2) {
        ctx.arc(4, -2, 22, -Math.PI * 0.25, Math.PI * 0.65);
      } else {
        ctx.arc(6, 0, 26, -Math.PI * 0.6, Math.PI * 0.55);
      }
      ctx.stroke();

      ctx.strokeStyle = '#fff7d6';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(s.isLauncher ? 4 : 3, 0, s.isLauncher ? 20 : 18, -Math.PI * 0.5, Math.PI * 0.35);
      ctx.stroke();
      ctx.restore();
    }

    for (const t of this.texts) {
      const alpha = Math.max(0, Math.min(1, t.life / (t.maxLife * 0.6)));
      const tx = Math.round(t.x - ox);
      const ty = Math.round(t.y - oy);
      const size = t.scale ? Math.round(8 * t.scale) : 8;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `bold ${size}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1a110b';
      ctx.fillText(t.text, tx + 1, ty + 1);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, tx, ty);
      ctx.restore();
    }
  }
}
