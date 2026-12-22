import { useEffect, useRef, useState } from 'react';
import { playStrike, unlockAudio } from '../core/audioEngine';
import { getBreath } from '../core/breathing';
import { recordPractice } from '../core/db';
import { BottomSheet } from './BottomSheet';
import { BreathingFlower } from './BreathingFlower';
import { Icon } from './Icon';

const sensations = ['坐立不安', '手想找手机', '胸口有点紧', '发空或走神'];

export function TimedPracticeSheet({ morning = false, onClose, onRead }: { morning?: boolean; onClose: () => void; onRead?: () => void }) {
  const [choice, setChoice] = useState(morning ? '吐浊气' : '');
  const [start, setStart] = useState<number>();
  const [elapsed, setElapsed] = useState(0);
  const [saved, setSaved] = useState(false);
  const [failed, setFailed] = useState(false);
  const recording = useRef(false);
  const open = useRef(true);
  const duration = morning ? 30_000 : 60_000;
  const finished = elapsed >= duration;

  useEffect(() => {
    open.current = true;
    return () => { open.current = false; };
  }, []);

  useEffect(() => {
    if (start === undefined) return;
    const timer = window.setInterval(() => {
      const next = Math.min(duration, performance.now() - start);
      setElapsed(next);
      if (next === duration) clearInterval(timer);
    }, 150);
    return () => clearInterval(timer);
  }, [start, duration]);

  useEffect(() => {
    if (morning || !finished || recording.current) return;
    recording.current = true;
    void recordPractice('boredom_observe', { sensation: choice, seconds: 60 }).then(() => {
      if (!open.current) return;
      setSaved(true);
      if (document.visibilityState === 'visible') void playStrike();
    }).catch(() => { if (open.current) setFailed(true); });
  }, [choice, finished, morning]);

  function begin() {
    unlockAudio();
    setStart(performance.now());
  }

  const title = morning ? '三次吐浊气' : '停下来观察 1 分钟';
  return (
    <BottomSheet titleId="timed-practice-title" onDismiss={onClose}>
      <div className="sheet-content timed-practice">
        <header className="sheet-heading"><h2 id="timed-practice-title" data-sheet-focus tabIndex={-1}>{title}</h2>
          <button className="icon-button" type="button" aria-label="关闭观察" onClick={onClose}><Icon name="close" /></button>
        </header>
        {!morning && start === undefined && <div className="mood-chips" role="group" aria-label="此刻的体感">
          {sensations.map((item) => <button key={item} type="button" aria-pressed={choice === item} onClick={() => setChoice(item)}>{item}</button>)}
        </div>}
        {start === undefined ? <>
          <p>{morning ? '鼻子轻轻吸气，微张口缓慢吐出。' : '先觉察这份感觉在哪里，让它在这里待一会儿。'}</p>
          <button type="button" className="quiet-button prayer-primary" disabled={!choice} onClick={begin}>开始</button>
        </> : finished ? <p role="status">{morning ? '三次呼吸已完成。' : failed ? '这次观察暂未存入心迹。' : saved ? '这一分钟已存入心迹。' : '正在存入心迹。'}</p>
          : <>
            <BreathingFlower startedAt={start} />
            <p>{getBreath(elapsed).inhale ? '缓缓吸气' : morning ? '微张口，慢慢吐气' : '慢慢呼出'}</p>
            <p>{Math.ceil((duration - elapsed) / 1000)} 秒</p>
          </>}
        {morning && <button type="button" className="quiet-button" onClick={onRead}>{finished ? '续读经卷' : '跳过，直接续读'}</button>}
        {!morning && finished && <button type="button" className="quiet-button" onClick={onClose}>回到清净</button>}
      </div>
    </BottomSheet>
  );
}
