import { useState } from 'react';
import { dateFromKey, getDayInfo, getMonthRange, type PurePreset } from '../core/lunar';
import { Icon } from './Icon';

const weekdays = ['一', '二', '三', '四', '五', '六', '日'];

export function DualCalendar({ initialDate, today, selected, recorded, presets, personalDates, onSelect }: {
  initialDate: string;
  today: string;
  selected: (key: string) => boolean;
  recorded?: ReadonlySet<string>;
  presets: readonly PurePreset[];
  personalDates: readonly string[];
  onSelect: (day: string) => void;
}) {
  const [display, setDisplay] = useState(() => dateFromKey(initialDate));
  const year = display.getFullYear();
  const month = display.getMonth();
  const range = getMonthRange(year, month);
  const days = Array.from({ length: range.days }, (_, index) => new Date(year, month, index + 1, 12));

  return (
    <section className="calendar-picker" aria-label="公历农历月历">
      <div className="phase-row calendar-nav">
        <button type="button" className="icon-button" onClick={() => setDisplay(new Date(year, month - 1, 1, 12))} aria-label="上一月"><Icon name="back" /></button>
        <div className="month-label" aria-live="polite"><strong>{range.title}</strong><small>{range.lunarRange}</small></div>
        <button type="button" className="icon-button" onClick={() => setDisplay(new Date(year, month + 1, 1, 12))} aria-label="下一月"><Icon name="forward" /></button>
      </div>
      <div className="dual-calendar week-labels" aria-hidden="true">{weekdays.map(label => <span key={label}>{label}</span>)}</div>
      <div className="dual-calendar">
        {Array.from({ length: range.leading }, (_, index) => <span key={index} aria-hidden="true" />)}
        {days.map(date => {
          const info = getDayInfo(date, presets, personalDates);
          const hasRecord = recorded?.has(info.dateKey) ?? false;
          return <button type="button" key={info.dateKey} data-date={info.dateKey} data-pure={info.isPureDay}
            data-recorded={hasRecord} aria-current={info.dateKey === today ? 'date' : undefined} aria-pressed={selected(info.dateKey)}
            aria-label={[info.solarLabel, info.lunarLabel, ...info.pureLabels, ...(hasRecord ? ['有修习记录'] : [])].join(' · ')}
            onClick={() => onSelect(info.dateKey)}>
            <strong>{date.getDate()}</strong><span>{info.lunarDay}</span>{recorded && <i aria-hidden="true" />}
          </button>;
        })}
      </div>
      {recorded && <small><span className="calendar-pure">清净日</span> · <span className="calendar-recorded">有修习记录</span></small>}
    </section>
  );
}
