export const VIRTUAL_WIDTH = 480;
export const VIRTUAL_HEIGHT = 270;

export const FIXED_DT = 1 / 60;
export const MAX_FRAME_DT = 0.05;

export const PHYSICS = {
  gravity: 690,
  maxFallSpeed: 390,
  groundAccel: 1850,
  groundDecel: 1700,
  airAccel: 1250,
  airDecel: 420,
  coyoteTime: 0.11,
  jumpBufferTime: 0.12,
  dropThroughTime: 0.22,
  dashDuration: 0.16,
  dashInvulnDuration: 0.21,
  dashCooldown: 0.55,
  dashStaminaCost: 34,
  maxStamina: 100,
  staminaRegen: 26,
  wallBounceFactor: 0.45,
};

/** Paleta inspirada em xilogravura e literatura de cordel nordestino */
export const CORDEL_PALETTE = {
  ink: '#1a110b',
  charcoal: '#241710',
  parchment: '#f2dfb3',
  parchmentDark: '#d8bc82',
  ochre: '#c98932',
  gold: '#f0b842',
  terracotta: '#b84b2c',
  crimson: '#8f251c',
  leather: '#5c361c',
  leatherLight: '#8a542d',
  indigo: '#1d2d44',
  indigoDark: '#101927',
  indigoLight: '#365070',
  cactus: '#476838',
  cactusLight: '#68914c',
  steel: '#b7c2c8',
  steelDark: '#69747c',
  bone: '#efe3c6',
  ember: '#ff7d2e',
  flash: '#fff7d6',
};

export const CONTROLS_HINT =
  'A/D ou Setas: Mover · Espaço/W: Pular (2x) · S: Descer · J/Z: Peixeira · K/X: Atirar · E/C: Arremessar · Q: Arma · Shift/L: Dash · 1-4: Herói';
