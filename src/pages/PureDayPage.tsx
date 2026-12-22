import { Icon } from '../components/Icon';
import type { getDayInfo } from '../core/lunar';

export function PureDayPage({ day }: { day: ReturnType<typeof getDayInfo> }) {
  return (
    <section className="secondary-page">
      <h1>清净</h1>
      <div className="pure-grid">
        <section className="page-card">
          <Icon name="pureday" />
          <h2>{day.lunarLabel}</h2>
          {day.isPureDay && <span className="pure-pill">今日清净日</span>}
        </section>
        <section className="page-card">
          <h2>留一点清净</h2>
          <p>按七分过今天，也已圆满。</p>
        </section>
      </div>
    </section>
  );
}
