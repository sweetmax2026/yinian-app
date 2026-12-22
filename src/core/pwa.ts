const entry = document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src;
const version = entry?.match(/\/index-([\w-]+)\.js$/)?.[1];
export const buildLabel = import.meta.env.DEV ? '开发版' : version ?? '正式版';

let registration: Promise<ServiceWorkerRegistration> | undefined;
let reloading = false;

function reloadOnce(reason: 'worker' | 'preload') {
  if (reloading) return true;
  try {
    const key = `yinian:reload:${reason}`;
    const build = entry ?? buildLabel;
    if (sessionStorage.getItem(key) === build) return false;
    sessionStorage.setItem(key, build);
  } catch {
    // Without a persistent guard, leave the manual refresh available.
    return false;
  }
  reloading = true;
  location.reload();
  return true;
}

async function checkForUpdate() {
  if (import.meta.env.DEV || !('serviceWorker' in navigator)) return;
  registration ??= navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, {
    scope: import.meta.env.BASE_URL,
    updateViaCache: 'none',
  }).catch(error => {
    registration = undefined;
    throw error;
  });
  const worker = await registration;
  await worker.update();
  return worker;
}

export function startPwaUpdates() {
  if (import.meta.env.DEV) return;
  window.addEventListener('vite:preloadError', event => {
    if (reloadOnce('preload')) event.preventDefault();
  });
  if (!('serviceWorker' in navigator)) return;

  let controller = navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    const previous = controller;
    controller = navigator.serviceWorker.controller;
    if (previous && controller && previous !== controller) reloadOnce('worker');
  });

  let lastCheck = -Infinity;
  function checkWhenVisible() {
    if (document.visibilityState !== 'visible' || !navigator.onLine || Date.now() - lastCheck < 60_000) return;
    lastCheck = Date.now();
    void checkForUpdate().catch(() => { lastCheck = -Infinity; });
  }
  document.addEventListener('visibilitychange', checkWhenVisible);
  window.addEventListener('online', checkWhenVisible);
  checkWhenVisible();
}

export async function refreshApp() {
  if (!navigator.onLine) throw new Error('目前离线');
  const registration = await checkForUpdate();
  const incoming = registration?.installing ?? registration?.waiting;
  if (incoming) {
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => finish(new Error('更新暂未完成')), 12_000);
      function finish(error?: Error) {
        window.clearTimeout(timeout);
        incoming?.removeEventListener('statechange', onState);
        if (error) reject(error);
        else resolve();
      }
      function onState() {
        if (incoming?.state === 'activated') finish();
        if (incoming?.state === 'redundant') finish(new Error('暂时无法更新'));
      }
      incoming.addEventListener('statechange', onState);
      onState();
    });
  }
  if (!reloading) location.reload();
}
