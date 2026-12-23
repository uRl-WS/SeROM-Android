/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import { useEffect, useState } from 'react';
import { Check, Download, RefreshCw } from 'lucide-react';
import { SKINS_CATALOG_URL } from '../data/links';
import { CONSOLES } from '../data/shells';
import { useI18n } from '../i18n';
import { isAllowedRemoteSkinUrl } from '../skins/webSkinSecurity';
import type { ConsoleId, InstalledCommunitySkin } from '../types/serom';

interface CatalogSkinEntry {
  id: string;
  name: string;
  author: string;
  consoleId: ConsoleId;
  fileName: string;
  downloadUrl: string;
  previewUrl: string;
  hasPortrait: boolean;
  hasLandscape: boolean;
}

interface WebCatalogSkinPickerProps {
  /** Optionnel : filtre sur une seule console (ex. depuis le Menu Pause en jeu) */
  consoleId?: ConsoleId;
  installedSkin?: InstalledCommunitySkin | null;
  busy?: boolean;
  variant?: 'settings' | 'glass';
  onSelectRemoteSkin: (downloadUrl: string, fileName: string) => Promise<void>;
}

let cachedCatalog: CatalogSkinEntry[] | null = null;

/**
 * Sélecteur compact (Web `serom.app/play` uniquement, exclu du build Android)
 * permettant de choisir en 1 clic un skin de la galerie communautaire `serom.app/skins`
 * pour le tester en direct sur un vrai jeu (1 seul skin actif à la fois).
 */
export function WebCatalogSkinPicker({
  consoleId,
  installedSkin,
  busy = false,
  variant = 'settings',
  onSelectRemoteSkin,
}: WebCatalogSkinPickerProps) {
  const { lang } = useI18n();
  const [items, setItems] = useState<CatalogSkinEntry[]>(() => cachedCatalog ?? []);
  const [loading, setLoading] = useState(() => cachedCatalog === null);
  const [installingId, setInstallingId] = useState<string | null>(null);

  useEffect(() => {
    if (cachedCatalog !== null) return;
    let cancelled = false;
    void fetch(`${SKINS_CATALOG_URL}?t=${Math.floor(Date.now() / 60000)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { skins?: CatalogSkinEntry[] } | null) => {
        if (cancelled) return;
        const list = (Array.isArray(data?.skins) ? data.skins : []).filter(
          (s) =>
            !CONSOLES[s.consoleId]?.androidOnly &&
            isAllowedRemoteSkinUrl(s.downloadUrl) &&
            isAllowedRemoteSkinUrl(s.previewUrl)
        );
        cachedCatalog = list;
        setItems(list);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const visibleItems = consoleId
    ? items.filter((s) => s.consoleId === consoleId)
    : items;

  if (loading) {
    return (
      <div className={`web-catalog-picker is-${variant}`}>
        <span className="web-catalog-picker-status">
          <RefreshCw size={12} className="is-spinning" />
          <span>
            {lang === 'en'
              ? 'Loading serom.app skins…'
              : 'Chargement des skins serom.app…'}
          </span>
        </span>
      </div>
    );
  }

  if (visibleItems.length === 0) {
    return null;
  }

  return (
    <div className={`web-catalog-picker is-${variant}`}>
      <span className="web-catalog-picker-label">
        {lang === 'en'
          ? 'Available on serom.app (1-click test)'
          : 'Skins disponibles sur serom.app (test en 1 clic)'}
      </span>
      <div className="web-catalog-picker-list">
        {visibleItems.map((skin) => {
          const isCurrent =
            installedSkin?.sourceFileName === skin.fileName &&
            installedSkin?.consoleId === skin.consoleId;
          const isLoadingThis = installingId === skin.id;
          return (
            <button
              key={skin.id}
              type="button"
              className={`web-catalog-skin-btn ${isCurrent ? 'is-active' : ''}`}
              disabled={busy || installingId !== null}
              onClick={() => {
                setInstallingId(skin.id);
                void onSelectRemoteSkin(skin.downloadUrl, skin.fileName).finally(
                  () => setInstallingId(null)
                );
              }}
            >
              <img
                src={skin.previewUrl}
                alt={skin.name}
                className="web-catalog-skin-thumb"
                loading="lazy"
                width={120}
                height={68}
              />
              <span className="web-catalog-skin-info">
                <strong>{skin.name}</strong>
                <span>
                  {CONSOLES[skin.consoleId]?.shortName ??
                    skin.consoleId.toUpperCase()}{' '}
                  · {skin.author}
                </span>
              </span>
              <span className="web-catalog-skin-cta">
                {isLoadingThis ? (
                  <RefreshCw size={13} className="is-spinning" />
                ) : isCurrent ? (
                  <Check size={14} />
                ) : (
                  <Download size={13} />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
