/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 */

package com.webspell.serom.plugins

import android.os.Build
import android.view.WindowManager
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "SeromSystem")
class SeromSystemPlugin : Plugin() {
    @Volatile
    private var immersiveEnabled: Boolean = false

    @PluginMethod
    fun setImmersiveMode(call: PluginCall) {
        val enabled = call.getBoolean("enabled") ?: false
        val act = activity
        if (act == null) {
            call.resolve(JSObject().put("immersive", false))
            return
        }

        act.runOnUiThread {
            try {
                val window = act.window
                WindowCompat.setDecorFitsSystemWindows(window, !enabled)
                val controller = WindowInsetsControllerCompat(window, window.decorView)
                if (enabled) {
                    controller.systemBarsBehavior =
                        WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                    controller.hide(WindowInsetsCompat.Type.systemBars())
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                        val attrs = window.attributes
                        attrs.layoutInDisplayCutoutMode =
                            WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
                        window.attributes = attrs
                    }
                } else {
                    controller.show(WindowInsetsCompat.Type.systemBars())
                }
                immersiveEnabled = enabled
                call.resolve(JSObject().put("immersive", immersiveEnabled))
            } catch (e: Exception) {
                call.reject("Impossible de modifier le mode plein écran immersif.", e)
            }
        }
    }

    @PluginMethod
    fun setKeepScreenOn(call: PluginCall) {
        val enabled = call.getBoolean("enabled") ?: false
        val act = activity
        if (act == null) {
            call.resolve()
            return
        }

        act.runOnUiThread {
            try {
                if (enabled) {
                    act.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                } else {
                    act.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                }
                call.resolve()
            } catch (e: Exception) {
                call.reject("Impossible de régler le maintien d'écran allumé.", e)
            }
        }
    }

    @PluginMethod
    fun getSystemInfo(call: PluginCall) {
        val versionName = try {
            val info = context.packageManager.getPackageInfo(context.packageName, 0)
            info.versionName ?: "0.1.0"
        } catch (_: Exception) {
            "0.1.0"
        }

        val res = JSObject()
            .put("sdkInt", Build.VERSION.SDK_INT)
            .put("immersive", immersiveEnabled)
            .put("appVersion", versionName)
        call.resolve(res)
    }
}
