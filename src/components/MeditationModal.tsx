import { useEffect, useMemo, useRef, useState } from 'react';
import { playAwakenDoubleStrike, playBreathStrike, playStrike, stopAudioPlayback, unlockAudio } from '../core/audioEngine';
import { recordPractice } from '../core/db';
import { getMeditationFrame, getMeditationStages, stageLabels } from '../core/meditation';
import { wakeLock } from '../core/wakeLock';
import { methods } from '../store/settings';
import type { MeditationMethod, MeditationMinutes, SoundMode } from '../types';
import { BreathingFlower } from './BreathingFlower';

export function MeditationModal({ minutes, method, openingPrompt, soundMode, speed, returnLabel, onClose, onAwaken }: {
  minutes: MeditationMinutes;
  method: MeditationMethod;
  openingPrompt?: string;
  soundMode: SoundMode;
  speed: number;
  returnLabel: string;
  onClose: () => void;
  onAwaken: () => void;
}) {
  const [startedAt] = useState(() => performance.now());
  const stages = useMemo(() => getMeditationStages(minutes), [minutes]);
  const [frame, setFrame] = useState(() => getMeditationFrame(0, stages));
  const [holding, setHolding] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const hold = useRef<number | undefined>(undefined);
  const finishEarly = useRef<() => void>(() => undefined);
  const ignoreHoldRelease = useRef(false);

  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [frame.stage, frame.complete]);

  useEffect(() => {
    let timer: number;
    let earlyAwakenAt: number | undefined;
    let previousStage = -1;
    let lastStrike = -1;
    let recorded = false;
    const practiceMs = stages[4] - stages[3];

    function save(at: number, showError: boolean) {
      const elapsed = Math.min(practiceMs, (at - startedAt) * speed - stages[3]);
      if (recorded || elapsed < 60_000) return;
      recorded = true;
      void recordPractice('meditation', { method, seconds: Math.floor(elapsed / 1000) })
        .catch(() => { if (showError) setSaveFailed(true); });
    }

    function tick() {
      clearTimeout(timer);
      if (document.visibilityState !== 'visible') return;
      const now = performance.now();
      const elapsed = earlyAwakenAt === undefined ? (now - startedAt) * speed : stages[4] + (now - earlyAwakenAt) * speed;
      const current = getMeditationFrame(elapsed, stages);
      if (previousStage !== current.stage) {
        previousStage = current.stage;
        if (current.stage === 4) {
          stopAudioPlayback();
          onAwaken();
          save(earlyAwakenAt ?? now, true);
        }
      }
      setFrame(current);
      if (current.strike && current.eventAt !== lastStrike) {
        lastStrike = current.eventAt;
        // A throttled background tab rejoins the visual timeline without replaying missed strikes.
        if (current.complete || elapsed - current.eventAt < 250 * speed) {
          if (current.strike === 'double') void playAwakenDoubleStrike();
          else if (current.strike === 'inhale' || current.strike === 'exhale') void playBreathStrike(current.strike === 'inhale');
          else void playStrike();
        }
      }
      if (!current.complete) {
        const next = earlyAwakenAt === undefined
          ? startedAt + current.nextAt / speed
          : earlyAwakenAt + (current.nextAt - stages[4]) / speed;
        timer = window.setTimeout(tick, Math.max(0, Math.ceil(next - performance.now())));
      }
    }

    finishEarly.current = () => {
      if (previousStage === 4) return;
      clearTimeout(hold.current);
      earlyAwakenAt = performance.now();
      tick();
    };

    function onVisibilityChange() {
      clearTimeout(timer);
      if (document.visibilityState === 'visible') {
        unlockAudio();
        tick();
      } else {
        clearTimeout(hold.current);
        setHolding(false);
        stopAudioPlayback();
      }
    }

    void wakeLock.acquire();
    tick();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearTimeout(timer);
      clearTimeout(hold.current);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      stopAudioPlayback();
      save(earlyAwakenAt ?? performance.now(), false);
      void wakeLock.release();
    };
  }, [method, onAwaken, speed, stages, startedAt]);

  function cancelHold() {
    clearTimeout(hold.current);
    hold.current = undefined;
    setHolding(false);
  }

  const isAwake = frame.stage === 4;
  const breathStart = frame.stage === 2 || frame.stage === 3 ? startedAt + stages[frame.stage] / speed : undefined;

  return (
    <section className="meditation-view" onKeyDown={(event) => {
      if (event.key !== 'Escape') return;
      if (isAwake) onClose();
      else { unlockAudio(); finishEarly.current(); }
    }}>
      <ol className="practice-stage" aria-label="小止观五阶段">
        {stageLabels.map((label, index) => (
          <li key={label} data-past={index < frame.stage} aria-current={index === frame.stage ? 'step' : undefined}>
            <span className="sr-only">{label}</span>
          </li>
        ))}
      </ol>
      <div className="meditation-center" data-stage={frame.stage}>
        {breathStart !== undefined && <BreathingFlower startedAt={breathStart} speed={speed} />}
        <h1 ref={heading} tabIndex={-1}>{stageLabels[frame.stage]}</h1>
        <p key={frame.cue} className="meditation-cue" aria-live="polite">{frame.stage === 0 && openingPrompt ? openingPrompt : frame.cue}</p>
        {frame.stage === 0 && <p>把手机轻轻放下，或把键盘推远一点。</p>}
        {frame.stage === 2 && <p>随花瓣慢吸慢呼，轻轻吐浊气三次。</p>}
        {frame.stage === 3 && (
          <>
            <span className="breath-beat"><i key={frame.eventAt} className="beat-pulse" data-hit="true" />
              {soundMode === 'glow' ? '微光随呼吸' : '木鱼随呼吸轻敲'} · 4 秒吸 / 6 秒呼
            </span>
            <span className="meditation-method">{methods[method]}</span>
          </>
        )}
        {saveFailed && <small role="status">这次静坐未能写入本机记录。</small>}
      </div>
      {frame.complete ? (
        <button key="return" className="quiet-button" type="button"
          onPointerDown={() => { ignoreHoldRelease.current = false; }}
          onClick={(event) => { if (!ignoreHoldRelease.current || event.detail === 0) onClose(); }}>{returnLabel}</button>
      ) : isAwake ? <div className="hold-exit" aria-hidden="true" /> : (
        <button key="hold" type="button" className="hold-exit" data-holding={holding}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            unlockAudio();
            setHolding(true);
            hold.current = window.setTimeout(() => {
              ignoreHoldRelease.current = true;
              finishEarly.current();
            }, 2000);
          }}
          onPointerUp={cancelHold} onPointerCancel={cancelHold} onLostPointerCapture={cancelHold}
          onContextMenu={(event) => event.preventDefault()}
          onClick={(event) => { if (event.detail === 0) { unlockAudio(); finishEarly.current(); } }}>
          <span aria-hidden="true" className="hold-bar" />
          长按底部 2 秒提前结束
        </button>
      )}
    </section>
  );
}
