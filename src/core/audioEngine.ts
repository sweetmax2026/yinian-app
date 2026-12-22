import type { SoundMode } from '../types';

export const AMBIENT_GLOW_EVENT = 'yinian:ambient-glow';
const audioUrl = `${import.meta.env.BASE_URL}audio/muyu.mp3`;
const defaultRate = 0.86;
const referenceVolume = 0.85;
const resumeBudget = 800;
const mediaBudget = 1500;

interface StrikeOptions {
  volume?: number;
  rate?: number;
  warmFilter?: boolean;
  gesture?: boolean;
  preview?: boolean;
}

interface WebAudio {
  context: AudioContext;
  decoded?: AudioBuffer;
  decoding?: Promise<AudioBuffer | undefined>;
  resume?: { promise: Promise<boolean>; hasGesture: boolean };
}

export type StrikeResult = 'web-audio' | 'html-audio' | 'glow' | 'unavailable' | 'blocked' | 'cancelled';

let mode: SoundMode = 'muyu';
let masterVolume = referenceVolume;
let webAudio: WebAudio | undefined;
let rawBytes: ArrayBuffer | undefined;
let loadingBytes: Promise<ArrayBuffer | undefined> | undefined;
let mediaUrl: string | undefined;
let awakenTimer: ReturnType<typeof setTimeout> | undefined;
let playbackGeneration = 0;
const activeSources = new Map<AudioBufferSourceNode, () => void>();
const activeMedia = new Map<HTMLAudioElement, () => void>();
const idleMedia: HTMLAudioElement[] = [];
const pendingPlayback = new Set<() => void>();

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };
type AudioNavigator = Navigator & { audioSession?: { type: string } };

function usePlaybackSession() {
  try {
    const session = (navigator as AudioNavigator).audioSession;
    if (session && session.type !== 'playback') session.type = 'playback';
  } catch {
    // Older WebKit may expose audioSession without allowing this setting.
  }
}

function loadBytes() {
  if (rawBytes) return Promise.resolve(rawBytes);
  return loadingBytes ??= fetch(audioUrl)
    .then(response => {
      if (!response.ok) throw new Error(`Audio HTTP ${response.status}`);
      return response.arrayBuffer();
    })
    .then(bytes => { rawBytes = bytes; return bytes; })
    .catch(() => undefined)
    .finally(() => { loadingBytes = undefined; });
}

function getWebAudio() {
  if (webAudio && webAudio.context.state !== 'closed') return webAudio;
  webAudio = undefined;
  try {
    const AudioContextClass = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
    if (AudioContextClass) webAudio = { context: new AudioContextClass() };
  } catch {
    // HTML audio covers unsupported or exhausted Web Audio contexts.
  }
  return webAudio;
}

function decode(audio: WebAudio) {
  if (audio.decoded) return Promise.resolve(audio.decoded);
  return audio.decoding ??= loadBytes()
    .then(bytes => bytes && audio.context.state !== 'closed' ? audio.context.decodeAudioData(bytes.slice(0)) : undefined)
    .then(buffer => { audio.decoded = buffer; return buffer; })
    .catch(() => undefined)
    .finally(() => { audio.decoding = undefined; });
}

export function preloadAudio() {
  const audio = getWebAudio();
  return audio ? decode(audio) : loadBytes();
}

function playUnlockSample(context: AudioContext) {
  try {
    const source = context.createBufferSource();
    source.buffer = context.createBuffer(1, 1, context.sampleRate);
    source.connect(context.destination);
    const release = () => {
      activeSources.delete(source);
      source.onended = null;
      source.disconnect();
    };
    source.onended = release;
    source.start(0);
    activeSources.set(source, release);
    return () => {
      if (!activeSources.has(source)) return;
      try { source.stop(); } catch { /* The context may already be closed. */ }
      release();
    };
  } catch {
    // Resume and HTML audio remain available if the silent sample is rejected.
  }
}

function resumeAudio(audio: WebAudio, gesture: boolean) {
  const context = audio.context;
  if (context.state === 'running') return Promise.resolve(true);
  if (audio.resume && (!gesture || audio.resume.hasGesture)) return audio.resume.promise;

  // The native resume must run within the gesture stack. A foreground attempt might
  // still be pending when a trusted touch or click supplies activation.
  let nativeResume: Promise<void>;
  try {
    nativeResume = context.resume();
  } catch {
    return Promise.resolve(false);
  }

  const cancelSample = gesture ? playUnlockSample(context) : undefined;
  const promise = new Promise<boolean>(resolve => {
    const timeout = setTimeout(() => finish(false), resumeBudget);
    const cancel = () => finish(false);
    function finish(running: boolean) {
      clearTimeout(timeout);
      pendingPlayback.delete(cancel);
      context.removeEventListener('statechange', onState);
      if (!running) cancelSample?.();
      resolve(running);
    }
    function onState() {
      if (context.state === 'running') finish(true);
      else if (context.state === 'closed') finish(false);
    }
    context.addEventListener('statechange', onState);
    pendingPlayback.add(cancel);
    void nativeResume.then(onState, () => finish(false));
    onState();
  }).finally(() => {
    if (audio.resume?.promise === promise) audio.resume = undefined;
  });
  audio.resume = { promise, hasGesture: gesture };
  return promise;
}

function prepareAudio(gesture: boolean) {
  usePlaybackSession();
  const audio = getWebAudio();
  if (!audio) {
    void loadBytes();
    return undefined;
  }
  const running = resumeAudio(audio, gesture);
  return { audio, running, decoded: decode(audio) };
}

export function unlockAudio() {
  if (mode === 'muyu') prepareAudio(navigator.userActivation?.isActive ?? true);
}

export function resumeForegroundAudio() {
  if (mode === 'muyu') prepareAudio(false);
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
  for (const cancel of pendingPlayback) cancel();
  for (const stop of activeMedia.values()) stop();
  for (const [source, release] of activeSources) {
    try { source.stop(); } catch { /* The output may already have closed. */ }
    release();
  }
}

function withPlaybackDeadline<T>(pending: Promise<T>, delay: number, fallback: T) {
  return new Promise<T>(resolve => {
    const timeout = setTimeout(cancel, delay);
    function finish(result: T) {
      clearTimeout(timeout);
      pendingPlayback.delete(cancel);
      resolve(result);
    }
    function cancel() { finish(fallback); }
    pendingPlayback.add(cancel);
    void pending.then(finish, cancel);
  });
}

function playBuffer(audio: WebAudio, decoded: AudioBuffer, volume: number, rate: number, warm: boolean) {
  const context = audio.context;
  const source = context.createBufferSource();
  const gain = context.createGain();
  const filter = warm ? context.createBiquadFilter() : undefined;
  function release() {
    activeSources.delete(source);
    source.onended = null;
    source.disconnect();
    filter?.disconnect();
    gain.disconnect();
  }
  source.buffer = decoded;
  source.playbackRate.value = rate;
  gain.gain.value = volume;
  if (filter) {
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    filter.Q.value = Math.SQRT1_2;
    source.connect(filter);
    filter.connect(gain);
  } else source.connect(gain);
  gain.connect(context.destination);
  source.onended = release;
  try {
    if (context.state !== 'running') throw new Error('Audio context interrupted');
    source.start(0);
    activeSources.set(source, release);
  } catch (error) {
    release();
    throw error;
  }
}

function getMediaElement() {
  if (!mediaUrl && rawBytes) {
    try { mediaUrl = URL.createObjectURL(new Blob([rawBytes], { type: 'audio/mpeg' })); }
    catch { /* The original URL remains available through the service worker. */ }
  }
  const element = idleMedia.pop() ?? new Audio(mediaUrl ?? audioUrl);
  element.preload = 'auto';
  return element;
}

async function playMedia(volume: number, rate: number, generation: number): Promise<StrikeResult> {
  let stop: (() => void) | undefined;
  try {
    const element = getMediaElement();
    const release = () => {
      if (activeMedia.get(element) !== stop) return;
      activeMedia.delete(element);
      element.removeEventListener('ended', release);
      element.removeEventListener('error', release);
      if (!element.error && idleMedia.length < 5) idleMedia.push(element);
    };
    stop = () => {
      if (activeMedia.get(element) !== stop) return;
      element.pause();
      release();
    };
    activeMedia.set(element, stop);
    element.addEventListener('ended', release);
    element.addEventListener('error', release);
    try { element.volume = volume; } catch { /* iOS may leave fallback volume to the system. */ }
    element.playbackRate = rate;
    element.preservesPitch = false;
    if (element.currentTime !== 0) element.currentTime = 0;
    const played = Promise.resolve(element.play()).then<StrikeResult, StrikeResult>(
      () => 'html-audio', error => error instanceof DOMException && error.name === 'NotAllowedError' ? 'blocked' : 'unavailable',
    );
    const result = await withPlaybackDeadline(played, mediaBudget, 'unavailable');
    if (generation !== playbackGeneration) return 'cancelled';
    if (result !== 'html-audio') stop();
    return result;
  } catch (error) {
    stop?.();
    return error instanceof DOMException && error.name === 'NotAllowedError' ? 'blocked' : 'unavailable';
  }
}

export async function playStrike(options: StrikeOptions = {}): Promise<StrikeResult> {
  if (mode === 'glow' && !options.preview) {
    window.dispatchEvent(new Event(AMBIENT_GLOW_EVENT));
    return 'glow';
  }
  const generation = playbackGeneration;
  const volume = Number.isFinite(options.volume) ? Math.min(1, Math.max(0, options.volume! * masterVolume / referenceVolume)) : masterVolume;
  const rate = Number.isFinite(options.rate) ? Math.min(2, Math.max(0.5, options.rate!)) : defaultRate;
  const ready = prepareAudio(options.gesture ?? false);

  function strikeWeb(buffer: AudioBuffer | undefined): boolean {
    if (!ready || !buffer || ready.audio.context.state !== 'running') return false;
    try {
      playBuffer(ready.audio, buffer, volume, rate, options.warmFilter ?? true);
      return true;
    } catch {
      return false;
    }
  }

  if (strikeWeb(ready?.audio.decoded)) return 'web-audio';

  // Starting HTML audio after a resume/decode await may lose Safari's user activation.
  // A direct tap can use a separate media voice immediately while Web Audio recovers.
  const media = options.gesture ? await playMedia(volume, rate, generation) : undefined;
  if (generation !== playbackGeneration) return 'cancelled';
  if (media === 'html-audio') return media;

  if (ready) {
    const [running, buffer] = await withPlaybackDeadline(
      Promise.all([ready.running, ready.decoded]), resumeBudget, [false, undefined],
    );
    if (generation !== playbackGeneration) return 'cancelled';
    if (running && strikeWeb(buffer)) return 'web-audio';
  }
  return media ?? playMedia(volume, rate, generation);
}

export function strikeErrorMessage(result: StrikeResult) {
  if (result === 'unavailable') return '木鱼音频暂不可用，可以再试一次';
  if (result === 'blocked') return '浏览器暂未允许播放，请再轻触试音';
  return '';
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
