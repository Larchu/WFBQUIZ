import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register auto-updating PWA service worker safely
registerSW({
  immediate: true,
  onRegisterError() {
    // Silent fallback when running in restricted preview contexts
  },
});

createRoot(document.getElementById('root')!).render(<App />);
