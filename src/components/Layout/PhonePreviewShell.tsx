import { useEffect, useRef, useState, type ReactNode } from 'react';
import './phone-preview.css';

const presets = {
  standard: { label: 'iPhone 标准', width: 390, height: 844 },
  small: { label: 'iPhone 小屏', width: 375, height: 812 },
};

type PreviewMode = keyof typeof presets | 'desktop';
const modeKey = 'yinian:preview-mode';
const bezel = 9;

function readMode(): PreviewMode {
  try {
    const stored = sessionStorage.getItem(modeKey);
    if (stored === 'desktop' || stored === 'small') return stored;
  } catch {
    // The switch still works when browser storage is unavailable.
  }
  return 'standard';
}

function isWide() {
  return matchMedia('(min-width: 768px)').matches;
}

function getFrameUrl() {
  const url = new URL(location.href);
  url.searchParams.set('preview', 'frame');
  return url.href;
}

function PhoneStatus() {
  return (
    <div className="phone-status" aria-hidden="true">
      <b>9:41</b>
      <span className="phone-island" />
      <div className="phone-status-icons">
        <svg viewBox="0 0 20 15" width="17" height="13" fill="currentColor">
          <rect x="1" y="10" width="3" height="4" rx="1" /><rect x="6" y="7" width="3" height="7" rx="1" />
          <rect x="11" y="4" width="3" height="10" rx="1" /><rect x="16" y="1" width="3" height="13" rx="1" />
        </svg>
        <svg viewBox="0 0 28 15" width="24" height="13" fill="none">
          <rect x="1" y="2" width="23" height="11" rx="3" stroke="currentColor" />
          <rect x="3" y="4" width="19" height="7" rx="1.5" fill="currentColor" /><path d="M26 5.5v4" stroke="currentColor" />
        </svg>
      </div>
    </div>
  );
}

function PhoneFrame({ width, height, src }: { width: number; height: number; src: string }) {
  const [viewport, setViewport] = useState(() => ({ width: innerWidth, height: innerHeight }));
  const [ink, setInk] = useState('#141311');
  const disconnect = useRef<() => void>(() => undefined);

  useEffect(() => {
    const resize = () => setViewport({ width: innerWidth, height: innerHeight });
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      disconnect.current();
    };
  }, []);

  const outerWidth = width + bezel * 2;
  const outerHeight = height + bezel * 2;
  const scale = Math.min(1, (viewport.width - 32) / outerWidth, (viewport.height - 94) / outerHeight);

  function syncChrome(frame: HTMLIFrameElement) {
    disconnect.current();
    const root = frame.contentDocument?.documentElement;
    if (!root) return;
    const applyTheme = () => {
      const color = frame.contentWindow?.getComputedStyle(root).getPropertyValue('--text-strong').trim();
      if (color) setInk(color);
    };
    const observer = new MutationObserver(applyTheme);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    disconnect.current = () => observer.disconnect();
    applyTheme();
  }

  return (
    <div className="phone-stage">
      <div className="phone-scaled-space" style={{ width: outerWidth * scale, height: outerHeight * scale }}>
        <div className="phone-device" style={{ width: outerWidth, height: outerHeight, transform: `scale(${scale})` }}>
          <div className="phone-screen" style={{ width, height, color: ink }}>
            <iframe title="一念手机预览" src={src} allow="screen-wake-lock 'self'" onLoad={(event) => syncChrome(event.currentTarget)} />
            <PhoneStatus />
            <div className="phone-home-indicator" aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function PhonePreviewShell({ children }: { children: ReactNode }) {
  const [wide, setWide] = useState(isWide);
  const [mode, setMode] = useState(readMode);
  const [frameUrl] = useState(getFrameUrl);
  const params = new URLSearchParams(location.search);
  const embedded = window.parent !== window && params.get('preview') === 'frame';
  const enabled = !embedded && (import.meta.env.DEV || params.get('preview') === 'phone');

  useEffect(() => {
    if (!enabled) return;
    const query = matchMedia('(min-width: 768px)');
    const update = () => setWide(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [enabled]);

  function select(next: PreviewMode) {
    setMode(next);
    try { sessionStorage.setItem(modeKey, next); } catch { /* Keep the in-memory choice. */ }
  }

  if (!enabled || !wide) return children;

  return (
    <div className="preview-layout" data-mode={mode}>
      <div className="preview-toolbar" role="group" aria-label="预览尺寸">
        {(Object.keys(presets) as (keyof typeof presets)[]).map((key) => {
          const { label, width, height } = presets[key];
          return <button key={key} type="button" aria-pressed={mode === key} onClick={() => select(key)}>{label}<small>{width}×{height}</small></button>;
        })}
        <button type="button" aria-pressed={mode === 'desktop'} onClick={() => select('desktop')}>桌面宽屏</button>
      </div>
      {mode === 'desktop' ? children : <PhoneFrame {...presets[mode]} src={frameUrl} />}
    </div>
  );
}
