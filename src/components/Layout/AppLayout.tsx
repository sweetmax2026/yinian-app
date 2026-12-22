import type { ReactNode } from 'react';
import { Icon } from '../Icon';
import type { Tab } from '../../types';

export const tabs: Record<Tab, string> = {
  now: '当下',
  scripture: '经卷',
  pureday: '清净',
  trace: '心迹',
};

export function AppLayout({ tab, immersive, children }: { tab: Tab; immersive: boolean; children: ReactNode }) {
  return (
    <div className="app-layout" data-immersive={immersive}>
      {!immersive && (
        <>
          <div className="nav-backdrop" aria-hidden="true" />
          <aside className="sidebar glass">
            <a href="#now" className="brand" aria-label="一念，回到当下">
              <span className="brand-seal" aria-hidden="true">一</span>
              <span><strong>一念</strong><small>日常修心</small></span>
            </a>
            <nav className="tab-nav" aria-label="主导航">
              {Object.entries(tabs).map(([key, label]) => (
                <a key={key} href={`#${key}`} aria-current={tab === key ? 'page' : undefined}
                  onPointerDown={event => { event.currentTarget.dataset.pointerFocus = 'true'; }}
                  onPointerCancel={event => { delete event.currentTarget.dataset.pointerFocus; }}
                  onBlur={event => { delete event.currentTarget.dataset.pointerFocus; }}
                  onKeyDown={event => { delete event.currentTarget.dataset.pointerFocus; }}>
                  <Icon name={key as Tab} />
                  <span>{label}</span>
                </a>
              ))}
            </nav>
          </aside>
        </>
      )}
      <main className="canvas">{children}</main>
    </div>
  );
}
