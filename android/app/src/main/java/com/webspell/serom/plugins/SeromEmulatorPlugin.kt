/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

package com.webspell.serom.plugins

import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.opengl.GLSurfaceView
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.util.Base64
import android.util.Log
import android.view.Gravity
import android.view.KeyEvent
import android.view.PixelCopy
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import androidx.core.content.FileProvider
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.LifecycleRegistry
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.swordfish.libretrodroid.GLRetroView
import com.swordfish.libretrodroid.GLRetroViewData
import com.swordfish.libretrodroid.LibretroDroid
import com.swordfish.libretrodroid.ShaderConfig
import com.swordfish.libretrodroid.Variable
import com.swordfish.libretrodroid.VirtualFile
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream
import java.util.Locale
import java.util.zip.CRC32
import java.util.zip.ZipInputStream
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.TimeoutException
import java.util.concurrent.atomic.AtomicReference
import kotlin.math.roundToInt

@CapacitorPlugin(name = "SeromEmulator")
class SeromEmulatorPlugin : Plugin() {
    private val ioExecutor = Executors.newSingleThreadExecutor()
    private val mainHandler = Handler(Looper.getMainLooper())
    private val pluginScope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)

    /**
     * LifecycleOwner isolé par session de jeu : empêche le RenderLifecycleObserver
     * interne de GLRetroView de rester accroché à MainActivity.lifecycle après
     * destruction (cause d'un SIGSEGV dans Audio::stop() lors de Activity.onPause()).
     */
    private class RetroSessionLifecycleOwner : LifecycleOwner {
        val registry = LifecycleRegistry(this)
        override val lifecycle: Lifecycle
            get() = registry
    }

    @Volatile
    private var retroView: GLRetroView? = null

    @Volatile
    private var sessionLifecycle: RetroSessionLifecycleOwner? = null

    @Volatile
    private var hostContainer: FrameLayout? = null

    @Volatile
    private var activeConsoleId: String? = null

    @Volatile
    private var activeRomId: String? = null

    @Volatile
    private var dsScreenMode: String = "both"

    @Volatile
    private var orientationMode: String = "portrait"

    @Volatile
    private var activePs1PadMode: String = "standard"

    @Volatile
    private var isPausedState: Boolean = false

    @Volatile
    private var isHostPaused: Boolean = false

    @Volatile
    private var isGlSurfacePaused: Boolean = false

    @Volatile
    private var isDestroying: Boolean = false

    @Volatile
    private var pendingViewportRect: IntArray? = null

    private var launchEventsJob: Job? = null
    private var errorEventsJob: Job? = null

    private val savesDir: File
        get() = File(context.filesDir, "serom/saves").apply { mkdirs() }

    private val statesDir: File
        get() = File(context.filesDir, "serom/states").apply { mkdirs() }

    private val biosDir: File
        get() = File(context.filesDir, "serom/bios").apply { mkdirs() }

    private val exportsDir: File
        get() = File(context.cacheDir, "serom-exports").apply { mkdirs() }

    /** Cache éphémère (1 seule cartouche active à la fois, purgé dès la sortie) pour les cœurs cartouches SAF */
    private val activeRomCacheDir: File
        get() = File(context.cacheDir, "serom-active-rom").apply { mkdirs() }

    companion object {
        private const val TAG = "SeromEmulator"

        /** Indique à MainActivity qu'une session de jeu native est active (anti-fallback KEYCODE_BUTTON_B -> Retour) */
        @Volatile
        var isSessionActive: Boolean = false

        /** Cœurs VFS disque/ISO (`need_fullpath = true`) ouverts directement par VirtualFile sans copie */
        private val VFS_STREAMING_CONSOLES = setOf("ps1", "psp")

        /** Cœurs ARM64 haute performance 100 % commercialisables & alignés 16 KB */
        private val CORE_LIBRARY_MAP = mapOf(
            "gb" to "libmgba_libretro_android.so",
            "gbc" to "libmgba_libretro_android.so",
            "gba" to "libmgba_libretro_android.so",
            "ds" to "libmelondsds_libretro_android.so",
            "nes" to "libfceumm_libretro_android.so",
            "snes" to "libmednafen_supafaust_libretro_android.so",
            "md" to "libblastem_libretro_android.so",
            "gg" to "libgearsystem_libretro_android.so",
            "n64" to "libmupen64plus_next_gles3_libretro_android.so",
            "ps1" to "libpcsx_rearmed_libretro_android.so",
            "psp" to "libppsspp_libretro_android.so"
        )

        private const val PPSSPP_ASSETS_ARCHIVE = "ppsspp-assets.zip"
        private const val PPSSPP_ASSETS_VERSION = "2.0.1"

        private val BUTTON_TO_KEYCODE = mapOf(
            "up" to KeyEvent.KEYCODE_DPAD_UP,
            "down" to KeyEvent.KEYCODE_DPAD_DOWN,
            "left" to KeyEvent.KEYCODE_DPAD_LEFT,
            "right" to KeyEvent.KEYCODE_DPAD_RIGHT,
            "a" to KeyEvent.KEYCODE_BUTTON_A,
            "b" to KeyEvent.KEYCODE_BUTTON_B,
            "x" to KeyEvent.KEYCODE_BUTTON_X,
            "y" to KeyEvent.KEYCODE_BUTTON_Y,
            "l" to KeyEvent.KEYCODE_BUTTON_L1,
            "r" to KeyEvent.KEYCODE_BUTTON_R1,
            "l2" to KeyEvent.KEYCODE_BUTTON_L2,
            "r2" to KeyEvent.KEYCODE_BUTTON_R2,
            "l3" to KeyEvent.KEYCODE_BUTTON_THUMBL,
            "r3" to KeyEvent.KEYCODE_BUTTON_THUMBR,
            "start" to KeyEvent.KEYCODE_BUTTON_START,
            "select" to KeyEvent.KEYCODE_BUTTON_SELECT
        )

        /** Préfixes 3 lettres des jeux commerciaux N64 exigeant le RSP/RDP bas niveau (LLE) */
        private val N64_LLE_GAME_PREFIXES = setOf(
            "NRS", // Star Wars: Rogue Squadron
            "NNB", // Star Wars: Battle for Naboo
            "NIJ", // Indiana Jones and the Infernal Machine
            "NWD", // World Driver Championship
            "NSQ"  // Stunt Racer 64
        )

        /** CRC32 standards des bootcodes IPL3 (CIC) pris en charge par Mupen64Plus-Next */
        private val STANDARD_N64_CIC_CRC32 = setOf(
            0x6170A4A1L, // CIC-6101
            0x009E9EA3L, // CIC-7102
            0x90BB6CB5L, // CIC-6102 / 7101
            0x0B050EE0L, // CIC-6103 / 7103
            0x98BC2C86L, // CIC-6105 / 7105
            0xACC8580AL, // CIC-6106 / 7106
            0x0E018159L  // CIC-8303 (64DD)
        )

        /** Identifiants publics PAL PS1 protégés par LibCrypt (liste publique PCSX ReARMed, pour avertissement pédagogique .sbi) */
        private val PS1_LIBCRYPT_PAL_IDS = setOf(
            17, 311, 995, 1041, 1226, 1241, 1301, 1362, 1431, 1444,
            1492, 1493, 1494, 1495, 1516, 1517, 1518, 1519, 1545, 1564,
            1695, 1700, 1701, 1702, 1703, 1704, 1715, 1733, 1763, 1882,
            1906, 1907, 1909, 1943, 1979, 2004, 2005, 2006, 2007, 2024,
            2025, 2026, 2027, 2028, 2029, 2030, 2031, 2061, 2071, 2080,
            2081, 2082, 2083, 2084, 2086, 2104, 2105, 2112, 2113, 2118,
            2181, 2182, 2184, 2185, 2207, 2208, 2209, 2210, 2211, 2222,
            2264, 2290, 2292, 2293, 2328, 2329, 2330, 2354, 2355, 2365,
            2366, 2367, 2368, 2369, 2395, 2396, 2402, 2430, 2431, 2432,
            2433, 2487, 2488, 2489, 2490, 2491, 2529, 2530, 2531, 2532,
            2533, 2538, 2544, 2545, 2546, 2558, 2559, 2560, 2561, 2562,
            2563, 2572, 2573, 2681, 2688, 2689, 2698, 2700, 2704, 2705,
            2706, 2707, 2708, 2722, 2723, 2724, 2733, 2754, 2755, 2756,
            2763, 2766, 2767, 2768, 2769, 2824, 2830, 2831, 2834, 2835,
            2839, 2857, 2858, 2859, 2860, 2861, 2862, 2965, 2966, 2967,
            2968, 2969, 2975, 2976, 2977, 2978, 2979, 3061, 3062, 3189,
            3190, 3191, 3241, 3242, 3243, 3244, 3245, 3324, 3489, 3519,
            3520, 3521, 3522, 3523, 3530, 3603, 3604, 3605, 3606, 3607,
            3626, 3648, 12080, 12081, 12082, 12083, 12084, 12328, 12329,
            12330, 12558, 12559, 12560, 12561, 12562, 12965, 12966, 12967,
            12968, 12969, 22080, 22081, 22082, 22083, 22084, 22328, 22329,
            22330, 22965, 22966, 22967, 22968, 22969, 32080, 32081, 32082,
            32083, 32084, 32965, 32966, 32967, 32968, 32969
        )

        private val PS1_PAL_SERIAL_REGEX = Regex("(SLES|SCES)[_-]?(\\d{3})\\.?(\\d{2})", RegexOption.IGNORE_CASE)
    }

    /** Sonde rapide (< 1 ms) pour détecter un titre PS1 PAL LibCrypt lancé sans fichier .sbi/.sub */
    private fun probePs1MissingLibCryptSbi(firstBinInput: InputStream?): Boolean {
        if (firstBinInput == null) return false
        return try {
            firstBinInput.use { input ->
                val buf = ByteArray(128 * 1024)
                var readTotal = 0
                while (readTotal < buf.size) {
                    val n = input.read(buf, readTotal, buf.size - readTotal)
                    if (n <= 0) break
                    readTotal += n
                }
                if (readTotal <= 0) return false
                val ascii = String(buf, 0, readTotal, Charsets.ISO_8859_1)
                val m = PS1_PAL_SERIAL_REGEX.find(ascii) ?: return false
                val numericId = (m.groupValues[2] + m.groupValues[3]).toIntOrNull() ?: return false
                numericId in PS1_LIBCRYPT_PAL_IDS
            }
        } catch (_: Throwable) {
            false
        }
    }

    /** Normalise en place un tampon N64 (.v64 byte-swapped ou .n64 little-endian) vers .z64 big-endian */
    private fun normalizeN64BufferToBigEndian(buf: ByteArray, magic0: Int, magic1: Int) {
        if (magic0 == 0x37 && magic1 == 0x80) {
            var i = 0
            while (i + 1 < buf.size) {
                val tmp = buf[i]
                buf[i] = buf[i + 1]
                buf[i + 1] = tmp
                i += 2
            }
        } else if (magic0 == 0x40 && magic1 == 0x12) {
            var i = 0
            while (i + 3 < buf.size) {
                val t0 = buf[i]
                val t1 = buf[i + 1]
                buf[i] = buf[i + 3]
                buf[i + 1] = buf[i + 2]
                buf[i + 2] = t1
                buf[i + 3] = t0
                i += 4
            }
        }
    }

    private data class N64RomProbe(
        val needsLle: Boolean,
        val unsupportedCustomIpl3: Boolean
    )

    /**
     * Sonde rapidement (< 2 ms) une cartouche N64 (fichier interne ou flux SAF) pour :
     * 1) Bloquer proprement les homebrews à chargeur IPL3 compressé personnalisé (Libdragon 2023+)
     *    qui provoquent sinon un SIGSEGV dans Mupen64Plus-Next (HLE IPL3 non exécuté).
     * 2) Activer automatiquement le mode LLE sur les rares jeux commerciaux à microcode spécial.
     */
    private fun probeN64Stream(input: InputStream, totalLength: Long): N64RomProbe {
        return try {
            val scanLen = minOf(if (totalLength > 0L) totalLength else 262_144L, 262_144L).toInt()
            if (scanLen < 0x1000) return N64RomProbe(needsLle = false, unsupportedCustomIpl3 = false)
            val buf = ByteArray(scanLen)
            var readTotal = 0
            while (readTotal < scanLen) {
                val n = input.read(buf, readTotal, scanLen - readTotal)
                if (n <= 0) break
                readTotal += n
            }
            if (readTotal < 0x1000) return N64RomProbe(needsLle = false, unsupportedCustomIpl3 = false)

            val b0 = buf[0].toInt() and 0xFF
            val b1 = buf[1].toInt() and 0xFF
            normalizeN64BufferToBigEndian(buf, b0, b1)

            val crc = CRC32()
            crc.update(buf, 0x40, 0x1000 - 0x40)
            val ipl3Crc = crc.value

            val headerCrcZero =
                (0x10 until 0x18).all { idx -> buf[idx].toInt() == 0 }
            val ascii = String(buf, 0, readTotal, Charsets.ISO_8859_1)
            val hasLibdragon = ascii.contains("libdragon")

            // Un IPL3 non standard + CRC nul ou signature Libdragon = chargeur compressé incompatible Mupen64Plus
            if (ipl3Crc !in STANDARD_N64_CIC_CRC32 && (headerCrcZero || hasLibdragon)) {
                Log.w(
                    TAG,
                    "Cartouche N64 à chargeur IPL3 non standard bloquée proprement (CRC32=${ipl3Crc.toString(16)})"
                )
                return N64RomProbe(needsLle = false, unsupportedCustomIpl3 = true)
            }

            val gamePrefix = String(buf, 0x3B, 3, Charsets.US_ASCII)
            val needsLle = gamePrefix in N64_LLE_GAME_PREFIXES
            if (needsLle) {
                Log.i(TAG, "N64 LLE auto-activé pour ID=$gamePrefix")
            }
            N64RomProbe(needsLle = needsLle, unsupportedCustomIpl3 = false)
        } catch (t: Throwable) {
            Log.w(TAG, "Impossible de sonder l'en-tête N64", t)
            N64RomProbe(needsLle = false, unsupportedCustomIpl3 = false)
        }
    }

    private fun probeN64Rom(romFile: File): N64RomProbe {
        return try {
            romFile.inputStream().use { input -> probeN64Stream(input, romFile.length()) }
        } catch (t: Throwable) {
            Log.w(TAG, "Impossible de sonder l'en-tête N64", t)
            N64RomProbe(needsLle = false, unsupportedCustomIpl3 = false)
        }
    }

    private fun probeN64ContentUri(uri: Uri): N64RomProbe {
        return try {
            context.contentResolver.openInputStream(uri)?.use { input ->
                probeN64Stream(input, 262_144L)
            } ?: N64RomProbe(needsLle = false, unsupportedCustomIpl3 = false)
        } catch (t: Throwable) {
            Log.w(TAG, "Impossible de sonder l'en-tête N64 (SAF)", t)
            N64RomProbe(needsLle = false, unsupportedCustomIpl3 = false)
        }
    }

    private fun sanitizeId(raw: String): String {
        val cleaned = raw.replace(Regex("[^a-zA-Z0-9._-]"), "_")
        require(cleaned.isNotBlank() && !cleaned.contains("..")) {
            "Identifiant de fichier invalide."
        }
        return cleaned
    }

    private fun resolveShader(filter: String?): ShaderConfig {
        return when (filter) {
            "lcd" -> ShaderConfig.LCD
            "crt" -> ShaderConfig.CRT
            "soft" -> ShaderConfig.CUT2()
            else -> ShaderConfig.Sharp
        }
    }

    private fun computeMelonDsLayoutValue(mode: String, orientation: String): String {
        return when (mode) {
            "top" -> "top"
            "bottom" -> "bottom"
            // Mode 2 écrans indépendants OpenGL (skins DS personnalisés) : melonDS rend top-bottom sans écart
            "custom-split" -> "top-bottom"
            "hybrid-top-2", "hybrid-top-3" -> "hybrid-top"
            else -> if (orientation == "landscape") "left-right" else "top-bottom"
        }
    }

    private fun computeMelonDsHybridRatio(mode: String): String {
        return if (mode == "hybrid-top-3") "3" else "2"
    }

    private fun buildCoreVariables(
        consoleId: String,
        dsMode: String,
        orientation: String,
        useN64Lle: Boolean = false
    ): Array<Variable> {
        return when (consoleId) {
            "gb" -> arrayOf(
                Variable("mgba_gb_model", "Game Boy"),
                Variable("mgba_skip_bios", "ON")
            )
            "gbc", "gba" -> arrayOf(
                Variable("mgba_gb_model", "Autodetect"),
                Variable("mgba_skip_bios", "ON")
            )
            "ds" -> arrayOf(
                Variable("melonds_boot_mode", "direct"),
                Variable("melonds_touch_mode", "touch"),
                Variable("melonds_render_mode", "software"),
                Variable("melonds_jit_enable", "enabled"),
                Variable("melonds_jit_branch_optimisations", "enabled"),
                Variable("melonds_jit_literal_optimisations", "enabled"),
                // Fast memory utilise des SIGSEGV sur ARM64 qui déstabilisent retro_unserialize sous Android
                Variable("melonds_jit_fast_memory", "disabled"),
                Variable("melonds_number_of_screen_layouts", "1"),
                Variable("melonds_screen_layout1", computeMelonDsLayoutValue(dsMode, orientation)),
                Variable("melonds_hybrid_ratio", computeMelonDsHybridRatio(dsMode)),
                Variable("melonds_hybrid_small_screen", "one"),
                Variable("melonds_screen_gap", if (dsMode == "both") "6" else "0"),
                Variable("melonds_show_current_layout", "disabled")
            )
            "n64" -> if (useN64Lle) {
                arrayOf(
                    Variable("mupen64plus-cpucore", "cached_interpreter"),
                    Variable("mupen64plus-rdp-plugin", "angrylion"),
                    Variable("mupen64plus-rsp-plugin", "parallel"),
                    Variable("mupen64plus-angrylion-multithread", "all threads"),
                    Variable("mupen64plus-angrylion-sync", "Low"),
                    Variable("mupen64plus-angrylion-vioverlay", "Unfiltered"),
                    Variable("mupen64plus-IgnoreTLBExceptions", "AlwaysIgnoreTLB"),
                    Variable("mupen64plus-pak1", "memory"),
                    Variable("mupen64plus-astick-deadzone", "5"),
                    Variable("mupen64plus-astick-sensitivity", "100")
                )
            } else {
                arrayOf(
                    Variable("mupen64plus-cpucore", "dynamic_recompiler"),
                    Variable("mupen64plus-rdp-plugin", "gliden64"),
                    Variable("mupen64plus-rsp-plugin", "hle"),
                    Variable("mupen64plus-43screensize", "640x480"),
                    Variable("mupen64plus-aspect", "4:3"),
                    Variable("mupen64plus-BilinearMode", "standard"),
                    Variable("mupen64plus-EnableFBEmulation", "True"),
                    Variable("mupen64plus-EnableLODEmulation", "True"),
                    Variable("mupen64plus-ThreadedRenderer", "False"),
                    Variable("mupen64plus-pak1", "memory"),
                    Variable("mupen64plus-astick-deadzone", "5"),
                    Variable("mupen64plus-astick-sensitivity", "100")
                )
            }
            "ps1" -> arrayOf(
                // Auto utilise un BIOS réel s'il est installé dans biosDir, sinon le BIOS HLE intégré
                Variable("pcsx_rearmed_bios", "auto"),
                Variable("pcsx_rearmed_region", "auto"),
                Variable("pcsx_rearmed_drc", "enabled"),
                Variable("pcsx_rearmed_dithering", "enabled"),
                Variable("pcsx_rearmed_spu_interpolation", "simple"),
                Variable("pcsx_rearmed_spu_reverb", "enabled"),
                Variable("pcsx_rearmed_show_bios_bootlogo", "disabled"),
                Variable("pcsx_rearmed_frameskip_type", "disabled"),
                Variable("pcsx_rearmed_vibration", "disabled"),
                Variable("pcsx_rearmed_memcard2", "disabled")
            )
            "psp" -> {
                val pspLanguage = when (Locale.getDefault().language.lowercase(Locale.ROOT)) {
                    "fr" -> "French"
                    "es" -> "Spanish"
                    "de" -> "German"
                    "it" -> "Italian"
                    "nl" -> "Dutch"
                    "pt" -> "Portuguese"
                    "ru" -> "Russian"
                    "ja" -> "Japanese"
                    "ko" -> "Korean"
                    "zh" -> "Chinese Simplified"
                    else -> "English"
                }
                arrayOf(
                    Variable("ppsspp_cpu_core", "JIT"),
                    Variable("ppsspp_fast_memory", "enabled"),
                    Variable("ppsspp_ignore_bad_memory_access", "enabled"),
                    Variable("ppsspp_io_timing_method", "Fast"),
                    Variable("ppsspp_memstick_inserted", "enabled"),
                    Variable("ppsspp_language", pspLanguage),
                    Variable("ppsspp_psp_model", "psp_2000_3000"),
                    Variable("ppsspp_backend", "opengl"),
                    Variable("ppsspp_software_rendering", "disabled"),
                    Variable("ppsspp_internal_resolution", "480x272"),
                    Variable("ppsspp_cropto16x9", "enabled"),
                    Variable("ppsspp_frameskip", "disabled"),
                    Variable("ppsspp_auto_frameskip", "disabled"),
                    Variable("ppsspp_frame_duplication", "enabled"),
                    Variable("ppsspp_button_preference", "Cross")
                )
            }
            else -> emptyArray()
        }
    }

    /**
     * Extrait une seule fois le pack open-source `ppsspp-assets.zip` embarqué dans les assets
     * APK vers `biosDir/PPSSPP/` (compat.ini, polices libres flash0/font, atlas PPGE).
     * Garantit un fonctionnement 100 % hors-ligne dès le premier lancement PSP.
     */
    private fun ensurePpssppAssetsReady() {
        val targetDir = File(biosDir, "PPSSPP")
        val compatFile = File(targetDir, "compat.ini")
        val versionFile = File(targetDir, ".serom-assets-version")
        val currentVersion = try {
            if (versionFile.exists()) versionFile.readText(Charsets.UTF_8).trim() else ""
        } catch (_: Throwable) {
            ""
        }
        if (compatFile.exists() && currentVersion == PPSSPP_ASSETS_VERSION) {
            return
        }
        targetDir.mkdirs()
        val canonicalRoot = targetDir.canonicalFile
        context.assets.open(PPSSPP_ASSETS_ARCHIVE).use { raw ->
            ZipInputStream(raw.buffered()).use { zis ->
                val buf = ByteArray(64 * 1024)
                while (true) {
                    val entry = zis.nextEntry ?: break
                    val rel = entry.name.replace('\\', '/').trimStart('/')
                    if (rel.isEmpty() || rel.contains("..")) continue
                    val outFile = File(canonicalRoot, rel).canonicalFile
                    if (!outFile.path.startsWith(canonicalRoot.path + File.separator)) continue
                    if (entry.isDirectory) {
                        outFile.mkdirs()
                    } else {
                        outFile.parentFile?.mkdirs()
                        FileOutputStream(outFile).use { fos ->
                            while (true) {
                                val n = zis.read(buf)
                                if (n <= 0) break
                                fos.write(buf, 0, n)
                            }
                        }
                    }
                    zis.closeEntry()
                }
            }
        }
        versionFile.writeText(PPSSPP_ASSETS_VERSION, Charsets.UTF_8)
        Log.i(TAG, "Assets PPSSPP $PPSSPP_ASSETS_VERSION extraits dans ${targetDir.absolutePath}")
    }

    /** Retourne le nombre d'octets présents dans le dossier Memory Stick SAVEDATA d'un jeu PSP */
    private fun computePspSaveDataBytes(romId: String): Long {
        val saveDataDir = File(savesDir, "psp/${sanitizeId(romId)}/PSP/SAVEDATA")
        if (!saveDataDir.exists() || !saveDataDir.isDirectory) return 0L
        var total = 0L
        saveDataDir.walkTopDown().forEach { f ->
            if (f.isFile && f.length() > 0L) {
                total += f.length()
            }
        }
        return total
    }

    override fun handleOnPause() {
        super.handleOnPause()
        isHostPaused = true
        val owner = sessionLifecycle ?: return
        if (retroView == null || isDestroying) return
        val pauseAction: () -> Unit = {
            try {
                if (owner === sessionLifecycle &&
                    owner.registry.currentState.isAtLeast(Lifecycle.State.STARTED) &&
                    owner.registry.currentState != Lifecycle.State.DESTROYED
                ) {
                    owner.registry.currentState = Lifecycle.State.STARTED
                    isGlSurfacePaused = true
                }
            } catch (t: Throwable) {
                Log.w(TAG, "Erreur transition pause session", t)
            }
        }
        if (Looper.myLooper() == Looper.getMainLooper()) {
            pauseAction()
        } else {
            activity?.runOnUiThread(pauseAction)
        }
    }

    override fun handleOnResume() {
        super.handleOnResume()
        isHostPaused = false
        val owner = sessionLifecycle ?: return
        val view = retroView ?: return
        if (isDestroying) return
        val resumeAction: () -> Unit = {
            try {
                if (owner === sessionLifecycle &&
                    owner.registry.currentState != Lifecycle.State.DESTROYED
                ) {
                    owner.registry.currentState = Lifecycle.State.RESUMED
                    isGlSurfacePaused = false
                    // Si le menu en jeu ou la pause manuelle était ouvert, maintenir l'émulation figée
                    if (isPausedState) {
                        view.renderMode = GLSurfaceView.RENDERMODE_WHEN_DIRTY
                        LibretroDroid.pause()
                    }
                }
            } catch (t: Throwable) {
                Log.w(TAG, "Erreur transition resume session", t)
            }
        }
        if (Looper.myLooper() == Looper.getMainLooper()) {
            resumeAction()
        } else {
            activity?.runOnUiThread(resumeAction)
        }
    }

    override fun handleOnDestroy() {
        try {
            activity?.runOnUiThread { destroyInternalOnUiThread() }
        } catch (_: Throwable) {
        }
        super.handleOnDestroy()
    }

    private fun destroyInternalOnUiThread(
        expectedView: GLRetroView? = null,
        clearCache: Boolean = true
    ) {
        if (expectedView != null && retroView !== expectedView) {
            return
        }
        isDestroying = true
        launchEventsJob?.cancel()
        launchEventsJob = null
        errorEventsJob?.cancel()
        errorEventsJob = null

        val currentOwner = sessionLifecycle
        val currentView = retroView
        sessionLifecycle = null
        retroView = null
        isSessionActive = false
        activeConsoleId = null
        activeRomId = null
        isPausedState = false
        isGlSurfacePaused = false
        pendingViewportRect = null

        if (currentOwner != null) {
            try {
                // Déclenche proprement ON_PAUSE -> ON_STOP -> ON_DESTROY sur GLRetroView
                // et son RenderLifecycleObserver interne, sans jamais polluer MainActivity.
                if (currentOwner.registry.currentState != Lifecycle.State.DESTROYED) {
                    currentOwner.registry.currentState = Lifecycle.State.DESTROYED
                }
            } catch (t: Throwable) {
                Log.w(TAG, "Erreur destruction sessionLifecycle", t)
            }
        }

        if (currentView != null) {
            try {
                (currentView.parent as? ViewGroup)?.removeView(currentView)
            } catch (_: Throwable) {
            }
        }

        hostContainer?.visibility = View.GONE
        try {
            bridge?.webView?.setBackgroundColor(Color.parseColor("#0f141c"))
        } catch (_: Throwable) {
        }
        if (clearCache) {
            ioExecutor.execute {
                clearActiveRomCache()
            }
        }
        isDestroying = false
    }

    private fun clearActiveRomCache() {
        try {
            activeRomCacheDir.listFiles()?.forEach { f ->
                if (f.isFile) f.delete()
            }
        } catch (_: Throwable) {
        }
    }

    private fun extractSafeExtension(fileName: String?): String {
        if (fileName.isNullOrBlank()) return ".bin"
        val dot = fileName.lastIndexOf('.')
        if (dot < 0 || dot == fileName.length - 1) return ".bin"
        val ext = fileName.substring(dot).lowercase()
        return if (ext.matches(Regex("^\\.[a-z0-9]{1,8}$"))) ext else ".bin"
    }

    /**
     * Copie en streaming (hors thread UI) la cartouche SAF active dans un unique fichier éphémère
     * dans `cacheDir/serom-active-rom` (supprimé automatiquement dès la sortie du jeu).
     * Contourne le bug `fdsan` (`fdopen` + `close(fd)`) de `LibretroDroid 0.14.0::Utils::readFileAsBytes(int)`
     * sur Android 15/16 tout en gardant 0 Mo de stockage permanent dupliqué et 0 pic RAM Dalvik.
     */
    private fun materializeSafCartridgeToCache(uri: Uri, fileName: String?): File {
        clearActiveRomCache()
        val ext = extractSafeExtension(fileName)
        val outFile = File(activeRomCacheDir, "active$ext")
        val input = context.contentResolver.openInputStream(uri)
            ?: throw IllegalStateException(
                "Fichier introuvable dans votre dossier ROM lié. Actualisez ou reliez le dossier dans Réglages."
            )
        input.use { src ->
            outFile.outputStream().use { dst ->
                val buf = ByteArray(64 * 1024)
                var total = 0L
                while (true) {
                    val n = src.read(buf)
                    if (n <= 0) break
                    dst.write(buf, 0, n)
                    total += n
                }
                if (total <= 0L) {
                    throw IllegalStateException("Cartouche vide dans votre dossier ROM lié.")
                }
                dst.flush()
            }
        }
        return outFile
    }

    private fun ensureHostContainer(): FrameLayout? {
        val webView = bridge?.webView ?: return null
        val parent = webView.parent as? ViewGroup ?: return null

        val existing = hostContainer
        if (existing != null && existing.parent === parent) {
            existing.visibility = View.VISIBLE
            return existing
        }

        val container = FrameLayout(context).apply {
            setBackgroundColor(Color.parseColor("#090c11"))
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }
        // Index 0 : placé SOUS la BridgeWebView transparente (coques et menu verre dépoli au-dessus)
        parent.addView(container, 0)
        hostContainer = container
        return container
    }

    private fun applyViewportLayoutParams(
        view: GLRetroView,
        leftPx: Int,
        topPx: Int,
        widthPx: Int,
        heightPx: Int
    ) {
        val safeW = maxOf(64, widthPx)
        val safeH = maxOf(64, heightPx)
        val lp = (view.layoutParams as? FrameLayout.LayoutParams)
            ?: FrameLayout.LayoutParams(safeW, safeH)
        lp.width = safeW
        lp.height = safeH
        lp.gravity = Gravity.TOP or Gravity.START
        lp.leftMargin = maxOf(0, leftPx)
        lp.topMargin = maxOf(0, topPx)
        view.layoutParams = lp
    }

    /**
     * Résout et applique dynamiquement l'identifiant Libretro de manette PS1
     * (« standard » = croix directionnelle classique, « analog » = mode analogique)
     * directement à partir de la table exposée par PCSX ReARMed.
     */
    private fun applyPs1ControllerType(view: GLRetroView, mode: String) {
        try {
            val port0 = view.getControllers().firstOrNull().orEmpty()
            val targetId = if (mode == "analog") {
                port0.firstOrNull { ctrl ->
                    val d = ctrl.description?.lowercase().orEmpty()
                    (d.contains("dualshock") || d.contains("analog")) && !d.contains("negcon")
                }?.id ?: 517 // RETRO_DEVICE_SUBCLASS(RETRO_DEVICE_ANALOG, 2)
            } else {
                port0.firstOrNull { ctrl ->
                    ctrl.description?.lowercase().orEmpty().contains("standard")
                }?.id ?: 1 // RETRO_DEVICE_JOYPAD
            }
            view.setControllerType(0, targetId)
            try {
                view.setControllerType(1, targetId)
            } catch (_: Throwable) {
            }
            Log.i(TAG, "Mode manette PS1 appliqué (ports 0-1) : $mode (deviceId=$targetId)")
        } catch (t: Throwable) {
            Log.w(TAG, "Impossible d'appliquer le mode manette PS1 ($mode)", t)
        }
    }

    @PluginMethod
    fun launch(call: PluginCall) {
        val consoleId = call.getString("consoleId") ?: return call.reject("consoleId requis.")
        val romId = call.getString("romId") ?: return call.reject("romId requis.")
        val romPath = call.getString("romPath") ?: return call.reject("romPath requis.")
        val romFileName = call.getString("fileName")
        val companionFilesJson = call.getArray("companionFiles")
        val screenFilter = call.getString("screenFilter") ?: "sharp"
        val dsMode = call.getString("dsScreenMode") ?: "both"
        val orientation = call.getString("orientation") ?: "portrait"
        val n64RenderMode = call.getString("n64RenderMode") ?: "auto"
        val ps1PadMode = call.getString("ps1PadMode") ?: "standard"
        val muted = call.getBoolean("muted") ?: false
        val leftPx = call.getInt("leftPx") ?: 0
        val topPx = call.getInt("topPx") ?: 0
        val widthPx = call.getInt("widthPx") ?: 320
        val heightPx = call.getInt("heightPx") ?: 240

        val coreLib = CORE_LIBRARY_MAP[consoleId]
            ?: return call.reject("Aucun cœur ARM64 configuré pour $consoleId.")

        val isContentUri = romPath.startsWith("content://")
        val hasCompanions = companionFilesJson != null && companionFilesJson.length() > 0
        val useDirectVfs = isContentUri && (consoleId in VFS_STREAMING_CONSOLES || hasCompanions)

        // Exécute la préparation I/O (ouverture SAF / cache éphémère / sonde N64 / lecture SRAM) hors thread UI
        ioExecutor.execute {
            var romFile: File? = null
            val openedVirtualFiles = mutableListOf<VirtualFile>()
            val openedPfds = mutableListOf<ParcelFileDescriptor>()

            fun closeOpenedPfdsSafely() {
                for (pfd in openedPfds) {
                    try {
                        pfd.close()
                    } catch (_: Throwable) {
                    }
                }
                openedPfds.clear()
                openedVirtualFiles.clear()
            }

            try {
                if (consoleId == "psp") {
                    ensurePpssppAssetsReady()
                }
                val n64Probe: N64RomProbe?
                var missingLibCryptSbi = false
                if (useDirectVfs) {
                    val primaryUri = Uri.parse(romPath)
                    val primaryPfd = try {
                        context.contentResolver.openFileDescriptor(primaryUri, "r")
                    } catch (t: Throwable) {
                        Log.w(TAG, "Impossible d'ouvrir l'URI SAF $romPath", t)
                        null
                    }
                    if (primaryPfd == null) {
                        return@execute call.reject(
                            "Fichier introuvable dans votre dossier ROM lié. Actualisez ou reliez le dossier dans Réglages."
                        )
                    }
                    openedPfds.add(primaryPfd)
                    val primaryVirtualPath = (romFileName?.takeIf { it.isNotBlank() }
                        ?: primaryUri.lastPathSegment?.substringAfterLast('/')
                        ?: "cartouche.bin")
                    openedVirtualFiles.add(VirtualFile(primaryVirtualPath, primaryPfd))

                    var hasSubchannelFile = false
                    var firstBinCompanionUri: Uri? = null
                    if (companionFilesJson != null) {
                        for (i in 0 until companionFilesJson.length()) {
                            val obj = companionFilesJson.optJSONObject(i) ?: continue
                            val vPath = obj.optString("virtualPath", "").trim()
                            val cUriStr = obj.optString("uri", "").trim()
                            if (vPath.isEmpty() || cUriStr.isEmpty()) continue
                            val lowerVp = vPath.lowercase()
                            if (lowerVp.endsWith(".sbi") || lowerVp.endsWith(".sub")) {
                                hasSubchannelFile = true
                            }
                            if (firstBinCompanionUri == null && (lowerVp.endsWith(".bin") || lowerVp.endsWith(".img"))) {
                                firstBinCompanionUri = Uri.parse(cUriStr)
                            }
                            val cPfd = try {
                                context.contentResolver.openFileDescriptor(Uri.parse(cUriStr), "r")
                            } catch (t: Throwable) {
                                Log.w(TAG, "Fichier compagnon SAF illisible : $vPath", t)
                                null
                            }
                            if (cPfd == null) {
                                closeOpenedPfdsSafely()
                                return@execute call.reject(
                                    "Fichier associé manquant dans le dossier ROM lié ($vPath)."
                                )
                            }
                            openedPfds.add(cPfd)
                            openedVirtualFiles.add(VirtualFile(vPath, cPfd))
                        }
                    }

                    if (consoleId == "ps1" && !hasSubchannelFile && firstBinCompanionUri != null) {
                        missingLibCryptSbi = probePs1MissingLibCryptSbi(
                            context.contentResolver.openInputStream(firstBinCompanionUri)
                        )
                    }
                    n64Probe = if (consoleId == "n64") probeN64ContentUri(primaryUri) else null
                    Log.i(
                        TAG,
                        "Lancement VFS ($consoleId) : ext=${extractSafeExtension(primaryVirtualPath)}, fichiers=${openedVirtualFiles.size}, sbi=$hasSubchannelFile, missingLibCrypt=$missingLibCryptSbi"
                    )
                } else if (isContentUri) {
                    val f = materializeSafCartridgeToCache(Uri.parse(romPath), romFileName)
                    romFile = f
                    n64Probe = if (consoleId == "n64") probeN64Rom(f) else null
                } else {
                    val f = File(romPath)
                    if (!f.exists() || f.length() == 0L) {
                        return@execute call.reject("Cartouche introuvable sur le stockage Android.")
                    }
                    romFile = f
                    n64Probe = if (consoleId == "n64") probeN64Rom(f) else null
                }

                if (n64Probe?.unsupportedCustomIpl3 == true) {
                    closeOpenedPfdsSafely()
                    if (isContentUri && !useDirectVfs) clearActiveRomCache()
                    return@execute call.reject(
                        "Cette cartouche homebrew utilise un chargeur IPL3 compressé (Libdragon récent) incompatible avec Mupen64Plus. Utilisez une cartouche N64 standard ou un homebrew au format CIC classique."
                    )
                }

                val useN64Lle = if (consoleId == "n64") {
                    when (n64RenderMode) {
                        "compat" -> true
                        "fast" -> false
                        else -> n64Probe?.needsLle ?: false
                    }
                } else {
                    false
                }

                val effectiveSavesDir = if (consoleId == "psp") {
                    File(savesDir, "psp/${sanitizeId(romId)}").apply { mkdirs() }
                } else {
                    savesDir
                }

                val sramFile = File(savesDir, "${sanitizeId(romId)}.sav")
                val initialSram = if (consoleId != "psp" && sramFile.exists() && sramFile.length() > 0L) {
                    try {
                        sramFile.readBytes()
                    } catch (_: Throwable) {
                        null
                    }
                } else {
                    null
                }

                val act = activity
                if (act == null) {
                    closeOpenedPfdsSafely()
                    if (isContentUri && !useDirectVfs) clearActiveRomCache()
                    return@execute call.reject("Activité Android indisponible.")
                }

                act.runOnUiThread {
                    try {
                        destroyInternalOnUiThread(clearCache = false)

                        val container = ensureHostContainer()
                        if (container == null) {
                            closeOpenedPfdsSafely()
                            if (isContentUri && !useDirectVfs) {
                                ioExecutor.execute { clearActiveRomCache() }
                            }
                            return@runOnUiThread call.reject("Conteneur natif indisponible.")
                        }

                        // Rendre la WebView transparente pour révéler la surface OpenGL ES 60 ips en dessous
                        bridge?.webView?.setBackgroundColor(Color.TRANSPARENT)

                        val data = GLRetroViewData(act).apply {
                            coreFilePath = coreLib
                            if (useDirectVfs) {
                                gameVirtualFiles = openedVirtualFiles.toList()
                            } else {
                                gameFilePath = romFile!!.absolutePath
                            }
                            systemDirectory = biosDir.absolutePath
                            savesDirectory = effectiveSavesDir.absolutePath
                            variables = buildCoreVariables(consoleId, dsMode, orientation, useN64Lle)
                            saveRAMState = initialSram
                            shader = resolveShader(screenFilter)
                            rumbleEventsEnabled = false
                            preferLowLatencyAudio = true
                            skipDuplicateFrames = false
                            enableMicrophone = false
                        }

                        val view = GLRetroView(act, data).apply {
                            setZOrderOnTop(false)
                            setZOrderMediaOverlay(false)
                        }

                        // Une fois GLRetroView créé, LibretroDroid détachera et fermera les descripteurs de fichiers
                        openedPfds.clear()

                        applyViewportLayoutParams(view, leftPx, topPx, widthPx, heightPx)
                        container.removeAllViews()
                        container.addView(view)

                        val sessionOwner = RetroSessionLifecycleOwner()
                        sessionLifecycle = sessionOwner
                        retroView = view
                        isSessionActive = true
                        activeConsoleId = consoleId
                        activeRomId = romId
                        dsScreenMode = dsMode
                        orientationMode = orientation
                        activePs1PadMode = ps1PadMode
                        isPausedState = false
                        isDestroying = false

                        // Utilise un LifecycleOwner dédié (jamais MainActivity) pour isoler le
                        // RenderLifecycleObserver interne de GLRetroView et éviter tout crash en onPause()
                        sessionOwner.registry.addObserver(view)
                        if (isHostPaused) {
                            sessionOwner.registry.currentState = Lifecycle.State.STARTED
                            isGlSurfacePaused = true
                        } else {
                            sessionOwner.registry.currentState = Lifecycle.State.RESUMED
                            isGlSurfacePaused = false
                        }

                        var settled = false
                        errorEventsJob = pluginScope.launch {
                            val errCode = view.getGLRetroErrors().first()
                            if (!settled) {
                                settled = true
                                val msg = when (errCode) {
                                    GLRetroView.ERROR_LOAD_LIBRARY ->
                                        "Impossible de charger le cœur natif ($coreLib)."
                                    GLRetroView.ERROR_LOAD_GAME ->
                                        "Impossible d'ouvrir cette cartouche avec le moteur natif."
                                    GLRetroView.ERROR_GL_NOT_COMPATIBLE ->
                                        "OpenGL ES incompatible sur cet appareil."
                                    else -> "Erreur moteur natif (code $errCode)."
                                }
                                destroyInternalOnUiThread()
                                call.reject(msg)
                            }
                        }

                        launchEventsJob = pluginScope.launch {
                            val rendered = withTimeoutOrNull(12_000L) {
                                view.getGLRetroEvents().first {
                                    it is GLRetroView.GLRetroEvents.FrameRendered
                                }
                            }
                            if (!settled) {
                                settled = true
                                if (rendered != null) {
                                    view.audioEnabled = !muted
                                    view.frameSpeed = 1
                                    var diskCount = 1
                                    var currentDisk = 0
                                    if (consoleId == "ps1") {
                                        applyPs1ControllerType(view, ps1PadMode)
                                        try {
                                            diskCount = maxOf(1, LibretroDroid.availableDisks())
                                            currentDisk = LibretroDroid.currentDisk().coerceIn(0, diskCount - 1)
                                        } catch (_: Throwable) {
                                        }
                                    }
                                    call.resolve(
                                        JSObject()
                                            .put("started", true)
                                            .put("core", coreLib)
                                            .put("diskCount", diskCount)
                                            .put("currentDisk", currentDisk)
                                            .put("missingLibCryptSbi", missingLibCryptSbi)
                                    )
                                } else {
                                    destroyInternalOnUiThread()
                                    call.reject("Délai dépassé au démarrage du moteur natif.")
                                }
                            }
                        }
                    } catch (t: Throwable) {
                        Log.e(TAG, "Échec launch LibretroDroid", t)
                        closeOpenedPfdsSafely()
                        destroyInternalOnUiThread()
                        call.reject("Échec du démarrage natif : ${t.message}")
                    }
                }
            } catch (t: Throwable) {
                Log.e(TAG, "Échec préparation launch SAF", t)
                closeOpenedPfdsSafely()
                call.reject(t.message ?: "Impossible d'ouvrir cette cartouche.")
            }
        }
    }

    @PluginMethod
    fun setViewportRect(call: PluginCall) {
        val leftPx = call.getInt("leftPx") ?: 0
        val topPx = call.getInt("topPx") ?: 0
        val widthPx = call.getInt("widthPx") ?: 320
        val heightPx = call.getInt("heightPx") ?: 240
        val view = retroView ?: return call.resolve()

        activity?.runOnUiThread {
            try {
                // Ne jamais redimensionner GLSurfaceView pendant la pause (RENDERMODE_WHEN_DIRTY)
                // pour éviter tout blocage synchrone de GLSurfaceView.onWindowResize() sur le thread UI.
                if (isPausedState || isHostPaused || isGlSurfacePaused) {
                    pendingViewportRect = intArrayOf(leftPx, topPx, widthPx, heightPx)
                } else {
                    pendingViewportRect = null
                    applyViewportLayoutParams(view, leftPx, topPx, widthPx, heightPx)
                    view.requestLayout()
                }
            } catch (_: Throwable) {
            }
            call.resolve()
        } ?: call.resolve()
    }

    @PluginMethod
    fun setSubScreenRects(call: PluginCall) {
        val rawArr = call.getArray("rects")
        val floatArr = if (rawArr != null && rawArr.length() >= 8 && rawArr.length() % 8 == 0) {
            FloatArray(rawArr.length()) { i -> rawArr.optDouble(i, 0.0).toFloat() }
        } else {
            FloatArray(0)
        }
        try {
            LibretroDroid.setSubScreenRects(floatArr)
        } catch (t: Throwable) {
            Log.w(TAG, "Erreur setSubScreenRects", t)
        }
        call.resolve()
    }

    @PluginMethod
    fun setDsScreenLayout(call: PluginCall) {
        val mode = call.getString("mode") ?: "both"
        val orientation = call.getString("orientation") ?: "portrait"
        dsScreenMode = mode
        orientationMode = orientation

        val view = retroView
        if (view != null && activeConsoleId == "ds") {
            try {
                view.updateVariables(
                    Variable("melonds_screen_layout1", computeMelonDsLayoutValue(mode, orientation)),
                    Variable("melonds_hybrid_ratio", computeMelonDsHybridRatio(mode)),
                    Variable("melonds_hybrid_small_screen", "one"),
                    Variable("melonds_screen_gap", if (mode == "both") "6" else "0")
                )
            } catch (t: Throwable) {
                Log.w(TAG, "Impossible de changer la disposition DS", t)
            }
        }
        call.resolve()
    }

    @PluginMethod
    fun setPs1PadMode(call: PluginCall) {
        val mode = call.getString("mode") ?: "standard"
        activePs1PadMode = mode
        val view = retroView
        if (view != null && activeConsoleId == "ps1") {
            ioExecutor.execute {
                try {
                    runOnRetroThread(view, timeoutMs = 1500L, allowDirectWhenHostPaused = true) {
                        applyPs1ControllerType(view, mode)
                    }
                } catch (t: Throwable) {
                    Log.w(TAG, "Erreur bascule mode manette PS1", t)
                }
                call.resolve(JSObject().put("mode", mode))
            }
        } else {
            call.resolve(JSObject().put("mode", mode))
        }
    }

    @PluginMethod
    fun getDiskInfo(call: PluginCall) {
        val view = retroView ?: return call.resolve(
            JSObject().put("total", 1).put("current", 0)
        )
        ioExecutor.execute {
            try {
                val (total, current) = runOnRetroThread(
                    view,
                    timeoutMs = 1500L,
                    allowDirectWhenHostPaused = true
                ) {
                    val t = maxOf(1, LibretroDroid.availableDisks())
                    val c = LibretroDroid.currentDisk().coerceIn(0, t - 1)
                    t to c
                }
                call.resolve(JSObject().put("total", total).put("current", current))
            } catch (_: Throwable) {
                call.resolve(JSObject().put("total", 1).put("current", 0))
            }
        }
    }

    @PluginMethod
    fun changeDisk(call: PluginCall) {
        val index = call.getInt("index") ?: return call.reject("index requis.")
        val view = retroView ?: return call.reject("Aucune partie active.")
        ioExecutor.execute {
            try {
                val (total, nextCurrent) = runOnRetroThread(
                    view,
                    timeoutMs = 2500L,
                    allowDirectWhenHostPaused = false
                ) {
                    val t = maxOf(1, LibretroDroid.availableDisks())
                    val clamped = index.coerceIn(0, t - 1)
                    LibretroDroid.changeDisk(clamped)
                    val cur = LibretroDroid.currentDisk().coerceIn(0, t - 1)
                    t to cur
                }
                call.resolve(JSObject().put("total", total).put("current", nextCurrent))
            } catch (t: Throwable) {
                call.reject("Impossible de changer de disque : ${t.message}")
            }
        }
    }

    @PluginMethod
    fun setScreenFilter(call: PluginCall) {
        val filter = call.getString("filter") ?: "sharp"
        val view = retroView
        if (view != null) {
            activity?.runOnUiThread {
                try {
                    // Ne pas appeler requestRender() en pause : cela exécuterait retro_run() en pause
                    // et figerait la 1re frame intermédiaire sans FBO des shaders multi-passes (CUT2).
                    view.shader = resolveShader(filter)
                } catch (_: Throwable) {
                }
                call.resolve()
            }
        } else {
            call.resolve()
        }
    }

    @PluginMethod
    fun sendButton(call: PluginCall) {
        val button = call.getString("button") ?: return call.resolve()
        val pressed = call.getBoolean("pressed") ?: false
        val port = (call.getInt("port") ?: 0).coerceIn(0, 3)
        val keyCode = BUTTON_TO_KEYCODE[button] ?: return call.resolve()
        val view = retroView ?: return call.resolve()

        val action = if (pressed) KeyEvent.ACTION_DOWN else KeyEvent.ACTION_UP
        try {
            view.sendKeyEvent(action, keyCode, port)
        } catch (_: Throwable) {
        }
        call.resolve()
    }

    @PluginMethod
    fun releaseAllButtons(call: PluginCall) {
        val view = retroView ?: return call.resolve()
        for (port in 0..1) {
            for (keyCode in BUTTON_TO_KEYCODE.values) {
                try {
                    view.sendKeyEvent(KeyEvent.ACTION_UP, keyCode, port)
                } catch (_: Throwable) {
                }
            }
            try {
                view.sendMotionEvent(GLRetroView.MOTION_SOURCE_ANALOG_LEFT, 0f, 0f, port)
                view.sendMotionEvent(GLRetroView.MOTION_SOURCE_ANALOG_RIGHT, 0f, 0f, port)
            } catch (_: Throwable) {
            }
        }
        call.resolve()
    }

    @PluginMethod
    fun sendAnalog(call: PluginCall) {
        val view = retroView ?: return call.resolve()
        val stick = call.getString("stick") ?: "left"
        val port = (call.getInt("port") ?: 0).coerceIn(0, 3)
        val x = (call.getDouble("x") ?: 0.0).toFloat().coerceIn(-1f, 1f)
        val y = (call.getDouble("y") ?: 0.0).toFloat().coerceIn(-1f, 1f)
        val source = if (stick == "right") {
            GLRetroView.MOTION_SOURCE_ANALOG_RIGHT
        } else {
            GLRetroView.MOTION_SOURCE_ANALOG_LEFT
        }
        try {
            view.sendMotionEvent(source, x, y, port)
        } catch (_: Throwable) {
        }
        call.resolve()
    }

    @PluginMethod
    fun sendTouchPointer(call: PluginCall) {
        if (retroView == null) return call.resolve()
        val pressed = call.getBoolean("pressed") ?: false
        if (!pressed) {
            try {
                if (dsScreenMode == "custom-split") {
                    LibretroDroid.onMotionEvent(0, LibretroDroid.MOTION_SOURCE_POINTER, -10f, -10f)
                } else {
                    LibretroDroid.onTouchEvent(-10f, 10f)
                }
            } catch (_: Throwable) {
            }
            return call.resolve()
        }

        val u = (call.getDouble("u") ?: 0.5).toFloat().coerceIn(0f, 1f)
        val v = (call.getDouble("v") ?: 0.5).toFloat().coerceIn(0f, 1f)

        // En mode 2 écrans indépendants (skins DS), court-circuite VideoLayout.getRelativePosition()
        // dont le ratio ne correspond pas à la boîte multi-écrans : envoie directement [0, 1] dans le framebuffer top-bottom (gap=0).
        if (dsScreenMode == "custom-split") {
            try {
                LibretroDroid.onMotionEvent(
                    0,
                    LibretroDroid.MOTION_SOURCE_POINTER,
                    u,
                    0.5f + v * 0.5f
                )
            } catch (_: Throwable) {
            }
            call.resolve()
            return
        }

        // Conversion exacte vers l'espace normalisé [-1, +1] de GLRetroView selon la disposition DS active
        val normX: Float
        val normY: Float
        when {
            dsScreenMode == "bottom" -> {
                normX = u * 2f - 1f
                normY = v * 2f - 1f
            }
            dsScreenMode == "hybrid-top-2" || dsScreenMode == "hybrid-top-3" -> {
                val ratio = if (dsScreenMode == "hybrid-top-3") 3f else 2f
                normX = ((ratio + u) / (ratio + 1f)) * 2f - 1f
                normY = (v / ratio) * 2f - 1f
            }
            orientationMode == "landscape" -> {
                // Mode left-right : l'écran tactile inférieur DS occupe la moitié droite [0, +1]
                normX = u
                normY = v * 2f - 1f
            }
            else -> {
                // Mode top-bottom : l'écran tactile inférieur DS occupe la moitié basse [0, +1]
                normX = u * 2f - 1f
                normY = v
            }
        }

        try {
            LibretroDroid.onTouchEvent(normX.coerceIn(-1f, 1f), normY.coerceIn(-1f, 1f))
        } catch (_: Throwable) {
        }
        call.resolve()
    }

    /**
     * Exécute un appel Libretro natif sur GLThread (contexte OpenGL ES + affinité JIT)
     * avec délai maximum strict. Même lorsque le jeu est en pause dans le menu SéROM
     * (RENDERMODE_WHEN_DIRTY), GLThread reste actif et traite immédiatement queueEvent()
     * sans aucune course contre retro_run().
     */
    private fun <T> runOnRetroThread(
        view: GLRetroView,
        timeoutMs: Long = 3000L,
        allowDirectWhenHostPaused: Boolean = true,
        block: () -> T
    ): T {
        if (isDestroying || retroView !== view) {
            throw IllegalStateException("Session d'émulation fermée.")
        }
        if (Thread.currentThread().name.startsWith("GLThread")) {
            return block()
        }
        if (isHostPaused || isGlSurfacePaused || !view.isAttachedToWindow) {
            if (allowDirectWhenHostPaused && isGlSurfacePaused && !isDestroying && retroView === view) {
                return block()
            }
            throw IllegalStateException("Surface d'émulation en pause.")
        }

        val resultRef = AtomicReference<T>()
        val errorRef = AtomicReference<Throwable>()
        val latch = CountDownLatch(1)

        view.queueEvent {
            try {
                if (!isDestroying && retroView === view) {
                    resultRef.set(block())
                } else {
                    errorRef.set(IllegalStateException("Session d'émulation fermée."))
                }
            } catch (t: Throwable) {
                errorRef.set(t)
            } finally {
                latch.countDown()
            }
        }

        val completed = latch.await(timeoutMs, TimeUnit.MILLISECONDS)
        if (!completed) {
            throw TimeoutException("Délai dépassé sur le cœur natif (${timeoutMs} ms).")
        }
        errorRef.get()?.let { throw it }
        @Suppress("UNCHECKED_CAST")
        return resultRef.get() as T
    }

    @PluginMethod
    fun setPaused(call: PluginCall) {
        val paused = call.getBoolean("paused") ?: false
        val view = retroView ?: return call.resolve()
        if (paused == isPausedState) return call.resolve()

        activity?.runOnUiThread {
            try {
                if (retroView !== view || isDestroying) {
                    call.resolve()
                    return@runOnUiThread
                }
                isPausedState = paused
                if (paused) {
                    // Coupe la boucle 60 ips et exécute LibretroDroid.pause() sur GLThread
                    // (sérialisé avec retro_run, zéro race sur input/AAudio et zéro blocage UI).
                    view.renderMode = GLSurfaceView.RENDERMODE_WHEN_DIRTY
                    view.queueEvent {
                        try {
                            if (retroView === view && !isDestroying) {
                                LibretroDroid.pause()
                            }
                        } catch (_: Throwable) {
                        }
                    }
                } else {
                    view.queueEvent {
                        try {
                            if (retroView === view && !isDestroying) {
                                LibretroDroid.resume()
                            }
                        } catch (_: Throwable) {
                        }
                    }
                    view.renderMode = GLSurfaceView.RENDERMODE_CONTINUOUSLY
                    val deferred = pendingViewportRect
                    if (deferred != null && !isHostPaused && !isGlSurfacePaused) {
                        pendingViewportRect = null
                        applyViewportLayoutParams(
                            view,
                            deferred[0],
                            deferred[1],
                            deferred[2],
                            deferred[3]
                        )
                        view.requestLayout()
                    }
                    view.requestRender()
                }
            } catch (_: Throwable) {
            }
            call.resolve()
        } ?: call.resolve()
    }

    @PluginMethod
    fun setFastForward(call: PluginCall) {
        val enabled = call.getBoolean("enabled") ?: false
        val ratio = (call.getInt("ratio") ?: 2).coerceIn(1, 4)
        val view = retroView ?: return call.resolve(JSObject().put("fastForward", false))

        try {
            view.frameSpeed = if (enabled) ratio else 1
            call.resolve(JSObject().put("fastForward", enabled))
        } catch (_: Throwable) {
            call.resolve(JSObject().put("fastForward", false))
        }
    }

    @PluginMethod
    fun setMuted(call: PluginCall) {
        val muted = call.getBoolean("muted") ?: false
        val view = retroView ?: return call.resolve(JSObject().put("muted", muted))
        try {
            view.audioEnabled = !muted
            call.resolve(JSObject().put("muted", muted))
        } catch (_: Throwable) {
            call.resolve(JSObject().put("muted", muted))
        }
    }

    @PluginMethod
    fun restart(call: PluginCall) {
        val view = retroView ?: return call.resolve()
        ioExecutor.execute {
            try {
                view.frameSpeed = 1
                runOnRetroThread(view, timeoutMs = 2000L, allowDirectWhenHostPaused = false) {
                    LibretroDroid.reset()
                }
                call.resolve()
            } catch (t: Throwable) {
                call.reject("Impossible de redémarrer la console : ${t.message}")
            }
        }
    }

    /** Capture directe OpenGL ES via PixelCopy (API 24+, quelques millisecondes) */
    private fun captureRetroViewBitmap(view: GLRetroView): Bitmap? {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N) return null
        if (isHostPaused || isDestroying || !view.isAttachedToWindow) return null
        val surfaceValid = try {
            view.holder?.surface?.isValid == true
        } catch (_: Throwable) {
            false
        }
        if (!surfaceValid) return null
        val w = view.width
        val h = view.height
        if (w <= 0 || h <= 0) return null

        val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val latch = CountDownLatch(1)
        var copyResult = PixelCopy.ERROR_UNKNOWN

        mainHandler.post {
            try {
                PixelCopy.request(view, bitmap, { res ->
                    copyResult = res
                    latch.countDown()
                }, mainHandler)
            } catch (_: Throwable) {
                latch.countDown()
            }
        }

        val done = latch.await(1500, TimeUnit.MILLISECONDS)
        if (!done || copyResult != PixelCopy.SUCCESS) {
            bitmap.recycle()
            return null
        }
        return bitmap
    }

    private fun bitmapToThumbnailDataUrl(source: Bitmap): String? {
        return try {
            val maxDim = 320
            val scale = minOf(1f, maxDim.toFloat() / maxOf(source.width, source.height).toFloat())
            val tw = maxOf(1, (source.width * scale).roundToInt())
            val th = maxOf(1, (source.height * scale).roundToInt())
            val scaled = Bitmap.createScaledBitmap(source, tw, th, true)
            val baos = ByteArrayOutputStream()
            val format = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                Bitmap.CompressFormat.WEBP_LOSSY
            } else {
                @Suppress("DEPRECATION")
                Bitmap.CompressFormat.WEBP
            }
            scaled.compress(format, 76, baos)
            if (scaled !== source) scaled.recycle()
            val b64 = Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP)
            "data:image/webp;base64,$b64"
        } catch (_: Throwable) {
            null
        }
    }

    @PluginMethod
    fun saveStateToFile(call: PluginCall) {
        val romId = call.getString("romId") ?: activeRomId ?: return call.reject("romId requis.")
        val stateId = call.getString("stateId") ?: return call.reject("stateId requis.")
        val view = retroView ?: return call.reject("Aucun jeu en cours.")

        ioExecutor.execute {
            if (isDestroying || retroView !== view) {
                return@execute call.reject("Session d'émulation fermée.")
            }
            try {
                val bmp = captureRetroViewBitmap(view)
                val thumb = bmp?.let {
                    val url = bitmapToThumbnailDataUrl(it)
                    it.recycle()
                    url
                }

                if (isDestroying || retroView !== view) {
                    return@execute call.reject("Session d'émulation fermée.")
                }

                // Sérialisation directe sur GLThread (zéro course avec retro_run, contexte EGL intact)
                val stateBytes = runOnRetroThread(
                    view = view,
                    timeoutMs = if (activeConsoleId == "psp") 9000L else 3500L,
                    allowDirectWhenHostPaused = activeConsoleId != "n64" && activeConsoleId != "psp"
                ) {
                    LibretroDroid.serializeState() ?: ByteArray(0)
                }
                if (stateBytes.isEmpty()) {
                    return@execute call.reject("Le cœur n'a retourné aucune donnée d'instantané.")
                }

                val dir = File(statesDir, sanitizeId(romId)).apply { mkdirs() }
                val target = File(dir, "${sanitizeId(stateId)}.state")
                target.writeBytes(stateBytes)

                call.resolve(
                    JSObject()
                        .put("nativePath", target.absolutePath)
                        .put("sizeBytes", stateBytes.size)
                        .put("thumbnailDataUrl", thumb)
                )
            } catch (t: Throwable) {
                Log.e(TAG, "Erreur saveStateToFile", t)
                call.reject("Erreur sauvegarde rapide native : ${t.message}")
            }
        }
    }

    @PluginMethod
    fun loadStateFromFile(call: PluginCall) {
        val romId = call.getString("romId") ?: activeRomId ?: return call.reject("romId requis.")
        val stateId = call.getString("stateId") ?: return call.reject("stateId requis.")
        val view = retroView ?: return call.reject("Aucun jeu en cours.")

        ioExecutor.execute {
            if (isDestroying || retroView !== view) {
                return@execute call.reject("Session d'émulation fermée.")
            }
            try {
                val target = File(File(statesDir, sanitizeId(romId)), "${sanitizeId(stateId)}.state")
                if (!target.exists() || target.length() == 0L) {
                    return@execute call.reject("Fichier instantané introuvable.")
                }
                val stateBytes = target.readBytes()
                // Toujours désérialiser sur GLThread (indispensable pour melonDS DS JIT, Mupen64Plus et PPSSPP GLES3)
                val ok = runOnRetroThread(
                    view = view,
                    timeoutMs = if (activeConsoleId == "psp") 9000L else 4000L,
                    allowDirectWhenHostPaused = false
                ) {
                    LibretroDroid.unserializeState(stateBytes)
                }
                if (!ok) {
                    return@execute call.reject("Instantané incompatible avec ce cœur natif.")
                }
                Log.i(TAG, "loadStateFromFile OK stateId=$stateId (${stateBytes.size} octets)")
                call.resolve(JSObject().put("loaded", true))
            } catch (t: Throwable) {
                Log.e(TAG, "Erreur loadStateFromFile", t)
                call.reject("Erreur chargement instantané natif : ${t.message}")
            }
        }
    }

    @PluginMethod
    fun saveSramToFile(call: PluginCall) {
        val romId = call.getString("romId") ?: activeRomId ?: return call.reject("romId requis.")
        val view = retroView ?: return call.resolve(JSObject().put("saved", false))

        ioExecutor.execute {
            if (isDestroying || retroView !== view) {
                return@execute call.resolve(JSObject().put("saved", false))
            }
            try {
                if (activeConsoleId == "psp") {
                    val pspBytes = computePspSaveDataBytes(romId)
                    if (pspBytes > 0L) {
                        val saveDataDir = File(savesDir, "psp/${sanitizeId(romId)}/PSP/SAVEDATA")
                        return@execute call.resolve(
                            JSObject()
                                .put("saved", true)
                                .put("sizeBytes", pspBytes)
                                .put("nativePath", saveDataDir.absolutePath)
                        )
                    }
                    return@execute call.resolve(JSObject().put("saved", false).put("sizeBytes", 0))
                }
                val sram = runOnRetroThread(
                    view = view,
                    timeoutMs = 2500L,
                    allowDirectWhenHostPaused = true
                ) {
                    LibretroDroid.serializeSRAM() ?: ByteArray(0)
                }
                if (sram.isEmpty()) {
                    return@execute call.resolve(JSObject().put("saved", false).put("sizeBytes", 0))
                }
                val target = File(savesDir, "${sanitizeId(romId)}.sav")
                target.writeBytes(sram)
                call.resolve(
                    JSObject()
                        .put("saved", true)
                        .put("sizeBytes", sram.size)
                        .put("nativePath", target.absolutePath)
                )
            } catch (t: Throwable) {
                Log.w(TAG, "Erreur saveSramToFile", t)
                call.resolve(JSObject().put("saved", false))
            }
        }
    }

    @PluginMethod
    fun captureAndShareScreenshot(call: PluginCall) {
        val rawName = call.getString("fileName") ?: "serom-capture.png"
        val chooserTitle = call.getString("chooserTitle") ?: "Partager ou enregistrer la capture"
        val view = retroView ?: return call.reject("Aucun jeu en cours.")

        ioExecutor.execute {
            try {
                val bmp = captureRetroViewBitmap(view)
                    ?: return@execute call.reject("Impossible de capturer l'écran OpenGL.")
                val safeName = rawName.replace(Regex("[^a-zA-Z0-9._-]"), "_")
                val exportFile = File(exportsDir, safeName)
                exportFile.outputStream().use { out ->
                    bmp.compress(Bitmap.CompressFormat.PNG, 100, out)
                }
                bmp.recycle()

                val uri = FileProvider.getUriForFile(
                    context,
                    "${context.packageName}.fileprovider",
                    exportFile
                )
                val sendIntent = Intent(Intent.ACTION_SEND).apply {
                    type = "image/png"
                    putExtra(Intent.EXTRA_STREAM, uri)
                    putExtra(Intent.EXTRA_TITLE, safeName)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                val chooser = Intent.createChooser(sendIntent, chooserTitle).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }

                activity?.runOnUiThread {
                    try {
                        activity.startActivity(chooser)
                        call.resolve(JSObject().put("shared", true))
                    } catch (e: Exception) {
                        call.reject("Impossible d'ouvrir la feuille de partage Android.", e)
                    }
                } ?: call.reject("Activité Android indisponible.")
            } catch (t: Throwable) {
                call.reject("Erreur capture PNG native : ${t.message}")
            }
        }
    }

    /** Réinitialise tous les codes de triche du cœur Libretro actif */
    @PluginMethod
    fun resetCheats(call: PluginCall) {
        val view = retroView ?: return call.resolve()
        ioExecutor.execute {
            if (isDestroying || retroView !== view) {
                return@execute call.resolve()
            }
            try {
                runOnRetroThread(view = view, timeoutMs = 1500L, allowDirectWhenHostPaused = true) {
                    LibretroDroid.resetCheat()
                }
            } catch (t: Throwable) {
                Log.w(TAG, "Erreur resetCheats", t)
            }
            call.resolve()
        }
    }

    /** Applique ou désactive un code de triche sur le cœur Libretro actif */
    @PluginMethod
    fun setCheat(call: PluginCall) {
        val index = call.getInt("index") ?: 0
        val enabled = call.getBoolean("enabled") ?: false
        val code = call.getString("code") ?: ""
        val view = retroView ?: return call.resolve()
        ioExecutor.execute {
            if (isDestroying || retroView !== view) {
                return@execute call.resolve()
            }
            try {
                runOnRetroThread(view = view, timeoutMs = 1500L, allowDirectWhenHostPaused = true) {
                    LibretroDroid.setCheat(index, enabled, code)
                }
                Log.i(TAG, "setCheat[$index] enabled=$enabled")
            } catch (t: Throwable) {
                Log.w(TAG, "Erreur setCheat[$index]", t)
            }
            call.resolve()
        }
    }

    @PluginMethod
    fun destroy(call: PluginCall) {
        val targetView = retroView ?: return call.resolve()
        isDestroying = true

        // Attend la fin de la file ioExecutor puis vérifie la réactivité de GLThread hors du thread
        // principal : garantit une fermeture propre (< 20 ms) sans jamais déclencher d'ANR.
        ioExecutor.execute {
            if (retroView !== targetView) {
                return@execute call.resolve()
            }
            val glAlive = if (isHostPaused || isGlSurfacePaused || !targetView.isAttachedToWindow) {
                true
            } else {
                val fence = CountDownLatch(1)
                try {
                    targetView.queueEvent { fence.countDown() }
                    fence.await(1200L, TimeUnit.MILLISECONDS)
                } catch (_: Throwable) {
                    false
                }
            }

            val act = activity
            if (act == null) {
                call.resolve()
                return@execute
            }

            if (glAlive) {
                act.runOnUiThread {
                    destroyInternalOnUiThread(expectedView = targetView)
                    call.resolve()
                }
            } else {
                Log.e(TAG, "GLThread figé dans le cœur natif lors de destroy() : repli non-bloquant anti-ANR.")
                try {
                    LibretroDroid.pause()
                } catch (_: Throwable) {
                }
                act.runOnUiThread {
                    if (retroView === targetView) {
                        launchEventsJob?.cancel()
                        launchEventsJob = null
                        errorEventsJob?.cancel()
                        errorEventsJob = null
                        hostContainer?.visibility = View.GONE
                        try {
                            bridge?.webView?.setBackgroundColor(Color.parseColor("#0f141c"))
                        } catch (_: Throwable) {
                        }
                    }
                    call.resolve()
                }
            }
        }
    }
}
