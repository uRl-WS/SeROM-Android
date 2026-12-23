/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import type { AppLanguage, ResolvedLanguage } from '../types/serom';
import { APP_EN } from './app.en';
import { APP_FR } from './app.fr';
import type { AppTranslationCatalog } from './types';

export type { AppTranslationCatalog, TranslationCatalog } from './types';

export function resolveAppLanguage(pref: AppLanguage): ResolvedLanguage {
  if (pref === 'fr' || pref === 'en') return pref;
  if (typeof navigator !== 'undefined') {
    const raw =
      (Array.isArray(navigator.languages) && navigator.languages[0]) ||
      navigator.language ||
      'fr';
    return raw.toLowerCase().startsWith('fr') ? 'fr' : 'en';
  }
  return 'fr';
}

const CATALOGS: Record<ResolvedLanguage, AppTranslationCatalog> = {
  fr: APP_FR,
  en: APP_EN,
};

export function getCatalog(lang: ResolvedLanguage): AppTranslationCatalog {
  return CATALOGS[lang];
}

export interface I18nContextValue {
  lang: ResolvedLanguage;
  locale: string;
  t: AppTranslationCatalog;
  formatShortDate: (ts: number) => string;
  formatShortTime: (ts: number) => string;
  formatDuration: (totalSeconds: number) => string;
  formatFileSize: (bytes: number) => string;
}

function buildI18nValue(lang: ResolvedLanguage): I18nContextValue {
  const locale = lang === 'fr' ? 'fr-FR' : 'en-US';
  const t = CATALOGS[lang];

  return {
    lang,
    locale,
    t,
    formatShortDate: (ts: number) =>
      new Date(ts).toLocaleDateString(locale, {
        day: '2-digit',
        month: '2-digit',
      }),
    formatShortTime: (ts: number) =>
      new Date(ts).toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
      }),
    formatDuration: (totalSeconds: number) => {
      if (totalSeconds < 60) return t.common.newBadge;
      const minutes = Math.floor(totalSeconds / 60);
      if (minutes < 60) return `${minutes} min`;
      const hours = Math.floor(minutes / 60);
      const remMin = minutes % 60;
      if (lang === 'fr') {
        return remMin > 0 ? `${hours} h ${remMin}` : `${hours} h`;
      }
      return remMin > 0 ? `${hours}h ${remMin}m` : `${hours}h`;
    },
    formatFileSize: (bytes: number) => {
      if (lang === 'fr') {
        if (bytes < 1024) return `${bytes} o`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
      }
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    },
  };
}

const I18nContext = createContext<I18nContextValue>(buildI18nValue('fr'));

interface I18nProviderProps {
  language: AppLanguage;
  children: ReactNode;
}

export function I18nProvider({ language, children }: I18nProviderProps) {
  const resolved = resolveAppLanguage(language);

  useEffect(() => {
    document.documentElement.lang = resolved;
    try {
      if (language === 'system') {
        localStorage.removeItem('serom-language');
      } else {
        localStorage.setItem('serom-language', language);
      }
    } catch {
      // Ignorer si localStorage est indisponible
    }
  }, [language, resolved]);

  const value = useMemo(() => buildI18nValue(resolved), [resolved]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
