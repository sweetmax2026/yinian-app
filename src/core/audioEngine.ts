import type { SoundMode } from '../types';

export const AMBIENT_GLOW_EVENT = 'yinian:ambient-glow';
const audioUrl = `${import.meta.env.BASE_URL}audio/muyu.mp3`;
const defaultRate = 0.86;
const referenceVolume = 0.85;
let masterVolume = referenceVolume;

interface StrikeOptions {
  volume?: number;
  rate?: number;
  warmFilter?: boolean;
}

export type StrikeResult = 'web-audio' | 'html-audio' | 'glow' | 'unavailable' | 'blocked' | 'cancelled';

let mode: SoundMode = 'muyu';
let context: AudioContext | undefined;
let buffer: AudioBuffer | undefined;
let element: HTMLAudioElement | undefined;
let preload: Promise<void> | undefined;
let resume: Promise<void> | undefined;
let awakenTimer: ReturnType<typeof setTimeout> | undefined;
let playbackGeneration = 0;
const activeSources = new Set<AudioBufferSourceNode>();
const pendingResumes = new Set<() => void>();

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

function initialize() {
  if (preload) return preload;
  try {
    const AudioContextClass = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
    if (AudioContextClass) context = new AudioContextClass();
  } catch {
    // HTML audio remains available if the browser cannot create a context.
  }
  element = new Audio(audioUrl);
  element.preload = 'auto';
  const audioContext = context;
  preload = audioContext
    ? fetch(audioUrl)
        .then((response) => {
          if (!response.ok) throw new Error(`Audio HTTP ${response.status}`);
          return response.arrayBuffer();
        })
        .then(async (bytes) => { buffer = await audioContext.decodeAudioData(bytes); })
        .catch(() => undefined)
    : Promise.resolve();
  return preload;
}

export function preloadAudio() {
  return initialize();
}

export function unlockAudio() {
  void initialize();
  if (context && context.state !== 'running') {
    // Call resume in the user gesture's stack, before awaiting any work.
    resume = context.resume().catch(() => undefined);
  }
}

export function cancelAwakenDoubleStrike() {
  if (awakenTimer !== undefined) clearTimeout(awakenTimer);
  awakenTimer = undefined;
}

export function setAudioMode(next: SoundMode) {
  if (mode === next) return;
  mode = next;
  stopAudioPlayback();
}

export function setAudioVolume(volume: number) {
  masterVolume = Math.max(.2, Math.min(1, volume));
}

export function stopAudioPlayback() {
  playbackGeneration++;
  cancelAwakenDoubleStrike();
  for (const cancel of pendingResumes) cancel();
  element?.pause();
  for (const source of activeSources) source.stop();
  activeSources.clear();
}

function waitForResume(resumeRequest: Promise<void>) {
  return new Promise<void>((resolve) => {
    const finish = () => {
      clearTimeout(timeout);
      pendingResumes.delete(finish);
      resolve();
    };
    const timeout = setTimeout(finish, 300);
    pendingResumes.add(finish);
    void resumeRequest.then(finish);
  });
}

function playBuffer(audioContext: AudioContext, decoded: AudioBuffer, volume: number, rate: number, warm: boolean) {
  const source = audioContext.createBufferSource();
  const gain = audioContext.createGain();
  const filter = warm ? audioContext.createBiquadFilter() : undefined;
  source.buffer = decoded;
  source.playbackRate.value = rate;
  gain.gain.value = volume;
  if (filter) {
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    filter.Q.value = Math.SQRT1_2;
    source.connect(filter);
    filter.connect(gain);
  } else {
    source.connect(gain);
  }
  gain.connect(audioContext.destination);
  source.onended = () => {
    activeSources.delete(source);
    source.disconnect();
    filter?.disconnect();
    gain.disconnect();
  };
  source.start();
  activeSources.add(source);
}

export async function playStrike(options: StrikeOptions = {}): Promise<StrikeResult> {
  if (mode === 'glow') {
    window.dispatchEvent(new Event(AMBIENT_GLOW_EVENT));
    return 'glow';
  }
  void initialize();
  const generation = playbackGeneration;
  const volume = Number.isFinite(options.volume) ? Math.min(1, Math.max(0, options.volume! * masterVolume / referenceVolume)) : masterVolume;
  const rate = Number.isFinite(options.rate) ? Math.min(2, Math.max(0.5, options.rate!)) : defaultRate;
  if (context && buffer) {
    if (context.state !== 'running' && resume) {
      // A resume can remain pending when playback has no user activation.
      await waitForResume(resume);
    }
    if (generation !== playbackGeneration) return 'cancelled';
    if (context.state === 'running') {
      try {
        playBuffer(context, buffer, volume, rate, options.warmFilter ?? true);
        return 'web-audio';
      } catch {
        // Fall back if the context becomes unusable during playback.
      }
    }
  }
  if (!element || element.error) return 'unavailable';
  try {
    element.volume = volume;
    element.playbackRate = rate;
    element.preservesPitch = false;
    element.currentTime = 0;
    await element.play();
    return generation === playbackGeneration ? 'html-audio' : 'cancelled';
  } catch (error) {
    if (generation !== playbackGeneration) return 'cancelled';
    return error instanceof DOMException && error.name === 'NotAllowedError' ? 'blocked' : 'unavailable';
  }
}

export function playAwakenDoubleStrike() {
  cancelAwakenDoubleStrike();
  const first = playStrike({ volume: 0.45 });
  awakenTimer = setTimeout(() => {
    awakenTimer = undefined;
    void playStrike({ volume: 0.75 });
  }, 1500);
  return first;
}

export function playBreathStrike(inhale: boolean) {
  return playStrike(inhale ? { volume: 0.48, rate: 0.88 } : { volume: 0.72, rate: 0.84 });
}
