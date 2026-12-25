import { PHYSICS } from '../data/config.ts';
import { BossId, Hitbox, PlatformDef, Rect } from '../data/types.ts';
import { moveToward, resolveEntityCollisions } from '../engine/physics.ts';

export type BossPattern = 'idle' | 'charge' | 'volley' | 'dynamite' | 'leap';

export interface Boss {
  id: BossId;
  name: string;
  title: string;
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
  animTime: number;
  pattern: BossPattern;
  patternTimer: number;
  telegraphTimer: number;
  decisionCooldown: number;
  enraged: boolean;
  alive: boolean;
  lastHitSourceId: string;
}

export function createBoss(
  id: BossId,
  name: string,
  title: string,
  x: number,
  y: number,
  maxHp: number,
): Boss {
  return {
    id,
    name,
    title,
    x,
    y,
    w: 22,
    h: 40,
    vx: 0,
    vy: 0,
    facing: -1,
    hp: maxHp,
    maxHp,
    grounded: false,
    stunTimer: 0,
    flashTimer: 0,
    animTime: 0,
    pattern: 'idle',
    patternTimer: 0,
    telegraphTimer: 0,
    decisionCooldown: 1.0,
    enraged: false,
    alive: true,
    lastHitSourceId: '',
  };
}

export interface BossUpdateResult {
  meleeHitbox?: Hitbox;
  shots: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    damage: number;
    knockbackX: number;
    knockbackY: number;
    color: string;
    isDynamite?: boolean;
  }>;
  telegraphStarted: boolean;
}

export function applyBossHit(
  boss: Boss,
  damage: number,
  kbX: number,
  kbY: number,
  stun: number,
  sourceId = '',
): boolean {
  if (!boss.alive) return false;
  if (sourceId && boss.lastHitSourceId === sourceId) return false;
  if (sourceId) boss.lastHitSourceId = sourceId;

  boss.hp = Math.max(0, boss.hp - damage);
  // Chefes têm resistência parcial ao knockback para não perder o peso épico
  boss.vx += kbX * 0.42;
  boss.vy = Math.min(boss.vy, kbY * 0.55);
  boss.stunTimer = Math.max(boss.stunTimer, stun * 0.42);
  boss.flashTimer = 0.09;

  if (!boss.enraged && boss.hp <= boss.maxHp * 0.5) {
    boss.enraged = true;
  }

  if (boss.hp <= 0) {
    boss.alive = false;
  }
  return true;
}

export function updateBoss(
  boss: Boss,
  dt: number,
  playerRect: Rect,
  platforms: PlatformDef[],
  worldWidth: number,
  deathY: number,
): BossUpdateResult {
  const result: BossUpdateResult = { shots: [], telegraphStarted: false };
  if (!boss.alive) return result;

  boss.animTime += dt;
  if (boss.flashTimer > 0) boss.flashTimer = Math.max(0, boss.flashTimer - dt);

  const pCx = playerRect.x + playerRect.w * 0.5;
  const pCy = playerRect.y + playerRect.h * 0.5;
  const bCx = boss.x + boss.w * 0.5;
  const bCy = boss.y + boss.h * 0.5;
  const dx = pCx - bCx;

  if (boss.stunTimer > 0) {
    boss.stunTimer -= dt;
    boss.vx = moveToward(boss.vx, 0, 420 * dt);
  } else if (boss.telegraphTimer > 0) {
    boss.telegraphTimer -= dt;
    boss.vx = moveToward(boss.vx, 0, 820 * dt);
    if (boss.telegraphTimer <= 0) {
      // Dispara o padrão escolhido
      if (boss.pattern === 'charge') {
        boss.facing = dx >= 0 ? 1 : -1;
        boss.vx = boss.facing * (boss.enraged ? 285 : 235);
        boss.patternTimer = 0.55;
      } else if (boss.pattern === 'volley') {
        const count = boss.id === 'coronel_mandante' ? (boss.enraged ? 5 : 4) : boss.enraged ? 4 : 3;
        const baseAng = Math.atan2(pCy - bCy, dx);
        for (let i = 0; i < count; i++) {
          const offset = (i - (count - 1) * 0.5) * 0.14;
          const ang = baseAng + offset;
          const spd = boss.id === 'joao_bezerra' ? 270 : 250;
          result.shots.push({
            x: bCx + boss.facing * 12,
            y: bCy - 4,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            damage: boss.id === 'coronel_mandante' ? 16 : 13,
            knockbackX: Math.cos(ang) * (boss.id === 'joao_bezerra' ? 235 : 175),
            knockbackY: -135,
            color: boss.id === 'joao_bezerra' ? '#7ec8e3' : '#ff7d2e',
          });
        }
        boss.pattern = 'idle';
        boss.decisionCooldown = boss.enraged ? 0.95 : 1.35;
      } else if (boss.pattern === 'dynamite') {
        const throwCount = boss.id === 'coronel_mandante' && boss.enraged ? 2 : 1;
        for (let i = 0; i < throwCount; i++) {
          result.shots.push({
            x: bCx + boss.facing * 10,
            y: bCy - 14,
            vx: boss.facing * (165 + i * 75),
            vy: -220 - i * 35,
            damage: 24,
            knockbackX: boss.facing * 230,
            knockbackY: -190,
            color: '#cc3a26',
            isDynamite: true,
          });
        }
        boss.pattern = 'idle';
        boss.decisionCooldown = boss.enraged ? 1.15 : 1.55;
      } else if (boss.pattern === 'leap') {
        boss.facing = dx >= 0 ? 1 : -1;
        boss.vy = -295;
        boss.vx = boss.facing * 180;
        boss.patternTimer = 0.65;
      }
    }
  } else if (boss.pattern === 'charge' && boss.patternTimer > 0) {
    boss.patternTimer -= dt;
    result.meleeHitbox = {
      x: boss.x - 4,
      y: boss.y + 4,
      w: boss.w + 8,
      h: boss.h - 6,
      damage: 18,
      knockbackX: boss.facing * 235,
      knockbackY: -155,
      stun: 0.25,
      hitstop: 0.04,
      shake: 4.5,
      sourceId: `boss_charge_${boss.id}_${Math.floor(boss.animTime * 4)}`,
      stylePoints: 0,
    };
    if (boss.patternTimer <= 0) {
      boss.pattern = 'idle';
      boss.decisionCooldown = boss.enraged ? 0.85 : 1.2;
    }
  } else if (boss.pattern === 'leap' && boss.patternTimer > 0) {
    boss.patternTimer -= dt;
    if (boss.grounded && boss.patternTimer < 0.4) {
      boss.pattern = 'idle';
      boss.decisionCooldown = boss.enraged ? 0.8 : 1.1;
      result.meleeHitbox = {
        x: boss.x - 22,
        y: boss.y + boss.h - 20,
        w: boss.w + 44,
        h: 22,
        damage: 16,
        knockbackX: Math.sign(dx || 1) * 210,
        knockbackY: -165,
        stun: 0.25,
        hitstop: 0.045,
        shake: 5,
        sourceId: `boss_slam_${boss.id}_${Date.now()}`,
        stylePoints: 0,
      };
    }
  } else {
    // Movimentação de perseguição e escolha de próximo golpe
    boss.facing = dx >= 0 ? 1 : -1;
    const chaseSpeed = boss.enraged ? 96 : 72;
    if (Math.abs(dx) > 95) {
      boss.vx = moveToward(boss.vx, boss.facing * chaseSpeed, 460 * dt);
    } else {
      boss.vx = moveToward(boss.vx, 0, 520 * dt);
    }

    boss.decisionCooldown -= dt;
    if (boss.decisionCooldown <= 0) {
      const roll = Math.random();
      if (Math.abs(dx) < 165 && roll < 0.38) {
        boss.pattern = 'charge';
        boss.telegraphTimer = boss.enraged ? 0.36 : 0.48;
      } else if (roll < 0.7) {
        boss.pattern = 'volley';
        boss.telegraphTimer = boss.enraged ? 0.42 : 0.56;
      } else if (boss.id !== 'ze_rufino' && roll < 0.88) {
        boss.pattern = 'dynamite';
        boss.telegraphTimer = 0.48;
      } else {
        boss.pattern = 'leap';
        boss.telegraphTimer = 0.4;
      }
      result.telegraphStarted = true;
    }
  }

  boss.vy = Math.min(PHYSICS.maxFallSpeed, boss.vy + PHYSICS.gravity * dt);
  const moved = resolveEntityCollisions(
    { x: boss.x, y: boss.y, w: boss.w, h: boss.h },
    boss.vx,
    boss.vy,
    dt,
    platforms,
    worldWidth,
    false,
  );
  boss.x = moved.x;
  boss.y = moved.y;
  boss.vx = moved.vx;
  boss.vy = moved.vy;
  boss.grounded = moved.result.grounded;

  if (boss.y > deathY) {
    boss.hp = 0;
    boss.alive = false;
  }

  return result;
}
