import { PickupKind, PlatformDef, WeaponId } from '../data/types.ts';
import { resolveEntityCollisions } from '../engine/physics.ts';
import { drawPickupSprite } from '../engine/sprites.ts';

export interface Pickup {
  id: number;
  kind: PickupKind;
  weaponId?: WeaponId;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  life: number;
  alive: boolean;
}

let nextPickupId = 1;

export function createPickup(
  kind: PickupKind,
  x: number,
  y: number,
  weaponId?: WeaponId,
): Pickup {
  return {
    id: nextPickupId++,
    kind,
    weaponId,
    x,
    y,
    w: 12,
    h: 11,
    vx: (Math.random() - 0.5) * 90,
    vy: -135 - Math.random() * 55,
    life: 16,
    alive: true,
  };
}

export function updatePickups(
  list: Pickup[],
  dt: number,
  platforms: PlatformDef[],
  worldWidth: number,
  deathY: number,
): void {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.life -= dt;
    p.vy = Math.min(340, p.vy + 580 * dt);
    const moved = resolveEntityCollisions(
      { x: p.x, y: p.y, w: p.w, h: p.h },
      p.vx,
      p.vy,
      dt,
      platforms,
      worldWidth,
      false,
    );
    p.x = moved.x;
    p.y = moved.y;
    p.vx = moved.result.grounded ? moved.vx * 0.72 : moved.vx * 0.98;
    p.vy = moved.vy;

    if (p.life <= 0 || p.y > deathY + 30) {
      p.alive = false;
    }
    if (!p.alive) {
      list.splice(i, 1);
    }
  }
}

export function renderPickups(
  ctx: CanvasRenderingContext2D,
  list: Pickup[],
  ox: number,
  oy: number,
  time: number,
): void {
  for (const p of list) {
    if (p.life < 3 && Math.floor(time * 16) % 2 === 0) continue;
    drawPickupSprite(ctx, p.kind, p.x - ox, p.y - oy, time);
  }
}
