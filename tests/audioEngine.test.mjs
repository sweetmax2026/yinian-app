import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { test } from 'node:test';

const source = await readFile(new URL('../src/core/audioEngine.ts', import.meta.url), 'utf8');
const engineSource = stripTypeScriptTypes(source.replace('import.meta.env.BASE_URL', "'/yinian-app/'"));
let instance = 0;

async function setup(t, {
  initialState = 'running',
  resume = context => { context.changeState('running'); return Promise.resolve(); },
  webAudio = true,
  mediaRequiresGesture = false,
} = {}) {
  const events = new EventTarget();
  const audioSession = { type: 'auto' };
  const contexts = [];
  const decoded = [];
  const starts = [];
  const voices = [];
  const mediaStarts = [];
  let mediaBlocked = false;
  let offline = false;
  let requests = 0;
  let activated = false;

  class FakeContext extends EventTarget {
    state = initialState;
    destination = {};
    sampleRate = 44_100;
    resumeCalls = 0;

    constructor() {
      super();
      contexts.push(this);
    }

    changeState(state) {
      this.state = state;
      this.dispatchEvent(new Event('statechange'));
    }

    resume() {
      this.resumeCalls++;
      return resume(this);
    }

    createBuffer(_channels, length) { return { length }; }

    async decodeAudioData(raw) {
      decoded.push(raw.byteLength);
      // WebKit may detach the decode input. A second context must still receive the bytes.
      structuredClone(raw, { transfer: [raw] });
      return { length: 22_000 };
    }

    createBufferSource() {
      const context = this;
      return {
        playbackRate: { value: 1 },
        connect() {},
        disconnect() {},
        start() {
          if (this.buffer.length === 1) return;
          assert.equal(context.state, 'running');
          starts.push({ context, rate: this.playbackRate.value });
        },
        stop() {},
      };
    }

    createGain() { return { gain: {}, connect() {}, disconnect() {} }; }
    createBiquadFilter() { return { frequency: {}, Q: {}, connect() {}, disconnect() {} }; }
  }

  class FakeMedia extends EventTarget {
    currentTime = 0;
    error = null;
    paused = true;

    constructor(url) {
      super();
      this.src = url;
      voices.push(this);
    }

    play() {
      if (mediaBlocked || (mediaRequiresGesture && !activated)) {
        return Promise.reject(new DOMException('Gesture required', 'NotAllowedError'));
      }
      mediaStarts.push({ voice: this, position: this.currentTime, volume: this.volume, rate: this.playbackRate });
      this.paused = false;
      return Promise.resolve();
    }

    pause() { this.paused = true; }

    finish() {
      this.currentTime = .5;
      this.pause();
      this.dispatchEvent(new Event('ended'));
    }
  }

  const replacements = {
    navigator: { audioSession, userActivation: { get isActive() { return activated; } } },
    fetch: async url => {
      assert.equal(url, '/yinian-app/audio/muyu.mp3');
      requests++;
      if (offline) throw new Error('offline');
      return { ok: true, arrayBuffer: async () => Uint8Array.of(1, 2, 3, 4).buffer };
    },
    window: { AudioContext: webAudio ? FakeContext : undefined, dispatchEvent: events.dispatchEvent.bind(events) },
    Audio: FakeMedia,
  };
  const originals = Object.fromEntries(Object.keys(replacements).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(replacements)) {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  t.after(() => {
    for (const [key, descriptor] of Object.entries(originals)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  const engine = await import(`data:text/javascript;base64,${Buffer.from(`${engineSource}\n// instance ${instance++}`).toString('base64')}`);
  t.after(() => engine.stopAudioPlayback());
  return {
    engine, contexts, decoded, starts, events, mediaStarts, voices, audioSession,
    get requests() { return requests; },
    goOffline() { offline = true; },
    setMediaBlocked(value) { mediaBlocked = value; },
    tap(callback) {
      activated = true;
      try { return callback(); } finally { activated = false; }
    },
  };
}

test('delayed resume: waits for running and plays each of five queued strikes', async t => {
  let complete;
  const s = await setup(t, {
    initialState: 'suspended',
    resume: context => new Promise(resolve => {
      complete = () => { context.changeState('running'); resolve(); };
    }),
  });
  await s.engine.preloadAudio();
  const strikes = Array.from({ length: 5 }, () => s.engine.playStrike());
  assert.equal(s.starts.length, 0);
  assert.equal(s.contexts[0].resumeCalls, 1);
  complete();
  assert.deepEqual(await Promise.all(strikes), Array(5).fill('web-audio'));
  assert.equal(s.starts.length, 5);
  assert.equal(s.mediaStarts.length, 0);
});

test('interrupted context resumes on foreground and waits for the statechange', async t => {
  const s = await setup(t, {
    initialState: 'interrupted',
    resume: context => {
      setTimeout(() => context.changeState('running'), 25);
      return Promise.resolve();
    },
  });
  await s.engine.preloadAudio();
  s.engine.resumeForegroundAudio();
  const strike = s.engine.playStrike();
  assert.equal(s.starts.length, 0);
  assert.equal(await strike, 'web-audio');
  assert.equal(s.starts.length, 1);
  assert.equal(s.contexts[0].resumeCalls, 1);
  assert.equal(s.audioSession.type, 'playback');
});

test('a trusted tap supersedes a foreground resume that is still awaiting activation', async t => {
  const s = await setup(t, {
    initialState: 'suspended',
    resume: context => {
      if (!navigator.userActivation.isActive) return new Promise(() => {});
      context.changeState('running');
      return Promise.resolve();
    },
  });
  await s.engine.preloadAudio();
  s.engine.resumeForegroundAudio();
  s.tap(() => s.engine.unlockAudio());
  assert.equal(s.contexts[0].resumeCalls, 2);
  assert.equal(await s.engine.playStrike(), 'web-audio');
  assert.equal(s.starts.length, 1);
});

test('closed context is rebuilt and decoded from a fresh copy of the cached bytes while offline', async t => {
  const s = await setup(t);
  await s.engine.preloadAudio();
  assert.equal(await s.engine.playStrike(), 'web-audio');
  s.contexts[0].changeState('closed');
  s.goOffline();
  assert.equal(await s.engine.playStrike(), 'web-audio');
  assert.equal(s.contexts.length, 2);
  assert.equal(s.starts[1].context, s.contexts[1]);
  assert.deepEqual(s.decoded, [4, 4]);
  assert.equal(s.requests, 1);
});

test('five genuine taps can fall back immediately without rewinding one another', async t => {
  const s = await setup(t, {
    initialState: 'suspended',
    resume: () => new Promise(() => {}),
    mediaRequiresGesture: true,
  });
  await s.engine.preloadAudio();
  const strikes = Array.from({ length: 5 }, () => s.tap(() => s.engine.playStrike({ gesture: true })));
  assert.deepEqual(await Promise.all(strikes), Array(5).fill('html-audio'));
  assert.equal(new Set(s.mediaStarts.map(item => item.voice)).size, 5);
  assert(s.mediaStarts.every(item => item.position === 0));
  assert.equal(s.starts.length, 0);
  s.voices[0].finish();
  assert.equal(await s.tap(() => s.engine.playStrike({ gesture: true })), 'html-audio');
  assert.equal(s.mediaStarts.at(-1).voice, s.voices[0]);
  assert.equal(s.mediaStarts.at(-1).position, 0);
});

test('a hung non-gesture resume has a deadline and falls back without an audible duplicate', async t => {
  const s = await setup(t, { initialState: 'suspended', resume: () => new Promise(() => {}) });
  await s.engine.preloadAudio();
  assert.equal(await s.engine.playStrike(), 'html-audio');
  assert.equal(s.mediaStarts.length, 1);
  assert.equal(s.starts.length, 0);
});

test('a rejected resume falls back', async t => {
  const rejected = await setup(t, {
    initialState: 'suspended',
    resume: () => Promise.reject(new Error('interrupted')),
  });
  await rejected.engine.preloadAudio();
  assert.equal(await rejected.engine.playStrike(), 'html-audio');
  assert.equal(rejected.mediaStarts.length, 1);
});

test('fallback-only trial uses the gesture stack and reports blocked playback', async t => {
  const s = await setup(t, { webAudio: false, mediaRequiresGesture: true });
  await s.engine.preloadAudio();
  assert.equal(await s.tap(() => s.engine.playStrike({ gesture: true })), 'html-audio');
  s.setMediaBlocked(true);
  assert.equal(await s.tap(() => s.engine.playStrike({ gesture: true })), 'blocked');
  assert.equal(s.mediaStarts.length, 1);
});

test('trial is audible using the current volume without changing normal glow behavior', async t => {
  const s = await setup(t, { webAudio: false, mediaRequiresGesture: true });
  let glowEvents = 0;
  s.events.addEventListener(s.engine.AMBIENT_GLOW_EVENT, () => { glowEvents++; });
  s.engine.setAudioMode('glow');
  s.engine.setAudioVolume(.41);
  assert.equal(await s.engine.playStrike(), 'glow');
  assert.equal(await s.tap(() => s.engine.playStrike({ gesture: true, preview: true })), 'html-audio');
  assert.equal(await s.engine.playStrike(), 'glow');
  assert.equal(glowEvents, 2);
  assert.equal(s.mediaStarts.length, 1);
  assert.equal(s.mediaStarts[0].volume, .41);
});

test('switching to glow cancels an outstanding Web Audio strike before any later resume', async t => {
  let complete;
  const s = await setup(t, {
    initialState: 'suspended',
    resume: context => new Promise(resolve => { complete = () => { context.changeState('running'); resolve(); }; }),
  });
  await s.engine.preloadAudio();
  const strike = s.engine.playStrike();
  s.engine.setAudioMode('glow');
  assert.equal(await strike, 'cancelled');
  complete();
  await Promise.resolve();
  assert.equal(s.starts.length + s.mediaStarts.length, 0);
});
