import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { playStrike, unlockAudio } from '../core/audioEngine';
import { recordCrack } from '../core/db';
import { moods, prayerDescriptions, prayerLabels, prayers, type ConfessionDetails, type Mood, type Prayer } from '../core/prayers';
import { BottomSheet } from './BottomSheet';
import { Icon } from './Icon';

const PrayerPanel = lazy(() => import('./PrayerPanel'));
const countdown = 30;

export function CrackDrawer({ dharmaName, onClose, source }: { dharmaName: string; onClose: () => void; source?: 'evening' | 'pureday' }) {
  const [remaining, setRemaining] = useState(countdown);
  const [mood, setMood] = useState<Mood>();
  const [note, setNote] = useState('');
  const [prayer, setPrayer] = useState<Prayer | undefined>(source ? 'confession' : undefined);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const busy = useRef(false);
  const title = useRef<HTMLHeadingElement>(null);
  const deadline = useRef(Date.now() + countdown * 1000);
  const inPrayer = prayer !== undefined && !saved;

  useEffect(() => {
    if (inPrayer || saved) return;
    function tick() {
      const left = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setRemaining(left);
      if (!left) clearInterval(timer);
    }
    const timer = window.setInterval(tick, 150);
    tick();
    return () => clearInterval(timer);
  }, [inPrayer, saved]);

  useLayoutEffect(() => { title.current?.focus({ preventScroll: true }); }, [inPrayer, saved]);

  function dismiss() {
    if (busy.current) return;
    if (inPrayer && !source) setPrayer(undefined);
    else onClose();
  }

  async function save(selected: Prayer | 'note', details?: ConfessionDetails) {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setSaveFailed(false);
    if (selected !== 'note') unlockAudio();

    try {
      await recordCrack({
        mood: mood ?? null,
        note: note.trim(),
        prayer: selected,
        ...(source && { source }),
        ...(selected !== 'note' && { dharmaName }),
        ...(details && { confession: details }),
      });
      if (selected !== 'note') void playStrike();
      setSaved(true);
    } catch {
      setSaveFailed(true);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  const suggested = moods.find((item) => item.label === mood)?.prayer;

  return (
    <BottomSheet className={inPrayer ? 'crack-drawer prayer-dialog' : 'crack-drawer'} titleId="crack-title" onDismiss={dismiss}>
      <div className="sheet-content crack-flow">
        {!inPrayer && <div className="sheet-handle" aria-hidden="true" />}
        <header className={inPrayer ? 'sheet-heading heading-with-back' : 'sheet-heading'}>
          {inPrayer && (
            <button type="button" className="icon-button" onClick={dismiss} disabled={saving} aria-label={source ? '返回修习' : '返回静观记录'}>
              <Icon name="back" />
            </button>
          )}
          <h2 id="crack-title" ref={title} data-sheet-focus tabIndex={-1}>{saved ? '已存入心迹' : inPrayer ? '静心默念' : '30 秒静观裂缝'}</h2>
          {!inPrayer && (
            <button type="button" className="icon-button" onClick={dismiss} disabled={saving} aria-label="关闭静观裂缝">
              <Icon name="close" />
            </button>
          )}
        </header>
        {saved ? (
          <div className="crack-feedback">
            <p>这一念，已为自己留存。</p>
            <a href="#trace" className="quiet-button" onClick={onClose}>查看心迹</a>
          </div>
        ) : inPrayer ? (
          <Suspense fallback={<p role="status">正在打开祈祷词…</p>}>
            <PrayerPanel initialPrayer={prayer} dharmaName={dharmaName} saving={saving} onSave={(selected, details) => void save(selected, details)} />
          </Suspense>
        ) : (
          <>
            <div className="crack-timer-card">
              <div className="crack-clock" aria-label={`剩余 ${remaining} 秒`}>
                <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" />
                  <circle className="clock-progress" cx="32" cy="32" r="28" pathLength="30" strokeDasharray={`${remaining} 30`} /></svg>
                <span aria-hidden="true">{remaining}<small>秒</small></span>
              </div>
              <div><strong>深吸一口气，不急着反应</strong><p>看清升起的念头，再决定如何转化</p></div>
            </div>
            <fieldset className="mood-options">
              <legend>此刻升起什么？</legend>
              <div className="mood-chips">
                {moods.map(({ label }) => <button key={label} type="button" aria-pressed={mood === label}
                  onClick={() => setMood((current) => current === label ? undefined : label)}>{label}</button>)}
              </div>
            </fieldset>
            <textarea className="crack-note" aria-label="记一句此刻发生的事或念头"
              placeholder="手动记一句此刻发生的事或念头…" value={note} onChange={(event) => setNote(event.target.value)} />
            <section className="prayer-entries" aria-label="选择祈祷">
              {prayers.map((item) => (
                <button key={item} type="button" onClick={() => setPrayer(item)} disabled={saving} className="prayer-entry" data-suggested={suggested === item}>
                  <span><strong>{prayerLabels[item]}</strong><small>{prayerDescriptions[item]}</small></span>
                  <Icon name="forward" />
                </button>
              ))}
            </section>
            <button type="button" className="just-save" disabled={saving} onClick={() => void save('note')}>暂不祈祷，仅将此刻记录存入心迹</button>
          </>
        )}
        {saveFailed && <p className="save-status" role="status">这次没有写入心迹，可以再保存一次。</p>}
      </div>
    </BottomSheet>
  );
}
