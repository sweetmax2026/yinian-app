import { createRoot } from 'react-dom/client';
import { App } from './App';
import { PhonePreviewShell } from './components/Layout/PhonePreviewShell';
import './styles/global.css';
import './styles/phase3.css';

if (window.parent !== window && new URLSearchParams(location.search).get('preview') === 'frame') {
  document.documentElement.dataset.phoneFrame = '';
}

createRoot(document.getElementById('root')!).render(<PhonePreviewShell><App /></PhonePreviewShell>);
