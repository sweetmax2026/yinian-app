import { useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import { PageHeader } from '../components/PageHeader';
import { db } from '../core/db';
import { prayerLabels } from '../core/prayers';
import type { Settings } from '../store/settings';
import type { PracticeLog } from '../types';

const timestampFormat = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' });

function TraceEntry({ entry }: { entry: PracticeLog }) {
  const { mood, trigger, note, prayer, confession } = entry.payload;
  const label = typeof prayer === 'string' && Object.hasOwn(prayerLabels, prayer) ? prayerLabels[prayer as keyof typeof prayerLabels] : prayerLabels.note;
  const tag = typeof mood === 'string' ? mood : typeof trigger === 'string' ? trigger : undefined;
  const details = confession && typeof confession === 'object' ? confession as Record<string, unknown> : undefined;
  const act = typeof details?.act === 'string' ? details.act : '';
  const target = typeof details?.target === 'string' ? details.target : '';
  const chantCount = typeof details?.chantCount === 'number' ? details.chantCount : undefined;

  return (
    <li className="page-card glass trace-entry">
      <div className="trace-entry-meta">
        <strong>{label}</strong><time dateTime={new Date(entry.timestamp).toISOString()}>{timestampFormat.format(entry.timestamp)}</time>
      </div>
      {tag && <span className="trace-tag">{tag}</span>}
      {typeof note === 'string' && note && <p className="trace-note">{note}</p>}
      {(act || target || chantCount !== undefined) && (
        <dl className="trace-confession">
          {act && <div><dt>犯了什么事</dt><dd>{act}</dd></div>}
          {target && <div><dt>伤害了谁</dt><dd>{target}</dd></div>}
          {chantCount !== undefined && <div><dt>念诵遍数</dt><dd>{chantCount}</dd></div>}
        </dl>
      )}
    </li>
  );
}

export function TracePage({ settings }: { settings: Settings }) {
  const [stats, setStats] = useState<{ cracks: PracticeLog[]; minutes: number }>();
  const [loadFailed, setLoadFailed] = useState(false);
  useEffect(() => {
    const subscription = liveQuery(async () => {
      const [cracks, meditations] = await Promise.all([
        db.practiceLogs.where('type').equals('crack').reverse().sortBy('timestamp'),
        db.practiceLogs.where('type').equals('meditation').toArray(),
      ]);
      const seconds = meditations.reduce((total, log) => total + Number(log.payload.seconds ?? 0), 0);
      return { cracks, minutes: Math.floor(seconds / 60) };
    }).subscribe({ next: setStats, error: () => setLoadFailed(true) });
    return () => subscription.unsubscribe();
  }, []);

  return (
    <section className="secondary-page trace-page">
      <PageHeader title="心迹" settings={settings} />
      <dl className="trace-grid">
        <div className="page-card glass"><dt>静坐分钟</dt><dd>{stats?.minutes ?? '—'}</dd></div>
        <div className="page-card glass"><dt>静观记录</dt><dd>{stats?.cracks.length ?? '—'}</dd></div>
      </dl>
      <section className="trace-section" aria-labelledby="trace-timeline-title">
        <h2 id="trace-timeline-title">静观时间流</h2>
        {loadFailed && <p role="status">暂时读不到本机心迹。</p>}
        {stats?.cracks.length === 0 && <p>还没有静观记录。</p>}
        {!!stats?.cracks.length && <ol className="trace-timeline">{stats.cracks.map((entry) => <TraceEntry key={entry.id} entry={entry} />)}</ol>}
      </section>
      <section className="trace-section" aria-labelledby="trace-settings-title">
        <h2 id="trace-settings-title">设置</h2>
        <div className="page-card glass trace-settings">
          <label className="prayer-field">法名设置
            <input type="text" maxLength={40} placeholder="法田" value={settings.dharmaNameInput}
              onChange={(event) => settings.changeDharmaName(event.target.value)} />
          </label>
          <label className="debug-setting">
            <span>止观 5x 调试加速</span>
            <input type="checkbox" role="switch" checked={settings.debugFast} onChange={(event) => settings.changeDebugFast(event.target.checked)} />
          </label>
        </div>
      </section>
    </section>
  );
}
