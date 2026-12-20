/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 */

package com.webspell.serom.plugins

import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.opengl.GLSurfaceView
import android.os.Build
import android.os.Handler
import android.os.Looper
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
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.zip.CRC32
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
    private var isPausedState: Boolean = false

    @Volatile
    private var isHostPaused: Boolean = false

    @Volatile
    private var isGlSurfacePaused: Boolean = false

    @Volatile
    private var isDestroying: Boolean = false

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

    companion object {
        private const val TAG = "SeromEmulator"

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
            "n64" to "libmupen64plus_next_gles3_libretro_android.so"
        )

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
     * Sonde rapidement (< 2 ms) une cartouche N64 pour :
     * 1) Bloquer proprement les homebrews à chargeur IPL3 compressé personnalisé (Libdragon 2023+)
     *    qui provoquent sinon un SIGSEGV dans Mupen64Plus-Next (HLE IPL3 non exécuté).
     * 2) Activer automatiquement le mode LLE sur les rares jeux commerciaux à microcode spécial.
     */
    private fun probeN64Rom(romFile: File): N64RomProbe {
        return try {
            val scanLen = minOf(romFile.length(), 262_144L).toInt()
            if (scanLen < 0x1000) return N64RomProbe(needsLle = false, unsupportedCustomIpl3 = false)
            val buf = ByteArray(scanLen)
            romFile.inputStream().use { input ->
                var readTotal = 0
                while (readTotal < scanLen) {
                    val n = input.read(buf, readTotal, scanLen - readTotal)
                    if (n <= 0) break
                    readTotal += n
                }
            }
            val b0 = buf[0].toInt() and 0xFF
            val b1 = buf[1].toInt() and 0xFF
            normalizeN64BufferToBigEndian(buf, b0, b1)

            val crc = CRC32()
            crc.update(buf, 0x40, 0x1000 - 0x40)
            val ipl3Crc = crc.value

            val headerCrcZero =
                (0x10 until 0x18).all { idx -> buf[idx].toInt() == 0 }
            val ascii = String(buf, Charsets.ISO_8859_1)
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
            "soft" -> ShaderConfig.CUT()
            else -> ShaderConfig.Sharp
        }
    }

    private fun computeMelonDsLayoutValue(mode: String, orientation: String): String {
        return when (mode) {
            "top" -> "top"
            "bottom" -> "bottom"
            else -> if (orientation == "landscape") "left-right" else "top-bottom"
        }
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
            else -> emptyArray()
        }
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

    private fun destroyInternalOnUiThread(expectedView: GLRetroView? = null) {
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
        activeConsoleId = null
        activeRomId = null
        isPausedState = false
        isGlSurfacePaused = false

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
        isDestroying = false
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

    @PluginMethod
    fun launch(call: PluginCall) {
        val consoleId = call.getString("consoleId") ?: return call.reject("consoleId requis.")
        val romId = call.getString("romId") ?: return call.reject("romId requis.")
        val romPath = call.getString("romPath") ?: return call.reject("romPath requis.")
        val screenFilter = call.getString("screenFilter") ?: "sharp"
        val dsMode = call.getString("dsScreenMode") ?: "both"
        val orientation = call.getString("orientation") ?: "portrait"
        val n64RenderMode = call.getString("n64RenderMode") ?: "auto"
        val muted = call.getBoolean("muted") ?: false
        val leftPx = call.getInt("leftPx") ?: 0
        val topPx = call.getInt("topPx") ?: 0
        val widthPx = call.getInt("widthPx") ?: 320
        val heightPx = call.getInt("heightPx") ?: 240

        val coreLib = CORE_LIBRARY_MAP[consoleId]
            ?: return call.reject("Aucun cœur ARM64 configuré pour $consoleId.")

        val romFile = File(romPath)
        if (!romFile.exists() || romFile.length() == 0L) {
            return call.reject("Cartouche introuvable sur le stockage Android.")
        }

        val n64Probe = if (consoleId == "n64") probeN64Rom(romFile) else null
        if (n64Probe?.unsupportedCustomIpl3 == true) {
            return call.reject(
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

        val sramFile = File(savesDir, "${sanitizeId(romId)}.sav")
        val initialSram = if (sramFile.exists() && sramFile.length() > 0L) {
            try {
                sramFile.readBytes()
            } catch (_: Throwable) {
                null
            }
        } else {
            null
        }

        val act = activity ?: return call.reject("Activité Android indisponible.")

        act.runOnUiThread {
            try {
                destroyInternalOnUiThread()

                val container = ensureHostContainer()
                    ?: return@runOnUiThread call.reject("Conteneur natif indisponible.")

                // Rendre la WebView transparente pour révéler la surface OpenGL ES 60 ips en dessous
                bridge?.webView?.setBackgroundColor(Color.TRANSPARENT)

                val data = GLRetroViewData(act).apply {
                    coreFilePath = coreLib
                    gameFilePath = romFile.absolutePath
                    systemDirectory = biosDir.absolutePath
                    savesDirectory = savesDir.absolutePath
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

                applyViewportLayoutParams(view, leftPx, topPx, widthPx, heightPx)
                container.removeAllViews()
                container.addView(view)

                val sessionOwner = RetroSessionLifecycleOwner()
                sessionLifecycle = sessionOwner
                retroView = view
                activeConsoleId = consoleId
                activeRomId = romId
                dsScreenMode = dsMode
                orientationMode = orientation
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
                            call.resolve(
                                JSObject()
                                    .put("started", true)
                                    .put("core", coreLib)
                            )
                        } else {
                            destroyInternalOnUiThread()
                            call.reject("Délai dépassé au démarrage du moteur natif.")
                        }
                    }
                }
            } catch (t: Throwable) {
                Log.e(TAG, "Échec launch LibretroDroid", t)
                destroyInternalOnUiThread()
                call.reject("Échec du démarrage natif : ${t.message}")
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
                applyViewportLayoutParams(view, leftPx, topPx, widthPx, heightPx)
                view.requestLayout()
            } catch (_: Throwable) {
            }
            call.resolve()
        } ?: call.resolve()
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
                    Variable("melonds_screen_gap", if (mode == "both") "6" else "0")
                )
            } catch (t: Throwable) {
                Log.w(TAG, "Impossible de changer la disposition DS", t)
            }
        }
        call.resolve()
    }

    @PluginMethod
    fun setScreenFilter(call: PluginCall) {
        val filter = call.getString("filter") ?: "sharp"
        val view = retroView
        if (view != null) {
            activity?.runOnUiThread {
                try {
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
        val keyCode = BUTTON_TO_KEYCODE[button] ?: return call.resolve()
        val view = retroView ?: return call.resolve()

        val action = if (pressed) KeyEvent.ACTION_DOWN else KeyEvent.ACTION_UP
        try {
            view.sendKeyEvent(action, keyCode, 0)
        } catch (_: Throwable) {
        }
        call.resolve()
    }

    @PluginMethod
    fun releaseAllButtons(call: PluginCall) {
        val view = retroView ?: return call.resolve()
        for (keyCode in BUTTON_TO_KEYCODE.values) {
            try {
                view.sendKeyEvent(KeyEvent.ACTION_UP, keyCode, 0)
            } catch (_: Throwable) {
            }
        }
        try {
            view.sendMotionEvent(GLRetroView.MOTION_SOURCE_ANALOG_LEFT, 0f, 0f, 0)
            view.sendMotionEvent(GLRetroView.MOTION_SOURCE_ANALOG_RIGHT, 0f, 0f, 0)
        } catch (_: Throwable) {
        }
        call.resolve()
    }

    @PluginMethod
    fun sendAnalog(call: PluginCall) {
        val view = retroView ?: return call.resolve()
        val stick = call.getString("stick") ?: "left"
        val x = (call.getDouble("x") ?: 0.0).toFloat().coerceIn(-1f, 1f)
        val y = (call.getDouble("y") ?: 0.0).toFloat().coerceIn(-1f, 1f)
        val source = if (stick == "right") {
            GLRetroView.MOTION_SOURCE_ANALOG_RIGHT
        } else {
            GLRetroView.MOTION_SOURCE_ANALOG_LEFT
        }
        try {
            view.sendMotionEvent(source, x, y, 0)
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
                LibretroDroid.onTouchEvent(-10f, 10f)
            } catch (_: Throwable) {
            }
            return call.resolve()
        }

        val u = (call.getDouble("u") ?: 0.5).toFloat().coerceIn(0f, 1f)
        val v = (call.getDouble("v") ?: 0.5).toFloat().coerceIn(0f, 1f)

        // Conversion exacte vers l'espace normalisé [-1, +1] de GLRetroView selon la disposition DS active
        val normX: Float
        val normY: Float
        when {
            dsScreenMode == "bottom" -> {
                normX = u * 2f - 1f
                normY = v * 2f - 1f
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
                isPausedState = paused
                if (paused) {
                    // Coupe immédiatement la boucle 60 ips sans lancer de frame supplémentaire ;
                    // GLThread reste prêt à traiter queueEvent() pour les sauvegardes et codes de triche.
                    view.renderMode = GLSurfaceView.RENDERMODE_WHEN_DIRTY
                    LibretroDroid.pause()
                } else {
                    LibretroDroid.resume()
                    view.renderMode = GLSurfaceView.RENDERMODE_CONTINUOUSLY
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
                    timeoutMs = 3500L,
                    allowDirectWhenHostPaused = activeConsoleId != "n64"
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
                // Toujours désérialiser sur GLThread (indispensable pour melonDS DS JIT et Mupen64Plus GLES3)
                val ok = runOnRetroThread(
                    view = view,
                    timeoutMs = 4000L,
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
