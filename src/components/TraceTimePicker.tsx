import { useId, useState } from 'react';
import { dateFromKey, dottedDate, getDayInfo, getMonthRange } from '../core/lunar';
import type { Settings } from '../store/settings';
import { BottomSheet, SheetHeading } from './BottomSheet';
import { DualCalendar } from './DualCalendar';
import { Icon } from './Icon';

export type TimeScope = 'day' | 'month' | 'all';
const scopeLabels: Record<TimeScope, string> = { day: '按日', month: '按月', all: '全部' };
const scopes: TimeScope[] = ['day', 'month', 'all'];

function describeRecords(recorded: ReadonlySet<string>, today: string) {
  const first = [...recorded].filter(key => key <= today).sort()[0];
  if (!first) return '尚无记录 · 从今日开始';
  const days = (Date.parse(today) - Date.parse(first)) / 86_400_000 + 1;
  return `${dottedDate(first)} – ${dottedDate(today)} · 跨 ${days} 天`;
}

export function TraceTimePicker({ scope, selection, today, recorded, settings, onScope, onSelect }: {
  scope: TimeScope;
  selection: string;
  today: string;
  recorded: ReadonlySet<string>;
  settings: Settings;
  onScope: (scope: TimeScope) => void;
  onSelect: (selection: string) => void;
}) {
  const [draftScope, setDraftScope] = useState<TimeScope>();
  const date = dateFromKey(selection);
  const year = date.getFullYear();
  const [browseYear, setBrowseYear] = useState(year);
  const id = useId();
  const day = getDayInfo(date, settings.purePresets, settings.pureDates);
  const month = getMonthRange(year, date.getMonth());
  const allRange = describeRecords(recorded, today);
  const recordedMonths = new Set([...recorded].map(key => key.slice(0, 7)));
  const details = {
    day: [`${day.solarDate} · ${day.lunarLabel}`, [day.weekdayLabel, ...day.pureLabels].join(' · ')],
    month: [month.title, `${month.solarRange} · ${month.lunarRange}`],
    all: ['全部正向累积', allRange],
  } satisfies Record<TimeScope, string[]>;
  const [title, subtitle] = details[scope];

  function dismiss() {
    setDraftScope(undefined);
  }

  function apply(nextScope: TimeScope, key = selection) {
    onScope(nextScope);
    onSelect(key);
    dismiss();
  }

  return (
    <section className="trace-time" aria-label="统计时间范围">
      <button type="button" className="glass time-trigger" aria-haspopup="dialog" aria-expanded={draftScope !== undefined}
        onClick={() => { setBrowseYear(year); setDraftScope(scope); }}>
        <span className="time-trigger-text"><strong>{title}</strong><small>{subtitle}</small></span>
        <span className="time-scope">{scopeLabels[scope]} <Icon name="chevron" /></span>
      </button>
      {draftScope && <BottomSheet className="trace-time-sheet" titleId={id} onDismiss={dismiss}>
        <div className="sheet-content">
          <SheetHeading id={id} closeLabel="关闭时间范围" onClose={dismiss}>选择时间范围</SheetHeading>
          <div className="routine-tabs" role="group" aria-label="统计粒度">
            {scopes.map(key => <button key={key} type="button" aria-pressed={draftScope === key} onClick={() => setDraftScope(key)}>{scopeLabels[key]}</button>)}
          </div>
          {draftScope === 'day' && <>
            <DualCalendar initialDate={selection} today={today} selected={key => key === selection}
              recorded={recorded} presets={settings.purePresets} personalDates={settings.pureDates} onSelect={key => apply('day', key)} />
            <button className="quiet-button" type="button" onClick={() => apply('day', today)}>回到今天</button>
          </>}
          {draftScope === 'month' && <>
            <div className="phase-row calendar-nav">
              <button type="button" className="icon-button" aria-label="上一年" onClick={() => setBrowseYear(browseYear - 1)}><Icon name="back" /></button>
              <strong aria-live="polite">{browseYear}年</strong>
              <button type="button" className="icon-button" aria-label="下一年" onClick={() => setBrowseYear(browseYear + 1)}><Icon name="forward" /></button>
            </div>
            <div className="month-grid">
              {Array.from({ length: 12 }, (_, index) => {
                const label = `${index + 1}月`;
                const hasRecord = recordedMonths.has(`${browseYear}-${String(index + 1).padStart(2, '0')}`);
                const isSelected = browseYear === year && index === date.getMonth();
                return <button type="button" key={index} className="soft-choice" aria-pressed={isSelected}
                  aria-label={hasRecord ? `${label} · 有修习记录` : label}
                  onClick={() => {
                    const last = new Date(browseYear, index + 1, 0, 12).getDate();
                    apply('month', getDayInfo(new Date(browseYear, index, Math.min(date.getDate(), last), 12), []).dateKey);
                  }}>
                  <span>{label}{hasRecord && <i className="month-record-dot" aria-hidden="true" />}</span>
                  {isSelected && <Icon name="circle-check" width={16} height={16} />}
                </button>;
              })}
            </div>
            <div className="trace-range-card">
              <strong>{month.title}</strong>
              <small>{month.solarRange} · {month.lunarRange}</small>
            </div>
          </>}
          {draftScope === 'all' && <>
            <div className="trace-range-card">
              <strong>全部正向累积</strong>
              <small>{allRange}</small>
            </div>
            <button className="quiet-button" type="button" onClick={() => apply('all')}>查看全部记录</button>
          </>}
        </div>
      </BottomSheet>}
    </section>
  );
}
