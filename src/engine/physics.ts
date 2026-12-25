import { PlatformDef, Rect } from '../data/types.ts';

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function moveToward(current: number, target: number, maxDelta: number): number {
  if (Math.abs(target - current) <= maxDelta) return target;
  return current + Math.sign(target - current) * maxDelta;
}

export interface MoveResult {
  grounded: boolean;
  hitWallLeft: boolean;
  hitWallRight: boolean;
  hitCeiling: boolean;
  standingPlatform: PlatformDef | null;
}

export function resolveEntityCollisions(
  body: Rect,
  vx: number,
  vy: number,
  dt: number,
  platforms: PlatformDef[],
  worldWidth: number,
  dropThrough: boolean,
): { x: number; y: number; vx: number; vy: number; result: MoveResult } {
  const result: MoveResult = {
    grounded: false,
    hitWallLeft: false,
    hitWallRight: false,
    hitCeiling: false,
    standingPlatform: null,
  };

  let x = body.x + vx * dt;
  let y = body.y;
  let nextVx = vx;
  let nextVy = vy;

  // Horizontal pass (only solid non-oneWay platforms)
  const hRect: Rect = { x, y, w: body.w, h: body.h };
  for (const plat of platforms) {
    if (plat.oneWay) continue;
    if (!rectsOverlap(hRect, plat)) continue;
    if (nextVx > 0) {
      x = plat.x - body.w;
      nextVx = 0;
      result.hitWallRight = true;
    } else if (nextVx < 0) {
      x = plat.x + plat.w;
      nextVx = 0;
      result.hitWallLeft = true;
    }
    hRect.x = x;
  }

  // World horizontal boundaries
  if (x < 4) {
    x = 4;
    if (nextVx < 0) nextVx = 0;
    result.hitWallLeft = true;
  } else if (x + body.w > worldWidth - 4) {
    x = worldWidth - 4 - body.w;
    if (nextVx > 0) nextVx = 0;
    result.hitWallRight = true;
  }

  // Vertical pass
  const prevBottom = body.y + body.h;
  y = body.y + nextVy * dt;
  const vRect: Rect = { x, y, w: body.w, h: body.h };

  for (const plat of platforms) {
    if (!rectsOverlap(vRect, plat)) continue;

    if (plat.oneWay) {
      if (dropThrough) continue;
      if (nextVy >= 0 && prevBottom <= plat.y + 6) {
        y = plat.y - body.h;
        nextVy = 0;
        result.grounded = true;
        result.standingPlatform = plat;
        vRect.y = y;
      }
      continue;
    }

    if (nextVy >= 0) {
      y = plat.y - body.h;
      nextVy = 0;
      result.grounded = true;
      result.standingPlatform = plat;
    } else if (nextVy < 0) {
      y = plat.y + plat.h;
      nextVy = 0;
      result.hitCeiling = true;
    }
    vRect.y = y;
  }

  return { x, y, vx: nextVx, vy: nextVy, result };
}
