import { getNextRank, getRankForScore } from '../data/ranks.ts';
import { RankDef } from '../data/types.ts';

export class StyleMeter {
  public styleScore = 0;
  public totalScore = 0;
  public comboCount = 0;
  public maxCombo = 0;
  public comboTimer = 0;
  public peakRank: RankDef = getRankForScore(0);
  public rankFlashTimer = 0;
  private lastRankId = 'fraco';

  public reset(): void {
    this.styleScore = 0;
    this.totalScore = 0;
    this.comboCount = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.peakRank = getRankForScore(0);
    this.rankFlashTimer = 0;
    this.lastRankId = 'fraco';
  }

  public resetComboOnly(): void {
    this.comboCount = 0;
    this.comboTimer = 0;
    this.styleScore = Math.max(0, this.styleScore * 0.45);
  }

  public addHit(basePoints: number, incrementCombo = true): void {
    if (incrementCombo) {
      this.comboCount++;
      if (this.comboCount > this.maxCombo) this.maxCombo = this.comboCount;
      this.comboTimer = 3.1;
    }
    const comboBonus = 1 + Math.min(1.5, this.comboCount * 0.08);
    this.styleScore = Math.min(1250, this.styleScore + basePoints * comboBonus);

    const rank = this.getRank();
    this.totalScore += Math.round(basePoints * 10 * rank.multiplier);

    if (rank.id !== this.lastRankId) {
      if (rank.minScore > this.peakRank.minScore) {
        this.peakRank = rank;
      }
      this.rankFlashTimer = 0.5;
      this.lastRankId = rank.id;
    }
  }

  public addPenalty(amount = 140): void {
    this.styleScore = Math.max(0, this.styleScore - amount);
    this.comboCount = 0;
    this.comboTimer = 0;
    this.lastRankId = this.getRank().id;
  }

  public getRank(): RankDef {
    return getRankForScore(this.styleScore);
  }

  public getProgressToNext(): number {
    const cur = this.getRank();
    const next = getNextRank(this.styleScore);
    if (!next) return 1;
    return Math.max(0, Math.min(1, (this.styleScore - cur.minScore) / (next.minScore - cur.minScore)));
  }

  public update(dt: number): void {
    if (this.rankFlashTimer > 0) {
      this.rankFlashTimer = Math.max(0, this.rankFlashTimer - dt);
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
      }
    }

    const decayRate = this.comboCount > 0 ? 14 : 46;
    this.styleScore = Math.max(0, this.styleScore - decayRate * dt);
    this.lastRankId = this.getRank().id;
  }
}
