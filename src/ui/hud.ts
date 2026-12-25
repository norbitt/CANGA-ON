import { PHYSICS, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../data/config.ts';
import { ROSTER, ROSTER_ORDER } from '../data/roster.ts';
import { WEAPONS } from '../data/weapons.ts';
import { StageDef } from '../data/types.ts';
import { drawCangaceiroHat } from '../engine/sprites.ts';
import { Boss } from '../entities/boss.ts';
import { Player } from '../entities/player.ts';
import { StyleMeter } from './styleMeter.ts';

export interface HudState {
  player: Player;
  stage: StageDef;
  waveIndex: number;
  totalWaves: number;
  enemiesRemaining: number;
  boss: Boss | null;
  bossAlertTimer: number;
  stageBannerTimer: number;
  style: StyleMeter;
  time: number;
  muted: boolean;
}

export function renderHud(ctx: CanvasRenderingContext2D, state: HudState): void {
  const { player, stage, boss, style, time } = state;
  const char = player.def;
  const weapon = WEAPONS[player.activeWeapon];
  const ammo = player.ammo[player.activeWeapon];

  // Borda sutil de xilogravura nos cantos superiores
  ctx.save();
  ctx.strokeStyle = 'rgba(26, 17, 11, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, VIRTUAL_WIDTH - 2, VIRTUAL_HEIGHT - 2);

  // --- Painel Esquerdo: Personagem, Vida, Cantil (Dash), Arma ---
  ctx.fillStyle = 'rgba(26, 17, 11, 0.84)';
  ctx.fillRect(6, 6, 152, 42);
  ctx.strokeStyle = '#c98932';
  ctx.lineWidth = 1;
  ctx.strokeRect(6.5, 6.5, 151, 41);

  // Mini badge do chapéu de meia-lua
  ctx.fillStyle = '#332016';
  ctx.fillRect(10, 10, 26, 26);
  ctx.strokeStyle = char.badgeColor;
  ctx.strokeRect(10.5, 10.5, 25, 25);
  drawCangaceiroHat(ctx, 23, 25, char.palette.hat, char.palette.hatTrim, 1, 0.95);

  // Nome do cangaceiro
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2dfb3';
  ctx.fillText(char.name.toUpperCase(), 40, 16);

  // Barra de HP
  const hpRatio = Math.max(0, Math.min(1, player.hp / Math.max(1, player.maxHp)));
  ctx.fillStyle = '#1f120b';
  ctx.fillRect(40, 19, 112, 7);
  ctx.fillStyle = hpRatio > 0.35 ? '#c93a26' : Math.floor(time * 16) % 2 === 0 ? '#ff6b4a' : '#8f251c';
  ctx.fillRect(41, 20, Math.round(110 * hpRatio), 5);
  ctx.fillStyle = '#f2dfb3';
  ctx.fillRect(41, 20, Math.round(110 * hpRatio), 1);
  ctx.font = 'bold 6px monospace';
  ctx.fillStyle = '#fff7d6';
  ctx.fillText(`${Math.ceil(player.hp)}/${player.maxHp}`, 43, 25);

  // Barra de Cantil / Fôlego (Dash)
  const stRatio = Math.max(0, Math.min(1, player.stamina / PHYSICS.maxStamina));
  ctx.fillStyle = '#141d26';
  ctx.fillRect(40, 29, 82, 5);
  ctx.fillStyle = '#4c96bd';
  ctx.fillRect(41, 30, Math.round(80 * stRatio), 3);

  // Munição e arma ativa
  ctx.fillStyle = ammo === 0 && Math.floor(time * 10) % 2 === 0 ? '#ff6b4a' : '#f0b842';
  ctx.font = 'bold 6px monospace';
  const ammoLabel = ammo > 0 ? `${weapon.shortName}: ${ammo}/${weapon.maxAmmo}` : `${weapon.shortName}: JOGAR!`;
  ctx.fillText(ammoLabel, 40, 43);

  // Indicador de armas secundárias
  ctx.fillStyle = '#9c8563';
  ctx.textAlign = 'right';
  ctx.fillText('[Q]ARMA', 153, 43);

  // --- Painel Central: Fase / Onda ---
  ctx.fillStyle = 'rgba(26, 17, 11, 0.78)';
  ctx.fillRect(174, 6, 132, 22);
  ctx.strokeStyle = '#8a542d';
  ctx.strokeRect(174.5, 6.5, 131, 21);
  ctx.textAlign = 'center';
  ctx.font = 'bold 7px monospace';
  ctx.fillStyle = '#f0b842';
  ctx.fillText(`FASE ${stage.code} · ${stage.name.toUpperCase()}`, 240, 15);
  ctx.font = '6px monospace';
  ctx.fillStyle = '#f2dfb3';
  const waveText = boss
    ? `CHEFE: ${boss.name.toUpperCase()}`
    : `ONDA ${Math.min(state.waveIndex + 1, state.totalWaves)}/${state.totalWaves} · INIM: ${state.enemiesRemaining}`;
  ctx.fillText(waveText, 240, 24);

  // --- Painel Direito: Medidor de Estilo / Rank ---
  const rank = style.getRank();
  const nextProgress = style.getProgressToNext();
  ctx.fillStyle = 'rgba(26, 17, 11, 0.86)';
  ctx.fillRect(326, 6, 148, 42);
  ctx.strokeStyle = style.rankFlashTimer > 0 ? '#fff7d6' : rank.color;
  ctx.lineWidth = style.rankFlashTimer > 0 ? 2 : 1;
  ctx.strokeRect(326.5, 6.5, 147, 41);

  ctx.textAlign = 'left';
  ctx.font = 'bold 7px monospace';
  ctx.fillStyle = rank.color;
  ctx.fillText(rank.label, 332, 16);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff7d6';
  ctx.fillText(`×${rank.multiplier.toFixed(1)}`, 468, 16);

  // Barra do rank
  ctx.fillStyle = '#241710';
  ctx.fillRect(332, 19, 136, 5);
  ctx.fillStyle = rank.color;
  ctx.fillRect(333, 20, Math.round(134 * nextProgress), 3);

  // Combo counter & pontuação
  ctx.textAlign = 'left';
  ctx.font = 'bold 8px monospace';
  ctx.fillStyle = style.comboCount >= 8 ? '#ff9933' : '#f2dfb3';
  ctx.fillText(style.comboCount > 0 ? `${style.comboCount} HITS!` : 'SEM COMBO', 332, 34);

  ctx.textAlign = 'right';
  ctx.font = 'bold 7px monospace';
  ctx.fillStyle = '#f0b842';
  ctx.fillText(`${style.totalScore} PTS`, 468, 34);

  ctx.font = '6px monospace';
  ctx.fillStyle = '#c9b38c';
  ctx.textAlign = 'left';
  ctx.fillText(state.muted ? 'ÁUDIO: MUDO [M]' : 'ÁUDIO: ON [M]', 332, 43);
  ctx.textAlign = 'right';
  ctx.fillText('[P] PAUSA', 468, 43);

  // --- Barra de HP do Chefe (embaixo) ---
  if (boss && boss.alive) {
    const bw = 276;
    const bx = Math.round((VIRTUAL_WIDTH - bw) * 0.5);
    const by = VIRTUAL_HEIGHT - 28;
    const bRatio = Math.max(0, boss.hp / Math.max(1, boss.maxHp));

    ctx.fillStyle = 'rgba(26, 17, 11, 0.9)';
    ctx.fillRect(bx - 4, by - 12, bw + 8, 25);
    ctx.strokeStyle = boss.enraged ? '#ff4d2e' : '#f0b842';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx - 3.5, by - 11.5, bw + 7, 24);

    ctx.textAlign = 'center';
    ctx.font = 'bold 7px monospace';
    ctx.fillStyle = boss.enraged ? '#ff9933' : '#fff7d6';
    ctx.fillText(
      `${boss.name.toUpperCase()} — ${boss.title.toUpperCase()}${boss.enraged ? ' [FÚRIA!]' : ''}`,
      VIRTUAL_WIDTH * 0.5,
      by - 3,
    );

    ctx.fillStyle = '#26110e';
    ctx.fillRect(bx, by, bw, 8);
    ctx.fillStyle = boss.enraged ? '#ff4d2e' : '#a8291e';
    ctx.fillRect(bx + 1, by + 1, Math.round((bw - 2) * bRatio), 6);
    ctx.fillStyle = '#f0b842';
    ctx.fillRect(bx + 1, by + 1, Math.round((bw - 2) * bRatio), 1);
  } else {
    // Troca rápida [1-4] de cangaceiros no rodapé
    const startX = 114;
    const y = VIRTUAL_HEIGHT - 16;
    ROSTER_ORDER.forEach((id, idx) => {
      const def = ROSTER[id];
      const active = player.charId === id;
      const rx = startX + idx * 64;
      ctx.fillStyle = active ? 'rgba(143, 37, 28, 0.9)' : 'rgba(26, 17, 11, 0.72)';
      ctx.fillRect(rx, y, 60, 12);
      ctx.strokeStyle = active ? '#f0b842' : '#5c361c';
      ctx.strokeRect(rx + 0.5, y + 0.5, 59, 11);
      ctx.textAlign = 'center';
      ctx.font = 'bold 6px monospace';
      ctx.fillStyle = active ? '#fff7d6' : '#d8bc82';
      const label = def.name.split(' ')[0].toUpperCase();
      ctx.fillText(`${idx + 1}:${label}`, rx + 30, y + 8);
    });
  }

  // --- Banner de Entrada de Fase ---
  if (state.stageBannerTimer > 0) {
    const alpha = Math.min(1, state.stageBannerTimer * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(26, 17, 11, 0.85)';
    ctx.fillRect(0, 102, VIRTUAL_WIDTH, 48);
    ctx.fillStyle = '#f0b842';
    ctx.fillRect(0, 102, VIRTUAL_WIDTH, 2);
    ctx.fillRect(0, 148, VIRTUAL_WIDTH, 2);
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = '#fff0a8';
    ctx.fillText(`FASE ${stage.code} — ${stage.name.toUpperCase()}`, VIRTUAL_WIDTH * 0.5, 125);
    ctx.font = 'bold 8px monospace';
    ctx.fillStyle = '#f2dfb3';
    ctx.fillText(stage.subtitle.toUpperCase(), VIRTUAL_WIDTH * 0.5, 140);
    ctx.restore();
  }

  // --- Alerta de Chefe ---
  if (state.bossAlertTimer > 0) {
    const blink = Math.floor(time * 12) % 2 === 0;
    ctx.save();
    ctx.fillStyle = blink ? 'rgba(143, 37, 28, 0.88)' : 'rgba(26, 17, 11, 0.88)';
    ctx.fillRect(0, 106, VIRTUAL_WIDTH, 42);
    ctx.fillStyle = '#f0b842';
    ctx.fillRect(0, 106, VIRTUAL_WIDTH, 2);
    ctx.fillRect(0, 146, VIRTUAL_WIDTH, 2);
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = '#fff7d6';
    ctx.fillText('⚠ ALERTA DE CHEFE! ⚠', VIRTUAL_WIDTH * 0.5, 126);
    ctx.font = 'bold 8px monospace';
    ctx.fillStyle = '#f0b842';
    ctx.fillText(`${stage.boss.name.toUpperCase()} CHEGOU`, VIRTUAL_WIDTH * 0.5, 140);
    ctx.restore();
  }

  ctx.restore();
}
