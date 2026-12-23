/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import type { ResolvedLanguage } from '../types/serom';
import type {
  StudioBezelStyle,
  StudioButtonShape,
  StudioButtonStyle,
  StudioMenuIcon,
  StudioTexture,
} from '../skins/seromSkinBuilder';

export interface SkinsHubCatalog {
  navHome: string;
  navSkins: string;
  navPlay: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  tabListAria: string;
  tabGallery: string;
  tabStudio: string;
  gallerySearchPlaceholder: string;
  gallerySearchAria: string;
  galleryFilterAll: string;
  galleryLoading: string;
  galleryError: string;
  galleryRetry: string;
  galleryEmptyFilter: string;
  galleryEmptyCreateCta: string;
  galleryOfficialBadge: string;
  galleryAndroidOnlyBadge: string;
  galleryWebReadyBadge: string;
  galleryPortrait: string;
  galleryLandscape: string;
  galleryDownloadBtn: string;
  galleryTestWebBtn: string;
  galleryTestingWebBtn: string;
  galleryRemixBtn: string;
  galleryRemixingBtn: string;
  galleryDerivedBadge: (originName: string, originAuthor: string) => string;
  galleryAuthorBy: (author: string) => string;
  galleryRepoLink: string;
  gallerySubmitLink: string;
  installTitle: string;
  installSteps: [string, string, string];
  installFormatsNote: string;
  studioOpenExistingBtn: string;
  studioRemixBanner: (originName: string, originAuthor: string) => string;
  studioStepIdentity: string;
  studioSkinNameLabel: string;
  studioAuthorLabel: string;
  studioAuthorPlaceholder: string;
  studioDescLabel: string;
  studioDescPlaceholder: string;
  studioConsoleLabel: string;
  studioOrientationsLabel: string;
  studioPortraitCheck: string;
  studioLandscapeCheck: string;
  studioStepDesign: string;
  studioModeGenerator: string;
  studioModeCustomImage: string;
  studioPresetsLabel: string;
  studioTextureLabel: string;
  studioTextures: Record<StudioTexture, string>;
  studioButtonStyleLabel: string;
  studioButtonStyles: Record<StudioButtonStyle, string>;
  studioBezelStyleLabel: string;
  studioBezelStyles: Record<StudioBezelStyle, string>;
  studioGradientAngleLabel: string;
  studioUseMidColorLabel: string;
  studioColorBgTop: string;
  studioColorBgMid: string;
  studioColorBgBot: string;
  studioColorBezel: string;
  studioColorAccent: string;
  studioColorBtn: string;
  studioColorInk: string;
  studioBezelCaptionLabel: string;
  studioTranslucentLandscape: string;
  studioSyncOrientationsLabel: string;
  studioUploadPortrait: string;
  studioUploadLandscape: string;
  studioUploadStick: string;
  studioClearImage: string;
  studioCutoutCustomBg: string;
  studioDrawControlsOverCustomBg: string;
  studioCustomBgHint: string;
  studioStepQuickButtons: string;
  studioQuickButtonsHint: string;
  studioMenuRequiredNote: string;
  studioStepDecos: string;
  studioDecosHint: string;
  studioAddTextDecoBtn: string;
  studioAddStickerDecoBtn: string;
  studioDeleteDecoBtn: string;
  studioStageTitle: string;
  studioViewPortrait: string;
  studioViewLandscape: string;
  studioSnapGrid: string;
  studioShowGuides: string;
  studioFinalPreview: string;
  studioResetLayout: string;
  studioStageHint: string;
  studioInspectorEmpty: string;
  studioInspectorSelected: (label: string) => string;
  studioInspectorLockRatio: string;
  studioInspectorEdgePad: string;
  studioInspectorResetItem: string;
  studioInspectorCenterH: string;
  studioInspectorCenterV: string;
  studioInspectorLabelField: string;
  studioInspectorMenuVisual: string;
  studioMenuIcons: Record<StudioMenuIcon, string>;
  studioInspectorBtnBg: string;
  studioInspectorBtnBorder: string;
  studioInspectorBtnInk: string;
  studioInspectorOpacity: string;
  studioInspectorShape: string;
  studioShapes: Record<StudioButtonShape, string>;
  studioInspectorCustomImg: string;
  studioInspectorResetStyle: string;
  studioInspectorTextField: string;
  studioInspectorFontSize: string;
  studioStepExport: string;
  studioDownloadSkinBtn: string;
  studioDownloadingBtn: string;
  studioTestInBrowserBtn: string;
  studioTestInBrowserAndroidNote: string;
  studioDownloadPreviewBtn: string;
  studioSubmitCommunityBtn: string;
  studioExportReady: (fileName: string, sizeLabel: string) => string;
  studioExportError: string;
  studioSecurityNote: string;
  studioAntiCopyrightNote: string;
}

const FR: SkinsHubCatalog = {
  navHome: 'Accueil',
  navSkins: 'Skins & Studio',
  navPlay: 'Émulateur en ligne',
  heroEyebrow: 'Communauté SéROM · 100 % gratuit, local & sécurisé',
  heroTitle: 'Galerie & Studio de skins .seromskin',
  heroSubtitle:
    'Téléchargez des coques haut de gamme pour SéROM Android, testez les skins 8/16 bits en direct dans le navigateur ou créez le vôtre sans écrire une ligne de JSON.',
  tabListAria: 'Choisir entre la galerie communautaire et le studio créateur',
  tabGallery: 'Galerie communautaire',
  tabStudio: 'Studio créateur .seromskin',
  gallerySearchPlaceholder: 'Rechercher un skin, une console, un auteur…',
  gallerySearchAria: 'Rechercher dans la galerie de skins',
  galleryFilterAll: 'Toutes',
  galleryLoading: 'Chargement du catalogue communautaire…',
  galleryError: 'Impossible de charger le catalogue GitHub pour le moment.',
  galleryRetry: 'Réessayer',
  galleryEmptyFilter:
    'Aucun skin communautaire publié sur cette console pour le moment — soyez le premier !',
  galleryEmptyCreateCta: 'Créer un skin pour cette console dans le Studio',
  galleryOfficialBadge: 'Officiel',
  galleryAndroidOnlyBadge: 'Android',
  galleryWebReadyBadge: 'Testable Web',
  galleryPortrait: 'Portrait',
  galleryLandscape: 'Paysage',
  galleryDownloadBtn: 'Télécharger',
  galleryTestWebBtn: 'Tester en jeu',
  galleryTestingWebBtn: 'Chargement…',
  galleryRemixBtn: 'Remixer',
  galleryRemixingBtn: 'Copie…',
  galleryDerivedBadge: (originName, originAuthor) =>
    `Remix de ${originName} (${originAuthor})`,
  galleryAuthorBy: (author) => `Par ${author}`,
  galleryRepoLink: 'Dépôt GitHub',
  gallerySubmitLink: 'Proposer un skin',
  installTitle: 'Installer un skin sur SéROM Android en 3 étapes',
  installSteps: [
    'Téléchargez un fichier .seromskin ci-dessus (ou créez le vôtre dans le Studio).',
    'Ouvrez SéROM sur Android → Réglages → Coques & Tactile (ou Menu Pause en jeu).',
    'Touchez la pastille Personnalisé et sélectionnez votre fichier .seromskin.',
  ],
  installFormatsNote:
    'SéROM Android prend aussi en charge l’import local de vos propres fichiers .deltaskin, .manicskin et .gammaskin.',
  studioOpenExistingBtn: 'Ouvrir / Remixer un .seromskin',
  studioRemixBanner: (originName, originAuthor) =>
    `Copie locale basée sur « ${originName} » (${originAuthor}) — l’original sur GitHub reste intact.`,
  studioStepIdentity: '1. Console & identité',
  studioSkinNameLabel: 'Nom du skin',
  studioAuthorLabel: 'Auteur / pseudo (optionnel)',
  studioAuthorPlaceholder: 'Ex. RetroCraft',
  studioDescLabel: 'Description courte (optionnel)',
  studioDescPlaceholder: 'Ex. Coque verre fumé avec fibres lumineuses cyan…',
  studioConsoleLabel: 'Console cible (11 systèmes)',
  studioOrientationsLabel: 'Orientations incluses',
  studioPortraitCheck: 'Portrait (390×844)',
  studioLandscapeCheck: 'Paysage (844×390)',
  studioStepDesign: '2. Matériaux, couleurs & style',
  studioModeGenerator: 'Atelier matériaux',
  studioModeCustomImage: 'Fond PNG / JPG perso',
  studioPresetsLabel: 'Presets haut de gamme',
  studioTextureLabel: 'Matériau / finition de coque',
  studioTextures: {
    'crystal-ice': 'Cristal PCB',
    'smoked-cyber': 'Verre fumé',
    'walnut-wood': 'Noyer & laiton',
    'ceramic-dual': 'Céramique',
    carbon: 'Carbone',
    'brushed-metal': 'Métal brossé',
    grid: 'Grille tech',
    matte: 'Mat uni',
  },
  studioButtonStyleLabel: 'Style des boutons',
  studioButtonStyles: {
    'tactile-3d': 'Tactile 3D',
    glass: 'Verre',
    neon: 'Néon',
    flat: 'Plat',
    'retro-matte': 'Rétro mat',
  },
  studioBezelStyleLabel: 'Cadre d’écran',
  studioBezelStyles: {
    classic: 'Classique',
    neon: 'Néon',
    metallic: 'Métal / Laiton',
    borderless: 'Bord à bord',
  },
  studioGradientAngleLabel: 'Angle du dégradé',
  studioUseMidColorLabel: '3ᵉ couleur intermédiaire',
  studioColorBgTop: 'Fond haut',
  studioColorBgMid: 'Milieu',
  studioColorBgBot: 'Fond bas',
  studioColorBezel: 'Cadre écran',
  studioColorAccent: 'Accent',
  studioColorBtn: 'Boutons',
  studioColorInk: 'Symboles',
  studioBezelCaptionLabel: 'Inscription discrète sous l’écran',
  studioTranslucentLandscape: 'Fond semi-translucide en mode paysage',
  studioSyncOrientationsLabel: 'Synchroniser les styles Portrait ↔ Paysage',
  studioUploadPortrait: 'Image Portrait (PNG, JPG ou WebP)',
  studioUploadLandscape: 'Image Paysage (PNG, JPG ou WebP)',
  studioUploadStick: 'Stick perso (PNG transparent, optionnel)',
  studioClearImage: 'Retirer',
  studioCutoutCustomBg: 'Découper automatiquement la zone écran en transparent',
  studioDrawControlsOverCustomBg: 'Dessiner les boutons du Studio par-dessus l’image',
  studioCustomBgHint:
    'Par sécurité, chaque image (PNG/JPG/WebP, pas de SVG) est ré-encodée localement en bitmap PNG pur.',
  studioStepQuickButtons: '3. Raccourcis rapides',
  studioQuickButtonsHint:
    'Activez ou masquez les touches rapides optionnelles (Load, Save, Avance ×2, Analog…).',
  studioMenuRequiredNote:
    'Le bouton MENU reste obligatoire sur chaque skin pour ne jamais bloquer l’accès au menu pause.',
  studioStepDecos: '4. Textes & stickers déco',
  studioDecosHint:
    'Ajoutez une signature, un badge original ou un sticker PNG sur la coque (déplaçables sur l’aperçu).',
  studioAddTextDecoBtn: '+ Texte libre',
  studioAddStickerDecoBtn: '+ Sticker PNG',
  studioDeleteDecoBtn: 'Supprimer',
  studioStageTitle: 'Éditeur visuel (glisser / redimensionner / cliquer pour styler)',
  studioViewPortrait: 'Portrait',
  studioViewLandscape: 'Paysage',
  studioSnapGrid: 'Aimant & guides',
  studioShowGuides: 'Cadres',
  studioFinalPreview: 'Aperçu final',
  studioResetLayout: 'Tout réinitialiser',
  studioStageHint:
    'Cliquez sur n’importe quel bouton ou écran pour changer sa couleur, son libellé, son icône, son image ou sa taille. Les traits lumineux signalent l’alignement parfait.',
  studioInspectorEmpty:
    'Cliquez sur un bouton, un stick, un écran ou un sticker sur l’aperçu pour le personnaliser.',
  studioInspectorSelected: (label) => `Sélection : ${label}`,
  studioInspectorLockRatio: 'Ratio natif',
  studioInspectorEdgePad: 'Marge tactile',
  studioInspectorResetItem: 'Taille/pos. par défaut',
  studioInspectorCenterH: 'Centrer H',
  studioInspectorCenterV: 'Centrer V',
  studioInspectorLabelField: 'Libellé',
  studioInspectorMenuVisual: 'Visuel MENU',
  studioMenuIcons: {
    text: 'Texte',
    burger: '☰ Burger',
    gear: '⚙ Rouage',
    pause: '⏸ Pause',
    home: '⌂ Accueil',
  },
  studioInspectorBtnBg: 'Fond',
  studioInspectorBtnBorder: 'Bordure',
  studioInspectorBtnInk: 'Symbole',
  studioInspectorOpacity: 'Opacité',
  studioInspectorShape: 'Forme',
  studioShapes: {
    auto: 'Auto',
    round: 'Rond',
    pill: 'Pilule',
    squircle: 'Carré doux',
  },
  studioInspectorCustomImg: 'Image bouton (PNG/JPG/WebP)',
  studioInspectorResetStyle: 'Style global',
  studioInspectorTextField: 'Texte affiché',
  studioInspectorFontSize: 'Taille police',
  studioStepExport: '5. Exporter, tester & partager',
  studioDownloadSkinBtn: 'Télécharger .seromskin',
  studioDownloadingBtn: 'Génération…',
  studioTestInBrowserBtn: 'Tester dans l’émulateur Web',
  studioTestInBrowserAndroidNote:
    'PSP, PS1 et N64 tournent exclusivement sur SéROM Android — téléchargez votre .seromskin pour le tester sur téléphone.',
  studioDownloadPreviewBtn: 'preview.png',
  studioSubmitCommunityBtn: 'Proposer à la communauté',
  studioExportReady: (fileName, sizeLabel) =>
    `${fileName} généré localement (${sizeLabel}) — 100 % prêt pour SéROM !`,
  studioExportError: 'Impossible de générer le skin. Activez au moins une orientation.',
  studioSecurityNote:
    'Sécurité renforcée : zéro SVG/script accepté, toutes les images sont ré-encodées en PNG bitmap pur localement.',
  studioAntiCopyrightNote:
    'Partage communautaire (CC BY 4.0) : créations originales uniquement (ou remix crédité). Zéro logo Nintendo, Sony, PlayStation ou Sega.',
};

const EN: SkinsHubCatalog = {
  navHome: 'Home',
  navSkins: 'Skins & Studio',
  navPlay: 'Online emulator',
  heroEyebrow: 'SeROM Community · 100% free, client-side & hardened',
  heroTitle: '.seromskin Gallery & Visual Studio',
  heroSubtitle:
    'Download flagship shells for SeROM Android, test 8/16-bit skins live in the browser emulator, or craft your own custom shell without writing JSON.',
  tabListAria: 'Switch between Community Gallery and Skin Studio',
  tabGallery: 'Community Gallery',
  tabStudio: '.seromskin Visual Studio',
  gallerySearchPlaceholder: 'Search a skin, console, or creator…',
  gallerySearchAria: 'Search the community skins gallery',
  galleryFilterAll: 'All',
  galleryLoading: 'Loading community catalog…',
  galleryError: 'Could not load the GitHub catalog right now.',
  galleryRetry: 'Retry',
  galleryEmptyFilter:
    'No community skins published for this console yet — be the first creator!',
  galleryEmptyCreateCta: 'Create a skin for this console in Studio',
  galleryOfficialBadge: 'Official',
  galleryAndroidOnlyBadge: 'Android',
  galleryWebReadyBadge: 'Web playable',
  galleryPortrait: 'Portrait',
  galleryLandscape: 'Landscape',
  galleryDownloadBtn: 'Download',
  galleryTestWebBtn: 'Test live',
  galleryTestingWebBtn: 'Loading…',
  galleryRemixBtn: 'Remix',
  galleryRemixingBtn: 'Copying…',
  galleryDerivedBadge: (originName, originAuthor) =>
    `Remix of ${originName} (${originAuthor})`,
  galleryAuthorBy: (author) => `By ${author}`,
  galleryRepoLink: 'GitHub Repo',
  gallerySubmitLink: 'Submit a skin',
  installTitle: 'Install a skin in SeROM Android in 3 steps',
  installSteps: [
    'Download a .seromskin file above (or craft your own in the Studio).',
    'Open SeROM on Android → Settings → Shells & Touch (or Pause Menu in game).',
    'Tap the Custom swatch and pick your downloaded .seromskin file.',
  ],
  installFormatsNote:
    'SeROM Android also supports local on-device import of your own .deltaskin, .manicskin, and .gammaskin files.',
  studioOpenExistingBtn: 'Open / Remix a .seromskin',
  studioRemixBanner: (originName, originAuthor) =>
    `Local copy based on "${originName}" (${originAuthor}) — the original on GitHub stays untouched.`,
  studioStepIdentity: '1. Console & identity',
  studioSkinNameLabel: 'Skin name',
  studioAuthorLabel: 'Creator handle (optional)',
  studioAuthorPlaceholder: 'e.g. RetroCraft',
  studioDescLabel: 'Short description (optional)',
  studioDescPlaceholder: 'e.g. Smoked glass shell with cyan light guides…',
  studioConsoleLabel: 'Target console (11 systems)',
  studioOrientationsLabel: 'Included orientations',
  studioPortraitCheck: 'Portrait (390×844)',
  studioLandscapeCheck: 'Landscape (844×390)',
  studioStepDesign: '2. Materials, colors & style',
  studioModeGenerator: 'Materials workshop',
  studioModeCustomImage: 'Custom PNG / JPG bg',
  studioPresetsLabel: 'Flagship presets',
  studioTextureLabel: 'Shell material / finish',
  studioTextures: {
    'crystal-ice': 'Crystal PCB',
    'smoked-cyber': 'Smoked Glass',
    'walnut-wood': 'Walnut & Brass',
    'ceramic-dual': 'Ceramic',
    carbon: 'Carbon',
    'brushed-metal': 'Brushed Metal',
    grid: 'Tech Grid',
    matte: 'Matte',
  },
  studioButtonStyleLabel: 'Button finish',
  studioButtonStyles: {
    'tactile-3d': 'Tactile 3D',
    glass: 'Glass',
    neon: 'Neon',
    flat: 'Flat',
    'retro-matte': 'Retro Matte',
  },
  studioBezelStyleLabel: 'Screen bezel',
  studioBezelStyles: {
    classic: 'Classic',
    neon: 'Neon Glow',
    metallic: 'Metal / Brass',
    borderless: 'Borderless',
  },
  studioGradientAngleLabel: 'Gradient angle',
  studioUseMidColorLabel: '3rd mid-stop color',
  studioColorBgTop: 'Top',
  studioColorBgMid: 'Mid',
  studioColorBgBot: 'Bottom',
  studioColorBezel: 'Bezel',
  studioColorAccent: 'Accent',
  studioColorBtn: 'Buttons',
  studioColorInk: 'Glyphs',
  studioBezelCaptionLabel: 'Subtle bezel label',
  studioTranslucentLandscape: 'Semi-translucent shell in landscape mode',
  studioSyncOrientationsLabel: 'Sync button styles Portrait ↔ Landscape',
  studioUploadPortrait: 'Portrait artwork (PNG, JPG, or WebP)',
  studioUploadLandscape: 'Landscape artwork (PNG, JPG, or WebP)',
  studioUploadStick: 'Custom stick (transparent PNG, optional)',
  studioClearImage: 'Remove',
  studioCutoutCustomBg: 'Automatically punch transparent screen cutout',
  studioDrawControlsOverCustomBg: 'Draw Studio buttons on top of artwork',
  studioCustomBgHint:
    'For security, every uploaded image (PNG/JPG/WebP, no SVG) is re-encoded locally into a clean raster PNG.',
  studioStepQuickButtons: '3. Optional quick shortcuts',
  studioQuickButtonsHint:
    'Toggle optional quick buttons (Load, Save, Fast-Forward ×2, Analog…).',
  studioMenuRequiredNote:
    'The MENU button is always required so players can never get locked out of the pause menu.',
  studioStepDecos: '4. Decorative text & stickers',
  studioDecosHint:
    'Add a custom signature, badge, or PNG sticker anywhere on the shell.',
  studioAddTextDecoBtn: '+ Custom text',
  studioAddStickerDecoBtn: '+ PNG sticker',
  studioDeleteDecoBtn: 'Delete',
  studioStageTitle: 'Visual editor (drag / resize / click to customize)',
  studioViewPortrait: 'Portrait',
  studioViewLandscape: 'Landscape',
  studioSnapGrid: 'Smart guides',
  studioShowGuides: 'Frames',
  studioFinalPreview: 'Clean preview',
  studioResetLayout: 'Reset all',
  studioStageHint:
    'Click any button or screen to edit its color, label, icon, custom image, or size. Glowing lines highlight exact alignment.',
  studioInspectorEmpty:
    'Click any button, stick, screen, or sticker on the preview to customize it individually.',
  studioInspectorSelected: (label) => `Selected: ${label}`,
  studioInspectorLockRatio: 'Native ratio',
  studioInspectorEdgePad: 'Hit margin',
  studioInspectorResetItem: 'Reset size/pos',
  studioInspectorCenterH: 'Center H',
  studioInspectorCenterV: 'Center V',
  studioInspectorLabelField: 'Label',
  studioInspectorMenuVisual: 'MENU icon',
  studioMenuIcons: {
    text: 'Text',
    burger: '☰ Burger',
    gear: '⚙ Gear',
    pause: '⏸ Pause',
    home: '⌂ Home',
  },
  studioInspectorBtnBg: 'Fill',
  studioInspectorBtnBorder: 'Border',
  studioInspectorBtnInk: 'Glyph',
  studioInspectorOpacity: 'Opacity',
  studioInspectorShape: 'Shape',
  studioShapes: {
    auto: 'Auto',
    round: 'Round',
    pill: 'Pill',
    squircle: 'Squircle',
  },
  studioInspectorCustomImg: 'Button image (PNG/JPG/WebP)',
  studioInspectorResetStyle: 'Global style',
  studioInspectorTextField: 'Display text',
  studioInspectorFontSize: 'Font size',
  studioStepExport: '5. Export, test & share',
  studioDownloadSkinBtn: 'Download .seromskin',
  studioDownloadingBtn: 'Building…',
  studioTestInBrowserBtn: 'Test live in Web emulator',
  studioTestInBrowserAndroidNote:
    'PSP, PS1, and N64 run exclusively on SeROM Android — download your .seromskin to use it on your phone.',
  studioDownloadPreviewBtn: 'preview.png',
  studioSubmitCommunityBtn: 'Submit to community',
  studioExportReady: (fileName, sizeLabel) =>
    `${fileName} built locally (${sizeLabel}) — ready for SeROM!`,
  studioExportError: 'Could not build skin. Enable at least one orientation.',
  studioSecurityNote:
    'Hardened security: zero SVG/scripts allowed, all images are locally re-encoded into pure bitmap PNGs.',
  studioAntiCopyrightNote:
    'Community sharing (CC BY 4.0): original creations only (or credited remix). Zero Nintendo, Sony, PlayStation, or Sega logos.',
};

export function getSkinsHubCatalog(lang: ResolvedLanguage): SkinsHubCatalog {
  return lang === 'en' ? EN : FR;
}
