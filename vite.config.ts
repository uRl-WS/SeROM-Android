import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const isAndroidBuild = process.env.VITE_TARGET === 'android';

const ANDROID_VIRTUAL_STUBS: Record<string, string> = {
  '\0serom-android-stub:WebLandingPage':
    'export function WebLandingPage() { return null; }\n',
  '\0serom-android-stub:WebGuidePage':
    'export function WebGuidePage() { return null; }\n',
  '\0serom-android-stub:WebSkinsHubPage':
    'export function WebSkinsHubPage() { return null; }\n',
  '\0serom-android-stub:WebCatalogSkinPicker':
    'export function WebCatalogSkinPicker() { return null; }\n',
  '\0serom-android-stub:landing.css': '',
  '\0serom-android-stub:skinsHub.css': '',
  '\0serom-android-stub:guides.css': '',
  '\0serom-android-stub:webGuides':
    'export const GUIDE_UI_LABELS = {}; export function getWebGuide() { return null; } export function getAllWebGuides() { return []; }\n',
  '\0serom-android-stub:seromSkinBuilder': 'export {};\n',
  '\0serom-android-stub:webSkinSecurity': 'export {};\n',
  '\0serom-android-stub:webSkinStore': [
    'export async function loadWebInstalledSkin() { return null; }',
    'export async function saveWebInstalledSkin() {}',
    'export async function deleteWebInstalledSkin() {}',
    'export async function installWebSkinFromFile() { throw new Error("Indisponible"); }',
    'export async function installWebSkinFromRemoteUrl() { throw new Error("Indisponible"); }',
    '',
  ].join('\n'),
  '\0serom-android-stub:webRoutes': [
    "export const SITE_ORIGIN = '';",
    "export function parseWebRoute() { return { view: 'emulator', lang: 'fr' }; }",
    "export function buildWebRoutePath() { return '/'; }",
    'export function getWebRouteSeo() { return null; }',
    'export function syncWebDocumentSeo() {}',
    '',
  ].join('\n'),
  '\0serom-android-stub:webEngine': [
    'export class WebEmulatorEngine {',
    "  constructor() { throw new Error('WebEmulatorEngine indisponible sur Android'); }",
    '}',
    '',
  ].join('\n'),
  '\0serom-android-stub:webDemos': 'export const WEB_DEMO_GAMES = [];\n',
};

/**
 * Exclut du build Capacitor Android (`VITE_TARGET=android`) les modules strictement Web :
 * - `7z-wasm` (remplacé par Apache Commons Compress en Kotlin natif)
 * - `nostalgist` / `webEngine.ts` (remplacé par LibretroDroid C++ ARM64 natif)
 * - `WebLandingPage.tsx`, `landing.css`, `webRoutes.ts` (site vitrine & SEO `serom.app`)
 * - `webDemos.ts` (cartouches Homebrew de démo réservées à `serom.app/play`)
 */
function excludeWebOnlyForAndroid(): Plugin {
  const androidArchiveStub = path.resolve(
    process.cwd(),
    'src/utils/archive7z.android.ts'
  );
  return {
    name: 'serom-exclude-web-only-android',
    enforce: 'pre',
    resolveId(source, importer) {
      const normImporter = importer ? importer.replace(/\\/g, '/') : '';
      if (
        (source === './archive7z' &&
          normImporter.endsWith('/src/utils/romParser.ts')) ||
        source === '7z-wasm' ||
        source.startsWith('7z-wasm/')
      ) {
        return androidArchiveStub;
      }
      if (
        source === './components/WebLandingPage' ||
        source.endsWith('/components/WebLandingPage') ||
        source.endsWith('/components/WebLandingPage.tsx')
      ) {
        return '\0serom-android-stub:WebLandingPage';
      }
      if (
        source === './components/WebGuidePage' ||
        source.endsWith('/components/WebGuidePage') ||
        source.endsWith('/components/WebGuidePage.tsx')
      ) {
        return '\0serom-android-stub:WebGuidePage';
      }
      if (
        source === './data/webGuides' ||
        source === '../data/webGuides' ||
        source.endsWith('/data/webGuides') ||
        source.endsWith('/data/webGuides.ts')
      ) {
        return '\0serom-android-stub:webGuides';
      }
      if (
        source === './styles/guides.css' ||
        source.endsWith('/styles/guides.css')
      ) {
        return '\0serom-android-stub:guides.css';
      }
      if (
        source === './components/WebSkinsHubPage' ||
        source.endsWith('/components/WebSkinsHubPage') ||
        source.endsWith('/components/WebSkinsHubPage.tsx')
      ) {
        return '\0serom-android-stub:WebSkinsHubPage';
      }
      if (
        source === './WebCatalogSkinPicker' ||
        source === './components/WebCatalogSkinPicker' ||
        source.endsWith('/components/WebCatalogSkinPicker') ||
        source.endsWith('/components/WebCatalogSkinPicker.tsx')
      ) {
        return '\0serom-android-stub:WebCatalogSkinPicker';
      }
      if (
        source === './styles/landing.css' ||
        source.endsWith('/styles/landing.css')
      ) {
        return '\0serom-android-stub:landing.css';
      }
      if (
        source === './styles/skinsHub.css' ||
        source.endsWith('/styles/skinsHub.css')
      ) {
        return '\0serom-android-stub:skinsHub.css';
      }
      if (
        source === '../skins/seromSkinBuilder' ||
        source === './skins/seromSkinBuilder' ||
        source.endsWith('/skins/seromSkinBuilder') ||
        source.endsWith('/skins/seromSkinBuilder.ts')
      ) {
        return '\0serom-android-stub:seromSkinBuilder';
      }
      if (
        source === '../skins/webSkinSecurity' ||
        source === './skins/webSkinSecurity' ||
        source.endsWith('/skins/webSkinSecurity') ||
        source.endsWith('/skins/webSkinSecurity.ts')
      ) {
        return '\0serom-android-stub:webSkinSecurity';
      }
      if (
        source === '../skins/webSkinStore' ||
        source === './skins/webSkinStore' ||
        source.endsWith('/skins/webSkinStore') ||
        source.endsWith('/skins/webSkinStore.ts')
      ) {
        return '\0serom-android-stub:webSkinStore';
      }
      if (
        source === './utils/webRoutes' ||
        source.endsWith('/utils/webRoutes')
      ) {
        return '\0serom-android-stub:webRoutes';
      }
      if (
        (source === './webEngine' && normImporter.includes('/src/emulator/')) ||
        source.endsWith('/emulator/webEngine') ||
        source === 'nostalgist' ||
        source.startsWith('nostalgist/')
      ) {
        return '\0serom-android-stub:webEngine';
      }
      if (
        source === './data/webDemos' ||
        source === '../data/webDemos' ||
        source.endsWith('/data/webDemos')
      ) {
        return '\0serom-android-stub:webDemos';
      }
      return null;
    },
    load(id) {
      return ANDROID_VIRTUAL_STUBS[id] ?? null;
    },
  };
}

/**
 * Génère un `index.html` minimal pour le WebView Android : retire tout le bloc SEO
 * (meta description, robots, canonical, hreflang, Open Graph, Twitter Card, JSON-LD)
 * et les balises purement navigateur/site vitrine.
 */
function stripSeoHtmlForAndroid(): Plugin {
  return {
    name: 'serom-strip-seo-html-android',
    transformIndexHtml(html) {
      return html
        .replace(/\r\n/g, '\n')
        .replace(/<!--\s*SEO:START\s*-->[\s\S]*?<!--\s*SEO:END\s*-->/g, '')
        .replace(/[ \t]*<meta\s+name="apple-mobile-web-app-[^>]*>\n?/g, '')
        .replace(/[ \t]*<link\s+rel="(?:icon|apple-touch-icon)"[^>]*>\n?/g, '')
        .replace(/<title>[\s\S]*?<\/title>/i, '<title>SéROM</title>')
        .replace(/\n{3,}/g, '\n\n');
    },
  };
}

/**
 * Retire du bundle Capacitor Android les ressources strictement réservées au site
 * vitrine Cloudflare (démos Web Homebrew, vidéos promo MP4, image OG, robots.txt, sitemap.xml).
 */
function stripWebOnlyAssetsForAndroid(): Plugin {
  return {
    name: 'serom-strip-web-assets-android',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      for (const rel of ['demos', 'media', 'favicon.svg', 'og-serom.jpg', 'robots.txt', 'sitemap.xml']) {
        const target = path.join(distDir, rel);
        if (fs.existsSync(target)) {
          fs.rmSync(target, { recursive: true, force: true });
        }
      }
    },
  };
}

export default defineConfig({
  define: {
    __SEROM_ANDROID__: JSON.stringify(isAndroidBuild),
  },
  plugins: [
    ...(isAndroidBuild ? [excludeWebOnlyForAndroid(), stripSeoHtmlForAndroid()] : []),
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
