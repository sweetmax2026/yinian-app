import { stageLabels } from '../core/meditation';
import { durations, methods, type Settings } from '../store/settings';
import type { MeditationMethod } from '../types';
import { BottomSheet } from './BottomSheet';
import { Icon } from './Icon';

const descriptions: Record<MeditationMethod, string> = {
  nose: '轻轻觉察鼻端气息出入',
  breath_count: '随呼气默数，散乱便从一开始',
  thoughts: '如看云起云散，不追也不拒',
};

export function MeditationSettingsSheet({ settings, onClose }: { settings: Settings; onClose: () => void }) {
  const { minutes, setMinutes, method, setMethod } = settings;

  return (
    <BottomSheet className="practice-sheet" titleId="practice-sheet-title" onDismiss={onClose}>
      <div className="sheet-content">
        <div className="sheet-handle" aria-hidden="true" />
        <header className="sheet-heading">
          <h2 id="practice-sheet-title" data-sheet-focus tabIndex={-1}>小止观设定</h2>
          <button type="button" className="icon-button" aria-label="关闭小止观设定" onClick={onClose}><Icon name="close" /></button>
        </header>
        <fieldset>
          <legend>总时长</legend>
          <div className="duration-options">
            {durations.map((value) => (
              <label className="pill-option" key={value}>
                <input type="radio" name="duration" checked={value === minutes} onChange={() => setMinutes(value)} />
                <span>{value} 分</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>正修法门</legend>
          <div className="method-options">
            {(Object.keys(methods) as MeditationMethod[]).map((value) => (
              <label className="method-option" key={value}>
                <input type="radio" name="method" checked={value === method} onChange={() => setMethod(value)} />
                <span className="method-copy"><strong>{methods[value]}</strong><small>{descriptions[value]}</small></span>
                <span className="method-check">{method === value && <Icon name="check" />}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <section className="stage-preview" aria-label="完整五步次第">
          <h3>完整 5 步次第</h3>
          <ol>
            {stageLabels.map((label, index) => (
              <li key={label}>{label} {index === 3 ? `${minutes - 2} 分钟` : '30 秒'}{index === 2 ? '（吐浊气 3 次）' : index === 3 ? '（花瓣与木鱼随呼吸循环）' : ''}</li>
            ))}
          </ol>
        </section>
      </div>
    </BottomSheet>
  );
}
