/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/global.css';
import './styles/library.css';
import './styles/console.css';
import './styles/landing.css';
import './styles/skinsHub.css';
import './styles/guides.css';
import { App } from './App';
import { isNativeAndroid } from './platform/nativeBridge';

// Sécurité Android : désenregistre tout éventuel Service Worker résiduel (jamais utilisé en natif)
if (isNativeAndroid() && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.getRegistrations().then((regs) => {
    for (const reg of regs) {
      void reg.unregister();
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
