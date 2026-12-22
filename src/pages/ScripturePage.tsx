import { useEffect, useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { ScriptureCard } from '../components/ScriptureCard';
import { TimedPracticeSheet } from '../components/TimedPracticeSheet';
import { CrackDrawer } from '../components/CrackDrawer';
import { db, toggleScripture } from '../core/db';
import { loadCatalog, nextActiveBook, type ScriptureMeta } from '../core/scriptures';
import { useLiveData } from '../core/useLiveData';
import type { Settings } from '../store/settings';

const routines = {
  morning: { label: '早课', kicker: '早课 · 轻启一日', title: '吐浊气 3 次，再读一节', subtitle: '可随呼吸开始，也可直接读经', action: '开始' },
  noon: { label: '午间续读', kicker: '午间 · 随时续读', title: '从上次停下的经卷继续', subtitle: '慢慢读一小段也好', action: '续读' },
  evening: { label: '晚课', kicker: '晚课 · 温和收束', title: '3 分钟止观，再轻轻回顾', subtitle: '坐一会儿，给今天留一点空隙', action: '开始' },
} as const;

type Routine = keyof typeof routines;
const progressQuery = () => db.scriptureProgress.toArray();

export function ScripturePage({ settings, onRead, onEveningPractice, eveningReflection, onReflectionOpened }: {
  settings: Settings;
  onRead: (id: string) => void;
  onEveningPractice: () => void;
  eveningReflection: boolean;
  onReflectionOpened: () => void;
}) {
  const [books, setBooks] = useState<ScriptureMeta[]>([]);
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState<Routine>(eveningReflection ? 'evening' : 'morning');
  const [morning, setMorning] = useState(false);
  const [reflection, setReflection] = useState(eveningReflection);
  const { data: progress = [] } = useLiveData(progressQuery);

  useEffect(() => {
    let active = true;
    void loadCatalog().then((value) => { if (active) setBooks(value); })
      .catch(() => { if (active) setStatus('经卷目录暂不可用。'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (eveningReflection) onReflectionOpened();
  }, [eveningReflection, onReflectionOpened]);

  const current = routines[selected];
  const active = books.filter((book) => progress.some((item) => item.scriptureId === book.id && item.active));
  const resume = nextActiveBook(books, progress);

  function resumeReading() {
    setMorning(false);
    if (!resume) {
      setStatus('可以先在书架选一部经卷，或温习已有经文。');
      return;
    }
    onRead(resume.id);
  }

  function startCourse() {
    if (selected === 'noon') resumeReading();
    else if (selected === 'evening') onEveningPractice();
    else setMorning(true);
  }

  async function changeShelf(id: string) {
    try {
      const changed = await toggleScripture(id);
      setStatus(changed ? '' : '当前可同时在修两部经卷，移出一部后便可加入。');
    } catch { setStatus('暂时未能更新书架。'); }
  }

  return (
    <section className="secondary-page scripture-page">
      <PageHeader title="经卷" settings={settings} />
      <section className="scripture-group" aria-labelledby="routine-title">
        <h2 id="routine-title">每日定课</h2>
        <div className="routine-tabs" role="group" aria-label="每日定课时段">
          {(Object.keys(routines) as Routine[]).map((key) => (
            <button type="button" key={key} aria-pressed={selected === key} onClick={() => setSelected(key)}>{routines[key].label}</button>
          ))}
        </div>
        <ScriptureCard {...current} onAction={startCourse} />
        {selected === 'evening' && <button className="quiet-button" type="button" onClick={() => setReflection(true)}>晚课收尾 · 祈祷忏悔</button>}
      </section>
      <section className="scripture-group" aria-labelledby="active-books-title">
        <h2 id="active-books-title">当前在修 <small>{active.length} / 2</small></h2>
        {active.map((book) => {
          const count = progress.find((item) => item.scriptureId === book.id)?.completed.length ?? 0;
          return <ScriptureCard key={book.id} kicker="在修经卷" title={`《${book.title}》`}
            subtitle={`已读 ${count} / ${book.sectionCount} 节`} action={count >= book.sectionCount ? '温习' : '续读'} onAction={() => onRead(book.id)} />;
        })}
        {books.length > 0 && !active.length && <p>可从书架选一部经卷开始。</p>}
      </section>
      <section className="shelf" aria-labelledby="shelf-title">
        <h2 id="shelf-title">书架</h2>
        {status && <p role="status">{status}</p>}
        <ul>{books.map((book) => {
          const inPractice = active.some((item) => item.id === book.id);
          return <li className="glass shelf-book" key={book.id}><strong>{book.title}</strong>
            {book.sectionCount ? <div className="reader-actions">
              <button type="button" className="quiet-button" onClick={() => onRead(book.id)}>阅读</button>
              <button type="button" className="quiet-button" onClick={() => void changeShelf(book.id)}>{inPractice ? '移出在修' : '加入在修'}</button>
            </div> : <small>待导入全文</small>}
          </li>;
        })}</ul>
      </section>
      {morning && <TimedPracticeSheet morning onClose={() => setMorning(false)} onRead={resumeReading} />}
      {reflection && <CrackDrawer dharmaName={settings.dharmaName} source="evening" onClose={() => setReflection(false)} />}
    </section>
  );
}
