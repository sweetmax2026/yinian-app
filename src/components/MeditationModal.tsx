import { useCallback, useEffect, useRef, useState } from 'react';
import { cancelAwakenDoubleStrike, playAwakenDoubleStrike, playStrike, unlockAudio } from '../core/audioEngine';
import { recordPractice } from '../core/db';
import { wakeLock } from '../core/wakeLock';
import { methods } from '../store/settings';
import type { MeditationMethod, MeditationMinutes } from '../types';

const guidance: Record<MeditationMethod, string> = {
  nose: '把注意轻轻放在鼻端，感受气息来去。',
  breath_count: '随每一次呼气默数，从一数到十，再回到一。',
  thoughts: '念头来了，轻轻看见它，让它自行过去。',
};

const awakenPrompts = ['轻轻动一动手指和脚趾。', '慢慢晃一晃肩膀。', '搓暖双手，轻覆眼睛。', '慢慢睁开眼睛。'];

export function MeditationModal({ minutes, method, onClose, onAwaken }: {
  minutes: MeditationMinutes;
  method: MeditationMethod;
  onClose: () => void;
  onAwaken: () => void;
}) {
  const [startedAt] = useState(Date.now);
  const practiceDeadline = startedAt + minutes * 60_000;
  const [remaining, setRemaining] = useState(minutes * 60);
  const [awakeElapsed, setAwakeElapsed] = useState(0);
  const [holding, setHolding] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [finished, setFinished] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const awakeAt = useRef<number | null>(null);
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const awaken = useCallback(() => {
    if (awakeAt.current !== null) return;
    const now = Date.now();
    awakeAt.current = now;
    setRemaining(0);
    onAwaken();
    void playAwakenDoubleStrike();
    const elapsedMs = Math.min(now, practiceDeadline) - startedAt;
    if (elapsedMs > 60_000) {
      void recordPractice('meditation', { method, seconds: Math.floor(elapsedMs / 1000) })
        .catch(() => setSaveFailed(true));
    }
  }, [method, onAwaken, practiceDeadline, startedAt]);

  function cancelHold() {
    clearTimeout(hold.current);
    hold.current = undefined;
    setHolding(false);
  }

  useEffect(() => {
    heading.current?.focus();
    void wakeLock.acquire();
    return () => {
      clearTimeout(hold.current);
      cancelAwakenDoubleStrike();
      void wakeLock.release();
    };
  }, []);

  useEffect(() => {
    if (finished) return;
    const tick = () => {
      if (awakeAt.current !== null) {
        const elapsed = Math.floor((Date.now() - awakeAt.current) / 1000);
        setAwakeElapsed(elapsed);
        if (elapsed >= 30) {
          setFinished(true);
          void playStrike();
        }
      } else {
        const seconds = Math.max(0, Math.ceil((practiceDeadline - Date.now()) / 1000));
        setRemaining(seconds);
        if (seconds === 0) awaken();
      }
    };
    const interval = setInterval(tick, 200);
    return () => clearInterval(interval);
  }, [awaken, finished, practiceDeadline]);

  const isAwake = remaining === 0;
  useEffect(() => {
    if (isAwake) heading.current?.focus();
  }, [isAwake]);

  return (
    <section className="meditation-view" onKeyDown={(event) => {
      if (event.key !== 'Escape') return;
      if (isAwake) onClose();
      else { unlockAudio(); awaken(); }
    }}>
      <div className="meditation-center">
        <div className="meditation-light" aria-hidden="true" />
        <h1 ref={heading} tabIndex={-1}>{isAwake ? '善出定' : methods[method]}</h1>
        <p aria-live="polite">{finished ? '带着这一点安静，回到日常。' : isAwake ? awakenPrompts[Math.min(3, Math.floor(awakeElapsed / 7.5))] : guidance[method]}</p>
        {!isAwake && <span className="meditation-time" aria-label="静坐剩余时间">{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</span>}
        {saveFailed && <small role="status">这次静坐未能写入本机记录。</small>}
      </div>
      {isAwake ? (
        <button key="return" className="quiet-button" type="button" onClick={onClose}>{finished ? '回到当下' : '现在回到当下'}</button>
      ) : (
        <button
          key="hold"
          type="button"
          className="quiet-button hold-exit"
          data-holding={holding}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            unlockAudio();
            setHolding(true);
            hold.current = setTimeout(awaken, 2000);
          }}
          onPointerUp={cancelHold}
          onPointerCancel={cancelHold}
          onLostPointerCapture={cancelHold}
          onContextMenu={(event) => event.preventDefault()}
          onClick={(event) => { if (event.detail === 0) { unlockAudio(); awaken(); } }}
        >
          长按 2 秒，结束静坐
        </button>
      )}
    </section>
  );
}
