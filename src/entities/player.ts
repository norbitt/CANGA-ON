import { PHYSICS } from '../data/config.ts';
import { ROSTER } from '../data/roster.ts';
import { WEAPON_ORDER, WEAPONS } from '../data/weapons.ts';
import { CharacterDef, CharacterId, Hitbox, PlatformDef, Rect, WeaponId } from '../data/types.ts';
import { InputState } from '../engine/input.ts';
import { clamp, moveToward, resolveEntityCollisions } from '../engine/physics.ts';

export interface PlayerActionEvents {
  jumped?: boolean;
  doubleJumped?: boolean;
  dashed?: boolean;
  meleeHitbox?: Hitbox;
  slashStep?: number;
  slashLauncher?: boolean;
  shotsFired?: Array<{
    weaponId: WeaponId;
    x: number;
    y: number;
    dirX: number;
    dirY: number;
    damage: number;
    speed: number;
    pellets: number;
    spreadRad: number;
    knockbackX: number;
    knockbackY: number;
    pierce: number;
    isDynamite: boolean;
  }>;
  recoilBoost?: boolean;
  weaponThrown?: { weaponId: WeaponId; x: number; y: number; dirX: number; dirY: number };
  emptyClick?: boolean;
}

export class Player {
  public charId: CharacterId;
  public x: number;
  public y: number;
  public w = 14;
  public h = 26;
  public vx = 0;
  public vy = 0;
  public facing = 1;
  public hp: number;
  public maxHp: number;
  public stamina = PHYSICS.maxStamina;
  public grounded = false;
  public onOneWay = false;
  public jumpsRemaining = 2;

  public coyoteTimer = 0;
  public jumpBufferTimer = 0;
  public dropThroughTimer = 0;

  public dashTimer = 0;
  public dashCooldownTimer = 0;
  public dashDir = 1;
  public invulnTimer = 0;
  public hurtTimer = 0;
  public flashTimer = 0;

  public comboStep = 0;
  public comboResetTimer = 0;
  public meleeTimer = 0;
  public meleeCooldown = 0;

  public fireCooldown = 0;
  public activeWeapon: WeaponId;
  public ammo: Record<WeaponId, number>;
  public animTime = 0;
  public visualState: 'idle' | 'run' | 'jump' | 'fall' | 'dash' | 'attack' | 'hurt' = 'idle';

  constructor(charId: CharacterId, spawnX: number, spawnY: number) {
    this.charId = charId;
    const def = ROSTER[charId];
    this.x = spawnX;
    this.y = spawnY;
    this.maxHp = def.maxHp;
    this.hp = def.maxHp;
    this.activeWeapon = def.defaultWeapon;
    this.ammo = {
      garrucha: WEAPONS.garrucha.maxAmmo,
      bacamarte: WEAPONS.bacamarte.maxAmmo,
      rifle: WEAPONS.rifle.maxAmmo,
      dinamite: WEAPONS.dinamite.maxAmmo,
    };
  }

  public get def(): CharacterDef {
    return ROSTER[this.charId];
  }

  public get rect(): Rect {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  public switchCharacter(charId: CharacterId): void {
    const prevRatio = this.hp / Math.max(1, this.maxHp);
    this.charId = charId;
    const def = ROSTER[charId];
    this.maxHp = def.maxHp;
    this.hp = Math.max(1, Math.round(this.maxHp * prevRatio));
    this.activeWeapon = def.defaultWeapon;
    if (this.ammo[this.activeWeapon] <= 0) {
      this.ammo[this.activeWeapon] = Math.ceil(WEAPONS[this.activeWeapon].maxAmmo * 0.6);
    }
    this.flashTimer = 0.14;
  }

  public refillWeapon(weaponId: WeaponId): void {
    this.ammo[weaponId] = WEAPONS[weaponId].maxAmmo;
    this.activeWeapon = weaponId;
  }

  public cycleWeapon(): void {
    const idx = WEAPON_ORDER.indexOf(this.activeWeapon);
    for (let offset = 1; offset <= WEAPON_ORDER.length; offset++) {
      const candidate = WEAPON_ORDER[(idx + offset) % WEAPON_ORDER.length];
      if (this.ammo[candidate] > 0 || offset === WEAPON_ORDER.length) {
        this.activeWeapon = candidate;
        return;
      }
    }
  }

  public heal(amount: number): void {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  public restoreStamina(amount: number): void {
    this.stamina = Math.min(PHYSICS.maxStamina, this.stamina + amount);
  }

  public takeDamage(damage: number, knockbackX: number, knockbackY: number): boolean {
    if (this.invulnTimer > 0 || this.hp <= 0) return false;
    this.hp = Math.max(0, this.hp - damage);
    this.vx = knockbackX;
    this.vy = knockbackY;
    this.hurtTimer = 0.24;
    this.invulnTimer = 0.68;
    this.flashTimer = 0.16;
    this.dashTimer = 0;
    return true;
  }

  public update(
    dt: number,
    input: InputState,
    platforms: PlatformDef[],
    worldWidth: number,
  ): PlayerActionEvents {
    const events: PlayerActionEvents = {};
    const def = this.def;
    this.animTime += dt;

    // Timers
    if (this.coyoteTimer > 0) this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    if (this.dropThroughTimer > 0) this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);
    if (this.dashCooldownTimer > 0) this.dashCooldownTimer = Math.max(0, this.dashCooldownTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hurtTimer > 0) this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
    if (this.meleeTimer > 0) this.meleeTimer = Math.max(0, this.meleeTimer - dt);
    if (this.meleeCooldown > 0) this.meleeCooldown = Math.max(0, this.meleeCooldown - dt);
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboStep = 0;
    }

    // Regeneração de fôlego (cantil)
    this.stamina = Math.min(PHYSICS.maxStamina, this.stamina + PHYSICS.staminaRegen * dt);

    if (input.cycleWeaponPressed) {
      this.cycleWeapon();
    }

    const moveInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (moveInput !== 0 && this.dashTimer <= 0 && this.hurtTimer <= 0) {
      this.facing = moveInput;
    }

    // Descer plataformas one-way com S/Baixo
    if (input.down && this.grounded && this.onOneWay) {
      this.dropThroughTimer = PHYSICS.dropThroughTime;
      this.grounded = false;
      this.onOneWay = false;
      this.y += 2;
    }

    // Jump buffering
    if (input.jumpPressed && !input.down) {
      this.jumpBufferTimer = PHYSICS.jumpBufferTime;
    }

    // Dash com janela de invencibilidade
    if (
      input.dashPressed &&
      this.dashCooldownTimer <= 0 &&
      this.stamina >= PHYSICS.dashStaminaCost &&
      this.hurtTimer <= 0
    ) {
      this.dashTimer = PHYSICS.dashDuration;
      this.invulnTimer = Math.max(this.invulnTimer, PHYSICS.dashInvulnDuration);
      this.dashCooldownTimer = PHYSICS.dashCooldown;
      this.stamina -= PHYSICS.dashStaminaCost;
      this.dashDir = moveInput !== 0 ? moveInput : this.facing;
      this.facing = this.dashDir;
      this.vx = this.dashDir * def.dashSpeed;
      this.vy = 0;
      events.dashed = true;
    }

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.vx = this.dashDir * def.dashSpeed;
      this.vy = 0;
    } else {
      // Movimento horizontal
      if (this.hurtTimer <= 0) {
        const accel = this.grounded ? PHYSICS.groundAccel : PHYSICS.airAccel;
        const decel = this.grounded ? PHYSICS.groundDecel : PHYSICS.airDecel;
        if (moveInput !== 0) {
          this.vx = moveToward(this.vx, moveInput * def.moveSpeed, accel * dt);
        } else {
          this.vx = moveToward(this.vx, 0, decel * dt);
        }
      }

      // Execução de pulo (coyote time + pulo duplo)
      if (this.jumpBufferTimer > 0 && this.hurtTimer <= 0) {
        if (this.grounded || this.coyoteTimer > 0) {
          this.vy = def.jumpVelocity;
          this.grounded = false;
          this.coyoteTimer = 0;
          this.jumpsRemaining = 1;
          this.jumpBufferTimer = 0;
          events.jumped = true;
        } else if (this.jumpsRemaining > 0) {
          this.vy = def.airJumpVelocity;
          this.jumpsRemaining--;
          this.jumpBufferTimer = 0;
          events.doubleJumped = true;
        }
      }

      // Corte de pulo variável ao soltar o botão
      if (!input.jumpHeld && this.vy < -110) {
        this.vy *= 0.88;
      }

      // Gravidade
      this.vy = Math.min(PHYSICS.maxFallSpeed, this.vy + PHYSICS.gravity * dt);
    }

    // Ataque corpo a corpo (combo de 3 golpes + lançamento aéreo / juggle)
    if (input.meleePressed && this.meleeCooldown <= 0 && this.hurtTimer <= 0) {
      this.comboStep = (this.comboStep % 3) + 1;
      this.comboResetTimer = 0.52;
      this.meleeTimer = 0.16;
      this.meleeCooldown = this.comboStep === 3 ? 0.28 : 0.17;
      const isLauncher = this.comboStep === 3 || input.up;

      // Avanço sutil no ataque para ritmo Hack & Slash
      this.vx += this.facing * (this.comboStep === 3 ? 90 : 48);
      if (isLauncher && !this.grounded) {
        this.vy = Math.min(this.vy, -135);
      }

      const hbW = this.comboStep === 3 ? 34 : 28;
      const hbH = isLauncher ? 32 : 24;
      const hbX = this.facing === 1 ? this.x + this.w - 4 : this.x + 4 - hbW;
      const hbY = this.y + (isLauncher ? -6 : 1);
      const dmg = Math.round(def.meleeDamage * (this.comboStep === 3 ? 1.45 : this.comboStep === 2 ? 1.15 : 1.0));
      const kbY = isLauncher ? -245 * def.juggleMultiplier : -72;

      events.slashStep = this.comboStep;
      events.slashLauncher = isLauncher;
      events.meleeHitbox = {
        x: hbX,
        y: hbY,
        w: hbW,
        h: hbH,
        damage: dmg,
        knockbackX: this.facing * def.meleeKnockback * (this.comboStep === 3 ? 1.15 : 0.65),
        knockbackY: kbY,
        stun: isLauncher ? 0.42 : 0.24,
        hitstop: isLauncher ? 0.055 : 0.032,
        shake: isLauncher ? 4.2 : 2.2,
        sourceId: `player_melee_${this.comboStep}_${Date.now()}`,
        isLauncher,
        isComboStep: this.comboStep,
        stylePoints: isLauncher ? 32 : 16,
      };
    }

    // Arremessar arma (intencional com E/C)
    if (input.throwPressed && this.hurtTimer <= 0) {
      const wId = this.activeWeapon;
      if (this.ammo[wId] === 0) {
        events.weaponThrown = {
          weaponId: wId,
          x: this.x + this.w * 0.5 - 5,
          y: this.y + 8,
          dirX: this.facing,
          dirY: input.up ? -0.8 : -0.15,
        };
      } else {
        // Permite arremessar também mesmo com munição baixa (gasta 1 para atordoar)
        events.weaponThrown = {
          weaponId: wId,
          x: this.x + this.w * 0.5 - 5,
          y: this.y + 8,
          dirX: this.facing,
          dirY: input.up ? -0.8 : -0.15,
        };
        this.ammo[wId] = Math.max(0, this.ammo[wId] - 1);
      }
      this.fireCooldown = 0.25;
    }

    // Atirar arma de munição limitada
    if (input.shootPressed && this.fireCooldown <= 0 && this.hurtTimer <= 0) {
      const wId = this.activeWeapon;
      const weapon = WEAPONS[wId];
      const currentAmmo = this.ammo[wId];

      if (currentAmmo <= 0) {
        // Quando zera, atirar também arremessa a arma para atordoar e estender combo!
        events.emptyClick = true;
        events.weaponThrown = {
          weaponId: wId,
          x: this.x + this.w * 0.5 - 5,
          y: this.y + 8,
          dirX: this.facing,
          dirY: -0.2,
        };
        this.fireCooldown = 0.32;
      } else {
        this.ammo[wId] = currentAmmo - 1;
        this.fireCooldown = def.dualShot && wId === 'garrucha' ? weapon.fireCooldown * 0.72 : weapon.fireCooldown;

        // Direção do tiro (permite atirar para baixo no ar com bacamarte para impulso vertical!)
        let dirX = this.facing;
        let dirY = 0;
        if (input.down && !this.grounded && wId === 'bacamarte') {
          dirX = this.facing * 0.25;
          dirY = 0.96;
        } else if (input.up && moveInput === 0) {
          dirX = this.facing * 0.35;
          dirY = -0.92;
        }

        const shots: NonNullable<PlayerActionEvents['shotsFired']> = [];
        const baseX = this.x + this.w * 0.5 + this.facing * 9;
        const baseY = this.y + 11;

        shots.push({
          weaponId: wId,
          x: baseX,
          y: baseY,
          dirX,
          dirY,
          damage: weapon.damage,
          speed: weapon.projectileSpeed,
          pellets: weapon.pellets,
          spreadRad: weapon.spreadRad,
          knockbackX: weapon.knockbackX,
          knockbackY: weapon.knockbackY,
          pierce: weapon.pierce,
          isDynamite: wId === 'dinamite',
        });

        // Garrucha dupla da Maria Bonita!
        if (def.dualShot && wId === 'garrucha') {
          shots.push({
            weaponId: wId,
            x: baseX - this.facing * 3,
            y: baseY + 5,
            dirX,
            dirY: -0.04,
            damage: Math.round(weapon.damage * 0.8),
            speed: weapon.projectileSpeed * 1.04,
            pellets: 1,
            spreadRad: 0.06,
            knockbackX: weapon.knockbackX * 0.75,
            knockbackY: weapon.knockbackY * 0.75,
            pierce: 0,
            isDynamite: false,
          });
        }

        events.shotsFired = shots;

        // Recuo físico real (Bacamarte da Dadá permite impulso aéreo incrível!)
        if (weapon.recoil > 0) {
          const boost = def.recoilBoost * (wId === 'bacamarte' ? 1.15 : 0.8);
          this.vx -= dirX * weapon.recoil * boost;
          if (!this.grounded && Math.abs(dirY) > 0.2) {
            this.vy -= dirY * weapon.recoil * boost * 1.15;
            this.vy = clamp(this.vy, -320, 320);
            events.recoilBoost = true;
          } else if (wId === 'bacamarte' && !this.grounded) {
            this.vy = Math.min(this.vy, -95);
            events.recoilBoost = true;
          }
        }
      }
    }

    // Colisão e resolução de física
    const moved = resolveEntityCollisions(
      this.rect,
      this.vx,
      this.vy,
      dt,
      platforms,
      worldWidth,
      this.dropThroughTimer > 0,
    );

    this.x = moved.x;
    this.y = moved.y;
    this.vx = moved.vx;
    this.vy = moved.vy;

    if (moved.result.grounded) {
      this.grounded = true;
      this.onOneWay = Boolean(moved.result.standingPlatform?.oneWay);
      this.coyoteTimer = PHYSICS.coyoteTime;
      this.jumpsRemaining = 2;
    } else {
      this.grounded = false;
      this.onOneWay = false;
    }

    // Estado visual
    if (this.hurtTimer > 0) this.visualState = 'hurt';
    else if (this.dashTimer > 0) this.visualState = 'dash';
    else if (this.meleeTimer > 0) this.visualState = 'attack';
    else if (!this.grounded) this.visualState = this.vy < 0 ? 'jump' : 'fall';
    else if (Math.abs(this.vx) > 18) this.visualState = 'run';
    else this.visualState = 'idle';

    return events;
  }
}
