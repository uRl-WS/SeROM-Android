import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const isAndroidBuild = process.env.VITE_TARGET === 'android';

/**
 * Remplace le module Web `archive7z.ts` (`7z-wasm`, licence LGPL + restriction unRAR
 * incompatible GPLv3) par un stub léger dans le build Capacitor Android.
 * Sur Android, `.zip` et `.7z` sont décompressés nativement en Kotlin via Apache Commons Compress.
 */
function exclude7zWasmForAndroid(): Plugin {
  const androidStub = path.resolve(process.cwd(), 'src/utils/archive7z.android.ts');
  return {
    name: 'serom-exclude-7z-wasm-android',
    enforce: 'pre',
    resolveId(source, importer) {
      if (
        source === './archive7z' &&
        importer &&
        importer.replace(/\\/g, '/').endsWith('/src/utils/romParser.ts')
      ) {
        return androidStub;
      }
      if (source === '7z-wasm' || source.startsWith('7z-wasm/')) {
        return androidStub;
      }
      return null;
    },
  };
}

/**
 * Retire du bundle Capacitor Android les ressources strictement réservées au site
 * vitrine Cloudflare (vidéos promo MP4, image Open Graph, robots.txt, sitemap.xml).
 */
function stripWebOnlyAssetsForAndroid(): Plugin {
  return {
    name: 'serom-strip-web-assets-android',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      for (const rel of ['media', 'og-serom.jpg', 'robots.txt', 'sitemap.xml']) {
        const target = path.join(distDir, rel);
        if (fs.existsSync(target)) {
          fs.rmSync(target, { recursive: true, force: true });
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [
    ...(isAndroidBuild ? [exclude7zWasmForAndroid()] : []),
    react(),
    ...(isAndroidBuild ? [stripWebOnlyAssetsForAndroid()] : []),
    // Le Service Worker PWA est conservé à 100 % pour la version Web Cloudflare,
    // mais désactivé dans le bundle Capacitor Android pour éviter tout conflit de cache local.
    ...(!isAndroidBuild
      ? [
          VitePWA({
            registerType: 'autoUpdate',
            includeAssets: [
              'favicon.svg',
              'icons/serom-icon.svg',
              'icons/serom-icon-512.png',
            ],
            manifest: {
              name: 'SéROM — Console rétro portable',
              short_name: 'SéROM',
              description:
                'Lecteur de cartouches rétro 100 % local avec coques tactiles néo-rétro',
              lang: 'fr',
              theme_color: '#11161d',
              background_color: '#11161d',
              display: 'standalone',
              orientation: 'any',
              start_url: '/',
              icons: [
                {
                  src: 'icons/serom-icon-512.png',
                  sizes: '512x512',
                  type: 'image/png',
                  purpose: 'any maskable',
                },
                {
                  src: 'icons/serom-icon.svg',
                  sizes: 'any',
                  type: 'image/svg+xml',
                  purpose: 'any',
                },
              ],
            },
            workbox: {
              globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
              runtimeCaching: [
                {
                  // Mise en cache hors-ligne des cœurs RetroArch WebAssembly téléchargés via CDN
                  urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/.*\.(js|wasm)$/i,
                  handler: 'CacheFirst',
                  options: {
                    cacheName: 'serom-retroarch-cores',
                    expiration: {
                      maxEntries: 20,
                      maxAgeSeconds: 60 * 60 * 24 * 60,
                    },
                    cacheableResponse: {
                      statuses: [0, 200],
                    },
                  },
                },
              ],
            },
          }),
        ]
      : []),
  ],
  build: {
    target: 'esnext',
  },
});
