let active = false;
let sentinel: WakeLockSentinel | undefined;
let pending: Promise<void> | undefined;
let listening = false;

function restore(): Promise<void> {
  if (pending) return pending;
  if (!active || sentinel || !navigator.wakeLock || document.visibilityState !== 'visible') {
    return Promise.resolve();
  }
  pending = navigator.wakeLock.request('screen')
    .then(async (lock) => {
      if (!active || document.visibilityState !== 'visible') {
        await lock.release();
        return;
      }
      if (lock.released) return;
      sentinel = lock;
      lock.addEventListener('release', () => {
        if (sentinel === lock) sentinel = undefined;
      }, { once: true });
    })
    .catch(() => undefined)
    .finally(() => { pending = undefined; });
  return pending;
}

function onVisibilityChange() {
  if (sentinel?.released) sentinel = undefined;
  if (document.visibilityState === 'visible') void restore();
}

export const wakeLock = {
  acquire() {
    active = true;
    if (!listening) {
      document.addEventListener('visibilitychange', onVisibilityChange);
      listening = true;
    }
    return restore();
  },

  async release() {
    active = false;
    document.removeEventListener('visibilitychange', onVisibilityChange);
    listening = false;
    const lock = sentinel;
    sentinel = undefined;
    await lock?.release().catch(() => undefined);
  },

  getState() {
    return {
      supported: Boolean(navigator.wakeLock),
      active,
      locked: Boolean(sentinel && !sentinel.released),
    };
  },
};
