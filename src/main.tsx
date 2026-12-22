import { createRoot } from 'react-dom/client';
import { App } from './App';
import { startPwaUpdates } from './core/pwa';
import { PhonePreviewShell } from './components/Layout/PhonePreviewShell';
import './styles/global.css';
import './styles/phase3.css';

if (window.parent !== window && new URLSearchParams(location.search).get('preview') === 'frame') {
  document.documentElement.dataset.phoneFrame = '';
}

startPwaUpdates();
createRoot(document.getElementById('root')!).render(<PhonePreviewShell><App /></PhonePreviewShell>);
