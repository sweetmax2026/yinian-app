import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { AmbientGlow } from './components/AmbientGlow';
import { AppLayout, tabs } from './components/Layout/AppLayout';
import { MeditationModal } from './components/MeditationModal';
import { preloadAudio, setAudioMode, unlockAudio } from './core/audioEngine';
import { getDayInfo } from './core/lunar';
import { NowPage } from './pages/NowPage';
import { PureDayPage } from './pages/PureDayPage';
import { ScripturePage } from './pages/ScripturePage';
import { TracePage } from './pages/TracePage';
import { useSettings } from './store/settings';
import type { MeditationMinutes, Tab } from './types';

const ReaderPage = lazy(() => import('./pages/ReaderPage'));

function readTab(): Tab {
  const hash = location.hash.slice(1);
  return Object.hasOwn(tabs, hash) ? hash as Tab : 'now';
}

export function App() {
  const [tab, setTab] = useState(readTab);
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [meditation, setMeditation] = useState<{ minutes: MeditationMinutes; awake: boolean }>();
  const [reader, setReader] = useState<string>();
  const [eveningReflection, setEveningReflection] = useState(false);
  const [restoreFocus, setRestoreFocus] = useState(false);
  const settings = useSettings();
  const { soundMode, theme } = settings;
  const day = getDayInfo(currentDate);
  const activeTheme = meditation ? (meditation.awake ? 'meditation-awaken' : 'meditation') : theme;

  useEffect(() => {
    void preloadAudio();
    const firstGesture = () => {
      unlockAudio();
      window.removeEventListener('click', firstGesture, true);
      window.removeEventListener('keydown', firstGesture, true);
    };
    window.addEventListener('click', firstGesture, true);
    window.addEventListener('keydown', firstGesture, true);
    return () => {
      window.removeEventListener('click', firstGesture, true);
      window.removeEventListener('keydown', firstGesture, true);
    };
  }, []);

  useEffect(() => { setAudioMode(soundMode); }, [soundMode]);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = activeTheme;
    document.documentElement.style.setProperty('--meditation-warm-duration', settings.debugFast ? '1.6s' : '8s');
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content',
      getComputedStyle(document.documentElement).getPropertyValue('--bg-page').trim(),
    );
  }, [activeTheme, settings.debugFast]);

  useEffect(() => {
    const refreshDate = () => {
      const now = new Date();
      setCurrentDate((previous) => Math.floor(previous.getTime() / 60_000) === Math.floor(now.getTime() / 60_000) &&
        previous.getTimezoneOffset() === now.getTimezoneOffset() ? previous : now);
    };
    function onHashChange() {
      setTab(readTab());
      setMeditation(undefined);
      setReader(undefined);
      setEveningReflection(false);
      setRestoreFocus(false);
      window.scrollTo(0, 0);
    }
    const timer = setInterval(refreshDate, 1000);
    document.addEventListener('visibilitychange', refreshDate);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshDate);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  const startMeditation = useCallback(() => {
    unlockAudio();
    setRestoreFocus(false);
    setMeditation({ minutes: settings.minutes, awake: false });
  }, [settings.minutes]);
  const awakenMeditation = useCallback(() => {
    setMeditation((current) => current && { ...current, awake: true });
  }, []);

  function startEveningPractice() {
    unlockAudio();
    setEveningReflection(true);
    setMeditation({ minutes: 3, awake: false });
  }

  function closeMeditation() {
    setMeditation(undefined);
    setRestoreFocus(true);
  }

  return (
    <>
      <AppLayout tab={tab} immersive={Boolean(meditation || reader)}>
        {meditation ? (
          <MeditationModal minutes={meditation.minutes} method={settings.method} soundMode={settings.soundMode}
            speed={settings.debugFast ? 5 : 1} returnLabel={tab === 'scripture' ? '回到经卷' : '回到当下'}
            onAwaken={awakenMeditation} onClose={closeMeditation} />
        ) : reader ? (
          <Suspense fallback={<p className="secondary-page" role="status">正在打开经文…</p>}>
            <ReaderPage bookId={reader} onClose={() => setReader(undefined)} />
          </Suspense>
        ) : (
          <>
            {tab === 'now' && <NowPage day={day} settings={settings} onStart={startMeditation} restoreFocus={restoreFocus} />}
            {tab === 'scripture' && <ScripturePage settings={settings} onRead={setReader} onEveningPractice={startEveningPractice} eveningReflection={eveningReflection} />}
            {tab === 'pureday' && <PureDayPage day={day} settings={settings} />}
            {tab === 'trace' && <TracePage settings={settings} />}
          </>
        )}
      </AppLayout>
      <AmbientGlow />
    </>
  );
}
