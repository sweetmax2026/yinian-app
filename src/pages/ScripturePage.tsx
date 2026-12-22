import { useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import { PageHeader } from '../components/PageHeader';
import { ScriptureCard } from '../components/ScriptureCard';
import { db } from '../core/db';
import type { Settings } from '../store/settings';

interface Scripture {
  id: string;
  title: string;
}

const routines = {
  morning: { label: '早课', kicker: '早课 · 轻启一日', title: '吐浊气 3 次，再读一节', subtitle: '可随呼吸开始，也可直接读经', action: '开始' },
  noon: { label: '午间续读', kicker: '午间 · 随时续读', title: '从上次停下的经卷继续', subtitle: '慢慢读一小段也好', action: '续读' },
  evening: { label: '晚课', kicker: '晚课 · 温和收束', title: '3 分钟止观，再轻轻回顾', subtitle: '坐一会儿，给今天留一点空隙', action: '开始' },
} as const;

const activeBooks = [
  { id: 'weimojie', title: '维摩诘所说经', chapter: '佛国品第一' },
  { id: 'xiaozhiguan', title: '童蒙止观', chapter: '具缘第一' },
];
type Routine = keyof typeof routines;

export function ScripturePage({ settings, onRead, onEveningPractice, eveningReflection }: {
  settings: Settings;
  onRead: (id: string) => void;
  onEveningPractice: () => void;
  eveningReflection: boolean;
}) {
  const [books, setBooks] = useState<Scripture[]>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [selected, setSelected] = useState<Routine>(eveningReflection ? 'evening' : 'morning');
  const [course, setCourse] = useState<'morning' | 'evening' | undefined>(eveningReflection ? 'evening' : undefined);
  const [readBooks, setReadBooks] = useState<string[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${import.meta.env.BASE_URL}data/scriptures/catalog.json`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Catalog unavailable');
        return response.json() as Promise<Scripture[]>;
      })
      .then(setBooks)
      .catch(() => { if (!controller.signal.aborted) setLoadFailed(true); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const subscription = liveQuery(() => db.practiceLogs.where('type').equals('reading').sortBy('timestamp'))
      .subscribe({
        next: (logs) => setReadBooks(logs.reverse().flatMap(({ payload }) => typeof payload.scriptureId === 'string' ? [payload.scriptureId] : [])),
        error: () => setReadBooks([]),
      });
    return () => subscription.unsubscribe();
  }, []);

  const current = routines[selected];
  const resumeBook = readBooks.find((id) => activeBooks.some((book) => book.id === id)) ?? activeBooks[0].id;

  function startCourse() {
    if (selected === 'noon') onRead(resumeBook);
    else if (selected === 'evening') onEveningPractice();
    else setCourse(selected);
  }

  return (
    <section className="secondary-page scripture-page">
      <PageHeader title="经卷" settings={settings} />
      <section className="scripture-group" aria-labelledby="routine-title">
        <h2 id="routine-title">每日定课</h2>
        <div className="routine-tabs" role="group" aria-label="每日定课时段">
          {(Object.keys(routines) as Routine[]).map((key) => (
            <button type="button" key={key} aria-pressed={selected === key} onClick={() => { setSelected(key); setCourse(undefined); }}>{routines[key].label}</button>
          ))}
        </div>
        <ScriptureCard {...current} onAction={startCourse} />
        {course === 'morning' && (
          <div className="page-card glass course-detail">
            <h3>随三次呼吸安顿下来</h3>
            <p>鼻子缓缓吸气，再轻轻从口呼出。照自己的节奏重复三次。</p>
            <button className="quiet-button" type="button" onClick={() => onRead(resumeBook)}>进入经文</button>
          </div>
        )}
        {course === 'evening' && (
          <div className="page-card glass course-detail">
            <h3>轻轻回顾今天</h3>
            <p>想起一个清醒的瞬间，停留片刻。</p>
            <button className="quiet-button" type="button" onClick={() => onRead(resumeBook)}>读一段经文</button>
          </div>
        )}
      </section>
      <section className="scripture-group" aria-labelledby="active-books-title">
        <h2 id="active-books-title">当前在修</h2>
        {activeBooks.map(({ id, chapter, title }) => (
          <ScriptureCard key={id} kicker={`在修 · ${chapter}`} title={`《${title}》`}
            subtitle={readBooks.includes(id) ? '已读 · 可温习选段' : '经文选段'}
            action={readBooks.includes(id) ? '温习' : '续读'} onAction={() => onRead(id)} />
        ))}
      </section>
      <section className="shelf" aria-labelledby="shelf-title">
        <h2 id="shelf-title">书架</h2>
        {books && <ul>{books.map((book) => <li key={book.id} className="glass">{book.title}</li>)}</ul>}
        {loadFailed && <p role="status">经卷目录暂不可用。</p>}
      </section>
    </section>
  );
}
