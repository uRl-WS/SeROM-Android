/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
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
import com.google.android.play.core.review.ReviewManagerFactory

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
                // Conserver toujours l'affichage bord à bord (Edge-to-Edge) actif
                // sans utiliser d'API dépréciée sous Android 15+.
                WindowCompat.setDecorFitsSystemWindows(window, false)
                val controller = WindowInsetsControllerCompat(window, window.decorView)
                if (enabled) {
                    controller.systemBarsBehavior =
                        WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                    controller.hide(WindowInsetsCompat.Type.systemBars())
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

    /**
     * Règle la teinte des icônes des barres système (statut + navigation) via
     * AndroidX WindowInsetsControllerCompat sans aucune API dépréciée Android 15+.
     */
    @PluginMethod
    fun setSystemBarsStyle(call: PluginCall) {
        val light = call.getBoolean("light") ?: false
        val act = activity
        if (act == null) {
            call.resolve()
            return
        }

        act.runOnUiThread {
            try {
                val window = act.window
                val controller = WindowInsetsControllerCompat(window, window.decorView)
                controller.isAppearanceLightStatusBars = light
                controller.isAppearanceLightNavigationBars = light
                call.resolve()
            } catch (e: Exception) {
                call.reject("Impossible de régler l'apparence des barres système.", e)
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

    /**
     * Déclenche discrètement le flux natif Google Play In-App Review.
     * Échoue silencieusement hors Play Store (APK local, émulateur ou hors-ligne).
     */
    @PluginMethod
    fun requestInAppReview(call: PluginCall) {
        val act = activity
        if (act == null || act.isFinishing || act.isDestroyed) {
            call.resolve(JSObject().put("requested", false))
            return
        }

        try {
            val manager = ReviewManagerFactory.create(context)
            manager.requestReviewFlow().addOnCompleteListener { requestTask ->
                if (!requestTask.isSuccessful) {
                    call.resolve(JSObject().put("requested", false))
                    return@addOnCompleteListener
                }
                val currentAct = activity
                if (currentAct == null || currentAct.isFinishing || currentAct.isDestroyed) {
                    call.resolve(JSObject().put("requested", false))
                    return@addOnCompleteListener
                }
                manager.launchReviewFlow(currentAct, requestTask.result).addOnCompleteListener {
                    call.resolve(JSObject().put("requested", true))
                }
            }
        } catch (_: Throwable) {
            call.resolve(JSObject().put("requested", false))
        }
    }

    @PluginMethod
    fun getSystemInfo(call: PluginCall) {
        val versionName = try {
            val info = context.packageManager.getPackageInfo(context.packageName, 0)
            info.versionName ?: "1.1.1"
        } catch (_: Exception) {
            "1.1.1"
        }

        val res = JSObject()
            .put("sdkInt", Build.VERSION.SDK_INT)
            .put("immersive", immersiveEnabled)
            .put("appVersion", versionName)
        call.resolve(res)
    }
}
