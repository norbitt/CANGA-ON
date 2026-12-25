import { StageDef } from '../data/types.ts';

/**
 * Fase 1 — Vila de Piranhas (Entardecer)
 * Andaimes de madeira, casas de taipa, barris explosivos e praça vertical.
 */
export const STAGE_1: StageDef = {
  id: 1,
  code: 'I',
  name: 'Vila de Piranhas',
  subtitle: 'Entardecer — Andaimes e Taipa',
  timeOfDay: 'entardecer',
  width: 720,
  height: 310,
  deathY: 360,
  playerSpawn: { x: 96, y: 205 },
  palette: {
    skyTop: '#331c2e',
    skyMid: '#9a3e28',
    skyBottom: '#e59a45',
    sunColor: '#ffd97a',
    sunGlow: '#f08a38',
    farMesa: '#5c2824',
    midMesa: '#441e19',
    nearHill: '#2f1611',
    groundFill: '#5a321d',
    groundEdge: '#c98932',
    accent: '#f0b842',
    fog: '#f2b872',
    stars: false,
  },
  platforms: [
    // Chão principal contínuo da vila
    { x: 0, y: 256, w: 720, h: 64, oneWay: false, material: 'taipa' },
    // Muretas / base de taipa
    { x: 185, y: 222, w: 68, h: 34, oneWay: false, material: 'taipa' },
    { x: 468, y: 222, w: 68, h: 34, oneWay: false, material: 'taipa' },
    // Andaimes one-way (combate vertical)
    { x: 64, y: 196, w: 96, h: 8, oneWay: true, material: 'scaffold' },
    { x: 268, y: 180, w: 184, h: 8, oneWay: true, material: 'scaffold' },
    { x: 558, y: 196, w: 102, h: 8, oneWay: true, material: 'scaffold' },
    // Passarelas altas
    { x: 148, y: 132, w: 108, h: 8, oneWay: true, material: 'wood' },
    { x: 318, y: 120, w: 84, h: 8, oneWay: true, material: 'wood' },
    { x: 466, y: 132, w: 108, h: 8, oneWay: true, material: 'wood' },
  ],
  props: [
    { kind: 'crate', x: 148, y: 240 },
    { kind: 'barrel', x: 210, y: 204 },
    { kind: 'barrel', x: 230, y: 204 },
    { kind: 'crate', x: 312, y: 164 },
    { kind: 'barrel', x: 356, y: 238 },
    { kind: 'barrel', x: 374, y: 238 },
    { kind: 'crate', x: 400, y: 164 },
    { kind: 'barrel', x: 492, y: 204 },
    { kind: 'crate', x: 590, y: 180 },
    { kind: 'crate', x: 534, y: 116 },
  ],
  decorations: [
    { kind: 'house', x: 54, y: 256, scale: 1 },
    { kind: 'house', x: 280, y: 256, scale: 1.15 },
    { kind: 'house', x: 560, y: 256, scale: 1.05 },
    { kind: 'cactus', x: 160, y: 256, scale: 0.9 },
    { kind: 'cactus', x: 438, y: 256, scale: 1.1 },
    { kind: 'post', x: 266, y: 180 },
    { kind: 'post', x: 446, y: 180 },
    { kind: 'lantern', x: 360, y: 120 },
    { kind: 'banner', x: 215, y: 222 },
  ],
  waves: [
    {
      delay: 0.5,
      enemies: [
        { kind: 'jagunco', x: 340, y: 220 },
        { kind: 'jagunco', x: 500, y: 170 },
        { kind: 'atirador', x: 598, y: 158 },
      ],
    },
    {
      delay: 0.9,
      enemies: [
        { kind: 'jagunco', x: 110, y: 156 },
        { kind: 'volante', x: 360, y: 145 },
        { kind: 'volante', x: 615, y: 220 },
        { kind: 'atirador', x: 195, y: 98 },
      ],
    },
  ],
  boss: {
    id: 'ze_rufino',
    name: 'Tenente Zé Rufino',
    title: 'O Terror da Volante',
    x: 560,
    y: 205,
    maxHp: 300,
  },
};
