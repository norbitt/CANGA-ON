import { PHYSICS } from '../data/config.ts';
import { EnemyKind, Hitbox, PlatformDef, Rect } from '../data/types.ts';
import { moveToward, resolveEntityCollisions } from '../engine/physics.ts';

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: number;
  hp: number;
  maxHp: number;
  grounded: boolean;
  stunTimer: number;
  flashTimer: number;
  attackCooldown: number;
  telegraphTimer: number;
  telegraphTargetX: number;
  telegraphTargetY: number;
  animTime: number;
  alive: boolean;
  lastHitSourceId: string;
}

let nextEnemyId = 1;

export function createEnemy(kind: EnemyKind, x: number, y: number): Enemy {
  const maxHp = kind === 'jagunco' ? 48 : kind === 'volante' ? 76 : 42;
  return {
    id: nextEnemyId++,
    kind,
    x,
    y,
    w: 14,
    h: 25,
    vx: 0,
    vy: 0,
    facing: -1,
    hp: maxHp,
    maxHp,
    grounded: false,
    stunTimer: 0,
    flashTimer: 0,
    attackCooldown: 0.7 + Math.random() * 0.6,
    telegraphTimer: 0,
    telegraphTargetX: x,
    telegraphTargetY: y,
    animTime: Math.random() * 10,
    alive: true,
    lastHitSourceId: '',
  };
}

export interface EnemyUpdateResult {
  meleeAttacks: Hitbox[];
  shots: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    damage: number;
    knockbackX: number;
    knockbackY: number;
    color: string;
  }>;
  telegraphStarted: boolean;
  fellCount: number;
}

export function applyEnemyHit(
  enemy: Enemy,
  damage: number,
  kbX: number,
  kbY: number,
  stun: number,
  sourceId = '',
): boolean {
  if (!enemy.alive) return false;
  if (sourceId && enemy.lastHitSourceId === sourceId) return false;
  if (sourceId) enemy.lastHitSourceId = sourceId;

  enemy.hp -= damage;
  enemy.vx = kbX;
  enemy.vy = kbY;
  enemy.stunTimer = Math.max(enemy.stunTimer, stun);
  enemy.flashTimer = 0.11;
  enemy.telegraphTimer = 0; // Interrompe telegraph ao sofrer hit!

  if (enemy.hp <= 0) {
    enemy.alive = false;
  }
  return true;
}

export function updateEnemies(
  list: Enemy[],
  dt: number,
  playerRect: Rect,
  platforms: PlatformDef[],
  worldWidth: number,
  deathY: number,
): EnemyUpdateResult {
  const result: EnemyUpdateResult = {
    meleeAttacks: [],
    shots: [],
    telegraphStarted: false,
    fellCount: 0,
  };

  const pCx = playerRect.x + playerRect.w * 0.5;
  const pCy = playerRect.y + playerRect.h * 0.5;

  for (let i = list.length - 1; i >= 0; i--) {
    const e = list[i];
    e.animTime += dt;
    if (e.flashTimer > 0) e.flashTimer = Math.max(0, e.flashTimer - dt);
    if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);

    const eCx = e.x + e.w * 0.5;
    const eCy = e.y + e.h * 0.5;
    const dx = pCx - eCx;
    const dy = pCy - eCy;
    const dist = Math.hypot(dx, dy);

    if (e.stunTimer > 0) {
      e.stunTimer -= dt;
      e.vx = moveToward(e.vx, 0, (e.grounded ? 520 : 120) * dt);
    } else if (e.telegraphTimer > 0) {
      e.telegraphTimer -= dt;
      e.vx = moveToward(e.vx, 0, 900 * dt);
      if (e.telegraphTimer <= 0) {
        // Executa ataque telegraphed!
        if (e.kind === 'jagunco') {
          e.vx = e.facing * 185;
          result.meleeAttacks.push({
            x: e.facing === 1 ? e.x + e.w - 2 : e.x - 22,
            y: e.y + 2,
            w: 24,
            h: 22,
            damage: 11,
            knockbackX: e.facing * 140,
            knockbackY: -120,
            stun: 0.2,
            hitstop: 0.03,
            shake: 2.5,
            sourceId: `enemy_${e.id}_${Date.now()}`,
            stylePoints: 0,
          });
          e.attackCooldown = 1.15;
        } else if (e.kind === 'volante') {
          const ang = Math.atan2(e.telegraphTargetY - eCy, e.telegraphTargetX - eCx);
          result.shots.push({
            x: eCx + Math.cos(ang) * 10,
            y: eCy - 2,
            vx: Math.cos(ang) * 235,
            vy: Math.sin(ang) * 235,
            damage: 12,
            knockbackX: Math.cos(ang) * 145,
            knockbackY: -95,
            color: '#f0b842',
          });
          e.attackCooldown = 1.55;
        } else {
          // Atirador (rifle preciso)
          const ang = Math.atan2(e.telegraphTargetY - eCy, e.telegraphTargetX - eCx);
          result.shots.push({
            x: eCx + Math.cos(ang) * 12,
            y: eCy - 3,
            vx: Math.cos(ang) * 320,
            vy: Math.sin(ang) * 320,
            damage: 16,
            knockbackX: Math.cos(ang) * 190,
            knockbackY: -115,
            color: '#ff6b4a',
          });
          e.attackCooldown = 2.05;
        }
      }
    } else {
      // IA de posicionamento
      e.facing = dx >= 0 ? 1 : -1;

      if (e.kind === 'jagunco') {
        const speed = 78;
        if (Math.abs(dx) > 26) {
          e.vx = moveToward(e.vx, e.facing * speed, 640 * dt);
        } else {
          e.vx = moveToward(e.vx, 0, 640 * dt);
        }
        if (e.grounded && dy < -48 && Math.abs(dx) < 120) {
          e.vy = -255;
        }
        if (dist < 40 && e.attackCooldown <= 0) {
          e.telegraphTimer = 0.36;
          e.telegraphTargetX = pCx;
          e.telegraphTargetY = pCy;
          result.telegraphStarted = true;
        }
      } else if (e.kind === 'volante') {
        const desired = 128;
        const speed = 64;
        if (Math.abs(dx) > desired + 24) {
          e.vx = moveToward(e.vx, e.facing * speed, 520 * dt);
        } else if (Math.abs(dx) < desired - 28) {
          e.vx = moveToward(e.vx, -e.facing * speed * 0.75, 520 * dt);
        } else {
          e.vx = moveToward(e.vx, 0, 520 * dt);
        }
        if (dist < 260 && e.attackCooldown <= 0) {
          e.telegraphTimer = 0.48;
          e.telegraphTargetX = pCx;
          e.telegraphTargetY = pCy;
          result.telegraphStarted = true;
        }
      } else {
        // Atirador mantém distância
        const speed = 52;
        if (Math.abs(dx) < 120) {
          e.vx = moveToward(e.vx, -e.facing * speed, 480 * dt);
        } else if (Math.abs(dx) > 290) {
          e.vx = moveToward(e.vx, e.facing * speed, 480 * dt);
        } else {
          e.vx = moveToward(e.vx, 0, 480 * dt);
        }
        if (dist < 360 && e.attackCooldown <= 0) {
          e.telegraphTimer = 0.68;
          e.telegraphTargetX = pCx;
          e.telegraphTargetY = pCy;
          result.telegraphStarted = true;
        }
      }
    }

    // Gravidade & física
    e.vy = Math.min(PHYSICS.maxFallSpeed, e.vy + PHYSICS.gravity * dt);
    const moved = resolveEntityCollisions(
      { x: e.x, y: e.y, w: e.w, h: e.h },
      e.vx,
      e.vy,
      dt,
      platforms,
      worldWidth,
      false,
    );
    e.x = moved.x;
    e.y = moved.y;
    e.vx = moved.vx;
    e.vy = moved.vy;
    e.grounded = moved.result.grounded;

    // Queda no abismo letal (Raso da Catarina!)
    if (e.y > deathY) {
      if (e.alive) result.fellCount++;
      e.hp = 0;
      e.alive = false;
    }

    if (!e.alive) {
      list.splice(i, 1);
    }
  }

  return result;
}
