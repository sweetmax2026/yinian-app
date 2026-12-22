import { useRef, useState } from 'react';
import { playStrike, setAudioVolume, strikeErrorMessage } from '../core/audioEngine';
import { exportBackup, parseBackup, restoreBackup } from '../core/backup';
import { getDayInfo } from '../core/lunar';
import { buildLabel, refreshApp } from '../core/pwa';
import type { Settings } from '../store/settings';

export function BackupSettings({ settings }: { settings: Settings }) {
  const [message, setMessage] = useState('');
  const [candidate, setCandidate] = useState<ReturnType<typeof parseBackup>>();
  const [working, setWorking] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [updateMessage, setUpdateMessage] = useState('');
  const [audioMessage, setAudioMessage] = useState('');
  const previewRequest = useRef(0);
  const input = useRef<HTMLInputElement>(null);

  async function download() {
    setWorking(true);
    try {
      const text = await exportBackup(settings.snapshot);
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `一念-备份-${getDayInfo(new Date()).dateKey}.json`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage('已生成本机备份。');
    } catch { setMessage('暂时未能导出备份。'); }
    finally { setWorking(false); }
  }

  async function load(file: File) {
    setCandidate(undefined);
    try {
      setCandidate(parseBackup(await file.text()));
      setMessage('备份格式通过校验。');
    } catch { setMessage('无法读取这份一念备份，本机记录仍可使用。'); }
  }

  async function restore() {
    if (!candidate || working) return;
    setWorking(true);
    try {
      await restoreBackup(candidate, settings.snapshot);
      settings.applyRestoredSettings(candidate.settings);
      setCandidate(undefined);
      setMessage('已恢复修习记录、笔记、经卷进度与设置。');
    } catch { setMessage('恢复未完成，可以再次尝试。'); }
    finally { setWorking(false); }
  }

  async function checkUpdate() {
    setRefreshing(true);
    setUpdateMessage('');
    try {
      await refreshApp();
    } catch {
      setRefreshing(false);
      setUpdateMessage(navigator.onLine ? '暂时无法更新，可以稍后再试。' : '目前离线，联网后可以再试。');
    }
  }

  async function previewAudio() {
    const request = ++previewRequest.current;
    setAudioMessage('');
    setAudioVolume(settings.volume);
    const result = await playStrike({ preview: true, gesture: true });
    if (request === previewRequest.current) setAudioMessage(strikeErrorMessage(result));
  }

  return (
    <section className="trace-section" aria-labelledby="trace-settings-title">
      <h2 id="trace-settings-title">设置</h2>
      <div className="page-card glass trace-settings">
        <label className="prayer-field">法名设置<input type="text" maxLength={40} placeholder="法田" value={settings.dharmaNameInput}
          onChange={(event) => settings.changeDharmaName(event.target.value)} /></label>
        <div className="volume-setting">
          <label className="prayer-field">木鱼音量 {settings.volume.toFixed(2)}
            <input type="range" min=".2" max="1" step=".01" value={settings.volume} onChange={(event) => {
              const volume = Number(event.target.value);
              setAudioVolume(volume);
              settings.setVolume(volume);
            }} />
          </label>
          <button type="button" className="quiet-button" onClick={() => void previewAudio()}>试音</button>
        </div>
        {audioMessage && <small role="status">{audioMessage}</small>}
        <label className="debug-setting"><span>止观 5x 调试加速</span>
          <input type="checkbox" role="switch" checked={settings.debugFast} onChange={(event) => settings.changeDebugFast(event.target.checked)} />
        </label>
      </div>
      <div className="page-card glass">
        <h3>本地 JSON 备份</h3>
        <p>备份含本机私密记录，请妥善保管。</p>
        <div className="reader-actions">
          <button type="button" className="quiet-button" disabled={working} onClick={() => void download()}>导出备份</button>
          <button type="button" className="quiet-button" disabled={working} onClick={() => input.current?.click()}>导入恢复</button>
        </div>
        <input ref={input} type="file" accept=".json,application/json" aria-label="选取备份文件" hidden onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void load(file);
          event.target.value = '';
        }} />
        {candidate && <>
          <p>恢复将替换现有本机数据。备份包含 {candidate.practiceLogs.length} 条修习记录、{candidate.readingNotes.length} 条读经笔记。</p>
          <div className="reader-actions">
            <button type="button" className="quiet-button" disabled={working} onClick={() => { setCandidate(undefined); setMessage(''); }}>取消</button>
            <button type="button" className="quiet-button prayer-primary" disabled={working} onClick={() => void restore()}>确认恢复</button>
          </div>
        </>}
        {message && <p role="status">{message}</p>}
      </div>
      <div className="phase-row trace-version">
        <small>版本 {buildLabel}</small>
        <button type="button" className="quiet-button" disabled={working || refreshing} onClick={() => void checkUpdate()}>
          {refreshing ? '正在检查…' : '检查更新并刷新'}
        </button>
        {updateMessage && <small role="status">{updateMessage}</small>}
      </div>
    </section>
  );
}
