import { PlatformDef, Rect } from '../data/types.ts';
import { rectsOverlap } from '../engine/physics.ts';

export type ProjectileOwner = 'player' | 'enemy';

export interface Projectile {
  id: number;
  owner: ProjectileOwner;
  kind: 'bullet' | 'pellet' | 'rifle' | 'dynamite';
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  damage: number;
  knockbackX: number;
  knockbackY: number;
  pierceLeft: number;
  hitIds: Set<number>;
  life: number;
  gravity: number;
  color: string;
  fuse?: number;
  explosiveRadius?: number;
  alive: boolean;
}

let nextProjId = 1;

export function createProjectile(
  params: Omit<Projectile, 'id' | 'hitIds' | 'alive'>,
): Projectile {
  return {
    ...params,
    id: nextProjId++,
    hitIds: new Set(),
    alive: true,
  };
}

export interface ProjectileUpdateResult {
  exploded: Array<{ x: number; y: number; radius: number; damage: number; owner: ProjectileOwner; knockbackX: number; knockbackY: number }>;
}

export function updateProjectiles(
  list: Projectile[],
  dt: number,
  platforms: PlatformDef[],
  worldWidth: number,
): ProjectileUpdateResult {
  const result: ProjectileUpdateResult = { exploded: [] };

  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.life -= dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (p.kind === 'dynamite') {
      if (p.fuse !== undefined) {
        p.fuse -= dt;
        if (p.fuse <= 0) {
          result.exploded.push({
            x: p.x + p.w * 0.5,
            y: p.y + p.h * 0.5,
            radius: p.explosiveRadius ?? 68,
            damage: p.damage,
            owner: p.owner,
            knockbackX: p.knockbackX,
            knockbackY: p.knockbackY,
          });
          p.alive = false;
        }
      }
      // Rebote nas plataformas
      const rect: Rect = { x: p.x, y: p.y, w: p.w, h: p.h };
      for (const plat of platforms) {
        if (!rectsOverlap(rect, plat)) continue;
        if (p.vy > 0 && p.y + p.h - p.vy * dt <= plat.y + 8) {
          p.y = plat.y - p.h;
          p.vy = -Math.abs(p.vy) * 0.42;
          p.vx *= 0.72;
        } else if (!plat.oneWay) {
          p.vx *= -0.5;
        }
      }
      if (p.x < 4 || p.x + p.w > worldWidth - 4) {
        p.vx *= -0.6;
      }
    } else {
      // Projétil balístico colide apenas com paredes sólidas
      const rect: Rect = { x: p.x, y: p.y, w: p.w, h: p.h };
      for (const plat of platforms) {
        if (plat.oneWay) continue;
        if (rectsOverlap(rect, plat)) {
          p.alive = false;
          break;
        }
      }
      if (p.x < -16 || p.x > worldWidth + 16 || p.y < -40 || p.y > 420) {
        p.alive = false;
      }
    }

    if (p.life <= 0 || !p.alive) {
      list.splice(i, 1);
    }
  }

  return result;
}

export function renderProjectiles(
  ctx: CanvasRenderingContext2D,
  list: Projectile[],
  ox: number,
  oy: number,
  time: number,
): void {
  for (const p of list) {
    const rx = Math.round(p.x - ox);
    const ry = Math.round(p.y - oy);

    if (p.kind === 'dynamite') {
      ctx.save();
      ctx.translate(rx + 3, ry + 4);
      ctx.rotate(time * 10);
      ctx.fillStyle = '#1a110b';
      ctx.fillRect(-3, -5, 6, 10);
      ctx.fillStyle = '#cc3a26';
      ctx.fillRect(-2, -4, 4, 8);
      ctx.fillStyle = '#f0b842';
      ctx.fillRect(-2, -1, 4, 2);
      // Pavio faiscante
      ctx.fillStyle = Math.floor(time * 24) % 2 === 0 ? '#fff7d6' : '#ff7d2e';
      ctx.fillRect(-1, -7, 3, 3);
      ctx.restore();
    } else if (p.kind === 'rifle') {
      // Traço longo e brilhante (perfuração)
      const dir = Math.sign(p.vx) || 1;
      ctx.fillStyle = '#ff9933';
      ctx.fillRect(rx - dir * 10, ry, 14, p.h);
      ctx.fillStyle = '#fff7d6';
      ctx.fillRect(rx, ry, p.w + 4, p.h);
    } else {
      ctx.fillStyle = '#1a110b';
      ctx.fillRect(rx - 1, ry - 1, p.w + 2, p.h + 2);
      ctx.fillStyle = p.color;
      ctx.fillRect(rx, ry, p.w, p.h);
    }
  }
}
