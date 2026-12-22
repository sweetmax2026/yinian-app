import { BREATH_CYCLE_MS, getBreath, INHALE_MS } from './breathing';
import type { MeditationMinutes } from '../types';

export const stageLabels = ['切边界', '调身', '调息', '正修', '善出定'] as const;

const fixedStageMs = 30_000;
const posture = ['臀部坐在椅面的前三分之二，双脚踩实。', '脊背轻立，松开双肩。', '轻轻闭眼，或让目光自然垂下。'];
const awaken = ['轻轻动一动手指和脚趾。', '慢慢晃一晃肩膀。', '搓暖双手，轻轻捂住双眼。', '慢慢睁开眼睛。'];

export function getMeditationStages(minutes: MeditationMinutes) {
  const end = minutes * 60_000;
  return [0, fixedStageMs, fixedStageMs * 2, fixedStageMs * 3, end - fixedStageMs, end];
}

export function getMeditationFrame(elapsed: number, stages: number[]) {
  const end = stages[5];
  const stage = elapsed >= end ? 4 : stages.findIndex((start, index) => elapsed >= start && elapsed < stages[index + 1]);
  const within = elapsed - stages[stage];
  const stageEnd = stages[stage + 1];
  let cue = '';
  let nextAt = stageEnd;
  let strike: 'single' | 'double' | 'inhale' | 'exhale' | 'finish' | undefined;
  let eventAt = stages[stage];
  const complete = elapsed >= end;

  if (complete) {
    cue = '带着这一点安静，回到日常。';
    strike = 'finish';
    eventAt = end;
  } else if (stage === 0) {
    cue = '此刻，先把心带回到这里。';
    strike = 'single';
  } else if (stage === 1 || stage === 4) {
    const lines = stage === 1 ? posture : awaken;
    const index = Math.min(lines.length - 1, Math.floor(within / 8000));
    cue = lines[index];
    if (index < lines.length - 1) nextAt = Math.min(stageEnd, stages[stage] + (index + 1) * 8000);
    strike = stage === 4 ? 'double' : 'single';
  } else {
    const breath = getBreath(within);
    cue = breath.inhale ? '缓缓吸气' : stage === 2 ? '微张口，慢慢吐出' : '慢慢呼出';
    nextAt = Math.min(stageEnd, stages[stage] + breath.nextBeatAt);
    if (stage === 3 || !breath.inhale) {
      strike = stage === 2 ? 'single' : breath.inhale ? 'inhale' : 'exhale';
      eventAt = stages[stage] + Math.floor(within / BREATH_CYCLE_MS) * BREATH_CYCLE_MS + (breath.inhale ? 0 : INHALE_MS);
    }
  }

  return { stage, cue, nextAt, strike, eventAt, complete };
}

export type MeditationFrame = ReturnType<typeof getMeditationFrame>;
