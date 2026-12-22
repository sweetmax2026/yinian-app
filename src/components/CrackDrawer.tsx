import { useEffect, useRef, useState } from 'react';
import { recordPractice } from '../core/db';
import { Icon } from './Icon';

const triggers = ['任务卡壳', '无聊手痒', '怕漏消息', '情绪烦躁', '习惯反射'] as const;
const choices = {
  return: '冲动散了，回去做事',
  look: '我清醒地决定去看一眼',
} as const;
const seconds = 30;

export function CrackDrawer({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const decisionHeading = useRef<HTMLHeadingElement>(null);
  const feedbackHeading = useRef<HTMLHeadingElement>(null);
  const [remaining, setRemaining] = useState(seconds);
  const [trigger, setTrigger] = useState<(typeof triggers)[number]>();
  const [saved, setSaved] = useState<boolean>();
  const recording = useRef(false);
  const decided = remaining === 0;

  useEffect(() => {
    const panel = dialog.current!;
    const opener = document.activeElement;
    panel.showModal();
    const priorOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      panel.close();
      document.body.style.overflow = priorOverflow;
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  useEffect(() => {
    if (decided) {
      decisionHeading.current?.focus();
      return;
    }
    const deadline = Date.now() + seconds * 1000;
    const interval = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) clearInterval(interval);
    }, 100);
    return () => clearInterval(interval);
  }, [decided]);

  useEffect(() => {
    if (saved !== undefined) feedbackHeading.current?.focus();
  }, [saved]);

  async function choose(choice: keyof typeof choices) {
    if (recording.current) return;
    recording.current = true;
    try {
      await recordPractice('crack', { trigger: trigger ?? null, choice });
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="crack-drawer"
      aria-labelledby="crack-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) onClose();
      }}
    >
      <div className="drawer-inner">
        <button type="button" className="icon-button drawer-close" onClick={onClose} aria-label="关闭裂缝"><Icon name="close" /></button>
        {saved !== undefined ? (
          <div className="crack-feedback">
            <Icon name="pureday" />
            <h2 id="crack-title" ref={feedbackHeading} tabIndex={-1}>你给自己留了一点空隙</h2>
            {saved === false && <p role="status">这一刻未能写入本机记录。</p>}
            <button className="quiet-button" type="button" onClick={onClose}>回到当下</button>
          </div>
        ) : (
          <>
            <h2 id="crack-title">30 秒裂缝</h2>
            <div className="crack-clock" aria-label={`剩余 ${remaining} 秒`}>
              <svg viewBox="0 0 104 104" aria-hidden="true">
                <circle cx="52" cy="52" r="47" />
                <circle className="clock-progress" cx="52" cy="52" r="47" pathLength="30" strokeDasharray={`${remaining} 30`} />
              </svg>
              <span aria-hidden="true">{String(remaining).padStart(2, '0')}<small>秒</small></span>
            </div>
            {decided ? (
              <>
                <h3 ref={decisionHeading} tabIndex={-1}>现在，你想怎么做？</h3>
                <div className="crack-choices">
                  <button type="button" onClick={() => void choose('return')}>{choices.return}</button>
                  <button type="button" onClick={() => void choose('look')}>{choices.look}</button>
                </div>
              </>
            ) : (
              <>
                <fieldset className="crack-triggers">
                  <legend>刚刚是什么让你停了下来？</legend>
                  <div className="trigger-list">
                    {triggers.map((item) => (
                      <label key={item}>
                        <input type="radio" name="crack-trigger" checked={trigger === item} onChange={() => setTrigger(item)} />
                        <span>{item}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <button type="button" className="quiet-button" onClick={() => setRemaining(0)}>我清醒了 <Icon name="arrow" /></button>
              </>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
