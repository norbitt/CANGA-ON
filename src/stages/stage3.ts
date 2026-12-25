import { StageDef } from '../data/types.ts';

/**
 * Fase 3 — Grota do Angico (Amanhecer)
 * Confronto final nos paredões do Angico ao nascer do sol.
 */
export const STAGE_3: StageDef = {
  id: 3,
  code: 'III',
  name: 'Grota do Angico',
  subtitle: 'Amanhecer — Confronto Final',
  timeOfDay: 'amanhecer',
  width: 760,
  height: 320,
  deathY: 365,
  playerSpawn: { x: 96, y: 210 },
  palette: {
    skyTop: '#242038',
    skyMid: '#943c2c',
    skyBottom: '#f2c166',
    sunColor: '#fff0b3',
    sunGlow: '#f28f3b',
    farMesa: '#4f2422',
    midMesa: '#3a1a18',
    nearHill: '#261210',
    groundFill: '#4d2b1c',
    groundEdge: '#d99838',
    accent: '#fff0b3',
    fog: '#f5cb82',
    stars: false,
  },
  platforms: [
    // Leito da grota com pequenas ravinas laterais rasas
    { x: 0, y: 262, w: 760, h: 70, oneWay: false, material: 'stone' },
    // Rochas em degraus laterais
    { x: 0, y: 224, w: 84, h: 38, oneWay: false, material: 'stone' },
    { x: 676, y: 224, w: 84, h: 38, oneWay: false, material: 'stone' },
    // Altar / platô central de pedra
    { x: 300, y: 228, w: 160, h: 34, oneWay: false, material: 'stone' },
    // Passarelas e andaimes para combate frenético vertical
    { x: 112, y: 196, w: 124, h: 8, oneWay: true, material: 'wood' },
    { x: 524, y: 196, w: 124, h: 8, oneWay: true, material: 'wood' },
    { x: 256, y: 158, w: 248, h: 8, oneWay: true, material: 'rope', sway: true },
    { x: 126, y: 120, w: 112, h: 8, oneWay: true, material: 'scaffold' },
    { x: 522, y: 120, w: 112, h: 8, oneWay: true, material: 'scaffold' },
    { x: 326, y: 92, w: 108, h: 8, oneWay: true, material: 'stone' },
  ],
  props: [
    { kind: 'barrel', x: 162, y: 244 },
    { kind: 'crate', x: 214, y: 246 },
    { kind: 'barrel', x: 332, y: 210 },
    { kind: 'barrel', x: 416, y: 210 },
    { kind: 'crate', x: 540, y: 246 },
    { kind: 'barrel', x: 590, y: 244 },
    { kind: 'barrel', x: 372, y: 140 },
    { kind: 'crate', x: 168, y: 104 },
    { kind: 'crate', x: 572, y: 104 },
    { kind: 'barrel', x: 280, y: 140 },
    { kind: 'barrel', x: 472, y: 140 },
  ],
  decorations: [
    { kind: 'dead_tree', x: 40, y: 224, scale: 1.2 },
    { kind: 'dead_tree', x: 708, y: 224, scale: 1.15 },
    { kind: 'cactus', x: 254, y: 262, scale: 1.1 },
    { kind: 'cactus', x: 500, y: 262, scale: 0.95 },
    { kind: 'cross', x: 378, y: 92 },
    { kind: 'banner', x: 312, y: 228 },
    { kind: 'banner', x: 444, y: 228 },
    { kind: 'lantern', x: 256, y: 158 },
    { kind: 'lantern', x: 504, y: 158 },
    { kind: 'rock', x: 120, y: 262 },
    { kind: 'rock', x: 632, y: 262 },
  ],
  waves: [
    {
      delay: 0.5,
      enemies: [
        { kind: 'volante', x: 340, y: 192 },
        { kind: 'jagunco', x: 420, y: 192 },
        { kind: 'atirador', x: 580, y: 86 },
        { kind: 'atirador', x: 180, y: 86 },
      ],
    },
    {
      delay: 0.9,
      enemies: [
        { kind: 'volante', x: 150, y: 162 },
        { kind: 'volante', x: 600, y: 162 },
        { kind: 'jagunco', x: 370, y: 124 },
        { kind: 'atirador', x: 695, y: 188 },
        { kind: 'jagunco', x: 60, y: 188 },
      ],
    },
  ],
  boss: {
    id: 'coronel_mandante',
    name: 'Coronel Mandante',
    title: 'Senhor da Grota do Angico',
    x: 612,
    y: 205,
    maxHp: 460,
  },
};
