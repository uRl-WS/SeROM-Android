/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 */

/**
 * Identifiant SKU unique prévu pour l'achat non-consommable Google Play Billing
 * (zéro publicité, zéro abonnement).
 */
export const SEROM_PRO_SKU = 'serom_pro_pack';

export type ProFeatureId =
  | 'google-drive-sync'
  | 'rewind'
  | 'button-hold-turbo'
  | 'cheats'
  | 'hd-shaders'
  | 'pro-shells'
  | 'alt-app-icon';

export interface ProFeatureDescriptor {
  id: ProFeatureId;
  title: string;
  description: string;
}

export const SEROM_PRO_FEATURES: readonly ProFeatureDescriptor[] = [
  {
    id: 'google-drive-sync',
    title: 'Synchronisation Google Drive',
    description:
      'Synchronise automatiquement vos sauvegardes .sav et instantanés entre Android et Web.',
  },
  {
    id: 'rewind',
    title: 'Rembobinage en temps réel',
    description:
      'Revenez en arrière sur les dernières secondes de jeu d’un simple geste.',
  },
  {
    id: 'button-hold-turbo',
    title: 'Maintien de touche & Turbo',
    description:
      'Verrouillez un bouton ou activez la cadence rapide sur les touches de votre choix.',
  },
  {
    id: 'cheats',
    title: 'Codes de triche',
    description:
      'Support des codes Action Replay, GameShark et Game Genie directement en jeu.',
  },
  {
    id: 'hd-shaders',
    title: 'Shaders HD avancés',
    description:
      'Rendus matériels CRT, xBRZ et LCD 3× accélérés par OpenGL ES.',
  },
  {
    id: 'pro-shells',
    title: 'Coques & thèmes exclusifs',
    description:
      'Collection étendue de coques néo-rétro translucides et éditions limitées.',
  },
  {
    id: 'alt-app-icon',
    title: 'Icônes d’application alternatives',
    description:
      'Personnalisez l’icône SéROM sur votre écran d’accueil (dont édition Dorée).',
  },
];

export interface ProOfferDetails {
  sku: string;
  available: boolean;
  formattedPrice: string | null;
}

export interface EntitlementState {
  proUnlocked: boolean;
  source: 'free' | 'play-billing';
}

/**
 * Contrat d'accès aux droits Pack SéROM Pro.
 * L'adaptateur Android Google Play Billing Library v7+ viendra implémenter
 * cette interface sans modifier l'UI ni le cœur de l'application.
 */
export interface EntitlementService {
  getState(): Promise<EntitlementState>;
  hasFeature(feature: ProFeatureId): Promise<boolean>;
  getOfferDetails(): Promise<ProOfferDetails>;
  purchasePro(): Promise<EntitlementState>;
  restorePurchases(): Promise<EntitlementState>;
}

/**
 * Contrat prévu pour la future synchronisation cloud Google Drive (Pack Pro)
 * branchée sur la couche de stockage src/storage/db.ts.
 */
export interface CloudSyncProvider {
  readonly id: 'google-drive';
  isConnected(): Promise<boolean>;
  connect(): Promise<boolean>;
  disconnect(): Promise<void>;
  syncSram(romId: string): Promise<void>;
  syncAll(): Promise<{ uploaded: number; downloaded: number }>;
}

class LocalFreeEntitlementService implements EntitlementService {
  async getState(): Promise<EntitlementState> {
    return { proUnlocked: false, source: 'free' };
  }

  async hasFeature(_feature: ProFeatureId): Promise<boolean> {
    return false;
  }

  async getOfferDetails(): Promise<ProOfferDetails> {
    return {
      sku: SEROM_PRO_SKU,
      available: false,
      formattedPrice: null,
    };
  }

  async purchasePro(): Promise<EntitlementState> {
    return this.getState();
  }

  async restorePurchases(): Promise<EntitlementState> {
    return this.getState();
  }
}

let activeEntitlementService: EntitlementService =
  new LocalFreeEntitlementService();

export function getEntitlementService(): EntitlementService {
  return activeEntitlementService;
}

export function registerEntitlementService(service: EntitlementService): void {
  activeEntitlementService = service;
}
