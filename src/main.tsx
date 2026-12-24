import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register the PWA service worker silently with automatic updates in background.
registerSW({
  immediate: true,
  onRegisterError(error) {
    console.warn('[NAVARAS PWA] Service worker registration skipped:', error);
  },
});

createRoot(document.getElementById('root')!).render(<App />);
