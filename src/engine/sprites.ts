import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../data/config.ts';
import {
  BossId,
  CharacterDef,
  EnemyKind,
  PickupKind,
  PlatformDef,
  StageDef,
  WeaponId,
} from '../data/types.ts';

/**
 * Renderizador procedural 8-bit em estilo xilogravura/cordel.
 * Desenha cenários, chapéus de meia-lua, cangaceiros, inimigos, chefes, props e pickups.
 */

export function drawStageBackground(
  ctx: CanvasRenderingContext2D,
  stage: StageDef,
  ox: number,
  time: number,
): void {
  const { palette } = stage;

  // Céu em faixas estilo xilogravura
  const grad = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
  grad.addColorStop(0, palette.skyTop);
  grad.addColorStop(0.55, palette.skyMid);
  grad.addColorStop(1, palette.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  // Estrelas (fase noturna)
  if (palette.stars) {
    for (let i = 0; i < 42; i++) {
      const sx = (i * 97 + Math.floor(i * i * 3.1)) % VIRTUAL_WIDTH;
      const sy = (i * 41) % 130;
      const twinkle = Math.sin(time * 2.5 + i) > 0.35 ? 2 : 1;
      ctx.fillStyle = i % 5 === 0 ? '#f0b842' : '#f2dfb3';
      ctx.fillRect(sx, sy, twinkle, twinkle);
    }
  }

  // Sol / Lua de cordel gigante com anéis pontilhados
  const sunX = Math.round(VIRTUAL_WIDTH * 0.72 - ox * 0.08);
  const sunY = stage.timeOfDay === 'noite' ? 58 : stage.timeOfDay === 'amanhecer' ? 124 : 92;
  const sunR = stage.timeOfDay === 'noite' ? 24 : 36;

  ctx.save();
  ctx.fillStyle = palette.sunGlow;
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR + 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.36;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR + 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = palette.sunColor;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();
  if (stage.timeOfDay === 'noite') {
    ctx.fillStyle = palette.skyTop;
    ctx.beginPath();
    ctx.arc(sunX + 9, sunY - 5, sunR - 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Mesas distantes (parallax 0.16)
  ctx.fillStyle = palette.farMesa;
  const farOff = -(ox * 0.16);
  ctx.beginPath();
  ctx.moveTo(0, VIRTUAL_HEIGHT);
  const farPoints = [
    [-40, 175],
    [40, 175],
    [72, 130],
    [168, 130],
    [195, 165],
    [255, 165],
    [286, 118],
    [378, 118],
    [412, 168],
    [485, 168],
    [520, 135],
    [610, 135],
    [650, 178],
  ];
  for (const [px, py] of farPoints) {
    ctx.lineTo(Math.round(px + farOff), py);
  }
  ctx.lineTo(VIRTUAL_WIDTH + 60, VIRTUAL_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Camada intermediária de chapadas (parallax 0.32)
  ctx.fillStyle = palette.midMesa;
  const midOff = -(ox * 0.32);
  ctx.beginPath();
  ctx.moveTo(0, VIRTUAL_HEIGHT);
  const midPoints = [
    [-60, 210],
    [20, 188],
    [110, 188],
    [140, 164],
    [220, 164],
    [250, 200],
    [335, 198],
    [360, 152],
    [440, 152],
    [475, 192],
    [555, 192],
    [590, 170],
    [690, 170],
    [740, 212],
  ];
  for (const [px, py] of midPoints) {
    ctx.lineTo(Math.round(px + midOff), py);
  }
  ctx.lineTo(VIRTUAL_WIDTH + 80, VIRTUAL_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Neblina/poeira quente do sertão
  ctx.save();
  ctx.fillStyle = palette.fog;
  ctx.globalAlpha = 0.08;
  for (let y = 178; y < 270; y += 8) {
    ctx.fillRect(0, y, VIRTUAL_WIDTH, 3);
  }
  ctx.restore();

  // Abismo com névoa escura no Raso da Catarina
  if (stage.id === 2) {
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, VIRTUAL_HEIGHT - 34, VIRTUAL_WIDTH, 34);
    ctx.fillStyle = '#1d2d44';
    for (let x = 0; x < VIRTUAL_WIDTH; x += 24) {
      const wave = Math.round(Math.sin(time * 2 + x * 0.05) * 3);
      ctx.fillRect(x, VIRTUAL_HEIGHT - 30 + wave, 18, 4);
    }
  }

  // Hachiado sutil horizontal de xilogravura
  ctx.fillStyle = 'rgba(26, 17, 11, 0.08)';
  for (let y = 0; y < VIRTUAL_HEIGHT; y += 6) {
    ctx.fillRect(0, y, VIRTUAL_WIDTH, 1);
  }
}

export function drawStageDecorations(
  ctx: CanvasRenderingContext2D,
  stage: StageDef,
  ox: number,
  oy: number,
  time: number,
): void {
  for (const dec of stage.decorations) {
    const x = Math.round(dec.x - ox);
    const y = Math.round(dec.y - oy);
    const s = dec.scale ?? 1;

    switch (dec.kind) {
      case 'house': {
        const hw = Math.round(78 * s);
        const hh = Math.round(52 * s);
        // Parede de taipa
        ctx.fillStyle = '#9c6639';
        ctx.fillRect(x, y - hh, hw, hh);
        ctx.fillStyle = '#7c4d27';
        ctx.fillRect(x, y - hh, 6, hh);
        // Linhas rústicas de barro
        ctx.fillStyle = '#6b401e';
        for (let ly = y - hh + 10; ly < y; ly += 10) {
          ctx.fillRect(x + 8, ly, hw - 14, 1);
        }
        // Telhado inclinado
        ctx.fillStyle = '#5c2419';
        ctx.fillRect(x - 6, y - hh - 10, hw + 12, 11);
        ctx.fillStyle = '#873826';
        for (let rx = x - 4; rx < x + hw + 6; rx += 8) {
          ctx.fillRect(rx, y - hh - 9, 4, 9);
        }
        // Porta e janela
        ctx.fillStyle = '#1f140d';
        ctx.fillRect(x + 18, y - 28, 16, 28);
        ctx.fillRect(x + hw - 28, y - 34, 14, 14);
        ctx.fillStyle = '#f0b842';
        ctx.fillRect(x + hw - 26, y - 32, 10, 10);
        ctx.fillStyle = '#3a2213';
        ctx.fillRect(x + hw - 22, y - 32, 2, 10);
        ctx.fillRect(x + hw - 26, y - 28, 10, 2);
        break;
      }
      case 'cactus': {
        const h = Math.round(34 * s);
        ctx.fillStyle = '#2d4724';
        ctx.fillRect(x - 3, y - h, 6, h);
        ctx.fillStyle = '#4f7a3d';
        ctx.fillRect(x - 2, y - h + 1, 3, h - 1);
        // Braços do mandacaru
        ctx.fillStyle = '#2d4724';
        ctx.fillRect(x - 11, y - Math.round(h * 0.65), 8, 4);
        ctx.fillRect(x - 11, y - Math.round(h * 0.9), 4, Math.round(h * 0.25) + 4);
        ctx.fillRect(x + 3, y - Math.round(h * 0.52), 8, 4);
        ctx.fillRect(x + 7, y - Math.round(h * 0.78), 4, Math.round(h * 0.26) + 4);
        break;
      }
      case 'dead_tree': {
        const h = Math.round(44 * s);
        ctx.fillStyle = '#21150f';
        ctx.fillRect(x - 3, y - h, 6, h);
        ctx.fillRect(x - 15, y - h + 12, 14, 3);
        ctx.fillRect(x - 18, y - h + 4, 3, 10);
        ctx.fillRect(x + 3, y - h + 8, 14, 3);
        ctx.fillRect(x + 14, y - h - 2, 3, 11);
        break;
      }
      case 'post': {
        ctx.fillStyle = '#472a18';
        ctx.fillRect(x - 2, y, 5, 76);
        ctx.fillStyle = '#6b4226';
        ctx.fillRect(x - 1, y, 2, 76);
        break;
      }
      case 'bridge_pylon': {
        ctx.fillStyle = '#3b2416';
        ctx.fillRect(x - 4, y - 44, 8, 48);
        ctx.fillStyle = '#694328';
        ctx.fillRect(x - 3, y - 44, 3, 48);
        // Corda amarrada
        ctx.fillStyle = '#c9a362';
        ctx.fillRect(x - 5, y - 34, 10, 3);
        break;
      }
      case 'lantern': {
        const sway = Math.round(Math.sin(time * 3 + dec.x) * 2);
        ctx.fillStyle = '#1f1510';
        ctx.fillRect(x, y, 1, 10);
        ctx.fillStyle = '#f0b842';
        ctx.fillRect(x - 3 + sway, y + 10, 7, 8);
        ctx.fillStyle = '#fff7d6';
        ctx.fillRect(x - 1 + sway, y + 12, 3, 4);
        ctx.save();
        ctx.globalAlpha = 0.16 + Math.sin(time * 5 + dec.x) * 0.04;
        ctx.fillStyle = '#ffbc42';
        ctx.beginPath();
        ctx.arc(x + sway, y + 14, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }
      case 'banner': {
        const flutter = Math.round(Math.sin(time * 6 + dec.x) * 2);
        ctx.fillStyle = '#3a2213';
        ctx.fillRect(x, y - 24, 2, 24);
        ctx.fillStyle = '#a8291e';
        ctx.fillRect(x + 2, y - 22, 16 + flutter, 9);
        ctx.fillStyle = '#f0b842';
        ctx.fillRect(x + 6, y - 19, 6, 3);
        break;
      }
      case 'cross': {
        ctx.fillStyle = '#332016';
        ctx.fillRect(x - 2, y - 28, 4, 28);
        ctx.fillRect(x - 9, y - 21, 18, 4);
        break;
      }
      case 'rock': {
        ctx.fillStyle = '#33221a';
        ctx.fillRect(x - 10, y - 8, 20, 8);
        ctx.fillRect(x - 6, y - 13, 12, 5);
        ctx.fillStyle = '#5c4132';
        ctx.fillRect(x - 5, y - 12, 8, 3);
        break;
      }
    }
  }
}

export function drawPlatform(
  ctx: CanvasRenderingContext2D,
  plat: PlatformDef,
  ox: number,
  oy: number,
  time: number,
): void {
  const swayOffset = plat.sway ? Math.round(Math.sin(time * 2.2 + plat.x * 0.02) * 1.5) : 0;
  const x = Math.round(plat.x - ox);
  const y = Math.round(plat.y - oy + swayOffset);

  if (plat.material === 'taipa') {
    ctx.fillStyle = '#4e2a18';
    ctx.fillRect(x, y, plat.w, plat.h);
    ctx.fillStyle = '#b87630';
    ctx.fillRect(x, y, plat.w, 5);
    ctx.fillStyle = '#e0a94d';
    ctx.fillRect(x, y, plat.w, 2);
    // Pedras e textura
    ctx.fillStyle = '#3a1f12';
    for (let px = x + 6; px < x + plat.w - 8; px += 18) {
      ctx.fillRect(px, y + 10, 10, 4);
      ctx.fillRect(px + 8, y + 20, 12, 4);
    }
    ctx.strokeStyle = '#1a110b';
    ctx.strokeRect(x + 0.5, y + 0.5, plat.w - 1, plat.h - 1);
  } else if (plat.material === 'stone') {
    ctx.fillStyle = '#362d28';
    ctx.fillRect(x, y, plat.w, plat.h);
    ctx.fillStyle = '#6c5d51';
    ctx.fillRect(x, y, plat.w, 5);
    ctx.fillStyle = '#9c8b79';
    ctx.fillRect(x, y, plat.w, 2);
    ctx.fillStyle = '#241c18';
    for (let px = x + 4; px < x + plat.w - 10; px += 22) {
      ctx.fillRect(px, y + 9, 14, 5);
      ctx.fillRect(px + 10, y + 22, 12, 6);
    }
    ctx.strokeStyle = '#120d0a';
    ctx.strokeRect(x + 0.5, y + 0.5, plat.w - 1, plat.h - 1);
  } else if (plat.material === 'scaffold') {
    ctx.fillStyle = '#754624';
    ctx.fillRect(x, y, plat.w, plat.h);
    ctx.fillStyle = '#c98932';
    ctx.fillRect(x, y, plat.w, 2);
    ctx.fillStyle = '#1a110b';
    for (let px = x + 8; px < x + plat.w; px += 12) {
      ctx.fillRect(px, y + 2, 1, plat.h - 2);
    }
    ctx.fillRect(x, y + plat.h - 1, plat.w, 1);
  } else if (plat.material === 'rope') {
    // Cordas laterais
    ctx.fillStyle = '#c9a362';
    ctx.fillRect(x, y - 4, plat.w, 2);
    for (let px = x; px < x + plat.w - 2; px += 8) {
      const sag = Math.round(Math.sin(((px - x) / plat.w) * Math.PI) * 3);
      ctx.fillStyle = '#6e4223';
      ctx.fillRect(px, y + sag, 6, 5);
      ctx.fillStyle = '#a86b3a';
      ctx.fillRect(px, y + sag, 6, 2);
      ctx.fillStyle = '#c9a362';
      ctx.fillRect(px + 2, y - 3, 1, 3 + sag);
    }
  } else {
    // wood
    ctx.fillStyle = '#6e3f21';
    ctx.fillRect(x, y, plat.w, plat.h);
    ctx.fillStyle = '#d49a45';
    ctx.fillRect(x, y, plat.w, 2);
    ctx.fillStyle = '#24150d';
    for (let px = x + 12; px < x + plat.w; px += 16) {
      ctx.fillRect(px, y + 1, 1, plat.h - 1);
    }
  }
}

/**
 * Desenha o icônico chapéu de meia-lua de couro do cangaço!
 */
export function drawCangaceiroHat(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  color: string,
  trim: string,
  facing: number,
  scale = 1,
): void {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(topY));
  ctx.scale(facing * scale, scale);

  // Contorno
  ctx.fillStyle = '#1a110b';
  ctx.fillRect(-10, -2, 20, 5);
  ctx.fillRect(-8, -6, 16, 5);
  ctx.fillRect(-5, -9, 10, 4);

  // Corpo de couro
  ctx.fillStyle = color;
  ctx.fillRect(-9, -1, 18, 3);
  ctx.fillRect(-7, -5, 14, 4);
  ctx.fillRect(-4, -8, 8, 3);

  // Estrela de couro / moedas na aba frontal levantada
  ctx.fillStyle = trim;
  ctx.fillRect(-2, -6, 4, 4);
  ctx.fillStyle = '#fff7d6';
  ctx.fillRect(-1, -5, 2, 2);
  ctx.fillStyle = trim;
  ctx.fillRect(-6, -2, 2, 2);
  ctx.fillRect(4, -2, 2, 2);

  ctx.restore();
}

export function drawPlayerSprite(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLImageElement | undefined,
  char: CharacterDef,
  x: number,
  y: number,
  w: number,
  h: number,
  facing: number,
  animTime: number,
  state: 'idle' | 'run' | 'jump' | 'fall' | 'dash' | 'attack' | 'hurt',
  weaponId: WeaponId,
  flash: boolean,
  invuln: boolean,
): void {
  const cx = Math.round(x + w * 0.5);
  const bottomY = Math.round(y + h);

  if (invuln && Math.floor(animTime * 28) % 2 === 0 && state !== 'dash') {
    ctx.save();
    ctx.globalAlpha = 0.55;
  } else {
    ctx.save();
  }

  // Se houver spritesheet opcional em public/assets/
  if (sheet) {
    const fw = 24;
    const fh = 28;
    const frameIndex =
      state === 'run'
        ? Math.floor(animTime * 10) % 4
        : state === 'attack'
          ? 4
          : state === 'dash'
            ? 5
            : 0;
    const sx = (frameIndex * fw) % Math.max(fw, sheet.width);
    ctx.translate(cx, bottomY);
    ctx.scale(facing, 1);
    ctx.drawImage(sheet, sx, 0, fw, fh, -12, -28, fw, fh);
    ctx.restore();
    return;
  }

  const p = char.palette;
  const bob = state === 'run' ? Math.round(Math.abs(Math.sin(animTime * 16)) * -2) : state === 'idle' ? Math.round(Math.sin(animTime * 4) * 0.7) : 0;
  const legSwing = state === 'run' ? Math.round(Math.sin(animTime * 16) * 4) : state === 'jump' ? 3 : 0;

  ctx.translate(cx, bottomY + bob);
  ctx.scale(facing, 1);

  if (state === 'dash') {
    ctx.rotate(0.2);
  }

  // Lenço esvoaçante
  const scarfWave = Math.round(Math.sin(animTime * 14) * 2);
  ctx.fillStyle = flash ? '#fff7d6' : p.scarf;
  ctx.fillRect(-10, -18 + scarfWave, 8, 3);
  ctx.fillRect(-13, -16 + scarfWave, 5, 2);

  // Botas / Pernas
  ctx.fillStyle = flash ? '#fff7d6' : p.boots;
  ctx.fillRect(-5 - legSwing * 0.6, -7, 4, 7);
  ctx.fillRect(1 + legSwing * 0.6, -7, 4, 7);

  // Corpo / gibão de couro
  ctx.fillStyle = '#1a110b';
  ctx.fillRect(-6, -19, 12, 13);
  ctx.fillStyle = flash ? '#fff7d6' : p.outfit;
  ctx.fillRect(-5, -18, 10, 11);

  // Cartucheira cruzada (bandolier)
  if (!flash) {
    ctx.fillStyle = p.bandolier;
    ctx.fillRect(-5, -18, 3, 4);
    ctx.fillRect(-2, -15, 3, 4);
    ctx.fillRect(1, -12, 3, 4);
    ctx.fillStyle = p.accent;
    ctx.fillRect(-4, -17, 1, 2);
    ctx.fillRect(-1, -14, 1, 2);
    ctx.fillRect(2, -11, 1, 2);
  }

  // Cabeça
  ctx.fillStyle = '#1a110b';
  ctx.fillRect(-5, -26, 10, 8);
  ctx.fillStyle = flash ? '#fff7d6' : p.skin;
  ctx.fillRect(-4, -25, 8, 6);
  // Cabelo / detalhe (Maria Bonita e Dadá com trança; Corisco louro)
  if (!flash) {
    ctx.fillStyle = p.hair;
    ctx.fillRect(-4, -25, 2, 4);
    if (char.id === 'maria_bonita' || char.id === 'dada') {
      ctx.fillRect(-6, -21, 3, 5);
    }
    // Olho determinado
    ctx.fillStyle = '#1a110b';
    ctx.fillRect(1, -23, 2, 2);
  }

  // Chapéu de meia-lua
  drawCangaceiroHat(
    ctx,
    0,
    -26,
    flash ? '#fff7d6' : p.hat,
    flash ? '#ffffff' : p.hatTrim,
    1,
    1,
  );

  // Arma na mão
  if (!flash) {
    if (state === 'attack') {
      // Peixeira brilhante
      ctx.fillStyle = '#5c361c';
      ctx.fillRect(4, -14, 4, 3);
      ctx.fillStyle = '#dce4e8';
      ctx.fillRect(8, -15, 11, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(8, -15, 11, 1);
    } else if (weaponId === 'garrucha') {
      ctx.fillStyle = '#5c361c';
      ctx.fillRect(4, -14, 3, 3);
      ctx.fillStyle = '#a8b3ba';
      ctx.fillRect(6, -15, 7, 2);
    } else if (weaponId === 'bacamarte') {
      ctx.fillStyle = '#6e3f21';
      ctx.fillRect(2, -14, 6, 3);
      ctx.fillStyle = '#4f5a61';
      ctx.fillRect(7, -15, 9, 4);
      ctx.fillStyle = '#d99e36';
      ctx.fillRect(14, -16, 3, 6);
    } else if (weaponId === 'rifle') {
      ctx.fillStyle = '#6e3f21';
      ctx.fillRect(1, -14, 7, 3);
      ctx.fillStyle = '#3a4247';
      ctx.fillRect(7, -15, 14, 2);
      ctx.fillStyle = '#f0b842';
      ctx.fillRect(8, -14, 4, 1);
    } else {
      // Dinamite
      ctx.fillStyle = '#cc3a26';
      ctx.fillRect(5, -16, 4, 7);
      ctx.fillStyle = '#fff7d6';
      ctx.fillRect(6, -18, 2, 2);
    }
  }

  ctx.restore();
}

export function drawEnemySprite(
  ctx: CanvasRenderingContext2D,
  kind: EnemyKind,
  x: number,
  y: number,
  w: number,
  h: number,
  facing: number,
  animTime: number,
  flash: boolean,
  stunned: boolean,
  telegraph: number,
): void {
  const cx = Math.round(x + w * 0.5);
  const bottomY = Math.round(y + h);
  const bob = Math.round(Math.abs(Math.sin(animTime * 11)) * -1.5);

  ctx.save();
  ctx.translate(cx, bottomY + bob);
  ctx.scale(facing, 1);

  const bodyColor =
    kind === 'jagunco' ? '#5c3c28' : kind === 'volante' ? '#3d4f38' : '#2f3c4f';
  const hatColor =
    kind === 'jagunco' ? '#3d2517' : kind === 'volante' ? '#4d5d40' : '#252e3a';
  const trim =
    kind === 'jagunco' ? '#b84b2c' : kind === 'volante' ? '#d9b25f' : '#e06642';

  // Pernas
  ctx.fillStyle = flash ? '#fff7d6' : '#1f1510';
  const stride = Math.round(Math.sin(animTime * 12) * 3);
  ctx.fillRect(-4 - stride * 0.5, -6, 3, 6);
  ctx.fillRect(1 + stride * 0.5, -6, 3, 6);

  // Tronco
  ctx.fillStyle = '#140c08';
  ctx.fillRect(-6, -18, 12, 13);
  ctx.fillStyle = flash ? '#fff7d6' : bodyColor;
  ctx.fillRect(-5, -17, 10, 11);

  // Detalhe de patente/faixa
  if (!flash) {
    ctx.fillStyle = trim;
    ctx.fillRect(-5, -11, 10, 2);
  }

  // Cabeça
  ctx.fillStyle = '#140c08';
  ctx.fillRect(-4, -25, 8, 8);
  ctx.fillStyle = flash ? '#fff7d6' : '#b87d52';
  ctx.fillRect(-3, -24, 6, 6);
  if (!flash) {
    ctx.fillStyle = '#1a110b';
    ctx.fillRect(1, -22, 2, 2);
  }

  // Chapéu / quepe militar da volante
  if (kind === 'volante') {
    ctx.fillStyle = flash ? '#fff7d6' : hatColor;
    ctx.fillRect(-5, -28, 11, 4);
    ctx.fillRect(2, -25, 5, 2);
  } else {
    ctx.fillStyle = flash ? '#fff7d6' : hatColor;
    ctx.fillRect(-8, -26, 16, 3);
    ctx.fillRect(-5, -29, 10, 3);
  }

  // Arma
  if (!flash) {
    if (kind === 'jagunco') {
      ctx.fillStyle = '#dce4e8';
      ctx.fillRect(5, -15, 9, 2);
    } else if (kind === 'volante') {
      ctx.fillStyle = '#4f5a61';
      ctx.fillRect(3, -14, 12, 3);
    } else {
      ctx.fillStyle = '#2d363d';
      ctx.fillRect(2, -14, 16, 2);
      ctx.fillStyle = '#e06642';
      ctx.fillRect(15, -15, 2, 4);
    }
  }

  ctx.restore();

  // Indicador de telegraph (!)
  if (telegraph > 0) {
    ctx.fillStyle = Math.floor(animTime * 24) % 2 === 0 ? '#fff7d6' : '#ff4d2e';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('!', cx, Math.round(y - 8));
  }

  // Estrelas de atordoamento
  if (stunned) {
    for (let i = 0; i < 3; i++) {
      const a = animTime * 8 + (i * Math.PI * 2) / 3;
      const sx = Math.round(cx + Math.cos(a) * 9);
      const sy = Math.round(y - 6 + Math.sin(a) * 3);
      ctx.fillStyle = '#fff0a8';
      ctx.fillRect(sx - 1, sy - 1, 3, 3);
    }
  }
}

export function drawBossSprite(
  ctx: CanvasRenderingContext2D,
  bossId: BossId,
  x: number,
  y: number,
  w: number,
  h: number,
  facing: number,
  animTime: number,
  flash: boolean,
  stunned: boolean,
  telegraph: number,
): void {
  const cx = Math.round(x + w * 0.5);
  const bottomY = Math.round(y + h);
  const bob = Math.round(Math.abs(Math.sin(animTime * 7)) * -2);

  ctx.save();
  ctx.translate(cx, bottomY + bob);
  ctx.scale(facing, 1);

  const mainColor =
    bossId === 'ze_rufino'
      ? '#4a5a3c'
      : bossId === 'joao_bezerra'
        ? '#2d3f59'
        : '#6e1f1b';
  const trimColor =
    bossId === 'ze_rufino'
      ? '#f0b842'
      : bossId === 'joao_bezerra'
        ? '#7ec8e3'
        : '#ffe08a';

  // Capa / casaco longo do chefe
  ctx.fillStyle = '#140c08';
  ctx.fillRect(-10, -28, 20, 22);
  ctx.fillStyle = flash ? '#fff7d6' : mainColor;
  ctx.fillRect(-9, -27, 18, 20);

  // Botas pesadas
  ctx.fillStyle = flash ? '#fff7d6' : '#1f1510';
  ctx.fillRect(-8, -8, 6, 8);
  ctx.fillRect(2, -8, 6, 8);

  // Dragonas / medalhas douradas
  if (!flash) {
    ctx.fillStyle = trimColor;
    ctx.fillRect(-10, -26, 6, 3);
    ctx.fillRect(4, -26, 6, 3);
    ctx.fillRect(-2, -22, 4, 10);
    ctx.fillRect(-8, -14, 16, 2);
  }

  // Cabeça
  ctx.fillStyle = '#140c08';
  ctx.fillRect(-6, -37, 12, 10);
  ctx.fillStyle = flash ? '#fff7d6' : '#be8359';
  ctx.fillRect(-5, -36, 10, 8);
  if (!flash) {
    // Bigodão marcante de coronel/tenente
    ctx.fillStyle = '#241710';
    ctx.fillRect(-2, -31, 7, 2);
    ctx.fillStyle = '#ff4d2e';
    ctx.fillRect(1, -34, 3, 2);
  }

  // Chapéu / elmo distinto por boss
  if (bossId === 'ze_rufino') {
    ctx.fillStyle = flash ? '#fff7d6' : '#3d4a31';
    ctx.fillRect(-8, -42, 17, 6);
    ctx.fillStyle = trimColor;
    ctx.fillRect(-2, -40, 6, 2);
    ctx.fillStyle = '#140c08';
    ctx.fillRect(2, -37, 8, 2);
  } else if (bossId === 'joao_bezerra') {
    ctx.fillStyle = flash ? '#fff7d6' : '#1d2d44';
    ctx.fillRect(-12, -40, 24, 4);
    ctx.fillRect(-7, -45, 14, 5);
    ctx.fillStyle = trimColor;
    ctx.fillRect(-7, -41, 14, 2);
  } else {
    // Coronel Mandante — cartola / chapéu de abas largas dourado
    ctx.fillStyle = flash ? '#fff7d6' : '#261412';
    ctx.fillRect(-14, -40, 28, 4);
    ctx.fillRect(-8, -49, 16, 9);
    ctx.fillStyle = trimColor;
    ctx.fillRect(-8, -42, 16, 3);
    ctx.fillRect(-2, -47, 4, 4);
  }

  // Armamento do boss
  if (!flash) {
    ctx.fillStyle = '#333b40';
    ctx.fillRect(4, -22, 18, 4);
    ctx.fillStyle = trimColor;
    ctx.fillRect(19, -23, 3, 6);
  }

  ctx.restore();

  if (telegraph > 0) {
    ctx.fillStyle = Math.floor(animTime * 22) % 2 === 0 ? '#fff7d6' : '#ff4d2e';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('▲', cx, Math.round(y - 10));
  }

  if (stunned) {
    for (let i = 0; i < 4; i++) {
      const a = animTime * 9 + (i * Math.PI * 2) / 4;
      const sx = Math.round(cx + Math.cos(a) * 12);
      const sy = Math.round(y - 8 + Math.sin(a) * 3);
      ctx.fillStyle = '#fff0a8';
      ctx.fillRect(sx - 1, sy - 1, 3, 3);
    }
  }
}

export function drawPropSprite(
  ctx: CanvasRenderingContext2D,
  kind: 'crate' | 'barrel',
  x: number,
  y: number,
  w: number,
  h: number,
  flash: boolean,
  primed: boolean,
  time: number,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);

  if (kind === 'crate') {
    ctx.fillStyle = flash ? '#fff7d6' : '#7a4b26';
    ctx.fillRect(rx, ry, w, h);
    ctx.strokeStyle = '#2b190d';
    ctx.strokeRect(rx + 0.5, ry + 0.5, w - 1, h - 1);
    if (!flash) {
      ctx.fillStyle = '#b57b3c';
      ctx.fillRect(rx + 2, ry + 2, w - 4, 2);
      ctx.strokeStyle = '#472a15';
      ctx.beginPath();
      ctx.moveTo(rx + 2, ry + 2);
      ctx.lineTo(rx + w - 2, ry + h - 2);
      ctx.stroke();
    }
  } else {
    // Barril explosivo de pólvora
    const blink = primed && Math.floor(time * 24) % 2 === 0;
    ctx.fillStyle = flash || blink ? '#fff7d6' : '#a8291e';
    ctx.fillRect(rx, ry, w, h);
    ctx.strokeStyle = '#1a110b';
    ctx.strokeRect(rx + 0.5, ry + 0.5, w - 1, h - 1);
    if (!flash && !blink) {
      ctx.fillStyle = '#241710';
      ctx.fillRect(rx + 1, ry + 3, w - 2, 2);
      ctx.fillRect(rx + 1, ry + h - 5, w - 2, 2);
      ctx.fillStyle = '#f0b842';
      ctx.fillRect(rx + Math.floor(w / 2) - 2, ry + Math.floor(h / 2) - 2, 4, 4);
    }
  }
}

export function drawPickupSprite(
  ctx: CanvasRenderingContext2D,
  kind: PickupKind,
  x: number,
  y: number,
  time: number,
): void {
  const bob = Math.round(Math.sin(time * 6 + x * 0.1) * 2);
  const rx = Math.round(x);
  const ry = Math.round(y + bob);

  // Halo suave
  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle =
    kind === 'rapadura'
      ? '#d98c38'
      : kind === 'cantil'
        ? '#5ea8d6'
        : kind === 'estrela'
          ? '#fff0a8'
          : '#f0b842';
  ctx.beginPath();
  ctx.arc(rx + 5, ry + 5, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (kind === 'rapadura') {
    // Bloco dourado de rapadura
    ctx.fillStyle = '#1a110b';
    ctx.fillRect(rx, ry + 2, 11, 8);
    ctx.fillStyle = '#9c5b22';
    ctx.fillRect(rx + 1, ry + 3, 9, 6);
    ctx.fillStyle = '#e0a243';
    ctx.fillRect(rx + 2, ry + 4, 7, 3);
  } else if (kind === 'cantil') {
    // Cantil de couro e água
    ctx.fillStyle = '#1a110b';
    ctx.fillRect(rx + 1, ry + 2, 9, 9);
    ctx.fillStyle = '#3f8eb8';
    ctx.fillRect(rx + 2, ry + 3, 7, 7);
    ctx.fillStyle = '#9ad1f0';
    ctx.fillRect(rx + 3, ry + 4, 3, 3);
    ctx.fillStyle = '#c98932';
    ctx.fillRect(rx + 4, ry, 3, 3);
  } else if (kind === 'estrela') {
    // Estrela de couro dourada (estilo!)
    ctx.fillStyle = '#f0b842';
    ctx.fillRect(rx + 4, ry, 3, 11);
    ctx.fillRect(rx, ry + 4, 11, 3);
    ctx.fillRect(rx + 2, ry + 2, 7, 7);
    ctx.fillStyle = '#fff7d6';
    ctx.fillRect(rx + 4, ry + 4, 3, 3);
  } else {
    // Caixa de munição / arma
    ctx.fillStyle = '#1a110b';
    ctx.fillRect(rx, ry + 2, 12, 8);
    ctx.fillStyle = '#5a6b48';
    ctx.fillRect(rx + 1, ry + 3, 10, 6);
    ctx.fillStyle = '#f0b842';
    ctx.fillRect(rx + 3, ry + 5, 6, 2);
  }
}
