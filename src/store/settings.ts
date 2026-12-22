import { useState } from 'react';
import { defaultPurePresets, purePresets, type PurePreset } from '../core/lunar';
import type { MeditationMethod, MeditationMinutes, SoundMode, Theme } from '../types';

export const methods: Record<MeditationMethod, string> = {
  nose: '系缘鼻端',
  breath_count: '数息 1–10',
  thoughts: '观念头来去',
};

export const durations: MeditationMinutes[] = [3, 5, 10, 15];
export const themes: readonly Theme[] = ['paper', 'celadon', 'ink'];
export const themeLabels: Record<Theme, string> = { paper: '宣纸', celadon: '青石', ink: '深炭灰' };
export const readerSizes = [16, 18, 20] as const;

export interface LocalSettings {
  soundMode: SoundMode;
  theme: Theme;
  minutes: MeditationMinutes;
  method: MeditationMethod;
  dharmaNameInput: string;
  debugFast: boolean;
  readerSize: typeof readerSizes[number];
  pureMode: 'gentle' | 'strict';
  pureDates: string[];
  purePresets: PurePreset[];
  volume: number;
}

const key = 'yinian:settings';
const defaults: LocalSettings = {
  soundMode: 'muyu', theme: 'paper', minutes: 5, method: 'nose', dharmaNameInput: '法田',
  debugFast: false, readerSize: 18, pureMode: 'gentle', pureDates: [], purePresets: defaultPurePresets, volume: .85,
};

export function isDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function parseLocalSettings(value: unknown): LocalSettings | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const s = { purePresets: defaultPurePresets, ...value } as LocalSettings;
  if ((s.soundMode === 'muyu' || s.soundMode === 'glow') && themes.includes(s.theme)
    && durations.includes(s.minutes) && Object.hasOwn(methods, s.method) && typeof s.dharmaNameInput === 'string'
    && s.dharmaNameInput.length <= 40 && typeof s.debugFast === 'boolean' && readerSizes.includes(s.readerSize)
    && (s.pureMode === 'gentle' || s.pureMode === 'strict') && Array.isArray(s.pureDates) && s.pureDates.every(isDateKey)
    && Array.isArray(s.purePresets) && s.purePresets.every(preset => purePresets.some(([key]) => key === preset))
    && typeof s.volume === 'number' && s.volume >= .2 && s.volume <= 1) return s;
}

function readSettings(): LocalSettings {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    const settings = parseLocalSettings(stored);
    if (settings) return settings;
    const theme = localStorage.getItem('yinian:theme');
    return {
      ...defaults,
      theme: themes.find((value) => value === theme) ?? defaults.theme,
      soundMode: localStorage.getItem('yinian:sound') === 'glow' ? 'glow' : 'muyu',
      dharmaNameInput: (localStorage.getItem('yinian:dharma-name') ?? '法田').slice(0, 40),
      debugFast: localStorage.getItem('yinian:meditation-speed') === '5',
    };
  } catch {
    return defaults;
  }
}

export function persistSettings(settings: LocalSettings) {
  localStorage.setItem(key, JSON.stringify(settings));
}

export function useSettings() {
  const [data, setData] = useState(readSettings);

  function update(patch: Partial<LocalSettings>) {
    const next = { ...data, ...patch };
    setData(next);
    try { persistSettings(next); } catch { /* Keep current-session choices when storage is unavailable. */ }
  }

  return {
    ...data, snapshot: data, dharmaName: data.dharmaNameInput.trim() || '法田',
    changeSoundMode: (soundMode: SoundMode) => update({ soundMode }),
    cycleTheme: () => update({ theme: themes[(themes.indexOf(data.theme) + 1) % themes.length] }),
    setMinutes: (minutes: MeditationMinutes) => update({ minutes }),
    setMethod: (method: MeditationMethod) => update({ method }),
    changeDharmaName: (dharmaNameInput: string) => update({ dharmaNameInput }),
    changeDebugFast: (debugFast: boolean) => update({ debugFast }),
    setReaderSize: (readerSize: LocalSettings['readerSize']) => update({ readerSize }),
    setPureMode: (pureMode: LocalSettings['pureMode']) => update({ pureMode }),
    setPureDates: (pureDates: string[]) => update({ pureDates }),
    setPurePresets: (purePresets: PurePreset[]) => update({ purePresets }),
    setVolume: (volume: number) => update({ volume }),
    applyRestoredSettings: setData,
  };
}

export type Settings = ReturnType<typeof useSettings>;
