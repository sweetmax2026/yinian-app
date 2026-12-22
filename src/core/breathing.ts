export const INHALE_MS = 4000;
export const BREATH_CYCLE_MS = 10_000;

export function getBreath(elapsedMs: number) {
  const cycle = Math.floor(elapsedMs / BREATH_CYCLE_MS);
  const position = elapsedMs % BREATH_CYCLE_MS;
  const inhale = position < INHALE_MS;
  return {
    sequence: cycle * 2 + Number(!inhale),
    inhale,
    phaseElapsed: inhale ? position : position - INHALE_MS,
    nextBeatAt: cycle * BREATH_CYCLE_MS + (inhale ? INHALE_MS : BREATH_CYCLE_MS),
  };
}
