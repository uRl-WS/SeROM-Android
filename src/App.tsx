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
import { WebLandingPage } from './components/WebLandingPage';
import { GOOGLE_PLAY_URL } from './data/links';
import { I18nProvider, useI18n } from './i18n';
import {
  SeromStorage,
  exitAndroidApp,
  isNativeAndroid,
  saveBinaryFile,
  setNativeImmersiveMode,
  setNativeStatusBarTheme,
  subscribeAndroidBackButton,
} from './platform/nativeBridge';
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
  loadSettings,
  registerNativeRom,
  saveBiosFile,
  savePreferredShell,
  saveSettings,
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
  RomMetadata,
  SaveStateEntry,
  ShellThemeId,
} from './types/serom';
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
  if (!isNativeAndroid() && typeof window !== 'undefined') {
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
  if (isNativeAndroid()) return 'emulator';
  if (typeof window === 'undefined') return 'landing';
  return parseWebRoute(window.location.pathname, window.location.search).view;
}

const EMPTY_BIOS_STATUS: BiosStatus = {
  'bios7.bin': false,
  'bios9.bin': false,
  'firmware.bin': false,
};

interface AppShellProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  initialRoms: RomMetadata[];
  initialBios: BiosStatus;
  initialCounts: Record<string, number>;
  libraryReady: boolean;
}

function AppShell({
  settings,
  onUpdateSettings,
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
  const [n64AndroidModalOpen, setN64AndroidModalOpen] = useState(false);
  const n64DialogRef = useRef<HTMLDialogElement>(null);
  const [webView, setWebView] = useState<'landing' | 'emulator'>(
    readInitialWebView
  );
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

  // Ouverture/fermeture propre de la modale native <dialog> N64 sur Web
  useEffect(() => {
    const dialog = n64DialogRef.current;
    if (!dialog) return;
    if (n64AndroidModalOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [n64AndroidModalOpen]);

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
    if (isNativeAndroid()) return;
    syncWebDocumentSeo(webView, lang);
  }, [webView, lang]);

  useEffect(() => {
    if (isNativeAndroid()) return;
    const onPopState = () => {
      const nextRoute = parseWebRoute(
        window.location.pathname,
        window.location.search
      );
      setWebView(nextRoute.view);
      onUpdateSettings({ language: nextRoute.lang });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [onUpdateSettings]);

  const navigateWebView = useCallback(
    (next: WebViewMode) => {
      if (isNativeAndroid()) return;
      setWebView(next);
      const targetPath = buildWebRoutePath(next, lang);
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [lang]
  );

  const handleWebLanguageChange = useCallback(
    (nextLang: AppLanguage) => {
      onUpdateSettings({ language: nextLang });
      if (isNativeAndroid() || typeof window === 'undefined') return;
      if (nextLang === 'fr' || nextLang === 'en') {
        const targetPath = buildWebRoutePath(webView, nextLang);
        if (window.location.pathname !== targetPath) {
          window.history.pushState({}, '', targetPath);
        }
      }
    },
    [onUpdateSettings, webView]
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
      let hitAndroidOnlyN64 = false;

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
            if (err instanceof AndroidOnlyConsoleError && err.consoleId === 'n64') {
              hitAndroidOnlyN64 = true;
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
      } else if (hitAndroidOnlyN64) {
        setN64AndroidModalOpen(true);
      } else if (lastError) {
        notify(lastError, 4800);
      }
      if (importedCount > 0 && hitAndroidOnlyN64) {
        setN64AndroidModalOpen(true);
      }
    },
    [notify, settings.soundEffectsEnabled, settings.autoFetchCovers, t]
  );

  /** Import natif en streaming côté Android (zéro pic RAM pour les ROMs DS et archives .zip/.7z) */
  const handlePickNativeRoms = useCallback(async () => {
    setImportingLabel(t.toasts.androidImporting);
    try {
      const result = await SeromStorage.pickAndImportRoms();
      if (result.cancelled) return;

      let importedCount = 0;
      let restoredCount = 0;
      let alreadyCount = 0;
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
      setImportingLabel(null);
    }
  }, [notify, settings.soundEffectsEnabled, settings.autoFetchCovers, t]);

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

  if (!isNativeAndroid() && webView === 'landing' && !activeRom) {
    return (
      <WebLandingPage
        colorScheme={settings.colorScheme}
        language={settings.language}
        onChangeColorScheme={(scheme) =>
          onUpdateSettings({ colorScheme: scheme })
        }
        onChangeLanguage={handleWebLanguageChange}
        onOpenWebEmulator={() => navigateWebView('emulator')}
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
            isNativeAndroid() ? undefined : () => navigateWebView('landing')
          }
        />
      )}

      <SettingsDialog
        open={settingsOpen}
        page={settingsPage}
        onNavigate={setSettingsPage}
        settings={settings}
        roms={roms}
        biosStatus={biosStatus}
        missingCoversCount={roms.filter((r) => !r.coverDataUrl).length}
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

      {!isNativeAndroid() && (
        <dialog
          ref={n64DialogRef}
          className="web-android-dialog"
          aria-labelledby="n64-android-dialog-title"
          {...({ closedby: 'any' } as Record<string, string>)}
          onClose={() => {
            if (n64DialogRef.current) {
              n64DialogRef.current.returnValue = '';
            }
            setN64AndroidModalOpen(false);
          }}
        >
          <div className="web-android-dialog-head">
            <h1 id="n64-android-dialog-title" className="web-android-dialog-title">
              {t.webCompanion.n64ModalTitle}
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
          <p className="web-android-dialog-body">{t.webCompanion.n64ModalBody}</p>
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
  const [initialRoms, setInitialRoms] = useState<RomMetadata[]>([]);
  const [initialBios, setInitialBios] = useState<BiosStatus>(EMPTY_BIOS_STATUS);
  const [initialCounts, setInitialCounts] = useState<Record<string, number>>({});
  const [libraryReady, setLibraryReady] = useState(false);
  const [showSplashIntro, setShowSplashIntro] = useState(() => isNativeAndroid());

  useEffect(() => {
    void (async () => {
      const [loadedRoms, loadedSettings, loadedBios, loadedCounts] =
        await Promise.all([
          syncRomsSramFlags(),
          loadSettings(),
          getBiosStatus(),
          listSaveStateCountsByRom(),
        ]);
      setInitialRoms(loadedRoms);
      // Sur Web, l'URL canonique (/ vs /en, /play vs /en/play) fait autorité pour la langue
      const syncedSettings: AppSettings =
        !isNativeAndroid() && typeof window !== 'undefined'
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
        !isNativeAndroid() &&
        typeof window !== 'undefined' &&
        (patch.language === 'fr' || patch.language === 'en')
      ) {
        const currentRoute = parseWebRoute(
          window.location.pathname,
          window.location.search
        );
        const targetPath = buildWebRoutePath(currentRoute.view, patch.language);
        if (window.location.pathname !== targetPath) {
          window.history.pushState({}, '', targetPath);
        }
      }
      void saveSettings(next);
      return next;
    });
  }, []);

  return (
    <I18nProvider language={settings.language}>
      <AppShell
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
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
