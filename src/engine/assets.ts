import { ROSTER, ROSTER_ORDER } from '../data/roster.ts';

export interface AssetBank {
  characterSheets: Map<string, HTMLImageElement>;
  enemySheet: HTMLImageElement | null;
  bossSheet: HTMLImageElement | null;
}

function tryLoadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Tenta carregar spritesheets opcionais de `public/assets/`.
 * Caso não existam, retorna null silenciosamente e o motor usa renderização procedural.
 */
export async function loadOptionalAssets(): Promise<AssetBank> {
  const bank: AssetBank = {
    characterSheets: new Map(),
    enemySheet: null,
    bossSheet: null,
  };

  await Promise.all([
    ...ROSTER_ORDER.map(async (id) => {
      const def = ROSTER[id];
      const img = await tryLoadImage(def.spriteAsset);
      if (img) bank.characterSheets.set(id, img);
    }),
    tryLoadImage('assets/enemies.png').then((img) => {
      bank.enemySheet = img;
    }),
    tryLoadImage('assets/bosses.png').then((img) => {
      bank.bossSheet = img;
    }),
  ]);

  return bank;
}
