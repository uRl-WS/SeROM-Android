# SéROM Android

Application Android rétro multi-consoles 100 % hors-ligne, gratuite et sans publicité, propulsée par **Capacitor 8**, **Kotlin** et **LibretroDroid 0.14.0** (ARM64 C++ / OpenGL ES 3, alignée 16 Ko).

- **Google Play** : [Télécharger SéROM sur Google Play](https://play.google.com/store/apps/details?id=com.webspell.serom)
- **Site officiel & version Web légère** : [serom.app](https://serom.app)

> **Important :** ce dépôt et l'application SéROM ne contiennent **aucun jeu (ROM)** ni **aucun fichier BIOS**. Vous devez utiliser vos propres copies légales ou homebrews libres.

## Consoles prises en charge (9 systèmes)

| Console | Cœur Libretro ARM64 | Licence du cœur |
|---|---|---|
| GB / GBC / GBA | mGBA | MPL-2.0 |
| Double Écran (DS) | melonDS DS | GPLv3+ |
| Salon 8 bits (NES) | FCEUmm | GPLv2+ |
| Super 16 bits (SNES) | Beetle Supafaust | GPLv2+ |
| Mega 16 bits (MD) | BlastEm | GPLv3+ |
| Portable Couleur 8 bits (GG) | Gearsystem | GPLv3+ |
| Salon 64 bits 3D (N64) | Mupen64Plus-Next (GLES3) | GPLv2+ |

## Compiler depuis les sources

### Prérequis
- Node.js 20+
- JDK 21 & Android SDK (API 36)

### Étapes
```bash
# 1. Installer les dépendances JS
npm install

# 2. Télécharger les cœurs Libretro ARM64 dans android/app/src/main/jniLibs/arm64-v8a/
npm run android:cores

# 3. Compiler le bundle Web + synchroniser Capacitor
npm run cap:sync

# 4. Générer l'APK debug Android
cd android
./gradlew assembleDebug
```

Pour compiler une version release signée (`./gradlew bundleRelease`), créez un fichier local `android/keystore.properties` (ignoré par Git) contenant `storeFile`, `storePassword`, `keyAlias` et `keyPassword`.

## Licence & Propriété de la marque

- **Code source** : distribué sous licence **GNU General Public License v3.0 (GPL-3.0-or-later)** — voir [LICENSE](./LICENSE) et [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
- **Marque & identité visuelle** : le nom **SéROM**, le logo fiole officiel, l'icône d'application et les éléments graphiques de marque restent la propriété exclusive de **Thomas Perrot** (*Tous droits réservés*) et ne sont pas couverts par la licence GPL. Toute redistribution dérivée doit utiliser son propre nom, identifiant de paquet et logo.

## Crédits

Conçu et développé par **Thomas Perrot**. © 2026 Thomas Perrot.
