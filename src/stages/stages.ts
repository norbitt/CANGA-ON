import { StageDef } from '../data/types.ts';
import { STAGE_1 } from './stage1.ts';
import { STAGE_2 } from './stage2.ts';
import { STAGE_3 } from './stage3.ts';

export const STAGES: StageDef[] = [STAGE_1, STAGE_2, STAGE_3];

export function getStage(index: number): StageDef {
  return STAGES[Math.max(0, Math.min(STAGES.length - 1, index))];
}
