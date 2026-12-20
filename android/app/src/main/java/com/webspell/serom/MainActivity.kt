/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 */

package com.webspell.serom

import android.content.pm.ApplicationInfo
import android.os.Bundle
import android.webkit.WebView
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

        val isDebuggable = (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0
        if (isDebuggable) {
            WebView.setWebContentsDebuggingEnabled(true)
        }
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
