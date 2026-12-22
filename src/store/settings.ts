import { useState } from 'react';
import type { MeditationMethod, MeditationMinutes, SoundMode, Theme } from '../types';

export const methods: Record<MeditationMethod, string> = {
  nose: '系缘鼻端',
  breath_count: '数息 1–10',
  thoughts: '观念头来去',
};

export const durations: MeditationMinutes[] = [3, 5, 10, 15];
export const themes: readonly Theme[] = ['paper', 'celadon', 'ink'];
export const themeLabels: Record<Theme, string> = { paper: '宣纸', celadon: '青石', ink: '深炭灰' };

function readSetting<T extends string>(key: string, values: readonly T[], fallback: T) {
  try {
    const stored = localStorage.getItem(`yinian:${key}`);
    return values.find((value) => value === stored) ?? fallback;
  } catch {
    return fallback;
  }
}

function saveSetting(key: string, value: string) {
  try {
    localStorage.setItem(`yinian:${key}`, value);
  } catch {
    // Keep the selection for the current session when storage is unavailable.
  }
}

export function useSettings() {
  const [soundMode, setSoundMode] = useState<SoundMode>(() => readSetting('sound', ['muyu', 'glow'], 'muyu'));
  const [theme, setTheme] = useState<Theme>(() => readSetting('theme', themes, 'paper'));
  const [minutes, setMinutes] = useState<MeditationMinutes>(5);
  const [method, setMethod] = useState<MeditationMethod>('nose');
  const [dharmaNameInput, setDharmaName] = useState(() => {
    try { return localStorage.getItem('yinian:dharma-name') ?? '法田'; }
    catch { return '法田'; }
  });
  const [debugFast, setDebugFast] = useState(() => readSetting('meditation-speed', ['1', '5'], '1') === '5');

  function changeSoundMode(mode: SoundMode) {
    setSoundMode(mode);
    saveSetting('sound', mode);
  }

  function cycleTheme() {
    const next = themes[(themes.indexOf(theme) + 1) % themes.length];
    setTheme(next);
    saveSetting('theme', next);
  }

  function changeDharmaName(value: string) {
    setDharmaName(value);
    saveSetting('dharma-name', value.trim());
  }

  function changeDebugFast(enabled: boolean) {
    setDebugFast(enabled);
    saveSetting('meditation-speed', enabled ? '5' : '1');
  }

  return {
    soundMode, changeSoundMode, theme, cycleTheme, minutes, setMinutes, method, setMethod,
    dharmaName: dharmaNameInput.trim() || '法田', dharmaNameInput, changeDharmaName, debugFast, changeDebugFast,
  };
}

export type Settings = ReturnType<typeof useSettings>;
