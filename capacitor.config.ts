/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license UNLICENSED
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
      launchShowDuration: 900,
      launchAutoHide: true,
      launchFadeOutDuration: 220,
      backgroundColor: '#e8e4d8',
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: true,
      style: 'DARK',
    },
    SystemBars: {
      insetsHandling: 'css',
    },
  },
};

export default config;
