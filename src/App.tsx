/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { GameOptionsDialog } from './components/GameOptionsDialog';
import { GooglePlayGlyph } from './components/GooglePlayGlyph';
import { LibraryView } from './components/LibraryView';
import { PlayerView } from './components/PlayerView';
import { SettingsDialog, type SettingsPageId } from './components/SettingsDialog';
import { SplashIntroOverlay } from './components/SplashIntroOverlay';
import { WebGuidePage } from './components/WebGuidePage';
import { WebLandingPage } from './components/WebLandingPage';
import { WebSkinsHubPage } from './components/WebSkinsHubPage';
import { GOOGLE_PLAY_URL } from './data/links';
import { CONSOLES } from './data/shells';
import { WEB_DEMO_GAMES, type WebDemoGame } from './data/webDemos';
import { I18nProvider, useI18n } from './i18n';
import {
  SeromStorage,
  exitAndroidApp,
  isNativeAndroid,
  saveBinaryFile,
  setNativeImmersiveMode,
  setNativeKeepScreenOn,
  setNativeStatusBarTheme,
  subscribeAndroidBackButton,
  type LinkedRomFolderInfo,
} from './platform/nativeBridge';
import {
  deleteWebInstalledSkin,
  installWebSkinFromFile,
  installWebSkinFromRemoteUrl,
  loadWebInstalledSkin,
} from './skins/webSkinStore';
import {
  DEFAULT_SETTINGS,
  addRom,
  deleteAllGameSaves,
  deleteBiosFile,
  deleteRom,
  getBiosStatus,
  getSram,
  listRoms,
  listSaveStateCountsByRom,
  loadGamepadConfig,
  loadSettings,
  registerNativeRom,
  removeLinkedFolderRoms,
  saveBiosFile,
  saveGamepadConfig,
  savePreferredShell,
  saveSettings,
  syncLinkedFolderRoms,
  syncRomsSramFlags,
  toggleRomFavorite,
  updateRomMetadata,
} from './storage/db';
import {
  buildSingleGameSramFileName,
  exportSingleGameBackupArchive,
  importSingleGameSave,
  type ExportBackupResult,
  type ImportSingleGameSaveResult,
} from './storage/savesArchive';
import type {
  AppLanguage,
  AppSettings,
  BiosFileName,
  BiosStatus,
  ColorSchemePreference,
  GamepadConfig,
  InstalledCommunitySkin,
  RomMetadata,
  SaveStateEntry,
  ShellThemeId,
} from './types/serom';
import { DEFAULT_GAMEPAD_CONFIG } from './utils/gamepadMapping';
import { playUiTone } from './utils/haptics';
import { lookupRomCover } from './utils/coverLookup';
import { recordSessionAndMaybePromptReview } from './utils/reviewPrompt';
import {
  AndroidOnlyConsoleError,
  imageFileToCoverDataUrl,
  parseImportedRomFile,
} from './utils/romParser';
import {
  buildWebRoutePath,
  parseWebRoute,
  syncWebDocumentSeo,
  type WebGuideSlug,
  type WebViewMode,
} from './utils/webRoutes';

function applyColorSchemeMeta(scheme: ColorSchemePreference): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = scheme === 'system' ? 'light dark' : scheme;
  }
  try {
    if (scheme === 'system') {
      localStorage.removeItem('serom-color-scheme');
    } else {
      localStorage.setItem('serom-color-scheme', scheme);
    }
  } catch {
    // Ignorer si le stockage local est bloqué
  }
  void setNativeStatusBarTheme(scheme);
}

function readInitialLanguagePref(): AppLanguage {
  if (!__SEROM_ANDROID__ && !isNativeAndroid() && typeof window !== 'undefined') {
    return parseWebRoute(window.location.pathname, window.location.search).lang;
  }
  try {
    const saved = localStorage.getItem('serom-language');
    if (saved === 'fr' || saved === 'en') return saved;
  } catch {
    // Ignorer
  }
  return 'system';
}

function readInitialWebView(): WebViewMode {
  if (__SEROM_ANDROID__ || isNativeAndroid()) return 'emulator';
  if (typeof window === 'undefined') return 'landing';
  return parseWebRoute(window.location.pathname, window.location.search).view;
}

function readInitialGuideSlug(): WebGuideSlug {
  if (__SEROM_ANDROID__ || isNativeAndroid()) return 'consoles';
  if (typeof window === 'undefined') return 'consoles';
  return (
    parseWebRoute(window.location.pathname, window.location.search).guideSlug ??
    'consoles'
  );
}

const EMPTY_BIOS_STATUS: BiosStatus = {
  'bios7.bin': false,
  'bios9.bin': false,
  'firmware.bin': false,
  'scph5502.bin': false,
  'scph5501.bin': false,
  'scph5500.bin': false,
  'scph1001.bin': false,
};

const EMPTY_LINKED_FOLDER: LinkedRomFolderInfo = {
  linked: false,
  folderLabel: null,
  folderUri: null,
  writable: false,
};

interface AppShellProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  gamepadConfig: GamepadConfig;
  onUpdateGamepadConfig: (next: GamepadConfig) => void;
  initialRoms: RomMetadata[];
  initialBios: BiosStatus;
  initialCounts: Record<string, number>;
  libraryReady: boolean;
}

function AppShell({
  settings,
  onUpdateSettings,
  gamepadConfig,
  onUpdateGamepadConfig,
  initialRoms,
  initialBios,
  initialCounts,
  libraryReady,
}: AppShellProps) {
  const { t, lang } = useI18n();
  const [roms, setRoms] = useState<RomMetadata[]>(initialRoms);
  const [saveStateCounts, setSaveStateCounts] =
    useState<Record<string, number>>(initialCounts);
  const [biosStatus, setBiosStatus] = useState<BiosStatus>(initialBios);
  const [activeRom, setActiveRom] = useState<RomMetadata | null>(null);
  const [launchSaveState, setLaunchSaveState] = useState<SaveStateEntry | null>(
    null
  );
  const [launchSkipAutoResume, setLaunchSkipAutoResume] = useState(false);
  const [optionsRom, setOptionsRom] = useState<RomMetadata | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsPage, setSettingsPage] = useState<SettingsPageId>('root');
  const [importingLabel, setImportingLabel] = useState<string | null>(null);
  const [linkedFolder, setLinkedFolder] =
    useState<LinkedRomFolderInfo>(EMPTY_LINKED_FOLDER);
  const [scanningFolder, setScanningFolder] = useState(false);
  const [installedSkin, setInstalledSkin] =
    useState<InstalledCommunitySkin | null>(null);
  const [importingSkin, setImportingSkin] = useState(false);
  const webSkinFileInputRef = useRef<HTMLInputElement>(null);
  const [androidOnlyModalConsole, setAndroidOnlyModalConsole] = useState<
    'n64' | 'ps1' | 'psp' | null
  >(null);
  const n64DialogRef = useRef<HTMLDialogElement>(null);
  const [webView, setWebView] = useState<WebViewMode>(readInitialWebView);
  const [guideSlug, setGuideSlug] = useState<WebGuideSlug>(readInitialGuideSlug);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const toastRef = useRef<HTMLDivElement>(null);

  // Place le toast dans le Top Layer natif (popover="manual") pour qu'il reste
  // toujours visible AU-DESSUS des modales <dialog> (Réglages, Fiche jeu, etc.).
  useEffect(() => {
    const el = toastRef.current as
      | (HTMLDivElement & { showPopover?: () => void; hidePopover?: () => void })
      | null;
    if (!el || typeof el.showPopover !== 'function') return;
    if (toast) {
      try {
        if (el.matches(':popover-open')) {
          el.hidePopover?.();
        }
        el.showPopover();
      } catch {
        // Fallback CSS z-index classique si popover indisponible
      }
    }
  }, [toast]);
  const activeSessionStartRef = useRef<number | null>(null);

  // Ouverture/fermeture propre de la modale native <dialog> N64/PS1 sur Web
  useEffect(() => {
    const dialog = n64DialogRef.current;
    if (!dialog) return;
    if (androidOnlyModalConsole) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [androidOnlyModalConsole]);

  // Fallback light-dismiss (clic extérieur) lorsque closedby="any" n'est pas supporté (ex. Safari)
  useEffect(() => {
    const dialog = n64DialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [webView]);

  useEffect(() => {
    if (__SEROM_ANDROID__ || isNativeAndroid()) return;
    syncWebDocumentSeo(webView, lang, guideSlug);
  }, [webView, lang, guideSlug]);

  useEffect(() => {
    if (__SEROM_ANDROID__ || isNativeAndroid()) return;
    const onPopState = () => {
      const nextRoute = parseWebRoute(
        window.location.pathname,
        window.location.search
      );
      setWebView(nextRoute.view);
      if (nextRoute.guideSlug) {
        setGuideSlug(nextRoute.guideSlug);
      }
      onUpdateSettings({ language: nextRoute.lang });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [onUpdateSettings]);

  const navigateWebView = useCallback(
    (next: WebViewMode, nextGuideSlug?: WebGuideSlug) => {
      if (__SEROM_ANDROID__ || isNativeAndroid()) return;
      const targetSlug = nextGuideSlug ?? guideSlug;
      setWebView(next);
      if (nextGuideSlug) {
        setGuideSlug(nextGuideSlug);
      }
      const targetPath = buildWebRoutePath(next, lang, targetSlug);
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [lang, guideSlug]
  );

  const handleWebLanguageChange = useCallback(
    (nextLang: AppLanguage) => {
      onUpdateSettings({ language: nextLang });
      if (__SEROM_ANDROID__ || isNativeAndroid() || typeof window === 'undefined') {
        return;
      }
      if (nextLang === 'fr' || nextLang === 'en') {
        const targetPath = buildWebRoutePath(webView, nextLang, guideSlug);
        if (window.location.pathname !== targetPath) {
          window.history.pushState({}, '', targetPath);
        }
      }
    },
    [onUpdateSettings, webView, guideSlug]
  );

  useEffect(() => {
    setRoms(initialRoms);
  }, [initialRoms]);

  useEffect(() => {
    setBiosStatus(initialBios);
  }, [initialBios]);

  useEffect(() => {
    setSaveStateCounts(initialCounts);
  }, [initialCounts]);

  const notify = useCallback((message: string, durationMs = 3000) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, durationMs);
  }, []);

  const refreshSaveStateCounts = useCallback(async () => {
    setSaveStateCounts(await listSaveStateCountsByRom());
  }, []);

  // Gestion Android sur la bibliothèque : barres système visibles + bouton Retour matériel
  useEffect(() => {
    if (!isNativeAndroid() || activeRom) return;
    void setNativeImmersiveMode(false);
    return subscribeAndroidBackButton(() => {
      if (settingsOpen) {
        if (settingsPage !== 'root') {
          setSettingsPage('root');
        } else {
          setSettingsOpen(false);
        }
        return;
      }
      if (optionsRom) {
        setOptionsRom(null);
        return;
      }
      exitAndroidApp();
    });
  }, [activeRom, settingsOpen, settingsPage, optionsRom]);

  const handleImportBios = async (fileName: BiosFileName, file: File) => {
    await saveBiosFile(fileName, file);
    setBiosStatus(await getBiosStatus());
    playUiTone(settings.soundEffectsEnabled, 'save');
    notify(t.toasts.biosSaved(fileName));
  };

  const handleDeleteBios = async (fileName: BiosFileName) => {
    await deleteBiosFile(fileName);
    setBiosStatus(await getBiosStatus());
    notify(t.toasts.biosRemoved(fileName));
  };

  const handleImportFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      if (list.length === 0) return;

      let importedCount = 0;
      let restoredCount = 0;
      let alreadyCount = 0;
      const newlyAdded: RomMetadata[] = [];
      let lastError: string | null = null;
      let hitAndroidOnlyConsole: 'n64' | 'ps1' | 'psp' | null = null;

      try {
        for (const file of list) {
          const isArchive = /\.(zip|7z)$/i.test(file.name);
          setImportingLabel(
            isArchive
              ? t.toasts.extractingFile(file.name)
              : t.toasts.loadingFile(file.name)
          );
          try {
            const parsed = await parseImportedRomFile(file);
            const result = await addRom({
              title: parsed.title,
              fileName: parsed.fileName,
              consoleId: parsed.consoleId,
              sizeBytes: parsed.romData.byteLength,
              romData: parsed.romData,
              accentHue: parsed.accentHue,
            });
            if (!result.alreadyInLibrary) {
              newlyAdded.push(result.meta);
            } else {
              alreadyCount += 1;
            }
            if (result.restoredSaves) {
              restoredCount += 1;
            }
            importedCount += 1;
          } catch (err) {
            if (
              err instanceof AndroidOnlyConsoleError &&
              (err.consoleId === 'n64' ||
                err.consoleId === 'ps1' ||
                err.consoleId === 'psp')
            ) {
              hitAndroidOnlyConsole = err.consoleId;
            } else {
              lastError =
                err instanceof Error ? err.message : t.toasts.importError;
            }
          }
        }
      } finally {
        setImportingLabel(null);
      }

      if (importedCount > 0) {
        const [refreshed, nextCounts] = await Promise.all([
          listRoms(),
          listSaveStateCountsByRom(),
        ]);
        setRoms(refreshed);
        setSaveStateCounts(nextCounts);
        playUiTone(settings.soundEffectsEnabled, 'inject');
        if (alreadyCount === importedCount) {
          notify(t.toasts.romAlreadyInLibrary);
        } else if (restoredCount > 0) {
          notify(
            importedCount === 1
              ? t.toasts.romAddedRestoredOne
              : t.toasts.romAddedRestoredMany(importedCount),
            3800
          );
        } else {
          notify(
            importedCount === 1
              ? t.toasts.romAddedOne
              : t.toasts.romAddedMany(importedCount)
          );
        }

        if (settings.autoFetchCovers && newlyAdded.length > 0) {
          void (async () => {
            for (const added of newlyAdded) {
              if (added.coverDataUrl) continue;
              const coverDataUrl = await lookupRomCover({
                consoleId: added.consoleId,
                title: added.title,
                fileName: added.fileName,
              });
              if (coverDataUrl) {
                const updated = await updateRomMetadata(added.id, {
                  coverDataUrl,
                });
                if (updated) {
                  setRoms((prev) =>
                    prev.map((r) => (r.id === updated.id ? updated : r))
                  );
                }
              }
            }
          })();
        }
      } else if (hitAndroidOnlyConsole) {
        setAndroidOnlyModalConsole(hitAndroidOnlyConsole);
      } else if (lastError) {
        notify(lastError, 4800);
      }
      if (importedCount > 0 && hitAndroidOnlyConsole) {
        setAndroidOnlyModalConsole(hitAndroidOnlyConsole);
      }
    },
    [notify, settings.soundEffectsEnabled, settings.autoFetchCovers, t]
  );

  /** Import natif en streaming côté Android (zéro pic RAM pour les ROMs DS, PS1 et archives .zip/.7z) */
  const handlePickNativeRoms = useCallback(async () => {
    setImportingLabel(t.toasts.androidImporting);
    void setNativeKeepScreenOn(true);
    const progressListenerPromise = SeromStorage.addListener(
      'importProgress',
      (ev) => {
        setImportingLabel(
          t.romFolder.importProgressLabel(
            ev.fileName,
            ev.percent,
            ev.copiedMb,
            ev.totalMb
          )
        );
      }
    ).catch(() => null);
    try {
      const result = await SeromStorage.pickAndImportRoms();
      if (result.cancelled) return;

      let importedCount = 0;
      let restoredCount = 0;
      let alreadyCount = 0;
      let savedToFolderCount = 0;
      const newlyAdded: RomMetadata[] = [];
      for (const item of result.imported) {
        const registered = await registerNativeRom(item);
        if (!registered.alreadyInLibrary) {
          newlyAdded.push(registered.meta);
        } else {
          alreadyCount += 1;
        }
        if (registered.restoredSaves) {
          restoredCount += 1;
        }
        if (item.savedToLinkedFolder) {
          savedToFolderCount += 1;
        }
        importedCount += 1;
      }

      if (importedCount > 0) {
        const [refreshed, nextCounts] = await Promise.all([
          listRoms(),
          listSaveStateCountsByRom(),
        ]);
        setRoms(refreshed);
        setSaveStateCounts(nextCounts);
        playUiTone(settings.soundEffectsEnabled, 'inject');
        if (alreadyCount === importedCount) {
          notify(t.toasts.romAlreadyInLibrary);
        } else if (restoredCount > 0) {
          notify(
            importedCount === 1
              ? t.toasts.romAddedRestoredOne
              : t.toasts.romAddedRestoredMany(importedCount),
            3800
          );
        } else if (savedToFolderCount > 0 && linkedFolder.folderLabel) {
          notify(
            importedCount === 1
              ? t.romFolder.savedToFolderOne(linkedFolder.folderLabel)
              : t.romFolder.savedToFolderMany(
                  importedCount,
                  linkedFolder.folderLabel
                ),
            3400
          );
        } else {
          notify(
            importedCount === 1
              ? t.toasts.romAddedOne
              : t.toasts.romAddedMany(importedCount)
          );
        }

        if (settings.autoFetchCovers && newlyAdded.length > 0) {
          void (async () => {
            for (const added of newlyAdded) {
              if (added.coverDataUrl) continue;
              const coverDataUrl = await lookupRomCover({
                consoleId: added.consoleId,
                title: added.title,
                fileName: added.fileName,
              });
              if (coverDataUrl) {
                const updated = await updateRomMetadata(added.id, {
                  coverDataUrl,
                });
                if (updated) {
                  setRoms((prev) =>
                    prev.map((r) => (r.id === updated.id ? updated : r))
                  );
                }
              }
            }
          })();
        }
      } else if (result.errors.length > 0) {
        notify(result.errors[0], 4800);
      }
    } catch (err) {
      notify(
        err instanceof Error ? err.message : t.toasts.androidImportError,
        4800
      );
    } finally {
      void setNativeKeepScreenOn(false);
      const handle = await progressListenerPromise;
      await handle?.remove().catch(() => undefined);
      setImportingLabel(null);
    }
  }, [
    notify,
    settings.soundEffectsEnabled,
    settings.autoFetchCovers,
    linkedFolder.folderLabel,
    t,
  ]);

  const fetchCoversInBackground = useCallback(
    (items: RomMetadata[]) => {
      if (!settings.autoFetchCovers || items.length === 0) return;
      void (async () => {
        for (const added of items) {
          if (added.coverDataUrl) continue;
          const coverDataUrl = await lookupRomCover({
            consoleId: added.consoleId,
            title: added.title,
            fileName: added.fileName,
          });
          if (coverDataUrl) {
            const updated = await updateRomMetadata(added.id, { coverDataUrl });
            if (updated) {
              setRoms((prev) =>
                prev.map((r) => (r.id === updated.id ? updated : r))
              );
            }
          }
        }
      })();
    },
    [settings.autoFetchCovers]
  );

  // Au démarrage, recharge le skin communautaire installé (Android natif OU stockage Web IndexedDB)
  useEffect(() => {
    if (isNativeAndroid()) {
      void SeromStorage.getInstalledSkin()
        .then((res) => {
          if (res.installed && res.skin) {
            setInstalledSkin(res.skin);
          }
        })
        .catch(() => undefined);
      return;
    }
    if (!__SEROM_ANDROID__) {
      void loadWebInstalledSkin()
        .then((skin) => {
          if (skin) setInstalledSkin(skin);
        })
        .catch(() => undefined);
    }
  }, []);

  const handleImportCommunitySkin = useCallback(async () => {
    if (importingSkin) return;
    if (!isNativeAndroid()) {
      webSkinFileInputRef.current?.click();
      return;
    }
    setImportingSkin(true);
    try {
      const res = await SeromStorage.pickAndImportSkin();
      if (res.cancelled || !res.skin) return;
      setInstalledSkin(res.skin);
      onUpdateSettings({ useImportedSkin: true });
      playUiTone(settings.soundEffectsEnabled, 'save');
      notify(
        t.skins.importedToast(
          res.skin.name,
          CONSOLES[res.skin.consoleId]?.shortName ?? res.skin.consoleId.toUpperCase()
        )
      );
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : t.skins.importErrorFallback;
      notify(msg, 4200);
    } finally {
      setImportingSkin(false);
    }
  }, [importingSkin, notify, onUpdateSettings, settings.soundEffectsEnabled, t]);

  const handleWebSkinFileSelected = useCallback(
    async (file: File | undefined) => {
      if (!file || importingSkin || __SEROM_ANDROID__ || isNativeAndroid()) return;
      setImportingSkin(true);
      try {
        const { skin } = await installWebSkinFromFile(file);
        setInstalledSkin(skin);
        onUpdateSettings({ useImportedSkin: true });
        playUiTone(settings.soundEffectsEnabled, 'save');
        notify(
          t.skins.importedToast(
            skin.name,
            CONSOLES[skin.consoleId]?.shortName ?? skin.consoleId.toUpperCase()
          )
        );
      } catch (err) {
        const msg =
          err instanceof Error && err.message
            ? err.message
            : t.skins.importErrorFallback;
        notify(msg, 4500);
      } finally {
        setImportingSkin(false);
      }
    },
    [importingSkin, notify, onUpdateSettings, settings.soundEffectsEnabled, t]
  );

  const handleInstallWebCatalogSkin = useCallback(
    async (downloadUrl: string, fileName: string) => {
      if (importingSkin || __SEROM_ANDROID__ || isNativeAndroid()) return;
      setImportingSkin(true);
      try {
        const { skin } = await installWebSkinFromRemoteUrl(downloadUrl, fileName);
        setInstalledSkin(skin);
        onUpdateSettings({ useImportedSkin: true });
        playUiTone(settings.soundEffectsEnabled, 'save');
        notify(
          t.skins.importedToast(
            skin.name,
            CONSOLES[skin.consoleId]?.shortName ?? skin.consoleId.toUpperCase()
          )
        );
      } catch (err) {
        const msg =
          err instanceof Error && err.message
            ? err.message
            : t.skins.importErrorFallback;
        notify(msg, 4500);
      } finally {
        setImportingSkin(false);
      }
    },
    [importingSkin, notify, onUpdateSettings, settings.soundEffectsEnabled, t]
  );

  const handleTestSkinInWebEmulator = useCallback(
    (skin: InstalledCommunitySkin) => {
      if (__SEROM_ANDROID__ || isNativeAndroid()) return;
      setInstalledSkin(skin);
      onUpdateSettings({ useImportedSkin: true });
      navigateWebView('emulator');
      notify(
        t.skins.webActivatedToast(
          skin.name,
          CONSOLES[skin.consoleId]?.shortName ?? skin.consoleId.toUpperCase()
        ),
        4800
      );
    },
    [navigateWebView, notify, onUpdateSettings, t]
  );

  const handleDeleteCommunitySkin = useCallback(async () => {
    try {
      if (isNativeAndroid()) {
        await SeromStorage.deleteInstalledSkin();
      } else if (!__SEROM_ANDROID__) {
        await deleteWebInstalledSkin();
      }
      setInstalledSkin(null);
      playUiTone(settings.soundEffectsEnabled, 'tap');
      notify(t.skins.deletedToast);
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : t.skins.importErrorFallback;
      notify(msg);
    }
  }, [notify, settings.soundEffectsEnabled, t]);

  // Au démarrage Android, récupère le dossier ROM lié et lance une synchronisation silencieuse
  const initialFolderScanDoneRef = useRef(false);
  useEffect(() => {
    if (!isNativeAndroid() || !libraryReady || initialFolderScanDoneRef.current) {
      return;
    }
    initialFolderScanDoneRef.current = true;
    void (async () => {
      try {
        const info = await SeromStorage.getLinkedRomFolder();
        setLinkedFolder(info);
        if (!info.linked) return;
        setScanningFolder(true);
        const scan = await SeromStorage.scanLinkedRomFolder();
        setLinkedFolder({
          linked: scan.linked,
          folderLabel: scan.folderLabel,
          folderUri: scan.folderUri,
          writable: scan.writable,
        });
        if (!scan.linked) return;
        const summary = await syncLinkedFolderRoms(scan.imported);
        const nextCounts = await listSaveStateCountsByRom();
        setRoms(summary.roms);
        setSaveStateCounts(nextCounts);
        fetchCoversInBackground(summary.newlyAdded);
      } catch {
        // Scan silencieux : ignorer si le stockage externe est temporairement indisponible
      } finally {
        setScanningFolder(false);
      }
    })();
  }, [libraryReady, fetchCoversInBackground]);

  const handlePickLinkedRomFolder = useCallback(async () => {
    if (!isNativeAndroid()) return;
    setScanningFolder(true);
    setImportingLabel(t.romFolder.scanningLabel);
    try {
      const res = await SeromStorage.pickLinkedRomFolder();
      if (res.cancelled) return;
      setLinkedFolder({
        linked: res.linked,
        folderLabel: res.folderLabel,
        folderUri: res.folderUri,
        writable: res.writable,
      });
      const summary = await syncLinkedFolderRoms(res.imported);
      const nextCounts = await listSaveStateCountsByRom();
      setRoms(summary.roms);
      setSaveStateCounts(nextCounts);
      playUiTone(settings.soundEffectsEnabled, 'inject');
      const label = res.folderLabel ?? 'ROMs';
      if (res.imported.length === 0 && (res.skippedArchivesCount ?? 0) > 0) {
        notify(
          t.romFolder.skippedArchivesToast(res.skippedArchivesCount ?? 0),
          5600
        );
      } else {
        notify(
          res.imported.length > 0
            ? t.romFolder.linkedToast(label, res.imported.length)
            : t.romFolder.linkedEmptyToast(label),
          3800
        );
      }
      fetchCoversInBackground(summary.newlyAdded);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : t.romFolder.linkError,
        4400
      );
    } finally {
      setScanningFolder(false);
      setImportingLabel(null);
    }
  }, [fetchCoversInBackground, notify, settings.soundEffectsEnabled, t]);

  const handleRefreshLinkedRomFolder = useCallback(async () => {
    if (!isNativeAndroid()) return;
    setScanningFolder(true);
    try {
      const scan = await SeromStorage.scanLinkedRomFolder();
      setLinkedFolder({
        linked: scan.linked,
        folderLabel: scan.folderLabel,
        folderUri: scan.folderUri,
        writable: scan.writable,
      });
      if (!scan.linked) return;
      const summary = await syncLinkedFolderRoms(scan.imported);
      const nextCounts = await listSaveStateCountsByRom();
      setRoms(summary.roms);
      setSaveStateCounts(nextCounts);
      if (summary.addedCount > 0) {
        playUiTone(settings.soundEffectsEnabled, 'inject');
        notify(t.romFolder.refreshedAddedToast(summary.addedCount));
        fetchCoversInBackground(summary.newlyAdded);
      } else if (summary.removedCount > 0) {
        notify(t.romFolder.refreshedRemovedToast(summary.removedCount));
      } else if ((scan.skippedArchivesCount ?? 0) > 0) {
        notify(
          t.romFolder.skippedArchivesToast(scan.skippedArchivesCount ?? 0),
          5600
        );
      } else {
        notify(t.romFolder.refreshedUpToDateToast);
      }
    } catch (err) {
      notify(
        err instanceof Error ? err.message : t.romFolder.linkError,
        4400
      );
    } finally {
      setScanningFolder(false);
    }
  }, [fetchCoversInBackground, notify, settings.soundEffectsEnabled, t]);

  const handleUnlinkRomFolder = useCallback(async () => {
    if (!isNativeAndroid()) return;
    try {
      await SeromStorage.unlinkRomFolder();
      const remaining = await removeLinkedFolderRoms();
      const nextCounts = await listSaveStateCountsByRom();
      setLinkedFolder(EMPTY_LINKED_FOLDER);
      setRoms(remaining);
      setSaveStateCounts(nextCounts);
      notify(t.romFolder.unlinkedToast, 3400);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : t.romFolder.linkError,
        4000
      );
    }
  }, [notify, t]);

  const syncUpdatedRom = useCallback((updated: RomMetadata) => {
    setRoms((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    setOptionsRom((prev) => (prev?.id === updated.id ? updated : prev));
    setActiveRom((prev) => (prev?.id === updated.id ? updated : prev));
  }, []);

  const handleRenameRom = async (romId: string, newTitle: string) => {
    const updated = await updateRomMetadata(romId, { title: newTitle });
    if (updated) {
      syncUpdatedRom(updated);
      notify(t.toasts.titleUpdated);
    }
  };

  const handleToggleFavorite = async (romId: string) => {
    const current = roms.find((r) => r.id === romId);
    if (!current) return;
    const nextFav = !current.isFavorite;
    const updated = await toggleRomFavorite(romId, nextFav);
    if (updated) {
      syncUpdatedRom(updated);
      playUiTone(settings.soundEffectsEnabled, 'save');
    }
  };

  const handleChangeCover = async (romId: string, file: File) => {
    try {
      const dataUrl = await imageFileToCoverDataUrl(file);
      const updated = await updateRomMetadata(romId, { coverDataUrl: dataUrl });
      if (updated) {
        syncUpdatedRom(updated);
        notify(t.toasts.coverUpdated);
      }
    } catch {
      notify(t.toasts.imageNotSupported);
    }
  };

  const handleAutoFetchCover = async (rom: RomMetadata) => {
    const coverDataUrl = await lookupRomCover({
      consoleId: rom.consoleId,
      title: rom.title,
      fileName: rom.fileName,
    });
    if (!coverDataUrl) {
      notify(t.toasts.noCoverFound);
      return;
    }
    const updated = await updateRomMetadata(rom.id, { coverDataUrl });
    if (updated) {
      syncUpdatedRom(updated);
      notify(t.toasts.officialCoverFound);
    }
  };

  const handleFetchMissingCovers = async () => {
    const missing = roms.filter((r) => !r.coverDataUrl);
    if (missing.length === 0) return;
    notify(t.toasts.searchingCovers);
    let found = 0;
    for (const rom of missing) {
      const coverDataUrl = await lookupRomCover({
        consoleId: rom.consoleId,
        title: rom.title,
        fileName: rom.fileName,
      });
      if (coverDataUrl) {
        const updated = await updateRomMetadata(rom.id, { coverDataUrl });
        if (updated) {
          syncUpdatedRom(updated);
          found += 1;
        }
      }
    }
    notify(
      found > 0 ? t.toasts.coversFound(found) : t.toasts.noExtraCoverFound
    );
  };

  const handleRemoveCover = async (romId: string) => {
    const updated = await updateRomMetadata(romId, { coverDataUrl: null });
    if (updated) {
      syncUpdatedRom(updated);
      notify(t.toasts.seromCartridgeRestored);
    }
  };

  const handleChangeRomShell = async (romId: string, shellId: ShellThemeId) => {
    await savePreferredShell(romId, shellId);
    const current = roms.find((r) => r.id === romId);
    if (current) {
      syncUpdatedRom({ ...current, preferredShell: shellId });
      notify(t.toasts.shellAssigned);
    }
  };

  const handleImportGameSave = async (
    romId: string,
    file?: File
  ): Promise<ImportSingleGameSaveResult> => {
    try {
      const res = await importSingleGameSave(romId, file);
      if (res.cancelled) return res;
      const [nextRoms, nextCounts] = await Promise.all([
        syncRomsSramFlags(),
        listSaveStateCountsByRom(),
      ]);
      setRoms(nextRoms);
      setSaveStateCounts(nextCounts);
      const updated = nextRoms.find((r) => r.id === romId);
      if (updated) {
        setOptionsRom((prev) => (prev?.id === romId ? updated : prev));
      }
      playUiTone(settings.soundEffectsEnabled, 'save');
      notify(t.toasts.gameSaveImportedFull(res.sramImported, res.stateCount));
      return res;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : t.v110.savesScreen.archiveError;
      notify(msg, 4200);
      throw err;
    }
  };

  const handleExportGameArchive = async (
    rom: RomMetadata
  ): Promise<ExportBackupResult> => {
    try {
      const res = await exportSingleGameBackupArchive(rom);
      if (!res.cancelled && res.saved) {
        playUiTone(settings.soundEffectsEnabled, 'save');
        notify(
          t.v110.savesScreen.exportSuccess(res.sramCount, res.stateCount)
        );
      }
      return res;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : t.v110.savesScreen.archiveError;
      notify(msg, 4200);
      throw err;
    }
  };

  const handleDeleteAllGameSaves = async (romId: string) => {
    const updated = await deleteAllGameSaves(romId);
    if (updated) {
      syncUpdatedRom(updated);
    }
    await refreshSaveStateCounts();
    notify(t.toasts.gameSavesDeleted);
  };

  const handleExportSram = async (
    rom: RomMetadata
  ): Promise<{ saved: boolean; cancelled: boolean; displayName?: string }> => {
    const sram = await getSram(rom.id);
    if (!sram) {
      notify(t.toasts.sramNoneToExport);
      return { saved: false, cancelled: true };
    }
    const fileName = buildSingleGameSramFileName(rom.consoleId, rom.title);
    // MIME non générique pour empêcher Android ACTION_CREATE_DOCUMENT d'étiqueter/suffixer le .sav en .bin
    const saved = await saveBinaryFile(
      sram,
      fileName,
      isNativeAndroid() ? 'application/x-sram-save' : 'application/octet-stream'
    );
    if (!saved.cancelled && saved.saved) {
      playUiTone(settings.soundEffectsEnabled, 'save');
      notify(
        isNativeAndroid() ? t.toasts.sramReadyToShare : t.toasts.sramExported
      );
    }
    return saved;
  };

  const handleSavesRestored = useCallback(async () => {
    const [nextRoms, nextCounts] = await Promise.all([
      syncRomsSramFlags(),
      listSaveStateCountsByRom(),
    ]);
    setRoms(nextRoms);
    setSaveStateCounts(nextCounts);
    setOptionsRom((prev) =>
      prev ? (nextRoms.find((r) => r.id === prev.id) ?? null) : null
    );
  }, []);

  const handleDeleteRom = async (
    romId: string,
    options?: { keepSaves?: boolean }
  ) => {
    const keepSaves = options?.keepSaves ?? true;
    const target = roms.find((r) => r.id === romId);
    const hadSaves =
      Boolean(target?.hasSram) || (saveStateCounts[romId] ?? 0) > 0;
    await deleteRom(romId, { keepSaves });
    setRoms((prev) => prev.filter((r) => r.id !== romId));
    void refreshSaveStateCounts();
    notify(
      keepSaves && hadSaves
        ? t.toasts.romRemovedKeptSaves
        : t.toasts.romRemoved
    );
  };

  /** Charge les 2 jeux Homebrew libres sur la version Web (`serom.app/play`) et lance immédiatement celui choisi. */
  const handleLaunchWebDemo = useCallback(
    async (demo: WebDemoGame) => {
      if (__SEROM_ANDROID__ || isNativeAndroid()) return;
      setImportingLabel(t.webDemos.loadingDemo(demo.title));
      try {
        const toLoad =
          WEB_DEMO_GAMES.length > 0 ? WEB_DEMO_GAMES : [demo];
        const fetched = await Promise.all(
          toLoad.map(async (item) => {
            const res = await fetch(item.url);
            if (!res.ok) {
              throw new Error(`HTTP ${res.status}`);
            }
            return { item, romData: await res.arrayBuffer() };
          })
        );
        // Insertion séquentielle (zéro concurrence sur library-index), jeu choisi en dernier pour rester en tête de Récents
        const ordered = [
          ...fetched.filter((entry) => entry.item.id !== demo.id),
          ...fetched.filter((entry) => entry.item.id === demo.id),
        ];
        let selectedMeta: RomMetadata | null = null;
        for (const { item, romData } of ordered) {
          const result = await addRom({
            title: item.title,
            fileName: item.fileName,
            consoleId: item.consoleId,
            sizeBytes: romData.byteLength,
            romData,
            accentHue: item.accentHue,
          });
          if (item.id === demo.id) {
            selectedMeta = result.meta;
          }
        }
        const [refreshed, nextCounts] = await Promise.all([
          listRoms(),
          listSaveStateCountsByRom(),
        ]);
        setRoms(refreshed);
        setSaveStateCounts(nextCounts);
        if (selectedMeta) {
          playUiTone(settings.soundEffectsEnabled, 'inject');
          activeSessionStartRef.current = Date.now();
          setLaunchSaveState(null);
          setLaunchSkipAutoResume(false);
          setActiveRom(selectedMeta);
        }
      } catch {
        notify(t.webDemos.loadError, 4000);
      } finally {
        setImportingLabel(null);
      }
    },
    [notify, settings.soundEffectsEnabled, t]
  );

  if (!__SEROM_ANDROID__ && !isNativeAndroid() && webView === 'landing' && !activeRom) {
    return (
      <WebLandingPage
        colorScheme={settings.colorScheme}
        language={settings.language}
        onChangeColorScheme={(scheme) =>
          onUpdateSettings({ colorScheme: scheme })
        }
        onChangeLanguage={handleWebLanguageChange}
        onOpenWebEmulator={() => navigateWebView('emulator')}
        onOpenSkinsHub={() => navigateWebView('skins')}
        onOpenGuide={(slug) => navigateWebView('guide', slug)}
      />
    );
  }

  if (!__SEROM_ANDROID__ && !isNativeAndroid() && webView === 'guide' && !activeRom) {
    return (
      <WebGuidePage
        slug={guideSlug}
        colorScheme={settings.colorScheme}
        language={settings.language}
        onChangeColorScheme={(scheme) =>
          onUpdateSettings({ colorScheme: scheme })
        }
        onChangeLanguage={handleWebLanguageChange}
        onNavigateLanding={() => navigateWebView('landing')}
        onOpenWebEmulator={() => navigateWebView('emulator')}
        onOpenSkinsHub={() => navigateWebView('skins')}
        onOpenGuide={(slug) => navigateWebView('guide', slug)}
      />
    );
  }

  if (!__SEROM_ANDROID__ && !isNativeAndroid() && webView === 'skins' && !activeRom) {
    return (
      <WebSkinsHubPage
        colorScheme={settings.colorScheme}
        language={settings.language}
        onChangeColorScheme={(scheme) =>
          onUpdateSettings({ colorScheme: scheme })
        }
        onChangeLanguage={handleWebLanguageChange}
        onNavigateLanding={() => navigateWebView('landing')}
        onOpenWebEmulator={() => navigateWebView('emulator')}
        onTestSkinInWebEmulator={handleTestSkinInWebEmulator}
      />
    );
  }

  return (
    <>
      {activeRom ? (
        <PlayerView
          rom={activeRom}
          initialSaveState={launchSaveState}
          skipAutoResume={launchSkipAutoResume}
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          gamepadConfig={gamepadConfig}
          onUpdateGamepadConfig={onUpdateGamepadConfig}
          installedSkin={installedSkin}
          importingSkin={importingSkin}
          onImportCommunitySkin={handleImportCommunitySkin}
          onInstallWebCatalogSkin={
            !__SEROM_ANDROID__ && !isNativeAndroid()
              ? handleInstallWebCatalogSkin
              : undefined
          }
          onDeleteCommunitySkin={handleDeleteCommunitySkin}
          onRomUpdated={syncUpdatedRom}
          onNotify={notify}
          onExit={() => {
            const startedAt = activeSessionStartRef.current;
            activeSessionStartRef.current = null;
            const sessionSeconds =
              startedAt !== null
                ? Math.floor((Date.now() - startedAt) / 1000)
                : 0;

            setActiveRom(null);
            setLaunchSaveState(null);
            setLaunchSkipAutoResume(false);
            void Promise.all([listRoms(), listSaveStateCountsByRom()]).then(
              ([nextRoms, nextCounts]) => {
                setRoms(nextRoms);
                setSaveStateCounts(nextCounts);
              }
            );

            if (sessionSeconds > 0 && isNativeAndroid()) {
              window.setTimeout(() => {
                void recordSessionAndMaybePromptReview(sessionSeconds);
              }, 800);
            }
          }}
        />
      ) : (
        <LibraryView
          roms={roms}
          isReady={libraryReady}
          saveStateCounts={saveStateCounts}
          hapticsEnabled={settings.hapticsEnabled}
          importingLabel={importingLabel}
          onImportFiles={handleImportFiles}
          onPickNativeRoms={isNativeAndroid() ? handlePickNativeRoms : undefined}
          linkedFolder={isNativeAndroid() ? linkedFolder : undefined}
          scanningFolder={scanningFolder}
          onPickLinkedRomFolder={
            isNativeAndroid() ? handlePickLinkedRomFolder : undefined
          }
          onRefreshLinkedFolder={
            isNativeAndroid() ? handleRefreshLinkedRomFolder : undefined
          }
          onLaunchRom={(rom) => {
            playUiTone(settings.soundEffectsEnabled, 'inject');
            activeSessionStartRef.current = Date.now();
            setLaunchSaveState(null);
            setLaunchSkipAutoResume(false);
            setActiveRom(rom);
          }}
          onOpenOptions={setOptionsRom}
          onOpenSettings={() => {
            setSettingsPage('root');
            setSettingsOpen(true);
          }}
          onOpenConsolesInfo={() => {
            setSettingsPage('consoles');
            setSettingsOpen(true);
          }}
          onOpenFaq={() => {
            setSettingsPage('faq');
            setSettingsOpen(true);
          }}
          onOpenGamepad={() => {
            setSettingsPage('gamepad');
            setSettingsOpen(true);
          }}
          onBackToOverview={
            __SEROM_ANDROID__ || isNativeAndroid()
              ? undefined
              : () => navigateWebView('landing')
          }
          onLaunchWebDemo={
            __SEROM_ANDROID__ || isNativeAndroid()
              ? undefined
              : handleLaunchWebDemo
          }
        />
      )}

      <SettingsDialog
        open={settingsOpen}
        page={settingsPage}
        onNavigate={setSettingsPage}
        settings={settings}
        gamepadConfig={gamepadConfig}
        onUpdateGamepadConfig={onUpdateGamepadConfig}
        roms={roms}
        biosStatus={biosStatus}
        missingCoversCount={roms.filter((r) => !r.coverDataUrl).length}
        linkedFolder={isNativeAndroid() ? linkedFolder : undefined}
        scanningFolder={scanningFolder}
        onPickLinkedRomFolder={
          isNativeAndroid() ? handlePickLinkedRomFolder : undefined
        }
        onRefreshLinkedFolder={
          isNativeAndroid() ? handleRefreshLinkedRomFolder : undefined
        }
        onUnlinkRomFolder={
          isNativeAndroid() ? handleUnlinkRomFolder : undefined
        }
        installedSkin={installedSkin}
        importingSkin={importingSkin}
        onImportCommunitySkin={handleImportCommunitySkin}
        onInstallWebCatalogSkin={
          !__SEROM_ANDROID__ && !isNativeAndroid()
            ? handleInstallWebCatalogSkin
            : undefined
        }
        onDeleteCommunitySkin={handleDeleteCommunitySkin}
        onChange={onUpdateSettings}
        onFetchMissingCovers={handleFetchMissingCovers}
        onSavesRestored={handleSavesRestored}
        onImportBios={handleImportBios}
        onDeleteBios={handleDeleteBios}
        onNotify={notify}
        onClose={() => setSettingsOpen(false)}
      />

      <GameOptionsDialog
        rom={optionsRom}
        defaultShell={settings.defaultShell}
        autoSaveEnabled={settings.autoSaveEnabled}
        onClose={() => setOptionsRom(null)}
        onPlay={(rom, opts) => {
          playUiTone(settings.soundEffectsEnabled, 'inject');
          activeSessionStartRef.current = Date.now();
          setLaunchSaveState(null);
          setLaunchSkipAutoResume(Boolean(opts?.skipAutoResume));
          setActiveRom(rom);
        }}
        onPlayFromState={(rom, entry) => {
          playUiTone(settings.soundEffectsEnabled, 'inject');
          activeSessionStartRef.current = Date.now();
          setLaunchSaveState(entry);
          setLaunchSkipAutoResume(false);
          setActiveRom(rom);
        }}
        onSaveStatesChanged={() => {
          void refreshSaveStateCounts();
        }}
        onRename={handleRenameRom}
        onToggleFavorite={handleToggleFavorite}
        onChangeCover={handleChangeCover}
        onAutoFetchCover={handleAutoFetchCover}
        onRemoveCover={handleRemoveCover}
        onChangeShell={handleChangeRomShell}
        onImportGameSave={handleImportGameSave}
        onExportGameArchive={handleExportGameArchive}
        onExportSram={handleExportSram}
        onDeleteAllSaves={handleDeleteAllGameSaves}
        onDelete={handleDeleteRom}
        onNotify={notify}
      />

      {!__SEROM_ANDROID__ && !isNativeAndroid() && (
        <dialog
          ref={n64DialogRef}
          className="web-android-dialog"
          aria-labelledby="n64-android-dialog-title"
          {...({ closedby: 'any' } as Record<string, string>)}
          onClose={() => {
            if (n64DialogRef.current) {
              n64DialogRef.current.returnValue = '';
            }
            setAndroidOnlyModalConsole(null);
          }}
        >
          <div className="web-android-dialog-head">
            <h1 id="n64-android-dialog-title" className="web-android-dialog-title">
              {androidOnlyModalConsole === 'psp'
                ? t.webCompanion.pspModalTitle
                : androidOnlyModalConsole === 'ps1'
                  ? t.webCompanion.ps1ModalTitle
                  : t.webCompanion.n64ModalTitle}
            </h1>
            <form method="dialog">
              <button
                type="submit"
                value="close"
                className="web-android-dialog-close"
                aria-label={t.common.closeWindow}
              >
                <X size={16} />
              </button>
            </form>
          </div>
          <p className="web-android-dialog-body">
            {androidOnlyModalConsole === 'psp'
              ? t.webCompanion.pspModalBody
              : androidOnlyModalConsole === 'ps1'
                ? t.webCompanion.ps1ModalBody
                : t.webCompanion.n64ModalBody}
          </p>
          <div className="web-android-dialog-actions">
            <a
              href={GOOGLE_PLAY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="landing-cta-primary"
            >
              <GooglePlayGlyph size={18} />
              <span>{t.webCompanion.getAndroidApp}</span>
            </a>
            <form method="dialog">
              <button
                type="submit"
                value="dismiss"
                className="landing-cta-secondary"
                autoFocus
              >
                {t.webCompanion.n64ModalClose}
              </button>
            </form>
          </div>
        </dialog>
      )}

      {!__SEROM_ANDROID__ && !isNativeAndroid() && (
        <input
          ref={webSkinFileInputRef}
          type="file"
          accept=".seromskin,.deltaskin,.manicskin,.gammaskin,.zip"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            void handleWebSkinFileSelected(file);
          }}
        />
      )}

      {toast && (
        <div
          ref={toastRef}
          className="serom-toast"
          role="status"
          aria-live="polite"
          {...({ popover: 'manual' } as Record<string, string>)}
        >
          <span className="serom-toast-dot" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}
    </>
  );
}

export function App() {
  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...DEFAULT_SETTINGS,
    language: readInitialLanguagePref(),
  }));
  const [gamepadConfig, setGamepadConfig] = useState<GamepadConfig>(
    DEFAULT_GAMEPAD_CONFIG
  );
  const [initialRoms, setInitialRoms] = useState<RomMetadata[]>([]);
  const [initialBios, setInitialBios] = useState<BiosStatus>(EMPTY_BIOS_STATUS);
  const [initialCounts, setInitialCounts] = useState<Record<string, number>>({});
  const [libraryReady, setLibraryReady] = useState(false);
  const [showSplashIntro, setShowSplashIntro] = useState(() => isNativeAndroid());

  useEffect(() => {
    void (async () => {
      const [
        loadedRoms,
        loadedSettings,
        loadedGamepadConfig,
        loadedBios,
        loadedCounts,
      ] = await Promise.all([
        syncRomsSramFlags(),
        loadSettings(),
        loadGamepadConfig(),
        getBiosStatus(),
        listSaveStateCountsByRom(),
      ]);
      setInitialRoms(loadedRoms);
      setGamepadConfig(loadedGamepadConfig);
      // Sur Web, l'URL canonique (/ vs /en, /play vs /en/play) fait autorité pour la langue
      const syncedSettings: AppSettings =
        !__SEROM_ANDROID__ && !isNativeAndroid() && typeof window !== 'undefined'
          ? {
              ...loadedSettings,
              language: parseWebRoute(
                window.location.pathname,
                window.location.search
              ).lang,
            }
          : loadedSettings;
      setSettings(syncedSettings);
      setInitialBios(loadedBios);
      setInitialCounts(loadedCounts);
      applyColorSchemeMeta(syncedSettings.colorScheme);
      setLibraryReady(true);
    })();

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'serom-color-scheme') {
        const next: ColorSchemePreference =
          e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'system';
        applyColorSchemeMeta(next);
        setSettings((prev) => ({ ...prev, colorScheme: next }));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if (patch.colorScheme !== undefined) {
        applyColorSchemeMeta(patch.colorScheme);
      }
      if (
        !__SEROM_ANDROID__ &&
        !isNativeAndroid() &&
        typeof window !== 'undefined' &&
        (patch.language === 'fr' || patch.language === 'en')
      ) {
        const currentRoute = parseWebRoute(
          window.location.pathname,
          window.location.search
        );
        const targetPath = buildWebRoutePath(
          currentRoute.view,
          patch.language,
          currentRoute.guideSlug
        );
        if (window.location.pathname !== targetPath) {
          window.history.pushState({}, '', targetPath);
        }
      }
      void saveSettings(next);
      return next;
    });
  }, []);

  const handleUpdateGamepadConfig = useCallback((next: GamepadConfig) => {
    setGamepadConfig(next);
    void saveGamepadConfig(next);
  }, []);

  return (
    <I18nProvider language={settings.language}>
      <AppShell
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        gamepadConfig={gamepadConfig}
        onUpdateGamepadConfig={handleUpdateGamepadConfig}
        initialRoms={initialRoms}
        initialBios={initialBios}
        initialCounts={initialCounts}
        libraryReady={libraryReady}
      />
      {showSplashIntro && (
        <SplashIntroOverlay
          ready={libraryReady}
          onFinished={() => setShowSplashIntro(false)}
        />
      )}
    </I18nProvider>
  );
}
