import { RankDef } from './types.ts';

export const RANKS: RankDef[] = [
  {
    id: 'fraco',
    label: 'FRACO',
    minScore: 0,
    multiplier: 1.0,
    color: '#b8a27a',
    bgColor: '#3a2b1d',
  },
  {
    id: 'valente',
    label: 'VALENTE',
    minScore: 180,
    multiplier: 1.5,
    color: '#f0b842',
    bgColor: '#4f3518',
  },
  {
    id: 'cabra_macho',
    label: 'CABRA MACHO',
    minScore: 460,
    multiplier: 2.0,
    color: '#e86a33',
    bgColor: '#5c2314',
  },
  {
    id: 'rei_do_sertao',
    label: 'REI DO SERTÃO',
    minScore: 860,
    multiplier: 3.0,
    color: '#fff0a8',
    bgColor: '#8f251c',
  },
];

export function getRankForScore(score: number): RankDef {
  let chosen = RANKS[0];
  for (const rank of RANKS) {
    if (score >= rank.minScore) {
      chosen = rank;
    }
  }
  return chosen;
}

export function getNextRank(score: number): RankDef | null {
  for (const rank of RANKS) {
    if (score < rank.minScore) {
      return rank;
    }
  }
  return null;
}
