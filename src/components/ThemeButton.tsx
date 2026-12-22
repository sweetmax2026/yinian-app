import { themeLabels, themes } from '../store/settings';
import type { Theme } from '../types';
import { Icon } from './Icon';

export function ThemeButton({ theme, onClick }: { theme: Theme; onClick: () => void }) {
  const next = themes[(themes.indexOf(theme) + 1) % themes.length];
  const label = `当前${themeLabels[theme]}主题，切换到${themeLabels[next]}`;
  return (
    <button className="glass-button" type="button" onClick={onClick} title={label} aria-label={label}>
      <Icon name={theme === 'ink' ? 'night' : theme === 'celadon' ? 'pureday' : 'glow'} />
    </button>
  );
}
