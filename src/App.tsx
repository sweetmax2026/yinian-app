import { useCallback, useEffect, useState } from 'react';
import { AmbientGlow } from './components/AmbientGlow';
import { AppLayout, tabs } from './components/Layout/AppLayout';
import { MeditationModal } from './components/MeditationModal';
import { playStrike, preloadAudio, setAudioMode, unlockAudio } from './core/audioEngine';
import { getDayInfo } from './core/lunar';
import { NowPage } from './pages/NowPage';
import { PureDayPage } from './pages/PureDayPage';
import { ScripturePage } from './pages/ScripturePage';
import { TracePage } from './pages/TracePage';
import { useSettings } from './store/settings';
import type { Tab } from './types';

function readTab(): Tab {
  const hash = location.hash.slice(1);
  return Object.hasOwn(tabs, hash) ? hash as Tab : 'now';
}

export function App() {
  const [tab, setTab] = useState(readTab);
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [meditation, setMeditation] = useState<'practice' | 'awaken'>();
  const [restoreFocus, setRestoreFocus] = useState(false);
  const settings = useSettings();
  const { soundMode, theme } = settings;
  const day = getDayInfo(currentDate);
  const activeTheme = meditation === 'awaken' ? 'meditation-awaken' : meditation === 'practice' ? 'meditation' : theme;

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

  useEffect(() => {
    document.documentElement.dataset.theme = activeTheme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content',
      getComputedStyle(document.documentElement).getPropertyValue('--bg-page').trim(),
    );
  }, [activeTheme]);

  useEffect(() => {
    const refreshDate = () => {
      const now = new Date();
      setCurrentDate((previous) => Math.floor(previous.getTime() / 60_000) === Math.floor(now.getTime() / 60_000) &&
        previous.getTimezoneOffset() === now.getTimezoneOffset() ? previous : now);
    };
    function onHashChange() {
      setTab(readTab());
      setMeditation(undefined);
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
    setMeditation('practice');
    void playStrike();
  }, []);
  const awakenMeditation = useCallback(() => setMeditation('awaken'), []);

  function closeMeditation() {
    setMeditation(undefined);
    setRestoreFocus(true);
  }

  return (
    <>
      <AppLayout tab={tab} immersive={Boolean(meditation)}>
        {meditation ? (
          <MeditationModal minutes={settings.minutes} method={settings.method} onAwaken={awakenMeditation} onClose={closeMeditation} />
        ) : (
          <>
            {tab === 'now' && <NowPage day={day} settings={settings} onStart={startMeditation} restoreFocus={restoreFocus} />}
            {tab === 'scripture' && <ScripturePage hour={currentDate.getHours()} />}
            {tab === 'pureday' && <PureDayPage day={day} />}
            {tab === 'trace' && <TracePage />}
          </>
        )}
      </AppLayout>
      <AmbientGlow />
    </>
  );
}
