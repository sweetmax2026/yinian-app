import type { Settings } from '../store/settings';
import { ThemeButton } from './ThemeButton';

export function PageHeader({ title, settings }: { title: string; settings: Pick<Settings, 'theme' | 'cycleTheme'> }) {
  return (
    <header className="page-header">
      <h1>{title}</h1>
      <div className="glass-cluster"><ThemeButton theme={settings.theme} onClick={settings.cycleTheme} /></div>
    </header>
  );
}
