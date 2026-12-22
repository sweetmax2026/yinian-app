import { useState } from 'react';
import type { MeditationMethod, MeditationMinutes, SoundMode, Theme } from '../types';

export const methods: Record<MeditationMethod, string> = {
  nose: '系缘鼻端',
  breath_count: '数息 1–10',
  thoughts: '观念头来去',
};

export const durations: MeditationMinutes[] = [3, 5, 10, 15];

export function useSettings() {
  const [soundMode, setSoundMode] = useState<SoundMode>(() => {
    try {
      return localStorage.getItem('yinian:sound') === 'glow' ? 'glow' : 'muyu';
    } catch {
      return 'muyu';
    }
  });
  const [theme, setTheme] = useState<Theme>('paper');
  const [minutes, setMinutes] = useState<MeditationMinutes>(5);
  const [method, setMethod] = useState<MeditationMethod>('nose');

  function changeSoundMode(mode: SoundMode) {
    setSoundMode(mode);
    try {
      localStorage.setItem('yinian:sound', mode);
    } catch {
      // The current session remains usable when storage is unavailable.
    }
  }

  return { soundMode, changeSoundMode, theme, setTheme, minutes, setMinutes, method, setMethod };
}

export type Settings = ReturnType<typeof useSettings>;
