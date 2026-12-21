# Règles R8 / ProGuard SéROM v1.0.0
# Préserve les plugins Capacitor, les ponts JNI LibretroDroid et l'extraction .7z.

-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,SourceFile,LineNumberTable

# Plugins Capacitor & bridge JavaScript <-> Android
-keep class com.webspell.serom.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod <methods>;
    @com.getcapacitor.annotation.ActivityCallback <methods>;
    @com.getcapacitor.annotation.PermissionCallback <methods>;
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.getcapacitor.** { *; }

# LibretroDroid (JNI C++ / OpenGL ES / Coroutines)
-keep class com.swordfish.libretrodroid.** { *; }
-keepclasseswithmembernames class * {
    native <methods>;
}

# Apache Commons Compress & XZ (.7z)
-keep class org.apache.commons.compress.** { *; }
-keep class org.tukaani.xz.** { *; }
-dontwarn org.apache.commons.compress.**
-dontwarn org.tukaani.xz.**

# Google Play In-App Review
-keep class com.google.android.play.core.review.** { *; }
