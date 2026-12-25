/**
 * Sintetizador chiptune 8-bit via Web Audio API.
 * Gera SFX (tiros, recuo, cortes, explosões, pickups, alerta de boss)
 * e uma linha rítmica nordestina (baião/xote) opcional sem depender de arquivos externos.
 */
export class ChiptuneAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private volume = 0.42;
  private musicTimer: number | null = null;
  private stepIndex = 0;
  private musicActive = false;
  private bossMode = false;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      this.ctx = new AudioCtor();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 0.6;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public startMusic(boss = false): void {
    this.bossMode = boss;
    if (this.musicActive) return;
    this.musicActive = true;
    this.stepIndex = 0;
    const tick = () => {
      if (!this.musicActive) return;
      this.playMusicStep();
      const tempoMs = this.bossMode ? 128 : 165;
      this.musicTimer = window.setTimeout(tick, tempoMs);
    };
    this.musicTimer = window.setTimeout(tick, 180);
  }

  public setBossMusic(boss: boolean): void {
    this.bossMode = boss;
  }

  public stopMusic(): void {
    this.musicActive = false;
    if (this.musicTimer !== null) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playMusicStep(): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;

    // Escala mixolídia nordestina (Ré mixolídio / zabumba + triângulo + pífano)
    const bassLine = this.bossMode
      ? [146.83, 0, 146.83, 174.61, 164.81, 0, 130.81, 110.0]
      : [146.83, 0, 0, 110.0, 146.83, 0, 130.81, 110.0];
    const leadLine = this.bossMode
      ? [587.33, 0, 659.25, 698.46, 587.33, 523.25, 440.0, 523.25, 587.33, 0, 783.99, 698.46, 659.25, 587.33, 523.25, 440.0]
      : [587.33, 0, 523.25, 0, 440.0, 493.88, 523.25, 0, 587.33, 659.25, 587.33, 0, 440.0, 0, 392.0, 0];

    const step = this.stepIndex % 16;
    const bassFreq = bassLine[step % bassLine.length];
    if (bassFreq > 0) {
      this.tone('triangle', bassFreq, bassFreq * 0.88, 0.12, 0.08);
    }

    // Triângulo de baião (pulso em 0, 2, 3, 6)
    if (step % 4 === 0 || step % 4 === 2 || step % 8 === 3) {
      this.noise(0.03, 4200, 'highpass', step % 4 === 0 ? 0.045 : 0.025);
    }

    // Melodia discreta de pífano/sanfona 8-bit
    const leadFreq = leadLine[step];
    if (leadFreq > 0 && (this.bossMode || this.stepIndex % 32 < 24)) {
      this.tone('square', leadFreq, leadFreq, 0.08, 0.032);
    }

    this.stepIndex++;
  }

  private tone(
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    gainLevel: number,
    delay = 0,
  ): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, startFreq), t0);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + duration);
    }
    g.gain.setValueAtTime(gainLevel, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  private noise(
    duration: number,
    filterFreq: number,
    filterType: BiquadFilterType,
    gainLevel: number,
    delay = 0,
  ): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, t0);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainLevel, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(t0);
    src.stop(t0 + duration + 0.02);
  }

  public playJump(isDouble = false): void {
    this.tone('square', isDouble ? 280 : 190, isDouble ? 540 : 390, 0.11, 0.11);
  }

  public playDash(): void {
    this.noise(0.11, 1400, 'bandpass', 0.18);
    this.tone('triangle', 320, 120, 0.1, 0.08);
  }

  public playSlash(step = 1): void {
    const base = 360 + step * 75;
    this.noise(0.09, 2600 + step * 350, 'bandpass', 0.18);
    this.tone('sawtooth', base, 110, 0.09, 0.09);
  }

  public playHit(heavy = false): void {
    this.tone('square', heavy ? 130 : 210, 48, heavy ? 0.15 : 0.09, heavy ? 0.2 : 0.13);
    this.noise(heavy ? 0.12 : 0.06, heavy ? 700 : 1200, 'lowpass', heavy ? 0.24 : 0.14);
  }

  public playShoot(weapon: 'garrucha' | 'bacamarte' | 'rifle' | 'dinamite'): void {
    if (weapon === 'garrucha') {
      this.noise(0.09, 1800, 'bandpass', 0.22);
      this.tone('square', 420, 90, 0.08, 0.14);
    } else if (weapon === 'bacamarte') {
      this.noise(0.24, 650, 'lowpass', 0.36);
      this.tone('sawtooth', 165, 38, 0.22, 0.26);
      // Recuo grave
      this.tone('triangle', 95, 32, 0.26, 0.24, 0.02);
    } else if (weapon === 'rifle') {
      this.noise(0.14, 2400, 'highpass', 0.26);
      this.tone('square', 680, 95, 0.13, 0.2);
      this.tone('triangle', 180, 55, 0.15, 0.16);
    } else {
      this.tone('triangle', 260, 440, 0.12, 0.14);
    }
  }

  public playThrow(): void {
    this.tone('triangle', 480, 180, 0.11, 0.13);
  }

  public playEmptyClick(): void {
    this.tone('square', 920, 620, 0.035, 0.09);
  }

  public playExplosion(): void {
    this.noise(0.45, 420, 'lowpass', 0.44);
    this.tone('sawtooth', 110, 28, 0.42, 0.3);
    this.tone('square', 75, 24, 0.35, 0.2, 0.03);
  }

  public playPickup(kind: 'rapadura' | 'cantil' | 'estrela' | 'weapon'): void {
    if (kind === 'estrela') {
      this.tone('square', 587, 587, 0.07, 0.12, 0);
      this.tone('square', 784, 784, 0.07, 0.12, 0.06);
      this.tone('square', 1046, 1175, 0.14, 0.14, 0.12);
    } else if (kind === 'rapadura') {
      this.tone('triangle', 392, 523, 0.09, 0.14, 0);
      this.tone('triangle', 523, 659, 0.12, 0.14, 0.07);
    } else if (kind === 'cantil') {
      this.tone('square', 440, 660, 0.09, 0.11, 0);
      this.tone('square', 660, 880, 0.1, 0.11, 0.06);
    } else {
      this.tone('square', 280, 420, 0.06, 0.11, 0);
      this.tone('square', 420, 560, 0.08, 0.11, 0.05);
    }
  }

  public playTelegraph(): void {
    this.tone('square', 880, 1120, 0.06, 0.06);
  }

  public playBossAlert(): void {
    const notes = [293.66, 349.23, 440.0, 293.66];
    notes.forEach((n, i) => {
      this.tone('sawtooth', n, n * 0.96, 0.22, 0.16, i * 0.16);
    });
    this.noise(0.5, 500, 'lowpass', 0.16, 0.05);
  }

  public playStageClear(): void {
    const notes = [392, 494, 587, 784];
    notes.forEach((n, i) => {
      this.tone('square', n, n, 0.14, 0.13, i * 0.11);
    });
  }

  public playVictory(): void {
    const notes = [294, 370, 440, 587, 523, 587, 740, 880];
    notes.forEach((n, i) => {
      this.tone('square', n, n, i === 7 ? 0.45 : 0.12, 0.14, i * 0.11);
    });
  }

  public playDefeat(): void {
    const notes = [330, 294, 247, 196];
    notes.forEach((n, i) => {
      this.tone('triangle', n, n * 0.85, 0.24, 0.18, i * 0.18);
    });
  }

  public playUiSelect(): void {
    this.tone('square', 520, 740, 0.06, 0.1);
  }
}
