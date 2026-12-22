import { useEffect, useRef, useState } from 'react';
import { BreathingFlower } from '../components/BreathingFlower';
import { MeditationSettingsSheet } from '../components/MeditationSettingsSheet';
import { ThemeButton } from '../components/ThemeButton';
import { CrackDrawer } from '../components/CrackDrawer';
import { Icon } from '../components/Icon';
import { playStrike, setAudioMode, strikeErrorMessage, unlockAudio } from '../core/audioEngine';
import type { getDayInfo } from '../core/lunar';
import { methods, type Settings } from '../store/settings';

export function NowPage({ day, settings, onStart, restoreFocus }: {
  day: ReturnType<typeof getDayInfo>;
  settings: Settings;
  onStart: () => void;
  restoreFocus: boolean;
}) {
  const [crackOpen, setCrackOpen] = useState(false);
  const [audioMessage, setAudioMessage] = useState('');
  const startButton = useRef<HTMLButtonElement>(null);
  const soundRequest = useRef(0);
  const [configOpen, setConfigOpen] = useState(false);
  const { soundMode, changeSoundMode, theme, cycleTheme, minutes, method, dharmaName } = settings;

  useEffect(() => {
    if (restoreFocus) startButton.current?.focus();
  }, [restoreFocus]);

  useEffect(() => {
    function onSpace(event: KeyboardEvent) {
      if (event.code !== 'Space' || event.repeat || event.defaultPrevented || crackOpen || configOpen ||
        event.altKey || event.ctrlKey || event.metaKey ||
        (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, button, a, summary, [contenteditable]'))) return;
      event.preventDefault();
      onStart();
    }
    window.addEventListener('keydown', onSpace);
    return () => window.removeEventListener('keydown', onSpace);
  }, [crackOpen, configOpen, onStart]);

  async function toggleSound() {
    const next = soundMode === 'muyu' ? 'glow' : 'muyu';
    const request = ++soundRequest.current;
    setAudioMessage('');
    setAudioMode(next);
    changeSoundMode(next);
    const result = await playStrike({ gesture: true });
    if (request === soundRequest.current) setAudioMessage(strikeErrorMessage(result));
  }

  return (
    <section className="now-page" aria-label="当下">
      <header className="now-header">
        <div className="date-block">
          <time dateTime={day.dateKey}>{day.solarLabel}</time>
          <div className="lunar-line" data-pure={day.isPureDay}>
            {day.isPureDay && <span className="pure-dot" aria-hidden="true" />}
            <span>{day.lunarLabel}</span>
            {day.isPureDay && <span>· 今日清净日</span>}
          </div>
        </div>
        <div className="now-tools">
          <div className="glass-cluster">
            <button className="glass-button sound-button" type="button" onClick={() => void toggleSound()} aria-pressed={soundMode === 'muyu'} title={soundMode === 'muyu' ? '切换到静音微光' : '切换到木鱼声'} aria-label="木鱼声">
              <Icon name={soundMode === 'muyu' ? 'sound' : 'glow'} />
            </button>
            <ThemeButton theme={theme} onClick={cycleTheme} />
          </div>
          {audioMessage && <div className="audio-status" role="status">{audioMessage}</div>}
        </div>
      </header>

      <div className="now-practice">
        <button className="flower-button" type="button" ref={startButton} onClick={onStart} aria-keyshortcuts="Space" aria-label="开始小止观">
          <BreathingFlower />
          <span className="flower-label">
            <strong>小止观</strong>
            <span>轻触开始呼吸</span>
          </span>
        </button>
        <button className="practice-trigger glass" type="button" aria-haspopup="dialog" onClick={() => setConfigOpen(true)}>
          {minutes} 分钟 <span aria-hidden="true">·</span> {methods[method]} <Icon name="chevron" />
        </button>
      </div>

      <button type="button" className="crack-banner" onClick={() => { unlockAudio(); setCrackOpen(true); }}>
        <span className="crack-symbol"><Icon name="crack" /></span>
        <span className="crack-label"><small>手痒或卡壳？</small><strong>30 秒静观裂缝</strong></span>
        <Icon name="forward" className="crack-arrow" />
      </button>
      {configOpen && <MeditationSettingsSheet settings={settings} onClose={() => setConfigOpen(false)} />}
      {crackOpen && <CrackDrawer dharmaName={dharmaName} onClose={() => setCrackOpen(false)} />}
    </section>
  );
}
