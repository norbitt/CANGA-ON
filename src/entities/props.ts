import { PlatformDef } from '../data/types.ts';
import { resolveEntityCollisions } from '../engine/physics.ts';
import { drawPropSprite } from '../engine/sprites.ts';

export interface StageProp {
  id: number;
  kind: 'crate' | 'barrel';
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  flashTimer: number;
  primedTimer: number; // >0 = prestes a explodir (reação em cadeia!)
  alive: boolean;
}

let nextPropId = 1;

export function createProp(kind: 'crate' | 'barrel', x: number, y: number): StageProp {
  return {
    id: nextPropId++,
    kind,
    x,
    y,
    w: kind === 'crate' ? 16 : 14,
    h: kind === 'crate' ? 16 : 18,
    vx: 0,
    vy: 0,
    hp: kind === 'crate' ? 24 : 18,
    flashTimer: 0,
    primedTimer: 0,
    alive: true,
  };
}

export interface PropUpdateResult {
  explosions: Array<{ x: number; y: number; radius: number; damage: number }>;
}

export function updateProps(
  list: StageProp[],
  dt: number,
  platforms: PlatformDef[],
  worldWidth: number,
  deathY: number,
): PropUpdateResult {
  const result: PropUpdateResult = { explosions: [] };

  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    if (p.flashTimer > 0) p.flashTimer = Math.max(0, p.flashTimer - dt);

    if (p.primedTimer > 0) {
      p.primedTimer -= dt;
      if (p.primedTimer <= 0) {
        p.alive = false;
        result.explosions.push({
          x: p.x + p.w * 0.5,
          y: p.y + p.h * 0.5,
          radius: 74,
          damage: 58,
        });
      }
    }

    p.vy = Math.min(360, p.vy + 640 * dt);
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
    p.vx = moved.vx * (moved.result.grounded ? 0.78 : 0.96);
    p.vy = moved.vy;

    if (p.y > deathY + 20) {
      p.alive = false;
    }

    if (!p.alive) {
      list.splice(i, 1);
    }
  }

  return result;
}

export function damageProp(prop: StageProp, dmg: number, kbX = 0, kbY = -40): boolean {
  if (!prop.alive) return false;
  prop.hp -= dmg;
  prop.flashTimer = 0.09;
  prop.vx += kbX * 0.35;
  prop.vy += kbY * 0.3;

  if (prop.hp <= 0) {
    if (prop.kind === 'barrel') {
      // Inicia pavio curto para reação em cadeia estilosa
      if (prop.primedTimer <= 0) {
        prop.primedTimer = 0.14;
      }
      return false;
    }
    prop.alive = false;
    return true;
  }
  return false;
}

export function renderProps(
  ctx: CanvasRenderingContext2D,
  list: StageProp[],
  ox: number,
  oy: number,
  time: number,
): void {
  for (const p of list) {
    drawPropSprite(
      ctx,
      p.kind,
      p.x - ox,
      p.y - oy,
      p.w,
      p.h,
      p.flashTimer > 0,
      p.primedTimer > 0,
      time,
    );
  }
}
