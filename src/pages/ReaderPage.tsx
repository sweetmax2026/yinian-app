import { Component, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import '@fontsource/noto-serif-sc/400.css';
import { playStrike, unlockAudio } from '../core/audioEngine';
import { completeSection, db, updateReadingNote } from '../core/db';
import { loadScripture, type ScriptureBook } from '../core/scriptures';
import { useLiveData } from '../core/useLiveData';
import { readerSizes, type Settings } from '../store/settings';
import type { ScriptureSection } from '../types';
import { Icon } from '../components/Icon';
import { BottomSheet } from '../components/BottomSheet';

function ReaderFailure({ onRetry, onClose }: { onRetry: () => void; onClose: () => void }) {
  return <div className="page-card glass reader-failure">
    <p role="alert">暂时无法打开经文。可以重试，或返回上一页。</p>
    <div className="reader-actions">
      <button className="quiet-button" type="button" onClick={onRetry}>重试</button>
      <button className="quiet-button" type="button" onClick={onClose}>返回上一页</button>
    </div>
  </div>;
}

export class ReaderErrorBoundary extends Component<{ children: ReactNode; onClose: () => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <section className="secondary-page reader-page">
      <h1>经文</h1>
      <ReaderFailure onRetry={() => this.setState({ failed: false })} onClose={this.props.onClose} />
    </section>;
  }
}

export function ReaderPage({ bookId, settings, backLabel, onClose, onStop, onMeditate }: {
  bookId: string;
  settings: Settings;
  backLabel: string;
  onClose: () => void;
  onStop: () => void;
  onMeditate: (practice: NonNullable<ScriptureSection['microPractice']>) => void;
}) {
  const [book, setBook] = useState<ScriptureBook>();
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState('');
  const [directory, setDirectory] = useState(false);
  const [panel, setPanel] = useState<{ paragraph: number; word?: string }>();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saved, setSaved] = useState<string[]>([]);
  const [visited, setVisited] = useState<string[]>([]);
  const locked = useRef(false);
  const section = book?.sections[index];
  const notesQuery = useCallback(async () => db.readingNotes.where('scriptureId').equals(bookId).toArray(), [bookId]);
  const { data: notes } = useLiveData(notesQuery);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12_000);
    let active = true;
    window.scrollTo(0, 0);
    // Give saved progress time to load without making text depend on the local database.
    let progressTimeout: number;
    const progress: Promise<string[]> = db.scriptureProgress.get(bookId)
      .then((saved): string[] => Array.isArray(saved?.completed) ? saved.completed : [])
      .catch((): string[] => []);
    const initialProgress: Promise<string[]> = Promise.race([progress, new Promise<string[]>(resolve => {
      progressTimeout = window.setTimeout(() => resolve([]), 400);
    })]);
    void progress.then(completed => {
      window.clearTimeout(progressTimeout);
      if (active) setSaved(completed);
    });
    void Promise.all([loadScripture(bookId, controller.signal), initialProgress]).then(([source, completed]) => {
      if (!active) return;
      const next = source.sections.findIndex(part => !completed.includes(part.id));
      setIndex(next < 0 ? 0 : next);
      setBook(source);
    }).catch(() => { if (active) setFailed(true); })
      .finally(() => window.clearTimeout(timeout));
    return () => {
      active = false;
      window.clearTimeout(timeout);
      window.clearTimeout(progressTimeout);
      controller.abort();
    };
  }, [bookId, attempt]);

  function retry() {
    setFailed(false);
    setAttempt(current => current + 1);
  }

  function openSection(next: number) {
    setIndex(next);
    setPanel(undefined);
    setEditing(false);
    setStatus('');
    setDirectory(false);
    window.scrollTo(0, 0);
  }

  async function finish() {
    if (!section || !book || locked.current) return;
    locked.current = true;
    unlockAudio();
    try {
      const added = await completeSection(book.id, section.id, book.title, section.title);
      if (added) {
        setSaved((current) => [...current, section.id]);
        void playStrike();
      }
      setVisited((current) => [...current, section.id]);
    } catch {
      setStatus('暂时未能保存读经记录。');
    } finally { locked.current = false; }
  }

  async function updateNote(paragraphIndex: number, change: { toggleHighlight: true } | { note: string }) {
    if (!section) return;
    try {
      await updateReadingNote({ scriptureId: bookId, sectionId: section.id, paragraphIndex, quote: section.paragraphs[paragraphIndex] }, change);
      setEditing(false);
      setStatus('');
    } catch { setStatus('这段批注暂未存入心迹。'); }
  }

  const glossary = section?.glossary ?? {};
  const words = Object.keys(glossary).sort((a, b) => b.length - a.length)
    .map((value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const matcher = words.length > 0 ? new RegExp(`(${words.join('|')})`, 'g') : undefined;
  const next = book?.sections.findIndex((part, i) => i > index && !saved.includes(part.id)) ?? -1;
  const finished = section && (visited.includes(section.id) || saved.includes(section.id));

  return (
    <section className="secondary-page reader-page" style={{ '--reader-font': `${settings.readerSize}px` } as CSSProperties}
      onKeyDown={(event) => { if (event.key === 'Escape' && !directory) onClose(); }}>
      {book && <progress className="reader-progress" max={book.sections.length} value={saved.length} aria-label="经卷阅读进度" />}
      <header className="page-header heading-with-back reader-header">
        <button className="icon-button glass" type="button" aria-label={backLabel} onClick={onClose}><Icon name="back" /></button>
        <h1>{book?.title ?? '经文'}</h1>
        <div className="reader-tools">
          <button className="quiet-button" type="button" aria-label={`Aa 字号 ${settings.readerSize}`}
            onClick={() => settings.setReaderSize(readerSizes[(readerSizes.indexOf(settings.readerSize) + 1) % readerSizes.length])}>Aa</button>
          {book && <button className="quiet-button" type="button" onClick={() => setDirectory(true)}>目录</button>}
        </div>
      </header>
      {failed && <ReaderFailure onRetry={retry} onClose={onClose} />}
      {!book && !failed && <p role="status">正在打开经卷…</p>}
      {section && (
        <>
          <div className="reader-chapter"><small>{section.chapterTitle} · 第 {section.sectionIndex} 节</small><h2>{section.title}</h2></div>
          <article className="scripture-text">
            {section.paragraphs.map((paragraph, i) => {
              const note = notes?.find((item) => item.sectionId === section.id && item.paragraphIndex === i);
              const highlighted = note?.highlighted ?? Boolean(note && !note.note);
              return (
                <div className="reading-paragraph" key={`${section.id}-${i}`}>
                  <p data-highlighted={highlighted} onClick={() => { setPanel({ paragraph: i }); setEditing(false); }}>
                    {(matcher ? paragraph.split(matcher) : [paragraph]).map((part, j) => Object.hasOwn(glossary, part)
                      ? <button key={j} className="gloss-term" type="button" onClick={(event) => {
                        event.stopPropagation();
                        setPanel(panel?.paragraph === i && panel.word === part ? undefined : { paragraph: i, word: part });
                        setEditing(false);
                      }}>{part}</button> : part)}
                  </p>
                  {note?.note && <p className="reading-note">{note.note}</p>}
                  <button className="sr-only focus:not-sr-only" type="button" onClick={() => { setPanel({ paragraph: i }); setEditing(false); }}>第 {i + 1} 段批注</button>
                  {panel?.paragraph === i && (panel.word
                    ? <div className="page-card glass reading-gloss" role="status"><strong>{panel.word} · {glossary[panel.word].pinyin}</strong><p>{glossary[panel.word].meaning}</p></div>
                    : <div className="reader-actions">
                      <button type="button" className="quiet-button" onClick={() => void updateNote(i, { toggleHighlight: true })}>{highlighted ? '取消高亮' : '暖赭高亮'}</button>
                      <button type="button" className="quiet-button" onClick={() => { setDraft(note?.note ?? ''); setEditing(true); }}>写一句心笔记</button>
                      {editing && <form onSubmit={(event) => { event.preventDefault(); void updateNote(i, { note: draft }); }}>
                        <textarea className="crack-note" aria-label="心笔记" value={draft} onChange={(event) => setDraft(event.target.value)} />
                        <button className="quiet-button" type="submit">存入心迹</button>
                      </form>}
                    </div>)}
                </div>
              );
            })}
          </article>
          <details className="page-card glass reader-translation" key={section.id}>
            <summary>白话译注与关联实操 <Icon name="chevron" /></summary>
            <p>{section.translation}</p>
            <ul>{section.keyTakeaways.map((item) => <li key={item}>{item}</li>)}</ul>
            {section.microPractice && <div className="reader-micro"><p>{section.microPractice.prompt}</p>
              <button type="button" className="quiet-button" onClick={() => onMeditate(section.microPractice!)}>带入止观</button></div>}
          </details>
          {status && <p role="status">{status}</p>}
          <div className="reader-footer">
            {finished ? <>
              <button type="button" className="quiet-button" onClick={onStop}>今日止步</button>
              {next >= 0 && <button type="button" className="quiet-button prayer-primary" onClick={() => openSection(next)}>心很静，再读一节 →</button>}
            </> : <button type="button" className="quiet-button prayer-primary" onClick={() => void finish()}>本节已读 · 轻敲木鱼</button>}
          </div>
          <small>{book?.source}</small>
        </>
      )}
      {directory && book && (
        <BottomSheet titleId="reader-directory" onDismiss={() => setDirectory(false)}>
          <div className="sheet-content">
            <header className="sheet-heading"><h2 id="reader-directory" data-sheet-focus tabIndex={-1}>目录</h2>
              <button className="icon-button" type="button" aria-label="关闭目录" onClick={() => setDirectory(false)}><Icon name="close" /></button></header>
            {book.sections.map((part, i) => <button key={part.id} className="quiet-button" type="button" onClick={() => openSection(i)}>
              第 {part.sectionIndex} 节 · {part.title}{saved.includes(part.id) ? ' · 已读' : ''}
            </button>)}
          </div>
        </BottomSheet>
      )}
    </section>
  );
}
