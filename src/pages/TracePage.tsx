import { useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import { db } from '../core/db';

export function TracePage() {
  const [stats, setStats] = useState<{ cracks: number; minutes: number }>();
  useEffect(() => {
    const subscription = liveQuery(async () => {
      const [cracks, meditations] = await Promise.all([
        db.practiceLogs.where('type').equals('crack').count(),
        db.practiceLogs.where('type').equals('meditation').toArray(),
      ]);
      const seconds = meditations.reduce((total, log) => total + Number(log.payload.seconds ?? 0), 0);
      return { cracks, minutes: Math.floor(seconds / 60) };
    }).subscribe({ next: setStats, error: () => setStats(undefined) });
    return () => subscription.unsubscribe();
  }, []);

  return (
    <section className="secondary-page">
      <h1>心迹</h1>
      <dl className="trace-grid">
        <div className="page-card"><dt>静坐分钟</dt><dd>{stats?.minutes ?? '—'}</dd></div>
        <div className="page-card"><dt>清醒裂缝</dt><dd>{stats?.cracks ?? '—'}</dd></div>
      </dl>
    </section>
  );
}
