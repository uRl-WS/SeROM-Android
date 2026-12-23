/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

package com.webspell.serom

import android.content.pm.ApplicationInfo
import android.os.Build
import android.os.Bundle
import android.view.InputDevice
import android.view.KeyEvent
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import com.getcapacitor.BridgeActivity
import com.webspell.serom.plugins.SeromEmulatorPlugin
import com.webspell.serom.plugins.SeromStoragePlugin
import com.webspell.serom.plugins.SeromSystemPlugin
import java.io.File

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        // Purge préventive d'un éventuel ancien Service Worker PWA avant l'ouverture
        // de la WebView, sans jamais toucher IndexedDB, LocalStorage ni les sauvegardes.
        purgeLegacyWebViewServiceWorker()

        // Les plugins Capacitor locaux doivent être enregistrés avant super.onCreate()
        registerPlugin(SeromEmulatorPlugin::class.java)
        registerPlugin(SeromStoragePlugin::class.java)
        registerPlugin(SeromSystemPlugin::class.java)
        super.onCreate(savedInstanceState)

        // Appelé APRÈS super.onCreate() pour laisser BridgeActivity appliquer AppTheme.NoActionBar
        // avant toute création du DecorView (évite l'apparition d'une ActionBar native).
        enableEdgeToEdge()
        installCleanEdgeToEdgeInsetsListener()

        val isDebuggable = (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0
        if (isDebuggable) {
            WebView.setWebContentsDebuggingEnabled(true)
        }
    }

    /**
     * Empêche Android de convertir les boutons physiques non consommés d'une manette Bluetooth/USB
     * (en particulier KEYCODE_BUTTON_B -> Retour système sur Switch/Xbox/PS) pendant une partie active.
     * Appelé uniquement APRÈS que la WebView a reçu l'événement pour navigator.getGamepads().
     */
    private fun isPhysicalGamepadFallbackKey(keyCode: Int, event: KeyEvent?): Boolean {
        if (event == null) return false
        if (KeyEvent.isGamepadButton(keyCode)) return true
        val fromGamepad =
            event.isFromSource(InputDevice.SOURCE_GAMEPAD) ||
                event.isFromSource(InputDevice.SOURCE_JOYSTICK)
        if (!fromGamepad) return false
        return keyCode == KeyEvent.KEYCODE_DPAD_UP ||
            keyCode == KeyEvent.KEYCODE_DPAD_DOWN ||
            keyCode == KeyEvent.KEYCODE_DPAD_LEFT ||
            keyCode == KeyEvent.KEYCODE_DPAD_RIGHT ||
            keyCode == KeyEvent.KEYCODE_DPAD_CENTER
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        if (SeromEmulatorPlugin.isSessionActive && isPhysicalGamepadFallbackKey(keyCode, event)) {
            return true
        }
        return super.onKeyDown(keyCode, event)
    }

    override fun onKeyUp(keyCode: Int, event: KeyEvent?): Boolean {
        if (SeromEmulatorPlugin.isSessionActive && isPhysicalGamepadFallbackKey(keyCode, event)) {
            return true
        }
        return super.onKeyUp(keyCode, event)
    }

    /**
     * Filet de sécurité anti-TransactionTooLargeException lors de l'ouverture d'une
     * activité système (ex. sélecteur SAF ACTION_CREATE_DOCUMENT) : évite qu'un appel
     * plugin volumineux sérialisé par Capacitor dépasse la limite Binder de 1 Mo.
     */
    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        val maxJsonChars = 200_000
        val savedOpts = outState.getString("capacitorLastPluginCallOptions")
        if (savedOpts != null && savedOpts.length > maxJsonChars) {
            outState.putString("capacitorLastPluginCallOptions", "{}")
        }
        val savedBundle = outState.getBundle("capacitorLastPluginCallBundle")
        val bundleJson = savedBundle?.getString("_json")
        if (bundleJson != null && bundleJson.length > maxJsonChars) {
            savedBundle.putString("_json", "{}")
        }
    }

    /**
     * Gère proprement les marges système (encoche, barres) et le clavier virtuel (IME) :
     * - Sur WebView >= 140 (Android 15/16) : laisse passer les insets système pour `env(safe-area-inset-*)`,
     *   redimensionne le DecorView UNE seule fois à la hauteur du clavier, et neutralise l'inset IME
     *   transmis à la WebView afin d'éviter la double réduction (bande noire au-dessus du clavier).
     * - Sur WebView < 140 : applique les marges système nativement sur le DecorView.
     */
    private fun installCleanEdgeToEdgeInsetsListener() {
        val decorView = window.decorView
        val webViewSupportsNativeSafeArea = getWebViewMajorVersion() >= 140

        ViewCompat.setOnApplyWindowInsetsListener(decorView) { view, insets ->
            val systemType =
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            val systemBars = insets.getInsets(systemType)
            val imeInsets = insets.getInsets(WindowInsetsCompat.Type.ime())
            val imeVisible = insets.isVisible(WindowInsetsCompat.Type.ime())

            if (webViewSupportsNativeSafeArea) {
                view.setPadding(0, 0, 0, if (imeVisible) imeInsets.bottom else 0)
                val effectiveBottom = if (imeVisible) 0 else systemBars.bottom
                WindowInsetsCompat.Builder(insets)
                    .setInsets(
                        systemType,
                        Insets.of(
                            systemBars.left,
                            systemBars.top,
                            systemBars.right,
                            effectiveBottom
                        )
                    )
                    .setInsets(WindowInsetsCompat.Type.ime(), Insets.NONE)
                    .setVisible(WindowInsetsCompat.Type.ime(), false)
                    .build()
            } else {
                view.setPadding(
                    systemBars.left,
                    systemBars.top,
                    systemBars.right,
                    if (imeVisible) imeInsets.bottom else systemBars.bottom
                )
                WindowInsetsCompat.Builder(insets)
                    .setInsets(systemType, Insets.NONE)
                    .setInsets(WindowInsetsCompat.Type.ime(), Insets.NONE)
                    .setVisible(WindowInsetsCompat.Type.ime(), false)
                    .build()
            }
        }
        ViewCompat.requestApplyInsets(decorView)
    }

    private fun getWebViewMajorVersion(): Int {
        return runCatching {
            val pkg = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                WebView.getCurrentWebViewPackage()
            } else {
                null
            }
            pkg?.versionName?.substringBefore('.')?.toIntOrNull() ?: 0
        }.getOrDefault(0)
    }

    private fun purgeLegacyWebViewServiceWorker() {
        val dataDir = File(applicationInfo.dataDir)
        val candidates = listOf(
            File(dataDir, "app_webview/Default/Service Worker"),
            File(dataDir, "app_webview/Service Worker")
        )
        for (dir in candidates) {
            if (dir.exists()) {
                runCatching { dir.deleteRecursively() }
            }
        }
    }
}
