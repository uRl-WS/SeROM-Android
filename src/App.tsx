/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { GameOptionsDialog } from './components/GameOptionsDialog';
import { LibraryView } from './components/LibraryView';
import { PlayerView } from './components/PlayerView';
import { SettingsDialog, type SettingsPageId } from './components/SettingsDialog';
import { SplashIntroOverlay } from './components/SplashIntroOverlay';
import { WebLandingPage } from './components/WebLandingPage';
import { I18nProvider, useI18n } from './i18n';
import {
  SeromStorage,
  exitAndroidApp,
  exportBinaryFile,
  isNativeAndroid,
  setNativeImmersiveMode,
  setNativeStatusBarTheme,
  subscribeAndroidBackButton,
} from './platform/nativeBridge';
import {
  DEFAULT_SETTINGS,
  addRom,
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
  saveSram,
  toggleRomFavorite,
  updateRomMetadata,
} from './storage/db';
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
import {
  imageFileToCoverDataUrl,
  normalizeImportedSram,
  parseImportedRomFile,
} from './utils/romParser';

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
  try {
    const saved = localStorage.getItem('serom-language');
    if (saved === 'fr' || saved === 'en') return saved;
  } catch {
    // Ignorer
  }
  return 'system';
}

function readInitialWebView(): 'landing' | 'emulator' {
  if (isNativeAndroid()) return 'emulator';
  if (typeof window === 'undefined') return 'landing';
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  if (
    path.startsWith('/play') ||
    path.startsWith('/app') ||
    params.get('mode') === 'play'
  ) {
    return 'emulator';
  }
  return 'landing';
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
  const { t } = useI18n();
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
  const [webView, setWebView] = useState<'landing' | 'emulator'>(
    readInitialWebView
  );
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isNativeAndroid()) return;
    const onPopState = () => {
      setWebView(readInitialWebView());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateWebView = useCallback((next: 'landing' | 'emulator') => {
    if (isNativeAndroid()) return;
    setWebView(next);
    const targetPath = next === 'emulator' ? '/play' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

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
            lastError =
              err instanceof Error ? err.message : t.toasts.importError;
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
      } else if (lastError) {
        notify(lastError, 4800);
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

  const handleImportSram = async (romId: string, file: File) => {
    const normalized = await normalizeImportedSram(file);
    const updatedAt = await saveSram(romId, normalized);
    const current = roms.find((r) => r.id === romId);
    if (current && updatedAt) {
      syncUpdatedRom({ ...current, hasSram: true, sramUpdatedAt: updatedAt });
      notify(t.toasts.sramImported);
    }
  };

  const handleExportSram = async (rom: RomMetadata) => {
    const sram = await getSram(rom.id);
    if (!sram) {
      notify(t.toasts.sramNoneToExport);
      return;
    }
    const baseName = rom.fileName.replace(
      /\.(gb|gbc|gba|nds|nes|sfc|smc|md|gen|smd|gg|z64|n64|v64)$/i,
      ''
    );
    await exportBinaryFile(
      sram,
      `${baseName}.sav`,
      'application/octet-stream',
      t.toasts.sramShareTitle
    );
    notify(
      isNativeAndroid() ? t.toasts.sramReadyToShare : t.toasts.sramExported
    );
  };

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
        onChangeLanguage={(language) => onUpdateSettings({ language })}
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
            setActiveRom(null);
            setLaunchSaveState(null);
            setLaunchSkipAutoResume(false);
            void Promise.all([listRoms(), listSaveStateCountsByRom()]).then(
              ([nextRoms, nextCounts]) => {
                setRoms(nextRoms);
                setSaveStateCounts(nextCounts);
              }
            );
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
        biosStatus={biosStatus}
        missingCoversCount={roms.filter((r) => !r.coverDataUrl).length}
        onChange={onUpdateSettings}
        onFetchMissingCovers={handleFetchMissingCovers}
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
          setLaunchSaveState(null);
          setLaunchSkipAutoResume(Boolean(opts?.skipAutoResume));
          setActiveRom(rom);
        }}
        onPlayFromState={(rom, entry) => {
          playUiTone(settings.soundEffectsEnabled, 'inject');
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
        onImportSram={handleImportSram}
        onExportSram={handleExportSram}
        onDelete={handleDeleteRom}
        onNotify={notify}
      />

      {toast && (
        <div className="serom-toast" role="status" aria-live="polite">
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
          listRoms(),
          loadSettings(),
          getBiosStatus(),
          listSaveStateCountsByRom(),
        ]);
      setInitialRoms(loadedRoms);
      setSettings(loadedSettings);
      setInitialBios(loadedBios);
      setInitialCounts(loadedCounts);
      applyColorSchemeMeta(loadedSettings.colorScheme);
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
