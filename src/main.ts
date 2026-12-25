import './style.css';
import { ChiptuneAudio } from './audio/chiptune.ts';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from './data/config.ts';
import { ROSTER_ORDER } from './data/roster.ts';
import { WEAPON_ORDER, WEAPONS } from './data/weapons.ts';
import { CharacterId, GamePhase, PickupKind, StageDef, WeaponId } from './data/types.ts';
import { AssetBank, loadOptionalAssets } from './engine/assets.ts';
import { Camera } from './engine/camera.ts';
import { InputManager } from './engine/input.ts';
import { FixedLoop } from './engine/loop.ts';
import { ParticleSystem } from './engine/particles.ts';
import { rectsOverlap } from './engine/physics.ts';
import {
  drawBossSprite,
  drawEnemySprite,
  drawPlatform,
  drawPlayerSprite,
  drawStageBackground,
  drawStageDecorations,
} from './engine/sprites.ts';
import { applyBossHit, Boss, createBoss, updateBoss } from './entities/boss.ts';
import { applyEnemyHit, createEnemy, Enemy, updateEnemies } from './entities/enemy.ts';
import { createPickup, Pickup, renderPickups, updatePickups } from './entities/pickup.ts';
import { Player } from './entities/player.ts';
import {
  createProjectile,
  Projectile,
  renderProjectiles,
  updateProjectiles,
} from './entities/projectile.ts';
import {
  createProp,
  damageProp,
  renderProps,
  StageProp,
  updateProps,
} from './entities/props.ts';
import {
  createThrownWeapon,
  renderThrownWeapons,
  ThrownWeapon,
  updateThrownWeapons,
} from './entities/thrownWeapon.ts';
import { getStage, STAGES } from './stages/stages.ts';
import { renderHud } from './ui/hud.ts';
import { ScreenUI } from './ui/screens.ts';
import { StyleMeter } from './ui/styleMeter.ts';

class CangaconGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private input: InputManager;
  private camera: Camera;
  private particles: ParticleSystem;
  private audio: ChiptuneAudio;
  private style: StyleMeter;
  private screens: ScreenUI;
  private loop: FixedLoop;
  private assets: AssetBank = {
    characterSheets: new Map(),
    enemySheet: null,
    bossSheet: null,
  };

  private phase: GamePhase = 'title';
  private selectedHero: CharacterId = 'lampiao';
  private selectedStage = 0;
  private currentStage: StageDef = getStage(0);

  private player: Player;
  private enemies: Enemy[] = [];
  private boss: Boss | null = null;
  private projectiles: Projectile[] = [];
  private thrownWeapons: ThrownWeapon[] = [];
  private props: StageProp[] = [];
  private pickups: Pickup[] = [];

  private waveIndex = 0;
  private waveDelayTimer = 0;
  private bossSpawned = false;
  private bossAlertTimer = 0;
  private stageBannerTimer = 0;
  private globalTime = 0;
  private totalKills = 0;

  constructor() {
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    const overlay = document.getElementById('ui-overlay') as HTMLElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    this.canvas = canvas;
    this.canvas.width = VIRTUAL_WIDTH;
    this.canvas.height = VIRTUAL_HEIGHT;
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;

    this.input = new InputManager(window);
    this.camera = new Camera();
    this.particles = new ParticleSystem();
    this.audio = new ChiptuneAudio();
    this.style = new StyleMeter();
    this.player = new Player(this.selectedHero, this.currentStage.playerSpawn.x, this.currentStage.playerSpawn.y);

    this.screens = new ScreenUI(overlay, {
      onSelectHero: (id) => {
        this.audio.unlock();
        this.audio.playUiSelect();
        this.selectedHero = id;
        this.refreshUi();
      },
      onSelectStage: (idx) => {
        this.audio.unlock();
        this.audio.playUiSelect();
        this.selectedStage = idx;
        this.currentStage = getStage(idx);
        this.loadStageWorld(idx, false);
        this.refreshUi();
      },
      onStartGame: () => {
        this.audio.unlock();
        this.audio.playUiSelect();
        this.startNewRun(this.selectedStage);
      },
      onResume: () => {
        this.audio.unlock();
        this.setPhase('playing');
      },
      onRestartStage: () => {
        this.audio.unlock();
        this.loadStageWorld(this.selectedStage, true);
        this.setPhase('playing');
        this.audio.startMusic(false);
      },
      onNextStage: () => {
        this.audio.unlock();
        if (this.selectedStage + 1 < STAGES.length) {
          this.selectedStage++;
          this.loadStageWorld(this.selectedStage, false);
          this.setPhase('playing');
          this.audio.startMusic(false);
        } else {
          this.setPhase('victory');
        }
      },
      onBackToMenu: () => {
        this.audio.stopMusic();
        this.setPhase('title');
      },
      onToggleMute: () => {
        this.audio.unlock();
        this.audio.toggleMute();
        this.refreshUi();
      },
      onVolumeChange: (val) => {
        this.audio.unlock();
        this.audio.setVolume(val);
        if (val > 0 && this.audio.isMuted()) {
          this.audio.setMuted(false);
        }
      },
    });

    // Pré-carrega o cenário de fundo no menu
    this.loadStageWorld(0, true);
    this.refreshUi();

    void loadOptionalAssets().then((bank) => {
      this.assets = bank;
    });

    this.loop = new FixedLoop(
      (dt) => this.tick(dt),
      () => this.render(),
    );
    this.loop.start();
  }

  private setPhase(phase: GamePhase): void {
    this.phase = phase;
    this.refreshUi();
  }

  private refreshUi(): void {
    this.screens.render({
      phase: this.phase,
      selectedHero: this.selectedHero,
      selectedStage: this.selectedStage,
      score: this.style.totalScore,
      maxCombo: this.style.maxCombo,
      peakRankLabel: this.style.peakRank.label,
      kills: this.totalKills,
      muted: this.audio.isMuted(),
      volume: this.audio.getVolume(),
      stageName: this.currentStage.name,
    });
  }

  private startNewRun(stageIdx: number): void {
    this.totalKills = 0;
    this.style.reset();
    this.selectedStage = stageIdx;
    this.loadStageWorld(stageIdx, true);
    this.setPhase('playing');
    this.audio.startMusic(false);
  }

  private loadStageWorld(stageIdx: number, resetPlayer: boolean): void {
    this.currentStage = getStage(stageIdx);
    this.camera.setBounds(this.currentStage.width, this.currentStage.height);

    if (resetPlayer) {
      this.player = new Player(
        this.selectedHero,
        this.currentStage.playerSpawn.x,
        this.currentStage.playerSpawn.y,
      );
    } else {
      this.player.x = this.currentStage.playerSpawn.x;
      this.player.y = this.currentStage.playerSpawn.y;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.heal(Math.round(this.player.maxHp * 0.45));
      this.player.restoreStamina(100);
      this.player.ammo[this.player.def.defaultWeapon] = WEAPONS[this.player.def.defaultWeapon].maxAmmo;
    }

    this.enemies = [];
    this.boss = null;
    this.projectiles = [];
    this.thrownWeapons = [];
    this.pickups = [];
    this.particles.clear();

    this.props = this.currentStage.props.map((p) => createProp(p.kind, p.x, p.y));

    this.waveIndex = 0;
    this.waveDelayTimer = 0.45;
    this.bossSpawned = false;
    this.bossAlertTimer = 0;
    this.stageBannerTimer = 2.0;

    this.camera.snapTo(this.player.x, this.player.y);
  }

  private spawnWave(index: number): void {
    const wave = this.currentStage.waves[index];
    if (!wave) return;
    for (const def of wave.enemies) {
      this.enemies.push(createEnemy(def.kind, def.x, def.y));
      this.particles.dust(def.x + 7, def.y + 22, 7, '#f2dfb3');
    }
  }

  private spawnBoss(): void {
    const b = this.currentStage.boss;
    this.boss = createBoss(b.id, b.name, b.title, b.x, b.y, b.maxHp);
    this.bossSpawned = true;
    this.bossAlertTimer = 2.2;
    this.audio.playBossAlert();
    this.audio.setBossMusic(true);
    this.camera.shake(6, 0.35);
    this.particles.dust(b.x + 11, b.y + 38, 16, '#f0b842');
  }

  private triggerExplosion(
    x: number,
    y: number,
    radius: number,
    damage: number,
    owner: 'player' | 'enemy' | 'world',
    kbX = 240,
    kbY = -210,
  ): void {
    this.particles.explosion(x, y, radius);
    this.audio.playExplosion();
    this.camera.shake(7.5, 0.28);
    this.loop.addHitstop(0.055);

    // Dano em inimigos
    for (const e of this.enemies) {
      const ecx = e.x + e.w * 0.5;
      const ecy = e.y + e.h * 0.5;
      const d = Math.hypot(ecx - x, ecy - y);
      if (d <= radius) {
        const ratio = 1 - d / (radius * 1.25);
        const dir = ecx >= x ? 1 : -1;
        const wasAlive = e.alive;
        if (applyEnemyHit(e, Math.round(damage * ratio), dir * kbX * ratio, kbY * ratio, 0.55)) {
          this.style.addHit(28);
          this.particles.floatText(ecx, e.y - 4, `${Math.round(damage * ratio)}`, '#ff9933', 1.15);
          if (wasAlive && !e.alive) {
            this.onEnemyDefeated(e);
          }
        }
      }
    }

    // Dano no chefe
    if (this.boss && this.boss.alive) {
      const bcx = this.boss.x + this.boss.w * 0.5;
      const bcy = this.boss.y + this.boss.h * 0.5;
      const d = Math.hypot(bcx - x, bcy - y);
      if (d <= radius) {
        const ratio = 1 - d / (radius * 1.3);
        const dir = bcx >= x ? 1 : -1;
        const dealt = Math.round(damage * ratio * (owner === 'enemy' ? 0.45 : 1));
        if (applyBossHit(this.boss, dealt, dir * kbX * 0.7, kbY * 0.65, 0.4)) {
          this.style.addHit(32);
          this.particles.floatText(bcx, this.boss.y - 6, `${dealt}`, '#fff0a8', 1.2);
          if (!this.boss.alive) this.onBossDefeated();
        }
      }
    }

    // Dano no jogador (menor se foi explosão própria)
    const pcx = this.player.x + this.player.w * 0.5;
    const pcy = this.player.y + this.player.h * 0.5;
    const pd = Math.hypot(pcx - x, pcy - y);
    if (pd <= radius * 0.85) {
      const dir = pcx >= x ? 1 : -1;
      const pDmg = owner === 'player' ? 8 : 18;
      if (this.player.takeDamage(pDmg, dir * 185, -175)) {
        this.style.addPenalty(75);
        this.particles.floatText(pcx, this.player.y - 4, `-${pDmg}`, '#ff6b4a', 1);
      }
    }

    // Reação em cadeia com outros barris e caixotes!
    for (const prop of this.props) {
      if (!prop.alive) continue;
      const prx = prop.x + prop.w * 0.5;
      const pry = prop.y + prop.h * 0.5;
      const d = Math.hypot(prx - x, pry - y);
      if (d <= radius + 8) {
        const dir = prx >= x ? 1 : -1;
        if (prop.kind === 'barrel' && prop.primedTimer <= 0) {
          prop.primedTimer = 0.13 + Math.random() * 0.08;
        } else if (damageProp(prop, 30, dir * 120, -100)) {
          this.spawnCrateDrop(prx, pry);
        }
      }
    }
  }

  private spawnCrateDrop(x: number, y: number): void {
    this.particles.burst(x, y, 8, ['#b57b3c', '#7a4b26', '#f2dfb3'], 45, 140, 320, 2, 0.4);
    const roll = Math.random();
    if (roll < 0.28) {
      this.pickups.push(createPickup('rapadura', x - 5, y - 6));
    } else if (roll < 0.52) {
      this.pickups.push(createPickup('cantil', x - 5, y - 6));
    } else if (roll < 0.74) {
      this.pickups.push(createPickup('estrela', x - 5, y - 6));
    } else {
      const wId: WeaponId = WEAPON_ORDER[Math.floor(Math.random() * WEAPON_ORDER.length)];
      this.pickups.push(createPickup('weapon', x - 5, y - 6, wId));
    }
  }

  private onEnemyDefeated(e: Enemy): void {
    this.totalKills++;
    const ecx = e.x + e.w * 0.5;
    const ecy = e.y + e.h * 0.5;
    this.particles.burst(ecx, ecy, 12, ['#f0b842', '#b84b2c', '#f2dfb3'], 45, 165, 290, 2, 0.42);
    this.style.addHit(42, false);
    if (Math.random() < 0.62) {
      const roll = Math.random();
      let kind: PickupKind = 'estrela';
      let weaponId: WeaponId | undefined;
      if (roll < 0.26) kind = 'rapadura';
      else if (roll < 0.48) kind = 'cantil';
      else if (roll < 0.74) kind = 'estrela';
      else {
        kind = 'weapon';
        weaponId = WEAPON_ORDER[Math.floor(Math.random() * WEAPON_ORDER.length)];
      }
      this.pickups.push(createPickup(kind, ecx - 5, ecy - 5, weaponId));
    }
  }

  private onBossDefeated(): void {
    if (!this.boss || this.phase !== 'playing') return;
    const bcx = this.boss.x + this.boss.w * 0.5;
    const bcy = this.boss.y + this.boss.h * 0.5;
    this.totalKills++;
    this.particles.explosion(bcx, bcy, 92);
    this.camera.shake(10, 0.5);
    this.loop.addHitstop(0.14);
    this.style.addHit(250, false);
    this.audio.playExplosion();
    this.audio.stopMusic();

    if (this.selectedStage + 1 >= STAGES.length) {
      this.audio.playVictory();
      this.setPhase('victory');
    } else {
      this.audio.playStageClear();
      this.setPhase('stage_clear');
    }
  }

  private tick(dt: number): void {
    this.globalTime += dt;
    const input = this.input.snapshot();

    if (input.mutePressed) {
      this.audio.unlock();
      this.audio.toggleMute();
      this.refreshUi();
    }

    if (this.phase === 'title') {
      if (input.switchHero !== null) {
        this.selectedHero = ROSTER_ORDER[input.switchHero];
        this.audio.unlock();
        this.audio.playUiSelect();
        this.refreshUi();
      }
      if (input.confirmPressed) {
        this.audio.unlock();
        this.startNewRun(this.selectedStage);
      }
      this.camera.update(
        this.currentStage.width * 0.45 + Math.sin(this.globalTime * 0.3) * 90,
        this.currentStage.height * 0.55,
        1,
        dt,
      );
      this.input.endTick();
      return;
    }

    if (this.phase === 'paused') {
      if (input.pausePressed) {
        this.setPhase('playing');
      }
      this.input.endTick();
      return;
    }

    if (this.phase !== 'playing') {
      if (this.phase === 'stage_clear' && input.confirmPressed) {
        if (this.selectedStage + 1 < STAGES.length) {
          this.selectedStage++;
          this.loadStageWorld(this.selectedStage, false);
          this.setPhase('playing');
          this.audio.startMusic(false);
        }
      }
      this.input.endTick();
      return;
    }

    if (input.pausePressed) {
      this.setPhase('paused');
      this.input.endTick();
      return;
    }

    // Troca rápida de personagem jogável durante o jogo (teclas 1-4)
    if (input.switchHero !== null) {
      const nextId = ROSTER_ORDER[input.switchHero];
      if (nextId && nextId !== this.player.charId) {
        this.player.switchCharacter(nextId);
        this.selectedHero = nextId;
        this.audio.playUiSelect();
        this.particles.burst(
          this.player.x + this.player.w * 0.5,
          this.player.y + this.player.h * 0.5,
          10,
          [this.player.def.badgeColor, '#fff7d6'],
          40,
          130,
          120,
          2,
          0.35,
        );
        this.particles.floatText(
          this.player.x + this.player.w * 0.5,
          this.player.y - 6,
          this.player.def.name.toUpperCase(),
          this.player.def.badgeColor,
        );
      }
    }

    if (this.stageBannerTimer > 0) this.stageBannerTimer = Math.max(0, this.stageBannerTimer - dt);
    if (this.bossAlertTimer > 0) this.bossAlertTimer = Math.max(0, this.bossAlertTimer - dt);

    // Atualiza jogador
    const pEvents = this.player.update(dt, input, this.currentStage.platforms, this.currentStage.width);
    if (pEvents.jumped) {
      this.audio.playJump(false);
      this.particles.dust(this.player.x + 7, this.player.y + this.player.h, 5);
    }
    if (pEvents.doubleJumped) {
      this.audio.playJump(true);
      this.particles.dust(this.player.x + 7, this.player.y + this.player.h, 7, '#f2dfb3');
    }
    if (pEvents.dashed) {
      this.audio.playDash();
      this.particles.dust(this.player.x + 7, this.player.y + 18, 6, '#f0b842');
    }
    if (pEvents.emptyClick) {
      this.audio.playEmptyClick();
    }
    if (pEvents.weaponThrown) {
      const tw = pEvents.weaponThrown;
      this.thrownWeapons.push(createThrownWeapon(tw.weaponId, tw.x, tw.y, tw.dirX, tw.dirY));
      this.audio.playThrow();
      this.particles.floatText(tw.x, tw.y - 8, 'JOGOU!', '#f0b842', 0.85);
    }
    if (pEvents.shotsFired) {
      for (const s of pEvents.shotsFired) {
        this.audio.playShoot(s.weaponId);
        if (s.isDynamite) {
          this.projectiles.push(
            createProjectile({
              owner: 'player',
              kind: 'dynamite',
              x: s.x,
              y: s.y - 3,
              w: 6,
              h: 8,
              vx: s.dirX * s.speed,
              vy: -190 + s.dirY * 60,
              damage: s.damage,
              knockbackX: s.knockbackX,
              knockbackY: s.knockbackY,
              pierceLeft: 0,
              life: 2.0,
              gravity: 540,
              color: '#cc3a26',
              fuse: WEAPONS.dinamite.fuseTime,
              explosiveRadius: WEAPONS.dinamite.explosiveRadius,
            }),
          );
        } else {
          this.particles.muzzleFlash(s.x, s.y, s.dirX, s.dirY);
          const baseAngle = Math.atan2(s.dirY, s.dirX);
          for (let k = 0; k < s.pellets; k++) {
            const spread =
              s.pellets === 1
                ? (Math.random() - 0.5) * s.spreadRad
                : ((k / Math.max(1, s.pellets - 1)) - 0.5) * s.spreadRad;
            const ang = baseAngle + spread;
            this.projectiles.push(
              createProjectile({
                owner: 'player',
                kind: s.weaponId === 'rifle' ? 'rifle' : s.weaponId === 'bacamarte' ? 'pellet' : 'bullet',
                x: s.x,
                y: s.y,
                w: s.weaponId === 'rifle' ? 7 : 4,
                h: s.weaponId === 'rifle' ? 3 : 3,
                vx: Math.cos(ang) * s.speed,
                vy: Math.sin(ang) * s.speed,
                damage: s.damage,
                knockbackX: Math.cos(ang) * s.knockbackX,
                knockbackY: s.knockbackY,
                pierceLeft: s.pierce,
                life: 1.4,
                gravity: 0,
                color: s.weaponId === 'rifle' ? '#fff7d6' : '#f0b842',
              }),
            );
          }
        }
      }
      if (pEvents.recoilBoost) {
        this.camera.shake(4.2, 0.14);
        this.particles.burst(
          this.player.x + 7,
          this.player.y + 16,
          8,
          ['#fff7d6', '#f2dfb3', '#d99e36'],
          40,
          120,
          80,
          3,
          0.25,
        );
      } else {
        this.camera.shake(2.4, 0.08);
      }
    }

    // Ataque de peixeira (hitbox separada do sprite!)
    if (pEvents.meleeHitbox) {
      const hb = pEvents.meleeHitbox;
      this.audio.playSlash(pEvents.slashStep ?? 1);
      this.particles.slash(
        this.player.x + this.player.w * 0.5,
        this.player.y + 12,
        this.player.facing,
        pEvents.slashStep ?? 1,
        this.player.def.badgeColor,
        pEvents.slashLauncher,
      );

      let landedHit = false;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (rectsOverlap(hb, { x: e.x, y: e.y, w: e.w, h: e.h })) {
          const isAirborne = !e.grounded;
          const dmg = isAirborne ? Math.round(hb.damage * 1.2) : hb.damage;
          const kbY = isAirborne ? Math.min(hb.knockbackY, -165) : hb.knockbackY;
          if (applyEnemyHit(e, dmg, hb.knockbackX, kbY, hb.stun, hb.sourceId)) {
            landedHit = true;
            this.style.addHit(hb.stylePoints + (isAirborne ? 14 : 0));
            this.particles.burst(e.x + 7, e.y + 12, 7, ['#fff7d6', '#f0b842', '#cc3a26'], 50, 150, 180, 2, 0.28);
            this.particles.floatText(
              e.x + 7,
              e.y - 3,
              isAirborne ? `JUGGLE ${dmg}!` : `${dmg}`,
              isAirborne ? '#fff0a8' : '#f2dfb3',
            );
            if (!e.alive) this.onEnemyDefeated(e);
          }
        }
      }

      if (this.boss && this.boss.alive) {
        if (rectsOverlap(hb, { x: this.boss.x, y: this.boss.y, w: this.boss.w, h: this.boss.h })) {
          if (applyBossHit(this.boss, hb.damage, hb.knockbackX, hb.knockbackY, hb.stun, hb.sourceId)) {
            landedHit = true;
            this.style.addHit(hb.stylePoints + 6);
            this.particles.burst(this.boss.x + 11, this.boss.y + 18, 8, ['#fff7d6', '#f0b842'], 60, 165, 160, 2, 0.3);
            this.particles.floatText(this.boss.x + 11, this.boss.y - 5, `${hb.damage}`, '#fff0a8');
            if (!this.boss.alive) this.onBossDefeated();
          }
        }
      }

      for (const prop of this.props) {
        if (!prop.alive) continue;
        if (rectsOverlap(hb, { x: prop.x, y: prop.y, w: prop.w, h: prop.h })) {
          landedHit = true;
          if (damageProp(prop, hb.damage, hb.knockbackX, -60)) {
            this.spawnCrateDrop(prop.x + prop.w * 0.5, prop.y + prop.h * 0.5);
          }
        }
      }

      if (landedHit) {
        this.audio.playHit(Boolean(hb.isLauncher));
        this.camera.shake(hb.shake, 0.14);
        this.loop.addHitstop(hb.hitstop);
      }
    }

    // Queda no abismo do jogador (ex: Raso da Catarina)
    if (this.player.y > this.currentStage.deathY) {
      this.player.hp = Math.max(0, this.player.hp - 26);
      this.style.addPenalty(150);
      this.audio.playHit(true);
      this.camera.shake(6, 0.25);
      if (this.player.hp <= 0) {
        this.audio.stopMusic();
        this.audio.playDefeat();
        this.setPhase('defeat');
        this.input.endTick();
        return;
      }
      // Resgate de emergência no ponto inicial
      this.player.x = this.currentStage.playerSpawn.x;
      this.player.y = this.currentStage.playerSpawn.y - 30;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.invulnTimer = 1.4;
      this.particles.floatText(this.player.x + 7, this.player.y - 6, 'ABISMO -26!', '#ff6b4a', 1.1);
    }

    // Ondas e Spawn de Chefe
    if (this.enemies.length === 0 && !this.bossSpawned) {
      if (this.waveIndex < this.currentStage.waves.length) {
        this.waveDelayTimer -= dt;
        if (this.waveDelayTimer <= 0) {
          this.spawnWave(this.waveIndex);
          this.waveIndex++;
          this.waveDelayTimer = 0.9;
        }
      } else {
        this.spawnBoss();
      }
    }

    // Atualiza inimigos comuns
    const eEvents = updateEnemies(
      this.enemies,
      dt,
      this.player.rect,
      this.currentStage.platforms,
      this.currentStage.width,
      this.currentStage.deathY,
    );
    if (eEvents.fellCount > 0) {
      this.totalKills += eEvents.fellCount;
      this.style.addHit(65 * eEvents.fellCount, false);
      this.particles.floatText(
        this.player.x + 7,
        this.player.y - 12,
        'QUEDA LETAL!',
        '#fff0a8',
        1.05,
      );
    }
    if (eEvents.telegraphStarted) this.audio.playTelegraph();
    for (const hb of eEvents.meleeAttacks) {
      if (rectsOverlap(hb, this.player.rect)) {
        if (this.player.takeDamage(hb.damage, hb.knockbackX, hb.knockbackY)) {
          this.audio.playHit(true);
          this.camera.shake(4, 0.16);
          this.style.addPenalty(95);
          this.particles.floatText(this.player.x + 7, this.player.y - 4, `-${hb.damage}`, '#ff6b4a');
        }
      }
    }
    for (const s of eEvents.shots) {
      this.projectiles.push(
        createProjectile({
          owner: 'enemy',
          kind: 'bullet',
          x: s.x,
          y: s.y,
          w: 4,
          h: 3,
          vx: s.vx,
          vy: s.vy,
          damage: s.damage,
          knockbackX: s.knockbackX,
          knockbackY: s.knockbackY,
          pierceLeft: 0,
          life: 2.0,
          gravity: 0,
          color: s.color,
        }),
      );
    }

    // Atualiza chefe
    if (this.boss && this.boss.alive) {
      const bEvents = updateBoss(
        this.boss,
        dt,
        this.player.rect,
        this.currentStage.platforms,
        this.currentStage.width,
        this.currentStage.deathY,
      );
      if (!this.boss.alive) {
        this.onBossDefeated();
        this.input.endTick();
        return;
      }
      if (bEvents.telegraphStarted) this.audio.playTelegraph();
      if (bEvents.meleeHitbox && rectsOverlap(bEvents.meleeHitbox, this.player.rect)) {
        const hb = bEvents.meleeHitbox;
        if (this.player.takeDamage(hb.damage, hb.knockbackX, hb.knockbackY)) {
          this.audio.playHit(true);
          this.camera.shake(5.5, 0.22);
          this.style.addPenalty(120);
          this.particles.floatText(this.player.x + 7, this.player.y - 4, `-${hb.damage}`, '#ff6b4a');
        }
      }
      for (const s of bEvents.shots) {
        if (s.isDynamite) {
          this.projectiles.push(
            createProjectile({
              owner: 'enemy',
              kind: 'dynamite',
              x: s.x,
              y: s.y,
              w: 6,
              h: 8,
              vx: s.vx,
              vy: s.vy,
              damage: s.damage,
              knockbackX: s.knockbackX,
              knockbackY: s.knockbackY,
              pierceLeft: 0,
              life: 2.2,
              gravity: 540,
              color: '#cc3a26',
              fuse: 1.35,
              explosiveRadius: 62,
            }),
          );
        } else {
          this.projectiles.push(
            createProjectile({
              owner: 'enemy',
              kind: 'bullet',
              x: s.x,
              y: s.y,
              w: 5,
              h: 4,
              vx: s.vx,
              vy: s.vy,
              damage: s.damage,
              knockbackX: s.knockbackX,
              knockbackY: s.knockbackY,
              pierceLeft: 0,
              life: 2.2,
              gravity: 0,
              color: s.color,
            }),
          );
        }
      }
    }

    // Atualiza projéteis e checa colisões
    const projRes = updateProjectiles(
      this.projectiles,
      dt,
      this.currentStage.platforms,
      this.currentStage.width,
    );
    for (const exp of projRes.exploded) {
      this.triggerExplosion(exp.x, exp.y, exp.radius, exp.damage, exp.owner, exp.knockbackX, exp.knockbackY);
    }

    for (const p of this.projectiles) {
      if (!p.alive || p.kind === 'dynamite') continue;
      const pRect = { x: p.x, y: p.y, w: p.w, h: p.h };

      if (p.owner === 'player') {
        for (const e of this.enemies) {
          if (!e.alive || p.hitIds.has(e.id)) continue;
          if (rectsOverlap(pRect, { x: e.x, y: e.y, w: e.w, h: e.h })) {
            p.hitIds.add(e.id);
            if (applyEnemyHit(e, p.damage, p.knockbackX, p.knockbackY, 0.28)) {
              this.audio.playHit(p.kind === 'rifle');
              this.style.addHit(p.kind === 'rifle' ? 24 : 14);
              this.particles.burst(e.x + 7, e.y + 12, 6, ['#fff7d6', '#f0b842'], 45, 130, 160, 2, 0.25);
              this.particles.floatText(e.x + 7, e.y - 3, `${p.damage}`, p.kind === 'rifle' ? '#fff0a8' : '#f2dfb3');
              if (!e.alive) this.onEnemyDefeated(e);
            }
            if (p.pierceLeft > 0) p.pierceLeft--;
            else {
              p.alive = false;
              break;
            }
          }
        }
        if (p.alive && this.boss && this.boss.alive && !p.hitIds.has(99999)) {
          if (rectsOverlap(pRect, { x: this.boss.x, y: this.boss.y, w: this.boss.w, h: this.boss.h })) {
            p.hitIds.add(99999);
            if (applyBossHit(this.boss, p.damage, p.knockbackX, p.knockbackY, 0.2)) {
              this.audio.playHit(p.kind === 'rifle');
              this.style.addHit(16);
              this.particles.floatText(this.boss.x + 11, this.boss.y - 5, `${p.damage}`, '#fff0a8');
              if (!this.boss.alive) this.onBossDefeated();
            }
            if (p.pierceLeft > 0) p.pierceLeft--;
            else p.alive = false;
          }
        }
        if (p.alive) {
          for (const prop of this.props) {
            if (!prop.alive) continue;
            if (rectsOverlap(pRect, { x: prop.x, y: prop.y, w: prop.w, h: prop.h })) {
              if (damageProp(prop, p.damage, p.knockbackX * 0.5, -35)) {
                this.spawnCrateDrop(prop.x + prop.w * 0.5, prop.y + prop.h * 0.5);
              }
              p.alive = false;
              break;
            }
          }
        }
      } else {
        if (rectsOverlap(pRect, this.player.rect)) {
          if (this.player.takeDamage(p.damage, p.knockbackX, p.knockbackY)) {
            this.audio.playHit(true);
            this.camera.shake(4.2, 0.16);
            this.style.addPenalty(100);
            this.particles.floatText(this.player.x + 7, this.player.y - 4, `-${p.damage}`, '#ff6b4a');
          }
          p.alive = false;
        }
      }
    }

    // Atualiza armas arremessadas (atordoam inimigos!)
    updateThrownWeapons(
      this.thrownWeapons,
      dt,
      this.currentStage.platforms,
      this.currentStage.width,
    );
    for (const tw of this.thrownWeapons) {
      if (!tw.alive) continue;
      const tRect = { x: tw.x, y: tw.y, w: tw.w, h: tw.h };
      for (const e of this.enemies) {
        if (!e.alive || tw.hitIds.has(e.id)) continue;
        if (rectsOverlap(tRect, { x: e.x, y: e.y, w: e.w, h: e.h })) {
          tw.hitIds.add(e.id);
          if (applyEnemyHit(e, tw.damage, Math.sign(tw.vx || 1) * 120, -145, tw.stun)) {
            this.audio.playHit(true);
            this.loop.addHitstop(0.045);
            this.style.addHit(30);
            this.particles.floatText(e.x + 7, e.y - 6, 'ATORDOADO!', '#fff0a8');
            if (!e.alive) this.onEnemyDefeated(e);
          }
          tw.vx *= -0.45;
          tw.bounces--;
        }
      }
      if (this.boss && this.boss.alive && !tw.hitIds.has(99999)) {
        if (rectsOverlap(tRect, { x: this.boss.x, y: this.boss.y, w: this.boss.w, h: this.boss.h })) {
          tw.hitIds.add(99999);
          if (applyBossHit(this.boss, tw.damage, Math.sign(tw.vx || 1) * 110, -110, tw.stun)) {
            this.audio.playHit(true);
            this.style.addHit(35);
            this.particles.floatText(this.boss.x + 11, this.boss.y - 8, 'STUN!', '#fff0a8');
            if (!this.boss.alive) this.onBossDefeated();
          }
          tw.alive = false;
        }
      }
    }

    // Atualiza props e barris explosivos
    const propRes = updateProps(
      this.props,
      dt,
      this.currentStage.platforms,
      this.currentStage.width,
      this.currentStage.deathY,
    );
    for (const exp of propRes.explosions) {
      this.triggerExplosion(exp.x, exp.y, exp.radius, exp.damage, 'world');
    }

    // Atualiza pickups (rapadura, cantil, estrela de couro, armas)
    updatePickups(
      this.pickups,
      dt,
      this.currentStage.platforms,
      this.currentStage.width,
      this.currentStage.deathY,
    );
    for (const pk of this.pickups) {
      if (!pk.alive) continue;
      if (rectsOverlap(this.player.rect, { x: pk.x, y: pk.y, w: pk.w, h: pk.h })) {
        pk.alive = false;
        this.audio.playPickup(pk.kind);
        const px = pk.x + 6;
        const py = pk.y;
        if (pk.kind === 'rapadura') {
          this.player.heal(32);
          this.particles.floatText(px, py - 4, '+32 RAPADURA', '#e0a243');
        } else if (pk.kind === 'cantil') {
          this.player.restoreStamina(100);
          this.particles.floatText(px, py - 4, 'FÔLEGO CHEIO!', '#9ad1f0');
        } else if (pk.kind === 'estrela') {
          this.style.addHit(115, false);
          this.particles.floatText(px, py - 4, 'ESTRELA DE COURO!', '#fff0a8');
        } else if (pk.kind === 'weapon' && pk.weaponId) {
          this.player.refillWeapon(pk.weaponId);
          this.particles.floatText(px, py - 4, WEAPONS[pk.weaponId].name.toUpperCase(), '#f0b842');
        }
      }
    }

    // Atualiza estilo, partículas e câmera
    this.style.update(dt);
    this.particles.update(dt);
    this.camera.update(
      this.player.x + this.player.w * 0.5,
      this.player.y + this.player.h * 0.5,
      this.player.facing,
      dt,
    );

    // Derrota por HP zerado
    if (this.player.hp <= 0) {
      this.audio.stopMusic();
      this.audio.playDefeat();
      this.setPhase('defeat');
    }

    this.input.endTick();
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    const { ox, oy } = this.camera.getRenderOffset();

    // Cenário de cordel com parallax
    drawStageBackground(ctx, this.currentStage, ox, this.globalTime);
    drawStageDecorations(ctx, this.currentStage, ox, oy, this.globalTime);

    // Plataformas
    for (const plat of this.currentStage.platforms) {
      drawPlatform(ctx, plat, ox, oy, this.globalTime);
    }

    // Props e Pickups
    renderProps(ctx, this.props, ox, oy, this.globalTime);
    renderPickups(ctx, this.pickups, ox, oy, this.globalTime);

    // Linha de mira telegraphed do Atirador
    for (const e of this.enemies) {
      if (e.kind === 'atirador' && e.telegraphTimer > 0) {
        ctx.save();
        ctx.strokeStyle = Math.floor(this.globalTime * 22) % 2 === 0 ? '#ff6b4a' : '#fff7d6';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(Math.round(e.x + e.w * 0.5 - ox), Math.round(e.y + 10 - oy));
        ctx.lineTo(Math.round(e.telegraphTargetX - ox), Math.round(e.telegraphTargetY - oy));
        ctx.stroke();
        ctx.restore();
      }
    }

    // Inimigos
    for (const e of this.enemies) {
      drawEnemySprite(
        ctx,
        e.kind,
        e.x - ox,
        e.y - oy,
        e.w,
        e.h,
        e.facing,
        e.animTime,
        e.flashTimer > 0,
        e.stunTimer > 0,
        e.telegraphTimer,
      );
      // Mini barra de HP se danificado
      if (e.hp < e.maxHp) {
        const rx = Math.round(e.x - ox - 2);
        const ry = Math.round(e.y - oy - 5);
        ctx.fillStyle = '#1a110b';
        ctx.fillRect(rx, ry, 18, 3);
        ctx.fillStyle = '#c93a26';
        ctx.fillRect(rx + 1, ry + 1, Math.round(16 * (e.hp / e.maxHp)), 1);
      }
    }

    // Chefe
    if (this.boss && this.boss.alive) {
      drawBossSprite(
        ctx,
        this.boss.id,
        this.boss.x - ox,
        this.boss.y - oy,
        this.boss.w,
        this.boss.h,
        this.boss.facing,
        this.boss.animTime,
        this.boss.flashTimer > 0,
        this.boss.stunTimer > 0,
        this.boss.telegraphTimer,
      );
    }

    // Jogador
    const sheet = this.assets.characterSheets.get(this.player.charId);
    drawPlayerSprite(
      ctx,
      sheet,
      this.player.def,
      this.player.x - ox,
      this.player.y - oy,
      this.player.w,
      this.player.h,
      this.player.facing,
      this.player.animTime,
      this.player.visualState,
      this.player.activeWeapon,
      this.player.flashTimer > 0,
      this.player.invulnTimer > 0,
    );

    // Projéteis, armas arremessadas e partículas
    renderProjectiles(ctx, this.projectiles, ox, oy, this.globalTime);
    renderThrownWeapons(ctx, this.thrownWeapons, ox, oy);
    this.particles.render(ctx, ox, oy);

    // HUD de xilogravura/cordel (somente em jogo ou pausa)
    if (this.phase === 'playing' || this.phase === 'paused') {
      renderHud(ctx, {
        player: this.player,
        stage: this.currentStage,
        waveIndex: this.waveIndex,
        totalWaves: this.currentStage.waves.length,
        enemiesRemaining: this.enemies.length,
        boss: this.boss,
        bossAlertTimer: this.bossAlertTimer,
        stageBannerTimer: this.stageBannerTimer,
        style: this.style,
        time: this.globalTime,
        muted: this.audio.isMuted(),
      });
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new CangaconGame();
});
