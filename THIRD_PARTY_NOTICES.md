# Third-Party Notices & Open-Source Attributions

SéROM (Android edition: `com.webspell.serom`) integrates open-source emulation engines, Libretro cores, and Android/Web libraries. This document lists each component, its license, upstream source repository, and build provenance.

No copyrighted games, ROMs, or proprietary BIOS files are distributed with SéROM.

---

## 1. Native Android Emulation Bridge

| Component | Version / Tag | License | Upstream Source |
| :--- | :--- | :--- | :--- |
| **LibretroDroid** | `0.14.0` (commit `8835c30`) | `GPL-3.0-or-later` | <https://github.com/Swordfish90/LibretroDroid/tree/0.14.0> |
| **Oboe** *(bundled in LibretroDroid)* | Upstream submodule | `Apache-2.0` | <https://github.com/google/oboe> |

- Artifact dependency: `com.github.Swordfish90:LibretroDroid:0.14.0` (built with Android NDK `r26b` / `clang 17.0.2` and 16 KB ELF page alignment `-Wl,-z,max-page-size=16384`).

---

## 2. Bundled Libretro Cores (Android `arm64-v8a`)

All 7 native cores packaged in `android/app/src/main/jniLibs/arm64-v8a/` are official 16 KB-aligned ARM64 builds fetched from the official Libretro Android Buildbot (`https://buildbot.libretro.com/nightly/android/latest/arm64-v8a/`) via [`scripts/fetch-android-cores.mjs`](scripts/fetch-android-cores.mjs), verified for ELF64 `PT_LOAD` 16 KB alignment (`0x4000`) and modern Android NDK (`r29`).

| Binary (`arm64-v8a`) | Core | Consoles | License | Upstream Source |
| :--- | :--- | :--- | :--- | :--- |
| `libmgba_libretro_android.so` | **mGBA** | GB, GBC, GBA | `MPL-2.0` | <https://github.com/mgba-emu/mgba> |
| `libmelondsds_libretro_android.so` | **melonDS DS** | Nintendo DS (FreeBIOS + JIT) | `GPL-3.0-or-later` | <https://github.com/JesseTG/melonds-ds> |
| `libfceumm_libretro_android.so` | **FCEUmm** | NES | `GPL-2.0-or-later` | <https://github.com/libretro/libretro-fceumm> |
| `libmednafen_supafaust_libretro_android.so` | **Beetle Supafaust** | SNES | `GPL-2.0-or-later` | <https://github.com/libretro/supafaust> |
| `libblastem_libretro_android.so` | **BlastEm** | Mega Drive / Genesis | `GPL-3.0-or-later` | <https://github.com/libretro/blastem-libretro> |
| `libgearsystem_libretro_android.so` | **Gearsystem** | Game Gear / Master System | `GPL-3.0-or-later` | <https://github.com/drhelius/Gearsystem> |
| `libmupen64plus_next_gles3_libretro_android.so` | **Mupen64Plus-Next** | Nintendo 64 (GLES3) | `GPL-2.0-or-later` | <https://github.com/libretro/mupen64plus-libretro-nx> |

---

## 3. Android Native & JVM Dependencies

| Component | License | Source / Publisher |
| :--- | :--- | :--- |
| **Capacitor Android** (`@capacitor/core`, `@capacitor/android`, `@capacitor/app`, `@capacitor/haptics`, `@capacitor/splash-screen`) | `MIT` | <https://github.com/ionic-team/capacitor> |
| **AndroidX** (`activity-ktx`, `appcompat`, `core-ktx`, `coordinatorlayout`, `core-splashscreen`, `webkit`) | `Apache-2.0` | <https://developer.android.com/jetpack/androidx> |
| **Kotlin & kotlinx.coroutines** | `Apache-2.0` | <https://github.com/Kotlin/kotlinx.coroutines> |
| **Apache Commons Compress** | `Apache-2.0` | <https://commons.apache.org/proper/commons-compress/> |
| **XZ for Java** (`org.tukaani:xz`) | `0BSD` / Public Domain | <https://tukaani.org/xz/java.html> |
| **Google Play In-App Review** (`com.google.android.play:review-ktx`) | Play Core Software Development Kit Terms of Service | <https://developer.android.com/guide/playcore/in-app-review> |

---

## 4. Web & UI Libraries

| Component | License | Upstream Source |
| :--- | :--- | :--- |
| **React** & **React DOM** | `MIT` | <https://github.com/facebook/react> |
| **Lucide React** | `ISC` | <https://github.com/lucide-icons/lucide> |
| **Plus Jakarta Sans** & **Space Grotesk** *(self-hosted `.woff2`)* | `OFL-1.1` | <https://fonts.google.com/> |
| **Nostalgist.js** *(Web build only, excluded from Android APK/AAB)* | `MIT` | <https://github.com/arianrhodsandlot/nostalgist> |
| **7z-wasm** *(Web build only, excluded from Android APK/AAB)* | `MIT` | <https://github.com/lichess-org/7z-wasm> |

---

## 5. Source Code Availability (GPLv3 Compliance)

Because the Android edition dynamically links against `LibretroDroid` (`GPL-3.0-or-later`) and packages GPL-licensed Libretro cores, the complete corresponding source code of the Android edition is publicly available under `GPL-3.0-or-later` at:

- <https://github.com/uRl-WS/SeROM-Android>
