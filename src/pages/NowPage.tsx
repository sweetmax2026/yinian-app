import { useEffect, useRef, useState } from 'react';
import { CrackDrawer } from '../components/CrackDrawer';
import { Icon } from '../components/Icon';
import { cancelAwakenDoubleStrike, playAwakenDoubleStrike, playStrike, setAudioMode, unlockAudio, type StrikeResult } from '../core/audioEngine';
import type { getDayInfo } from '../core/lunar';
import { durations, methods, type Settings } from '../store/settings';
import type { MeditationMethod, Theme } from '../types';

const themeLabels: Record<Theme, string> = {
  paper: '宣纸',
  pureday: '青石',
  meditation: '深炭灰',
  'meditation-awaken': '善出定',
};

export function NowPage({ day, settings, onStart, restoreFocus }: {
  day: ReturnType<typeof getDayInfo>;
  settings: Settings;
  onStart: () => void;
  restoreFocus: boolean;
}) {
  const [crackOpen, setCrackOpen] = useState(false);
  const [audioMessage, setAudioMessage] = useState('');
  const startButton = useRef<HTMLButtonElement>(null);
  const config = useRef<HTMLDetailsElement>(null);
  const { soundMode, changeSoundMode, theme, setTheme, minutes, setMinutes, method, setMethod } = settings;

  useEffect(() => {
    if (restoreFocus) startButton.current?.focus();
    return cancelAwakenDoubleStrike;
  }, [restoreFocus]);

  useEffect(() => {
    function onSpace(event: KeyboardEvent) {
      if (event.code !== 'Space' || event.repeat || event.defaultPrevented || crackOpen ||
        event.altKey || event.ctrlKey || event.metaKey ||
        (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, button, a, summary, [contenteditable]'))) return;
      event.preventDefault();
      onStart();
    }
    window.addEventListener('keydown', onSpace);
    return () => window.removeEventListener('keydown', onSpace);
  }, [crackOpen, onStart]);

  async function hear(test: () => Promise<StrikeResult>) {
    setAudioMessage('');
    unlockAudio();
    const result = await test();
    if (result === 'unavailable') setAudioMessage('木鱼音频暂不可用');
    if (result === 'blocked') setAudioMessage('浏览器拦截了播放，请再试一次');
  }

  function toggleSound() {
    const next = soundMode === 'muyu' ? 'glow' : 'muyu';
    setAudioMessage('');
    setAudioMode(next);
    changeSoundMode(next);
    if (next === 'muyu') void hear(playStrike);
  }

  return (
    <section className="now-page" aria-label="当下">
      <header className="now-header">
        <div className="date-block">
          <time dateTime={day.dateKey}>{day.solarLabel}</time>
          <div className="lunar-line">
            <span>{day.lunarLabel}</span>
            {day.isPureDay && <span className="pure-pill">今日清净日</span>}
          </div>
        </div>
        <div className="now-tools" onClickCapture={unlockAudio}>
          <div className="sound-controls">
            <button className="sound-button sound-test" type="button" onClick={() => void hear(playStrike)}>木鱼试音</button>
            <button className="sound-button mode-button" type="button" onClick={toggleSound} aria-label={`当前${soundMode === 'muyu' ? '木鱼声' : '静音微光'}，点击切换`}>
              <Icon name={soundMode === 'muyu' ? 'sound' : 'glow'} />{soundMode === 'muyu' ? '木鱼声' : '静音微光'}
            </button>
          </div>
          <details className="preview">
            <summary>体验预览 <Icon name="chevron" /></summary>
            <div className="preview-panel">
              <button type="button" onClick={() => void hear(playAwakenDoubleStrike)}>善出定双敲</button>
              <label>主题
                <select value={theme} onChange={(event) => setTheme(event.target.value as Theme)}>
                  {Object.entries(themeLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
            </div>
          </details>
          <div className="audio-status" role="status">{audioMessage}</div>
        </div>
      </header>

      <div className="now-practice">
        <button className="breath-ring" type="button" ref={startButton} onClick={onStart} aria-keyshortcuts="Space">
          <span className="ring-halo" aria-hidden="true" />
          <span className="ring-orbit" aria-hidden="true"><i /></span>
          <span className="ring-inner" aria-hidden="true" />
          <span className="ring-content">
            <span className="breath-mark" aria-hidden="true"><i /><i /><i /></span>
            <span className="ring-title">{minutes} 分钟小止观</span>
            <span className="ring-action"><Icon name="play" />开始静坐</span>
          </span>
        </button>
        <details className="practice-config" ref={config} onClickCapture={unlockAudio}>
          <summary>{minutes} 分钟 <span aria-hidden="true">·</span> {methods[method]} <Icon name="chevron" /></summary>
          <div className="config-panel">
            <fieldset>
              <legend>时长</legend>
              <div className="duration-options">
                {durations.map((value) => (
                  <label className="setting-option" key={value}>
                    <input type="radio" name="duration" checked={value === minutes} onChange={() => setMinutes(value)} />
                    <span>{value} 分</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>法门</legend>
              {Object.entries(methods).map(([value, label]) => (
                <label className="setting-option method-option" key={value}>
                  <input type="radio" name="method" checked={value === method} onChange={() => setMethod(value as MeditationMethod)} />
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>
            <button type="button" className="quiet-button" onClick={() => {
              if (config.current) {
                config.current.open = false;
                config.current.querySelector('summary')?.focus();
              }
            }}>完成</button>
          </div>
        </details>
      </div>

      <button type="button" className="crack-banner" onClick={() => { unlockAudio(); setCrackOpen(true); }}>
        <span className="crack-symbol"><Icon name="crack" /></span>
        <span className="crack-label"><small>手痒或卡壳？</small><strong>卡出 30 秒裂缝</strong></span>
        <Icon name="arrow" className="crack-arrow" />
      </button>
      {crackOpen && <CrackDrawer onClose={() => setCrackOpen(false)} />}
    </section>
  );
}
