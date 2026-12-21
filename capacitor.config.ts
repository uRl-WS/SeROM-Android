/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.webspell.serom',
  appName: 'SéROM',
  webDir: 'dist',
  backgroundColor: '#0f141c',
  zoomEnabled: false,
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 0,
      launchAutoHide: true,
      launchFadeOutDuration: 100,
      backgroundColor: '#0c1016',
      showSpinner: false,
    },
    SystemBars: {
      // Les insets système et clavier (IME) sont gérés nativement dans MainActivity.kt
      // pour éviter le double décalage clavier sur Chrome WebView 140+ (Android 15/16).
      insetsHandling: 'disable',
      style: 'DARK',
    },
  },
};

export default config;
