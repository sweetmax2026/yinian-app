import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import type { getDayInfo } from '../core/lunar';
import type { Settings } from '../store/settings';

export function PureDayPage({ day, settings }: { day: ReturnType<typeof getDayInfo>; settings: Settings }) {
  return (
    <section className="secondary-page">
      <PageHeader title="清净" settings={settings} />
      <div className="pure-grid">
        <section className="page-card glass">
          <Icon name="pureday" />
          <h2>{day.lunarLabel}</h2>
          {day.isPureDay && <span className="lunar-line" data-pure="true"><span className="pure-dot" aria-hidden="true" />今日清净日</span>}
        </section>
        <section className="page-card glass">
          <h2>留一点清净</h2>
          <p>按七分过今天，也已圆满。</p>
        </section>
      </div>
    </section>
  );
}
