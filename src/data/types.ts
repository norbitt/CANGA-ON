export type GamePhase =
  | 'title'
  | 'playing'
  | 'paused'
  | 'stage_clear'
  | 'victory'
  | 'defeat';

export type CharacterId = 'lampiao' | 'maria_bonita' | 'corisco' | 'dada';
export type WeaponId = 'garrucha' | 'bacamarte' | 'rifle' | 'dinamite';
export type EnemyKind = 'jagunco' | 'volante' | 'atirador';
export type BossId = 'ze_rufino' | 'joao_bezerra' | 'coronel_mandante';
export type PickupKind = 'rapadura' | 'cantil' | 'estrela' | 'weapon';
export type RankId = 'fraco' | 'valente' | 'cabra_macho' | 'rei_do_sertao';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PlatformDef extends Rect {
  oneWay: boolean;
  material: 'taipa' | 'wood' | 'rope' | 'stone' | 'scaffold';
  sway?: boolean;
}

export interface PropSpawnDef {
  kind: 'crate' | 'barrel';
  x: number;
  y: number;
}

export interface EnemySpawnDef {
  kind: EnemyKind;
  x: number;
  y: number;
}

export interface WaveDef {
  enemies: EnemySpawnDef[];
  delay?: number;
}

export interface StagePalette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sunColor: string;
  sunGlow: string;
  farMesa: string;
  midMesa: string;
  nearHill: string;
  groundFill: string;
  groundEdge: string;
  accent: string;
  fog: string;
  stars: boolean;
}

export interface StageDef {
  id: number;
  code: string;
  name: string;
  subtitle: string;
  timeOfDay: 'entardecer' | 'noite' | 'amanhecer';
  width: number;
  height: number;
  deathY: number;
  playerSpawn: { x: number; y: number };
  platforms: PlatformDef[];
  props: PropSpawnDef[];
  waves: WaveDef[];
  boss: {
    id: BossId;
    name: string;
    title: string;
    x: number;
    y: number;
    maxHp: number;
  };
  palette: StagePalette;
  decorations: Array<{
    kind: 'cactus' | 'house' | 'post' | 'cross' | 'lantern' | 'rock' | 'dead_tree' | 'banner' | 'bridge_pylon';
    x: number;
    y: number;
    scale?: number;
  }>;
}

export interface CharacterPalette {
  hat: string;
  hatTrim: string;
  skin: string;
  hair: string;
  outfit: string;
  accent: string;
  scarf: string;
  boots: string;
  bandolier: string;
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  epithet: string;
  description: string;
  maxHp: number;
  moveSpeed: number;
  jumpVelocity: number;
  airJumpVelocity: number;
  dashSpeed: number;
  meleeDamage: number;
  meleeKnockback: number;
  juggleMultiplier: number;
  defaultWeapon: WeaponId;
  secondaryWeapon: WeaponId;
  dualShot: boolean;
  recoilBoost: number;
  palette: CharacterPalette;
  spriteAsset: string;
  badgeColor: string;
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  shortName: string;
  maxAmmo: number;
  fireCooldown: number;
  damage: number;
  projectileSpeed: number;
  pellets: number;
  spreadRad: number;
  recoil: number;
  knockbackX: number;
  knockbackY: number;
  pierce: number;
  throwDamage: number;
  throwStun: number;
  explosiveRadius?: number;
  fuseTime?: number;
  color: string;
}

export interface RankDef {
  id: RankId;
  label: string;
  minScore: number;
  multiplier: number;
  color: string;
  bgColor: string;
}

export interface Hitbox {
  x: number;
  y: number;
  w: number;
  h: number;
  damage: number;
  knockbackX: number;
  knockbackY: number;
  stun: number;
  hitstop: number;
  shake: number;
  sourceId: string;
  isLauncher?: boolean;
  isComboStep?: number;
  stylePoints: number;
}
