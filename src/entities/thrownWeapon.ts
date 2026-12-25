import { PlatformDef, Rect, WeaponId } from '../data/types.ts';
import { WEAPONS } from '../data/weapons.ts';
import { rectsOverlap } from '../engine/physics.ts';

export interface ThrownWeapon {
  id: number;
  weaponId: WeaponId;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  damage: number;
  stun: number;
  rotation: number;
  bounces: number;
  life: number;
  alive: boolean;
  hitIds: Set<number>;
}

let nextThrownId = 1;

export function createThrownWeapon(
  weaponId: WeaponId,
  x: number,
  y: number,
  dirX: number,
  dirY = -0.2,
): ThrownWeapon {
  const def = WEAPONS[weaponId];
  return {
    id: nextThrownId++,
    weaponId,
    x,
    y,
    w: 11,
    h: 7,
    vx: dirX * 265,
    vy: dirY * 180 - 65,
    damage: def.throwDamage,
    stun: def.throwStun,
    rotation: 0,
    bounces: 2,
    life: 2.2,
    alive: true,
    hitIds: new Set(),
  };
}

export function updateThrownWeapons(
  list: ThrownWeapon[],
  dt: number,
  platforms: PlatformDef[],
  worldWidth: number,
): void {
  for (let i = list.length - 1; i >= 0; i--) {
    const t = list[i];
    t.life -= dt;
    t.vy += 520 * dt;
    t.x += t.vx * dt;
    t.y += t.vy * dt;
    t.rotation += Math.sign(t.vx || 1) * dt * 19;

    const rect: Rect = { x: t.x, y: t.y, w: t.w, h: t.h };
    for (const plat of platforms) {
      if (!rectsOverlap(rect, plat)) continue;
      if (t.vy > 0 && t.y + t.h - t.vy * dt <= plat.y + 8) {
        t.y = plat.y - t.h;
        t.vy = -Math.abs(t.vy) * 0.48;
        t.vx *= 0.72;
        t.bounces--;
      } else if (!plat.oneWay) {
        t.vx *= -0.58;
        t.bounces--;
      }
      if (t.bounces < 0) t.alive = false;
    }

    if (t.x < 4 || t.x + t.w > worldWidth - 4) {
      t.vx *= -0.6;
      t.bounces--;
    }

    if (t.life <= 0 || t.bounces < 0 || !t.alive) {
      list.splice(i, 1);
    }
  }
}

export function renderThrownWeapons(
  ctx: CanvasRenderingContext2D,
  list: ThrownWeapon[],
  ox: number,
  oy: number,
): void {
  for (const t of list) {
    const def = WEAPONS[t.weaponId];
    const cx = Math.round(t.x + t.w * 0.5 - ox);
    const cy = Math.round(t.y + t.h * 0.5 - oy);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t.rotation);
    ctx.fillStyle = '#1a110b';
    ctx.fillRect(-6, -3, 12, 6);
    ctx.fillStyle = def.color;
    ctx.fillRect(-5, -2, 10, 4);
    ctx.fillStyle = '#fff7d6';
    ctx.fillRect(-2, -1, 4, 2);
    ctx.restore();
  }
}
