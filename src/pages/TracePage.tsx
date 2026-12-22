import { useEffect, useState } from 'react';
import { BackupSettings } from '../components/BackupSettings';
import { TraceTimePicker, type TimeScope } from '../components/TraceTimePicker';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { db } from '../core/db';
import { getDayInfo } from '../core/lunar';
import { confessionText, prayerLabels } from '../core/prayers';
import { loadCatalog } from '../core/scriptures';
import { useLiveData } from '../core/useLiveData';
import { methods, type Settings } from '../store/settings';
import type { MeditationMethod, PracticeLog, ReadingNote } from '../types';

const timestampFormat = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' });
const readTrace = () => db.transaction('r', [db.practiceLogs, db.readingNotes], async () => ({
  logs: await db.practiceLogs.toArray(), notes: await db.readingNotes.toArray(),
}));
const filters = [['all', '全部'], ['prayer', '祈祷忏悔'], ['reading', '读经笔记'], ['meditation', '止观'], ['pure', '清净']] as const;
type Kind = Exclude<typeof filters[number][0], 'all'>;

interface StreamItem {
  id: string;
  kind: Kind;
  timestamp: number;
  dateKey: string;
  title: string;
  body?: string;
  quote?: string;
  tag?: string;
  privateText?: string;
}

function text(value: unknown) { return typeof value === 'string' ? value : ''; }

function logItem(log: PracticeLog, titles: Record<string, string>): StreamItem {
  const base = { id: `log-${log.id}`, timestamp: log.timestamp, dateKey: log.dateKey };
  const p = log.payload;
  switch (log.type) {
    case 'reading':
      return { ...base, kind: 'reading', title: `《${text(p.title) || titles[text(p.scriptureId)] || '经卷'}》 · 本节已读`, body: text(p.sectionTitle) || text(p.chapter) };
    case 'meditation':
      return { ...base, kind: 'meditation', title: '小止观', body: `${methods[text(p.method) as MeditationMethod] ?? '静坐'} · ${Math.floor(Number(p.seconds ?? 0) / 60)} 分钟` };
    case 'pureday_vow':
      return { ...base, kind: 'pure', title: '八关斋戒 · 已受持', body: text(p.dharmaName) };
    case 'boredom_observe':
      return { ...base, kind: 'pure', title: '停下来观察 1 分钟', body: text(p.sensation) };
    case 'pureday_close':
      return { ...base, kind: 'pure', title: '今日清净收官', body: text(p.note) };
    default: {
      const label = text(p.prayer);
      const actual = typeof p.confession === 'object' && p.confession ? p.confession as Record<string, unknown> : undefined;
      const acts = text(actual?.act);
      const target = text(actual?.target);
      const note = text(p.note);
      return { ...base, kind: 'prayer', title: Object.hasOwn(prayerLabels, label) ? prayerLabels[label as keyof typeof prayerLabels] : '静观随记',
        tag: text(p.mood) || text(p.trigger),
        body: label === 'confession' ? (typeof actual?.chantCount === 'number' ? `念诵佛号 ${actual.chantCount} 遍` : '') : note,
        privateText: label === 'confession' ? [acts || target ? confessionText(text(p.dharmaName) || '法田', acts, target) : '', note].filter(Boolean).join('\n') : undefined };
    }
  }
}

function noteItem(note: ReadingNote, titles: Record<string, string>): StreamItem {
  const title = titles[note.scriptureId] || '经卷';
  return { id: `note-${note.id}`, kind: 'reading', timestamp: note.createdAt,
    dateKey: getDayInfo(new Date(note.createdAt)).dateKey, title: `《${title}》· ${note.note ? '心笔记' : '高亮'}`,
    body: note.note, quote: note.quote };
}

export function TracePage({ settings, today }: { settings: Settings; today: string }) {
  const [scope, setScope] = useState<TimeScope>('day');
  const [selection, setSelection] = useState(today);
  const [filter, setFilter] = useState<typeof filters[number][0]>('all');
  const [titles, setTitles] = useState<Record<string, string>>({});
  const { data, failed } = useLiveData(readTrace);

  useEffect(() => {
    let alive = true;
    void loadCatalog().then((catalog) => { if (alive) setTitles(Object.fromEntries(catalog.map((book) => [book.id, book.title]))); })
      .catch(() => undefined);
    return () => { alive = false; };
  }, []);

  const withinScope = (key: string) => scope === 'all' ? key <= today : scope === 'month' ? key.slice(0, 7) === selection.slice(0, 7) : key === selection;
  const all = [...(data?.logs.map((log) => logItem(log, titles)) ?? []), ...(data?.notes.map((note) => noteItem(note, titles)) ?? [])];
  const recorded = new Set(all.map((entry) => entry.dateKey));
  const stream = all.filter((entry) => withinScope(entry.dateKey) && (filter === 'all' || filter === entry.kind))
    .sort((a, b) => b.timestamp - a.timestamp);
  const logs = data?.logs.filter((log) => withinScope(log.dateKey)) ?? [];
  const stats = [
    ['读经节', logs.filter((log) => log.type === 'reading').length],
    ['止观分', Math.floor(logs.reduce((sum, log) => sum + (log.type === 'meditation' ? Number(log.payload.seconds ?? 0) : 0), 0) / 60)],
    ['祈祷记', logs.filter((log) => log.type === 'crack' && ['joy', 'refuge', 'confession'].includes(text(log.payload.prayer))).length],
    ['清净日', new Set(logs.filter((log) => log.type === 'pureday_vow' || log.type === 'pureday_close').map((log) => log.dateKey)).size],
  ] as const;

  return (
    <section className="secondary-page phase-page trace-page">
      <PageHeader title="心迹" settings={settings} />
      <TraceTimePicker selection={selection} today={today} scope={scope} recorded={recorded} settings={settings} onSelect={setSelection} onScope={setScope} />
      <dl className="trace-grid trace-totals">
        {stats.map(([label, value]) => <div className="page-card glass" key={label}><dt>{label}</dt><dd>{data ? value : '—'}</dd></div>)}
      </dl>
      <section className="trace-section" aria-labelledby="trace-timeline-title">
        <h2 id="trace-timeline-title">修习时间流</h2>
        <div className="mood-chips" role="group" aria-label="记录类型">
          {filters.map(([key, label]) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>)}
        </div>
        {failed && <p role="status">暂时读不到本机心迹。</p>}
        {data && stream.length === 0 && <p>这段时间静静留白。</p>}
        <ol className="trace-timeline">{stream.map((entry) => (
          <li className="page-card glass trace-entry" key={entry.id}>
            <div className="trace-entry-meta"><h3>{entry.title}</h3><time dateTime={new Date(entry.timestamp).toISOString()}>{timestampFormat.format(entry.timestamp)}</time></div>
            {entry.tag && <span className="trace-tag">{entry.tag}</span>}
            {entry.quote && <blockquote className="trace-note reading-note">{entry.quote}</blockquote>}
            {entry.body && <p className="trace-note">{entry.body}</p>}
            {entry.privateText && <details className="private-disclosure"><summary>私密发露内容 <Icon name="chevron" /></summary><p className="trace-note">{entry.privateText}</p></details>}
          </li>
        ))}</ol>
      </section>
      <BackupSettings settings={settings} />
    </section>
  );
}
