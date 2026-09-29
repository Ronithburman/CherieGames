
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
// Registers the service worker in dev mode (vite-plugin-pwa virtual module).
// In production the plugin injects registerSW.js via a <script> tag instead;
// this import is a no-op there, so it's safe to keep permanently.
import { useRegisterSW } from 'virtual:pwa-register/react';

// In development mode, unregister any stale service workers from prior sessions
// to ensure Chrome loads the dev server immediately without cache interception.
if (import.meta.env.DEV && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const registration of registrations) {
      registration.unregister();
    }
  });
}

// Thin wrapper so useRegisterSW (a React hook) is called inside a component.
function Root() {
  useRegisterSW(); // fire-and-forget; in prod this registers the SW
  return <App />;
}

ReactDOM.createRoot(document.getElementById('root')).render(<Root />);



