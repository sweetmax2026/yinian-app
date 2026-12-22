import { useRef, useState, type ReactNode } from 'react';
import '@fontsource/noto-serif-sc/400.css';
import { playStrike, unlockAudio } from '../core/audioEngine';
import { confessionText, getPrayerVerses, prayerLabels, prayers, type ConfessionDetails, type Prayer } from '../core/prayers';

function VerseBlock({ number, label, children }: { number: number; label: string; children: ReactNode }) {
  return (
    <section className="verse-block">
      <h3>{String(number).padStart(2, '0')} · {label}</h3>
      {children}
    </section>
  );
}

export default function PrayerPanel({ initialPrayer, dharmaName, saving, onSave }: {
  initialPrayer: Prayer;
  dharmaName: string;
  saving: boolean;
  onSave: (prayer: Prayer, details?: ConfessionDetails) => void;
}) {
  const [prayer, setPrayer] = useState(initialPrayer);
  const [chantCount, setChantCount] = useState(0);
  const count = useRef(0);
  const [act, setAct] = useState('');
  const [target, setTarget] = useState('');
  const scroll = useRef<HTMLDivElement>(null);

  function chant() {
    if (count.current === 3) return;
    unlockAudio();
    count.current++;
    setChantCount(count.current);
    void playStrike();
  }

  const isConfession = prayer === 'confession';

  return (
    <>
      <div className="routine-tabs prayer-tabs" role="group" aria-label="祈祷方式">
        {prayers.map((item) => (
          <button key={item} type="button" aria-pressed={prayer === item} onClick={() => {
            setPrayer(item);
            scroll.current?.scrollTo(0, 0);
          }}>{prayerLabels[item]}</button>
        ))}
      </div>
      <div className="prayer-scroll" ref={scroll}>
        <article className="prayer-card glass">
          {isConfession ? (
            <>
              <VerseBlock number={1} label="净心">
                <p className="prayer-verse">端正坐姿，默念「南无本师释迦牟尼佛」三遍。</p>
                <div className="chant-row">
                  <button className="quiet-button recite-button" type="button" onClick={chant} disabled={chantCount === 3}>记一遍</button>
                  <div className="chant-beads" role="status" aria-label={`已念诵 ${chantCount} 遍，共 3 遍`}>
                    {[1, 2, 3].map((n) => <i key={n} data-lit={n <= chantCount} aria-hidden="true" />)}
                  </div>
                </div>
              </VerseBlock>
              <VerseBlock number={2} label="发露">
                <div className="confession-fields">
                  <label className="prayer-field">犯了什么事<input type="text" value={act} onChange={(event) => setAct(event.target.value)} /></label>
                  <label className="prayer-field">伤害了谁<input type="text" value={target} onChange={(event) => setTarget(event.target.value)} /></label>
                </div>
                <p className="prayer-verse">{confessionText(dharmaName, act, target)}</p>
              </VerseBlock>
              <VerseBlock number={3} label="立誓">
                <p className="prayer-verse">从今以后，弟子愿断除此恶，后不再造，愿依戒律而行。</p>
              </VerseBlock>
              <VerseBlock number={4} label="回向">
                <p className="prayer-verse">愿以此善根，回向一切众生，共离恶业，同证菩提。</p>
              </VerseBlock>
            </>
          ) : getPrayerVerses(prayer, dharmaName).map(([label, verse], index) => (
            <VerseBlock key={label} number={index + 1} label={label}>
              <p className="prayer-verse">{verse}</p>
            </VerseBlock>
          ))}
        </article>
      </div>
      <div className="prayer-footer">
        <button type="button" className="quiet-button prayer-primary" disabled={saving}
          onClick={() => onSave(prayer, isConfession ? { chantCount, act: act.trim(), target: target.trim() } : undefined)}>
          {isConfession ? '忏悔圆满 · 轻敲木鱼存入心迹' : '默念圆满 · 轻敲木鱼存入心迹'}
        </button>
      </div>
    </>
  );
}
