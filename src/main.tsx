import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';

// Automatically recover when Vite fails to fetch a module script (e.g. after a rebuild or code update)
window.addEventListener('vite:preloadError', (event) => {
  console.warn('vite:preloadError detected. Reloading to obtain latest scripts...', event);
  const key = 'vite_preload_error_reload';
  if (!sessionStorage.getItem(key)) {
    sessionStorage.setItem(key, '1');
    window.location.reload();
  } else {
    sessionStorage.removeItem(key);
  }
});

// Guard against unhandled dynamic module rejections
window.addEventListener('unhandledrejection', (event) => {
  const errorMsg = String(event?.reason?.message || event?.reason || '');
  if (
    errorMsg.includes('Importing a module script failed') ||
    errorMsg.includes('Failed to fetch dynamically imported module') ||
    errorMsg.includes('error loading dynamically imported module')
  ) {
    console.warn('Dynamic module import error caught globally:', errorMsg);
    const key = 'module_import_unhandled_reload';
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, '1');
      window.location.reload();
    } else {
      sessionStorage.removeItem(key);
    }
  }
});

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
