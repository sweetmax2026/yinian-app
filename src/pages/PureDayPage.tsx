import { useCallback, useRef, useState } from 'react';
import '@fontsource/noto-serif-sc/400.css';
import { BottomSheet, SheetHeading } from '../components/BottomSheet';
import { CrackDrawer } from '../components/CrackDrawer';
import { DualCalendar } from '../components/DualCalendar';
import { TimedPracticeSheet } from '../components/TimedPracticeSheet';
import { PageHeader } from '../components/PageHeader';
import { Icon } from '../components/Icon';
import { playStrike, unlockAudio } from '../core/audioEngine';
import { db, recordDaily } from '../core/db';
import { getDayInfo, purePresets } from '../core/lunar';
import { useLiveData } from '../core/useLiveData';
import type { Settings } from '../store/settings';

const precepts = ['不杀生', '不偷盗', '不淫欲 · 梵行', '不妄语', '不饮酒', '不著香花涂身', '离歌舞刷屏', '离高床 · 过午不食'];
const gentleTimes = [
  ['晨起定心', '06:00–09:00', '醒来先吐浊气三次，静静起念。'],
  ['上午正修', '09:00–12:00', '读一节经卷，或坐一会儿小止观。'],
  ['午间轻歇', '12:00–14:30', '清淡饮食，饭后缓行或休息。'],
  ['下午观照', '14:30–19:00', '觉察疲惫与手痒，给自己一分钟。'],
  ['晚间收官', '19:00–睡前', '留一句今日清净感悟。'],
];
const strictTimes = [
  ['明相受戒', '明相–09:00', '净身漱口，默念三皈依与受戒立愿文。'],
  ['午前正修与用斋', '09:00–12:00', '读经或止观，于 12:00 前完成午斋。'],
  ['午后持斋', '12:00–14:30', '过午不食，静息养神。'],
  ['下午观照', '14:30–18:30', '心念躁动时，停下来觉察体感。'],
  ['晚间忏悔回向', '18:30–睡前', '自省今日持戒，默念忏悔与回向。'],
];

export default function PureDayPage({ date, settings, onRead, onMeditate }: {
  date: Date;
  settings: Settings;
  onRead: () => void;
  onMeditate: () => void;
}) {
  const day = getDayInfo(date, settings.purePresets, settings.pureDates);
  const strict = settings.pureMode === 'strict';
  const personal = settings.pureDates.includes(day.dateKey);
  const [dialog, setDialog] = useState<'dates' | 'observe' | 'prayer'>();
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const busy = useRef(false);
  const previousVowDay = date.getHours() < 6
    ? getDayInfo(new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1, 12)).dateKey : day.dateKey;
  const todayQuery = useCallback(() => db.practiceLogs.where('dateKey').anyOf(day.dateKey, previousVowDay).toArray(), [day.dateKey, previousVowDay]);
  const { data: logs = [] } = useLiveData(todayQuery);
  const vow = logs.some((log) => log.type === 'pureday_vow');
  const close = logs.find((log) => log.type === 'pureday_close' && log.dateKey === day.dateKey);
  const nowMinutes = date.getHours() * 60 + date.getMinutes();
  const current = nowMinutes < 540 ? 0 : nowMinutes < 720 ? 1 : nowMinutes < 870 ? 2 : nowMinutes < (strict ? 1110 : 1140) ? 3 : 4;
  const times = strict ? strictTimes : gentleTimes;

  function toggleDate(key: string) {
    settings.setPureDates(settings.pureDates.includes(key)
      ? settings.pureDates.filter(value => value !== key)
      : [...settings.pureDates, key].sort());
  }

  async function save(type: 'pureday_vow' | 'pureday_close') {
    if (busy.current) return;
    busy.current = true;
    setError('');
    unlockAudio();
    try {
      const added = await recordDaily(type, { mode: settings.pureMode, ...(type === 'pureday_vow' ? { dharmaName: settings.dharmaName } : { note: note.trim() }) });
      if (added) void playStrike();
    } catch { setError('暂未存入心迹，可以稍后再试。'); }
    finally { busy.current = false; }
  }

  return (
    <section className="secondary-page phase-page pure-page">
      <PageHeader title="清净" settings={settings} />
      <div className="phase-row">
        <span className="lunar-line" data-pure={day.isPureDay}>{[day.lunarLabel, ...day.pureLabels].join(' · ')}</span>
        <button type="button" className="quiet-button" onClick={() => setDialog('dates')}>自定义排期</button>
      </div>
      <div className="routine-tabs phase-two" role="group" aria-label="清净日版本">
        <button type="button" aria-pressed={!strict} onClick={() => settings.setPureMode('gentle')}>轻修版 · 70 分</button>
        <button type="button" aria-pressed={strict} onClick={() => settings.setPureMode('strict')}>八关斋戒 · 严格版</button>
      </div>
      {strict ? <>
        <section className="page-card glass">
          <h2>明相受戒 · 一日一夜</h2><small>明相至次日明相</small>
          <p className="prayer-verse">弟子{settings.dharmaName}，尽此一日一夜，效法诸佛阿罗汉，如法受持八关斋戒：清净身口意，过午不食，远离声色散乱，以修出离善根。</p>
          <details><summary>受戒三皈依</summary><p className="prayer-verse">弟子{settings.dharmaName}，皈依佛，皈依法，皈依僧。</p></details>
          <button type="button" className="quiet-button prayer-primary" disabled={vow} onClick={() => void save('pureday_vow')}>
            {vow ? '今日受持中' : '今晨受持八关斋戒 · 轻敲木鱼'}
          </button>
        </section>
        <details className="page-card glass precepts">
          <summary>八支戒条自省 <Icon name="chevron" /></summary>
          <ol>{precepts.map((name, i) => <li key={name}><span>{String(i + 1).padStart(2, '0')}</span> {name}</li>)}</ol>
        </details>
      </> : <section className="page-card glass gentle-vow"><h2>{day.isPureDay ? '今日轻修清净日' : '轻修安排'}</h2><p>今天按 70 分执行即圆满，不与自己较劲。</p></section>}
      <section className="phase-stack">
        <h2>{strict ? '全天严持五时安排' : '全天五时温和节奏'}</h2>
        <ol className="pure-timeline">
          {times.map(([title, hours, description], i) => <li className="page-card glass" data-current={i === current} key={title}>
            <div className="phase-row"><h3>{'一二三四五'[i]} · {title}</h3><small>{hours}</small></div>
            <p>{description}</p>
            {i === 1 && <div className="reader-actions"><button type="button" className="quiet-button" onClick={onRead}>续读经卷</button>
              <button type="button" className="quiet-button" onClick={onMeditate}>小止观</button></div>}
            {i === 3 && <button type="button" className="quiet-button" onClick={() => setDialog('observe')}>1 分钟观察</button>}
            {i === 4 && strict && <button type="button" className="quiet-button" onClick={() => setDialog('prayer')}>祈祷忏悔</button>}
          </li>)}
        </ol>
      </section>
      <section className="page-card glass">
        <h2>停下来观察 1 分钟</h2><p>无聊或手痒时，先觉察体感 60 秒。</p>
        <button type="button" className="quiet-button" onClick={() => setDialog('observe')}>开始观察</button>
      </section>
      <section className="page-card glass"><h2>今日清净收官</h2>
        {close ? <p>{String(close.payload.note || '今日已收官。')}</p> : <>
          <textarea className="crack-note" value={note} onChange={(event) => setNote(event.target.value)} aria-label="收官感悟" placeholder="选填一句今日清净感悟…" />
          <button type="button" className="quiet-button prayer-primary" onClick={() => void save('pureday_close')}>封存今日 · 轻敲木鱼</button>
        </>}
      </section>
      {error && <p role="status">{error}</p>}
      {dialog === 'observe' && <TimedPracticeSheet onClose={() => setDialog(undefined)} />}
      {dialog === 'prayer' && <CrackDrawer dharmaName={settings.dharmaName} source="pureday" onClose={() => setDialog(undefined)} />}
      {dialog === 'dates' && <BottomSheet titleId="pure-dates-title" onDismiss={() => setDialog(undefined)}>
        <div className="sheet-content">
          <SheetHeading id="pure-dates-title" closeLabel="关闭排期" onClose={() => setDialog(undefined)}>清净日排期</SheetHeading>
          <fieldset className="schedule-presets">
            <legend>常见清净日预设</legend>
            {purePresets.map(([key, label]) => {
              const checked = settings.purePresets.includes(key);
              return <button key={key} type="button" className="soft-choice" role="switch" aria-checked={checked} onClick={() => {
                settings.setPurePresets(checked
                  ? settings.purePresets.filter(value => value !== key)
                  : [...settings.purePresets, key]);
              }}>
                <span>{label}</span>
                {checked && <Icon name="circle-check" width={16} height={16} />}
              </button>;
            })}
          </fieldset>
          <p className="schedule-hint">淡青标记为清净日，点选日期可加入或取消个人排期。</p>
          <DualCalendar initialDate={day.dateKey} today={day.dateKey} selected={key => settings.pureDates.includes(key)}
            presets={settings.purePresets} personalDates={settings.pureDates} onSelect={toggleDate} />
          <button type="button" className="quiet-button" onClick={() => toggleDate(day.dateKey)}>
            {personal ? '取消今天的个人清净日' : '将今天设为个人清净日'}
          </button>
          {settings.pureDates.length > 0 && <section className="schedule-personal" aria-label="已加入的个人排期">
            <h3>已加入的个人排期</h3>
            <div className="mood-chips">{[...settings.pureDates].sort().map(key => (
              <button key={key} type="button" aria-label={`移除 ${key}`} onClick={() => toggleDate(key)}>
                <time dateTime={key}>{key}</time> <span aria-hidden="true">×</span>
              </button>
            ))}</div>
          </section>}
        </div>
      </BottomSheet>}
    </section>
  );
}
