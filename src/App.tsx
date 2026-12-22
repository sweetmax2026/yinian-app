import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { AmbientGlow } from './components/AmbientGlow';
import { AppLayout, tabs } from './components/Layout/AppLayout';
import { MeditationModal } from './components/MeditationModal';
import { preloadAudio, setAudioMode, setAudioVolume, unlockAudio } from './core/audioEngine';
import { db } from './core/db';
import { getDayInfo } from './core/lunar';
import { loadCatalog, nextActiveBook } from './core/scriptures';
import { NowPage } from './pages/NowPage';
import { ReaderPage, ReaderErrorBoundary } from './pages/ReaderPage';
import { ScripturePage } from './pages/ScripturePage';
import { TracePage } from './pages/TracePage';
import { useSettings } from './store/settings';
import type { MeditationMinutes, ScriptureSection, Tab } from './types';

const PureDayPage = lazy(() => import('./pages/PureDayPage'));

function readTab(): Tab {
  const hash = location.hash.slice(1);
  return Object.hasOwn(tabs, hash) ? hash as Tab : 'now';
}

export function App() {
  const [tab, setTab] = useState(readTab);
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [meditation, setMeditation] = useState<{ minutes: MeditationMinutes; awake: boolean; practice?: ScriptureSection['microPractice'] }>();
  const [reader, setReader] = useState<string>();
  const [eveningReflection, setEveningReflection] = useState(false);
  const [restoreFocus, setRestoreFocus] = useState(false);
  const settings = useSettings();
  const { soundMode, theme } = settings;
  const day = getDayInfo(currentDate, settings.purePresets, settings.pureDates);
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
  useEffect(() => { setAudioVolume(settings.volume); }, [settings.volume]);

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

  const reflectionOpened = useCallback(() => setEveningReflection(false), []);

  async function resumeFromPureDay() {
    try {
      const [books, progress] = await Promise.all([loadCatalog(), db.scriptureProgress.toArray()]);
      if (readTab() !== 'pureday') return;
      const book = nextActiveBook(books, progress);
      if (book) { setReader(book.id); return; }
    } catch {
      if (readTab() !== 'pureday') return;
    }
    location.hash = 'scripture';
  }

  return (
    <>
      <AppLayout tab={tab} immersive={Boolean(meditation || reader)}>
        {meditation && (
          <MeditationModal minutes={meditation.minutes} method={meditation.practice?.recommendedMethod ?? settings.method}
            openingPrompt={meditation.practice?.prompt} soundMode={settings.soundMode}
            speed={settings.debugFast ? 5 : 1} returnLabel={reader ? '回到阅读' : tab === 'scripture' ? '回到经卷' : tab === 'pureday' ? '回到清净' : '回到当下'}
            onAwaken={awakenMeditation} onClose={closeMeditation} />
        )}
        {reader && (
          <div hidden={Boolean(meditation)}>
            <ReaderErrorBoundary key={reader} onClose={() => setReader(undefined)}>
              <ReaderPage bookId={reader} settings={settings} backLabel={tab === 'pureday' ? '返回清净' : '返回经卷'}
                onClose={() => setReader(undefined)} onStop={() => { setReader(undefined); location.hash = 'now'; }}
                onMeditate={(practice) => { unlockAudio(); setMeditation({ minutes: settings.minutes, awake: false, practice }); window.scrollTo(0, 0); }} />
            </ReaderErrorBoundary>
          </div>
        )}
        {!meditation && !reader && (
          <>
            {tab === 'now' && <NowPage day={day} settings={settings} onStart={startMeditation} restoreFocus={restoreFocus} />}
            {tab === 'scripture' && <ScripturePage settings={settings} onRead={setReader} onEveningPractice={startEveningPractice}
              eveningReflection={eveningReflection} onReflectionOpened={reflectionOpened} />}
            {tab === 'pureday' && <Suspense fallback={<p role="status">正在打开清净日…</p>}>
              <PureDayPage date={currentDate} settings={settings} onRead={() => void resumeFromPureDay()} onMeditate={startMeditation} />
            </Suspense>}
            {tab === 'trace' && <TracePage settings={settings} today={day.dateKey} />}
          </>
        )}
      </AppLayout>
      <AmbientGlow />
    </>
  );
}
