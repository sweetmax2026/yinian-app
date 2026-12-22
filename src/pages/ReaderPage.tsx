import { useEffect, useRef, useState } from 'react';
import '@fontsource/noto-serif-sc/400.css';
import { playStrike, unlockAudio } from '../core/audioEngine';
import { recordPractice } from '../core/db';
import { Icon } from '../components/Icon';

interface Reading {
  id: string;
  title: string;
  chapter: string;
  paragraphs: string[];
}

export default function ReaderPage({ bookId, onClose }: { bookId: string; onClose: () => void }) {
  const [reading, setReading] = useState<Reading>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const recording = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${import.meta.env.BASE_URL}data/scriptures/${encodeURIComponent(bookId)}.json`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Reading unavailable');
        return response.json() as Promise<Reading>;
      })
      .then(setReading)
      .catch(() => { if (!controller.signal.aborted) setLoadFailed(true); });
    return () => controller.abort();
  }, [bookId]);

  async function finish() {
    if (!reading || recording.current) return;
    recording.current = true;
    unlockAudio();
    try {
      await recordPractice('reading', { scriptureId: reading.id, chapter: reading.chapter });
      setSaved(true);
      void playStrike();
    } catch {
      setSaveFailed(true);
      recording.current = false;
    }
  }

  return (
    <section className="secondary-page reader-page" onKeyDown={(event) => { if (event.key === 'Escape') onClose(); }}>
      <header className="page-header">
        <h1>{reading?.title ?? '经文'}</h1>
        <button className="glass-button glass" type="button" aria-label="返回经卷" onClick={onClose}><Icon name="close" /></button>
      </header>
      {loadFailed && <p role="status">这段经文暂不可用。</p>}
      {reading && (
        <>
          <article className="scripture-text">
            <h2>{reading.chapter} · 选段</h2>
            {reading.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </article>
          {saveFailed && <p role="status">这次阅读未能写入本机记录。</p>}
          <button className="quiet-button" type="button" onClick={saved ? onClose : () => void finish()}>{saved ? '回到经卷' : '本段已读'}</button>
        </>
      )}
    </section>
  );
}
