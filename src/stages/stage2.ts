import { StageDef } from '../data/types.ts';

/**
 * Fase 2 — Raso da Catarina (Noite)
 * Ponte de corda suspensa sobre abismo letal — knockback alto derruba inimigos!
 */
export const STAGE_2: StageDef = {
  id: 2,
  code: 'II',
  name: 'Raso da Catarina',
  subtitle: 'Noite — Ponte de Corda e Abismo',
  timeOfDay: 'noite',
  width: 740,
  height: 320,
  deathY: 318,
  playerSpawn: { x: 88, y: 190 },
  palette: {
    skyTop: '#0b1020',
    skyMid: '#182842',
    skyBottom: '#2d4466',
    sunColor: '#f2e8cf',
    sunGlow: '#6e8db0',
    farMesa: '#121d30',
    midMesa: '#1b2638',
    nearHill: '#0f1622',
    groundFill: '#2f241f',
    groundEdge: '#7d6c5d',
    accent: '#f0b842',
    fog: '#3d587a',
    stars: true,
  },
  platforms: [
    // Penhascos laterais (abismo letal entre x=188 e x=552!)
    { x: 0, y: 242, w: 188, h: 90, oneWay: false, material: 'stone' },
    { x: 552, y: 242, w: 188, h: 90, oneWay: false, material: 'stone' },
    // Pilar central de pedra sobre o abismo
    { x: 332, y: 222, w: 76, h: 110, oneWay: false, material: 'stone' },
    // Pontes de corda one-way (balançam sutilmente)
    { x: 184, y: 230, w: 152, h: 8, oneWay: true, material: 'rope', sway: true },
    { x: 404, y: 230, w: 152, h: 8, oneWay: true, material: 'rope', sway: true },
    // Plataformas superiores de resgate / combo aéreo
    { x: 102, y: 174, w: 92, h: 8, oneWay: true, material: 'wood' },
    { x: 248, y: 154, w: 244, h: 8, oneWay: true, material: 'rope', sway: true },
    { x: 546, y: 174, w: 92, h: 8, oneWay: true, material: 'wood' },
    { x: 320, y: 104, w: 100, h: 8, oneWay: true, material: 'wood' },
  ],
  props: [
    { kind: 'barrel', x: 150, y: 224 },
    { kind: 'crate', x: 266, y: 212 },
    { kind: 'barrel', x: 356, y: 204 },
    { kind: 'barrel', x: 374, y: 204 },
    { kind: 'crate', x: 468, y: 212 },
    { kind: 'barrel', x: 582, y: 224 },
    { kind: 'barrel', x: 364, y: 136 },
    { kind: 'crate', x: 132, y: 158 },
    { kind: 'crate', x: 590, y: 158 },
  ],
  decorations: [
    { kind: 'bridge_pylon', x: 186, y: 242 },
    { kind: 'bridge_pylon', x: 334, y: 222 },
    { kind: 'bridge_pylon', x: 406, y: 222 },
    { kind: 'bridge_pylon', x: 554, y: 242 },
    { kind: 'cactus', x: 42, y: 242, scale: 1.0 },
    { kind: 'dead_tree', x: 660, y: 242, scale: 1.1 },
    { kind: 'lantern', x: 186, y: 196 },
    { kind: 'lantern', x: 370, y: 104 },
    { kind: 'lantern', x: 554, y: 196 },
    { kind: 'rock', x: 86, y: 242 },
    { kind: 'rock', x: 625, y: 242 },
  ],
  waves: [
    {
      delay: 0.5,
      enemies: [
        { kind: 'jagunco', x: 265, y: 195 },
        { kind: 'volante', x: 470, y: 195 },
        { kind: 'atirador', x: 600, y: 140 },
      ],
    },
    {
      delay: 0.9,
      enemies: [
        { kind: 'volante', x: 140, y: 140 },
        { kind: 'jagunco', x: 370, y: 120 },
        { kind: 'volante', x: 590, y: 205 },
        { kind: 'atirador', x: 370, y: 70 },
      ],
    },
  ],
  boss: {
    id: 'joao_bezerra',
    name: 'Capitão João Bezerra',
    title: 'Mestre da Emboscada',
    x: 610,
    y: 196,
    maxHp: 370,
  },
};
