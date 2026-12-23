/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import type { ResolvedLanguage } from '../types/serom';
import { useI18n } from './index';
import { LANDING_EN } from './landing.en';
import { LANDING_FR } from './landing.fr';
import type { LandingTranslationCatalog } from './types';

const LANDING_CATALOGS: Record<ResolvedLanguage, LandingTranslationCatalog> = {
  fr: LANDING_FR,
  en: LANDING_EN,
};

export function getLandingCatalog(
  lang: ResolvedLanguage
): LandingTranslationCatalog {
  return LANDING_CATALOGS[lang];
}

export function useLandingI18n(): LandingTranslationCatalog {
  const { lang } = useI18n();
  return LANDING_CATALOGS[lang];
}
