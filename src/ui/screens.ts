import { CONTROLS_HINT } from '../data/config.ts';
import { ROSTER, ROSTER_ORDER } from '../data/roster.ts';
import { CharacterId, GamePhase } from '../data/types.ts';
import { STAGES } from '../stages/stages.ts';

export interface ScreenCallbacks {
  onSelectHero: (id: CharacterId) => void;
  onSelectStage: (index: number) => void;
  onStartGame: () => void;
  onResume: () => void;
  onRestartStage: () => void;
  onNextStage: () => void;
  onBackToMenu: () => void;
  onToggleMute: () => void;
  onVolumeChange: (val: number) => void;
}

export interface ScreenRenderData {
  phase: GamePhase;
  selectedHero: CharacterId;
  selectedStage: number;
  score: number;
  maxCombo: number;
  peakRankLabel: string;
  kills: number;
  muted: boolean;
  volume: number;
  stageName: string;
}

export class ScreenUI {
  private container: HTMLElement;
  private cb: ScreenCallbacks;

  constructor(container: HTMLElement, cb: ScreenCallbacks) {
    this.container = container;
    this.cb = cb;
  }

  public render(data: ScreenRenderData): void {
    if (data.phase === 'playing') {
      this.container.innerHTML = '';
      this.container.classList.remove('active');
      return;
    }

    this.container.classList.add('active');

    if (data.phase === 'title') {
      this.renderTitle(data);
    } else if (data.phase === 'paused') {
      this.renderPaused(data);
    } else if (data.phase === 'stage_clear') {
      this.renderStageClear(data);
    } else if (data.phase === 'victory') {
      this.renderVictory(data);
    } else if (data.phase === 'defeat') {
      this.renderDefeat(data);
    }
  }

  private renderTitle(data: ScreenRenderData): void {
    const heroCards = ROSTER_ORDER.map((id, idx) => {
      const c = ROSTER[id];
      const active = id === data.selectedHero ? 'selected' : '';
      return `
        <button class="hero-card ${active}" data-hero="${id}" type="button">
          <div class="hero-key">${idx + 1}</div>
          <div class="hero-swatch" style="background:${c.palette.outfit};border-color:${c.badgeColor}">
            <span class="hero-hat" style="background:${c.palette.hat};border-bottom-color:${c.palette.hatTrim}"></span>
          </div>
          <div class="hero-name">${c.name}</div>
          <div class="hero-epithet">${c.epithet}</div>
          <div class="hero-desc">${c.description}</div>
        </button>
      `;
    }).join('');

    const stageButtons = STAGES.map((st, idx) => {
      const active = idx === data.selectedStage ? 'selected' : '';
      return `
        <button class="stage-btn ${active}" data-stage="${idx}" type="button">
          FASE ${st.code}: ${st.name}
        </button>
      `;
    }).join('');

    this.container.innerHTML = `
      <div class="cordel-panel title-panel">
        <div class="cordel-header">
          <div class="cordel-subtitle">★ XILOGRAVURA DE AÇÃO · SERTÃO 1938 ★</div>
          <h1 class="cordel-title">CANGAÇON</h1>
        </div>

        <div class="section-label">ESCOLHA SEU CANGACEIRO (TECLAS 1-4)</div>
        <div class="hero-grid">${heroCards}</div>

        <div class="stage-row">${stageButtons}</div>

        <div class="action-row">
          <button id="btn-start" class="cordel-cta" type="button">▶ ENTRAR NA BRIGA</button>
          <div class="audio-controls">
            <button id="btn-mute" class="cordel-mini-btn" type="button">
              ${data.muted ? '🔇 MUDO' : '🔊 SOM'}
            </button>
            <input id="vol-slider" type="range" min="0" max="100" value="${Math.round(data.volume * 100)}" aria-label="Volume" />
          </div>
        </div>

        <div class="controls-bar">${CONTROLS_HINT}</div>
      </div>
    `;

    this.container.querySelectorAll<HTMLButtonElement>('.hero-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.hero as CharacterId;
        this.cb.onSelectHero(id);
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>('.stage-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.stage);
        this.cb.onSelectStage(idx);
      });
    });

    this.container.querySelector('#btn-start')?.addEventListener('click', () => this.cb.onStartGame());
    this.container.querySelector('#btn-mute')?.addEventListener('click', () => this.cb.onToggleMute());
    this.container.querySelector<HTMLInputElement>('#vol-slider')?.addEventListener('input', (e) => {
      const val = Number((e.target as HTMLInputElement).value) / 100;
      this.cb.onVolumeChange(val);
    });
  }

  private renderPaused(data: ScreenRenderData): void {
    this.container.innerHTML = `
      <div class="cordel-panel compact-panel">
        <div class="cordel-subtitle">★ ${data.stageName.toUpperCase()} ★</div>
        <h2 class="cordel-heading">PAUSA</h2>
        <div class="audio-controls centered">
          <button id="btn-mute" class="cordel-mini-btn" type="button">
            ${data.muted ? '🔇 MUDO' : '🔊 SOM'}
          </button>
          <input id="vol-slider" type="range" min="0" max="100" value="${Math.round(data.volume * 100)}" aria-label="Volume" />
        </div>
        <div class="stack-btns">
          <button id="btn-resume" class="cordel-cta" type="button">▶ CONTINUAR</button>
          <button id="btn-restart" class="cordel-secondary" type="button">↺ REINICIAR FASE</button>
          <button id="btn-menu" class="cordel-secondary" type="button">⌂ VOLTAR AO MENU</button>
        </div>
      </div>
    `;
    this.container.querySelector('#btn-resume')?.addEventListener('click', () => this.cb.onResume());
    this.container.querySelector('#btn-restart')?.addEventListener('click', () => this.cb.onRestartStage());
    this.container.querySelector('#btn-menu')?.addEventListener('click', () => this.cb.onBackToMenu());
    this.container.querySelector('#btn-mute')?.addEventListener('click', () => this.cb.onToggleMute());
    this.container.querySelector<HTMLInputElement>('#vol-slider')?.addEventListener('input', (e) => {
      const val = Number((e.target as HTMLInputElement).value) / 100;
      this.cb.onVolumeChange(val);
    });
  }

  private renderStageClear(data: ScreenRenderData): void {
    this.container.innerHTML = `
      <div class="cordel-panel compact-panel">
        <div class="cordel-subtitle">★ CHEFE DERROTADO ★</div>
        <h2 class="cordel-heading">FASE CONCLUÍDA!</h2>
        <div class="stats-grid">
          <div><span>PONTOS</span><strong>${data.score}</strong></div>
          <div><span>MAIOR COMBO</span><strong>${data.maxCombo} HITS</strong></div>
          <div><span>MELHOR RANK</span><strong>${data.peakRankLabel}</strong></div>
          <div><span>ABATES</span><strong>${data.kills}</strong></div>
        </div>
        <div class="stack-btns">
          <button id="btn-next" class="cordel-cta" type="button">▶ PRÓXIMA FASE</button>
          <button id="btn-menu" class="cordel-secondary" type="button">⌂ MENU PRINCIPAL</button>
        </div>
      </div>
    `;
    this.container.querySelector('#btn-next')?.addEventListener('click', () => this.cb.onNextStage());
    this.container.querySelector('#btn-menu')?.addEventListener('click', () => this.cb.onBackToMenu());
  }

  private renderVictory(data: ScreenRenderData): void {
    this.container.innerHTML = `
      <div class="cordel-panel compact-panel victory-panel">
        <div class="cordel-subtitle">★ A LENDA DO SERTÃO DE 1938 ★</div>
        <h2 class="cordel-heading">VITÓRIA!</h2>
        <p class="cordel-copy">Coronel Mandante caiu na Grota do Angico. O bando agora é cantado em verso de cordel por todo o Nordeste!</p>
        <div class="stats-grid">
          <div><span>PONTOS FINAIS</span><strong>${data.score}</strong></div>
          <div><span>MAIOR COMBO</span><strong>${data.maxCombo} HITS</strong></div>
          <div><span>RANK MÁXIMO</span><strong>${data.peakRankLabel}</strong></div>
          <div><span>TOTAL DE ABATES</span><strong>${data.kills}</strong></div>
        </div>
        <div class="stack-btns">
          <button id="btn-menu" class="cordel-cta" type="button">★ JOGAR NOVAMENTE</button>
        </div>
      </div>
    `;
    this.container.querySelector('#btn-menu')?.addEventListener('click', () => this.cb.onBackToMenu());
  }

  private renderDefeat(data: ScreenRenderData): void {
    this.container.innerHTML = `
      <div class="cordel-panel compact-panel defeat-panel">
        <div class="cordel-subtitle">★ ${data.stageName.toUpperCase()} ★</div>
        <h2 class="cordel-heading">CAIU NO SERTÃO</h2>
        <div class="stats-grid">
          <div><span>PONTOS</span><strong>${data.score}</strong></div>
          <div><span>MAIOR COMBO</span><strong>${data.maxCombo} HITS</strong></div>
          <div><span>RANK MÁXIMO</span><strong>${data.peakRankLabel}</strong></div>
          <div><span>ABATES</span><strong>${data.kills}</strong></div>
        </div>
        <div class="stack-btns">
          <button id="btn-restart" class="cordel-cta" type="button">↺ TENTAR NOVAMENTE</button>
          <button id="btn-menu" class="cordel-secondary" type="button">⌂ TROCAR HERÓI</button>
        </div>
      </div>
    `;
    this.container.querySelector('#btn-restart')?.addEventListener('click', () => this.cb.onRestartStage());
    this.container.querySelector('#btn-menu')?.addEventListener('click', () => this.cb.onBackToMenu());
  }
}
