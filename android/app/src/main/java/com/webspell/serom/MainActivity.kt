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

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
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
}
