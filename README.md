# SéROM Android

Application Android rétro multi-consoles 100 % hors-ligne, gratuite et sans publicité, propulsée par **Capacitor 8**, **Kotlin** et **LibretroDroid 0.14.0** (ARM64 C++ / OpenGL ES 3, alignée 16 Ko).

- **Google Play** : [Télécharger SéROM sur Google Play](https://play.google.com/store/apps/details?id=com.webspell.serom)
- **Site officiel & version Web légère** : [serom.app](https://serom.app)
- **Galerie communautaire & Studio de skins `.seromskin`** : [serom.app/skins](https://serom.app/skins) · [SeROM-Android-Skins](https://github.com/uRl-WS/SeROM-Android-Skins)

> **Important :** ce dépôt et l'application SéROM ne contiennent **aucun jeu (ROM)** ni **aucun fichier BIOS propriétaire**. Vous devez utiliser vos propres copies légales ou homebrews libres.

## Consoles prises en charge (11 systèmes — v2.0.0)

| Console | Cœur Libretro ARM64 | Licence du cœur |
|---|---|---|
| Portable 16:9 3D (PSP) | PPSSPP `v2.0.1` (GLES3) | GPLv2+ |
| Salon Disque 32 bits (PS1) | PCSX ReARMed | GPLv2+ |
| Salon 64 bits 3D (N64) | Mupen64Plus-Next (GLES3) | GPLv2+ |
| Double Écran (DS) | melonDS DS | GPLv3+ |
| GB / GBC / GBA | mGBA | MPL-2.0 |
| Super 16 bits (SNES) | Beetle Supafaust | GPLv2+ |
| Salon 8 bits (NES) | FCEUmm | GPLv2+ |
| Mega 16 bits (MD) | BlastEm | GPLv3+ |
| Portable Couleur 8 bits (GG) | Gearsystem | GPLv3+ |

## Nouveautés majeures v2.0.0

- **2 nouvelles consoles 3D** : PlayStation Portable (PPSSPP `v2.0.1` OpenGL ES 3) et PlayStation 1 (PCSX ReARMed ARM64, multi-CD `.m3u`, `.chd`, détection auto `.sbi`, double stick).
- **Liaison directe de dossier ROM sans copie (Android SAF)** : lecture en streaming direct via LibretroDroid VFS v4 (patch source complet inclus dans [`android/patches/libretrodroid-0.14.0-vfs4-fdsan.patch`](./android/patches/libretrodroid-0.14.0-vfs4-fdsan.patch)).
- **Skins communautaires & Studio en ligne** : 7 coques intégrées + import gratuit de skins `.seromskin`, `.deltaskin`, `.manicskin` et `.gammaskin`, y compris double écran tactile.
- **4 shaders GPU OpenGL en direct** : Net, LCD, CRT (scanlines) et Lisse.
- **Manettes Bluetooth & USB avancées** : remapping complet par console, préréglages Xbox/PS & Switch, zone morte, boutons bonus (`Hold`, `Combo L+R`, `Menu`, `×2`, `Save`) et multijoueur local 2 joueurs (J1/J2).

## Compiler depuis les sources

### Prérequis
- Node.js 20+
- JDK 21 & Android SDK (API 36)

### Étapes
```bash
# 1. Installer les dépendances JS
npm install

# 2. Télécharger les 8 cœurs Libretro ARM64 (dont PCSX ReARMed) dans android/app/src/main/jniLibs/arm64-v8a/
npm run android:cores

# (Note : pour compiler le cœur PPSSPP v2.0.1 arm64-v8a 16 Ko depuis les sources upstream,
#  voir THIRD_PARTY_NOTICES.md — hrydgard/ppsspp tag v2.0.1, NDK r27d, -DLIBRETRO=ON -Wl,-z,max-page-size=16384)

# 3. Compiler le bundle Web Android + synchroniser Capacitor
npm run cap:sync

# 4. Générer l'APK debug Android
cd android
./gradlew assembleDebug
```

Pour compiler une version release signée (`./gradlew bundleRelease`), créez un fichier local `android/keystore.properties` (ignoré par Git) contenant `storeFile`, `storePassword`, `keyAlias` et `keyPassword`.

## Licence & Propriété de la marque

- **Code source** : distribué sous licence **GNU General Public License v3.0 (GPL-3.0-or-later)** — voir [LICENSE](./LICENSE) et [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
- **Patch LibretroDroid (GPLv3)** : le patch complet appliqué à `LibretroDroid 0.14.0` (VFS v4 + correctif `fdsan` Android 15/16/17 + alignement 16 Ko) est fourni dans [`android/patches/libretrodroid-0.14.0-vfs4-fdsan.patch`](./android/patches/libretrodroid-0.14.0-vfs4-fdsan.patch).
- **Marque & identité visuelle** : le nom **SéROM**, le logo fiole officiel, l'icône d'application et les éléments graphiques de marque restent la propriété exclusive de **Thomas Perrot** (*Tous droits réservés*) et ne sont pas couverts par la licence GPL. Toute redistribution dérivée doit utiliser son propre nom, identifiant de paquet et logo.

## Crédits

Conçu et développé par **Thomas Perrot**. © 2026 Thomas Perrot.
