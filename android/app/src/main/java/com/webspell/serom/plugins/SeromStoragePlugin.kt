/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

package com.webspell.serom.plugins

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.provider.OpenableColumns
import android.util.Base64
import androidx.activity.result.ActivityResult
import androidx.core.content.FileProvider
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import org.apache.commons.compress.archivers.sevenz.SevenZFile
import java.io.BufferedOutputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.InputStream
import java.io.RandomAccessFile
import java.security.MessageDigest
import java.util.Locale
import java.util.UUID
import java.util.concurrent.Executors
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

@CapacitorPlugin(name = "SeromStorage")
class SeromStoragePlugin : Plugin() {
    private val ioExecutor = Executors.newSingleThreadExecutor()

    @Volatile
    private var pendingCreateDocFile: File? = null

    @Volatile
    private var pendingArchiveStats: JSObject? = null

    @Volatile
    private var pendingSingleSaveRomId: String? = null

    private val romsDir: File
        get() = File(context.filesDir, "serom/roms").apply { mkdirs() }

    private val savesDir: File
        get() = File(context.filesDir, "serom/saves").apply { mkdirs() }

    private val statesDir: File
        get() = File(context.filesDir, "serom/states").apply { mkdirs() }

    private val biosDir: File
        get() = File(context.filesDir, "serom/bios").apply { mkdirs() }

    private val exportsDir: File
        get() = File(context.cacheDir, "serom-exports").apply { mkdirs() }

    companion object {
        private const val MAX_IMPORT_ARCHIVE_BYTES = 512L * 1024L * 1024L
        private const val MAX_BACKUP_MANIFEST_BYTES = 12L * 1024L * 1024L
        private const val MAX_BACKUP_SAV_BYTES = 16L * 1024L * 1024L
        private const val MAX_BACKUP_STATE_BYTES = 64L * 1024L * 1024L
        private const val COPY_BUFFER_SIZE = 64 * 1024
        private const val FINGERPRINT_HEAD_BYTES = 256 * 1024
        private const val FINGERPRINT_TAIL_BYTES = 64 * 1024

        private val SUPPORTED_EXTENSIONS = mapOf(
            ".gb" to "gb",
            ".gbc" to "gbc",
            ".gba" to "gba",
            ".nds" to "ds",
            ".nes" to "nes",
            ".sfc" to "snes",
            ".smc" to "snes",
            ".md" to "md",
            ".gen" to "md",
            ".smd" to "md",
            ".gg" to "gg",
            ".z64" to "n64",
            ".n64" to "n64",
            ".v64" to "n64"
        )

        private val MAX_ROM_BYTES_BY_CONSOLE = mapOf(
            "gb" to 16L * 1024L * 1024L,
            "gbc" to 16L * 1024L * 1024L,
            "gba" to 64L * 1024L * 1024L,
            "ds" to 512L * 1024L * 1024L,
            "nes" to 8L * 1024L * 1024L,
            "snes" to 16L * 1024L * 1024L,
            "md" to 16L * 1024L * 1024L,
            "gg" to 8L * 1024L * 1024L,
            "n64" to 128L * 1024L * 1024L
        )

        private val ALLOWED_BIOS = setOf("bios7.bin", "bios9.bin", "firmware.bin")

        private val FORBIDDEN_RAW_SAVE_EXTENSIONS = setOf(
            ".gb", ".gbc", ".gba", ".nds", ".nes", ".sfc", ".smc",
            ".md", ".gen", ".smd", ".gg", ".z64", ".n64", ".v64",
            ".7z", ".rar", ".cht", ".png", ".jpg", ".jpeg", ".webp",
            ".gif", ".pdf", ".apk", ".txt", ".json", ".html", ".xml"
        )
    }

    private fun stripDsvFooterIfNeeded(bytes: ByteArray, fileName: String): ByteArray {
        if (!fileName.lowercase(Locale.ROOT).endsWith(".dsv")) return bytes
        val marker = "|<--Snip above here".toByteArray(Charsets.US_ASCII)
        val tailStart = maxOf(0, bytes.size - 256)
        if (bytes.size <= marker.size) return bytes
        for (i in tailStart..(bytes.size - marker.size)) {
            var matched = true
            for (j in marker.indices) {
                if (bytes[i + j] != marker[j]) {
                    matched = false
                    break
                }
            }
            if (matched && i > 0) {
                return bytes.copyOf(i)
            }
        }
        return bytes
    }

    private fun isZipHeader(header: ByteArray, length: Int): Boolean {
        if (length < 4) return false
        val b0 = header[0].toInt() and 0xFF
        val b1 = header[1].toInt() and 0xFF
        val b2 = header[2].toInt() and 0xFF
        val b3 = header[3].toInt() and 0xFF
        return b0 == 0x50 && b1 == 0x4B &&
            ((b2 == 0x03 && b3 == 0x04) || (b2 == 0x05 && b3 == 0x06))
    }

    private fun sanitizeId(raw: String): String {
        val cleaned = raw.replace(Regex("[^a-zA-Z0-9._-]"), "_")
        require(cleaned.isNotBlank() && !cleaned.contains("..")) {
            "Identifiant de fichier invalide."
        }
        return cleaned
    }

    private fun detectConsole(fileName: String): String? {
        val lower = fileName.lowercase(Locale.ROOT)
        for ((ext, consoleId) in SUPPORTED_EXTENSIONS) {
            if (lower.endsWith(ext)) return consoleId
        }
        return null
    }

    private fun extractExtension(fileName: String): String {
        val dot = fileName.lastIndexOf('.')
        if (dot < 0 || dot == fileName.length - 1) return ".bin"
        val ext = fileName.substring(dot).lowercase(Locale.ROOT)
        return if (ext.matches(Regex("^\\.[a-z0-9]{1,8}$"))) ext else ".bin"
    }

    private fun cleanRomTitle(fileName: String): String {
        val withoutExt = fileName.replace(
            Regex("\\.(gb|gbc|gba|nds|nes|sfc|smc|md|gen|smd|gg|z64|n64|v64|zip|7z)$", RegexOption.IGNORE_CASE),
            ""
        )
        val cleaned = withoutExt
            .replace(Regex("\\s*\\([^)]*\\)"), "")
            .replace(Regex("\\s*\\[[^\\]]*]"), "")
            .replace(Regex("[_]+"), " ")
            .replace(Regex("\\s{2,}"), " ")
            .trim()
        return cleaned.ifEmpty { withoutExt.ifEmpty { "Cartouche sans titre" } }
    }

    private fun findRomFileById(romId: String): File? {
        val safeId = sanitizeId(romId)
        val prefix = "$safeId."
        return romsDir.listFiles()?.firstOrNull { it.isFile && it.name.startsWith(prefix) }
    }

    /**
     * Calcule un identifiant déterministe stable (strictement identique à la version TypeScript) :
     * `fp_<consoleId>_<16hex>` via SHA-256(préfixe + 256 Ko début + 64 Ko fin).
     * Garantit que les sauvegardes (.sav et instantanés) sont retrouvées après suppression/réimport
     * ou après restauration Android Auto Backup.
     */
    private fun computeRomFingerprint(consoleId: String, file: File): String {
        val size = file.length()
        val digest = MessageDigest.getInstance("SHA-256")
        digest.update("serom-fp-v1:$consoleId:$size:".toByteArray(Charsets.UTF_8))

        RandomAccessFile(file, "r").use { raf ->
            val headLen = minOf(size, FINGERPRINT_HEAD_BYTES.toLong()).toInt()
            if (headLen > 0) {
                val headBuf = ByteArray(headLen)
                raf.seek(0L)
                raf.readFully(headBuf)
                digest.update(headBuf)
            }
            if (size > FINGERPRINT_HEAD_BYTES.toLong()) {
                val tailStart = maxOf(FINGERPRINT_HEAD_BYTES.toLong(), size - FINGERPRINT_TAIL_BYTES.toLong())
                val tailLen = (size - tailStart).toInt()
                if (tailLen > 0) {
                    val tailBuf = ByteArray(tailLen)
                    raf.seek(tailStart)
                    raf.readFully(tailBuf)
                    digest.update(tailBuf)
                }
            }
        }

        val hash = digest.digest()
        val sb = StringBuilder(16)
        for (i in 0 until 8) {
            sb.append(String.format(Locale.ROOT, "%02x", hash[i].toInt() and 0xFF))
        }
        return "fp_${sanitizeId(consoleId)}_$sb"
    }

    private fun moveFileReplacing(source: File, destination: File) {
        if (destination.exists()) {
            destination.delete()
        }
        if (!source.renameTo(destination)) {
            source.inputStream().use { input ->
                FileOutputStream(destination).use { output ->
                    input.copyTo(output, COPY_BUFFER_SIZE)
                }
            }
            source.delete()
        }
    }

    private fun finalizeImportedRom(
        tempFile: File,
        fileName: String,
        consoleId: String,
        sizeBytes: Long
    ): JSObject {
        val romId = computeRomFingerprint(consoleId, tempFile)
        val ext = extractExtension(fileName)
        val existingOld = findRomFileById(romId)
        val finalTarget = File(romsDir, "$romId$ext")
        if (existingOld != null && existingOld.absolutePath != finalTarget.absolutePath) {
            existingOld.delete()
        }
        moveFileReplacing(tempFile, finalTarget)
        return buildRomMetaJson(romId, fileName, consoleId, sizeBytes, finalTarget.absolutePath)
    }

    private fun detectForbiddenSignature(header: ByteArray, length: Int): String? {
        if (length < 4) return "fichier trop court"
        val b0 = header[0].toInt() and 0xFF
        val b1 = header[1].toInt() and 0xFF
        val b2 = header[2].toInt() and 0xFF
        val b3 = header[3].toInt() and 0xFF

        if (b0 == 0x4D && b1 == 0x5A) return "exécutable Windows"
        if (b0 == 0x7F && b1 == 0x45 && b2 == 0x4C && b3 == 0x46) return "binaire exécutable ELF"
        if ((b0 == 0xCF || b0 == 0xCE) && b1 == 0xFA && b2 == 0xED && b3 == 0xFE) return "binaire exécutable"
        if (b0 == 0x25 && b1 == 0x50 && b2 == 0x44 && b3 == 0x46) return "document PDF"
        if (b0 == 0x89 && b1 == 0x50 && b2 == 0x4E && b3 == 0x47) return "image PNG"
        if (b0 == 0xFF && b1 == 0xD8 && b2 == 0xFF) return "image JPEG"
        if (b0 == 0x47 && b1 == 0x49 && b2 == 0x46 && b3 == 0x38) return "image GIF"
        if (b0 == 0x50 && b1 == 0x4B && b2 == 0x03 && b3 == 0x04) return "archive ZIP renommée"
        if (length >= 6 && b0 == 0x37 && b1 == 0x7A && b2 == 0xBC && b3 == 0xAF &&
            (header[4].toInt() and 0xFF) == 0x27 && (header[5].toInt() and 0xFF) == 0x1C
        ) {
            return "archive 7z renommée"
        }
        if (b0 == 0x52 && b1 == 0x61 && b2 == 0x72 && b3 == 0x21) return "archive RAR"
        if (b0 == 0x64 && b1 == 0x65 && b2 == 0x78 && b3 == 0x0A) return "code Android DEX"
        if (b0 == 0x23 && b1 == 0x21) return "script texte"

        val sample = String(header, 0, minOf(32, length), Charsets.US_ASCII).trimStart().lowercase(Locale.ROOT)
        if (sample.startsWith("<!doctype") || sample.startsWith("<html") ||
            sample.startsWith("<script") || sample.startsWith("<?xml")
        ) {
            return "document web"
        }
        return null
    }

    private fun validateWrittenRom(consoleId: String, file: File, displayName: String) {
        val len = file.length()
        val headerBuf = ByteArray(minOf(512L, len).toInt())
        file.inputStream().use { input ->
            var readTotal = 0
            while (readTotal < headerBuf.size) {
                val n = input.read(headerBuf, readTotal, headerBuf.size - readTotal)
                if (n <= 0) break
                readTotal += n
            }
            val forbidden = detectForbiddenSignature(headerBuf, readTotal)
            if (forbidden != null) {
                throw IllegalArgumentException(
                    "Fichier refusé (« $displayName ») : détecté comme $forbidden."
                )
            }
            when (consoleId) {
                "gb", "gbc" -> if (len < 0x8000L) throw IllegalArgumentException("Cartouche ${consoleId.uppercase()} trop petite.")
                "gba" -> if (len < 0xC0L || (headerBuf[0xB2].toInt() and 0xFF) != 0x96) {
                    throw IllegalArgumentException("En-tête GBA non reconnu (« $displayName »).")
                }
                "ds" -> if (len < 0x200L) throw IllegalArgumentException("Cartouche DS trop petite.")
                "nes" -> {
                    val isINes = readTotal >= 4 && headerBuf[0] == 0x4E.toByte() && headerBuf[1] == 0x45.toByte() &&
                        headerBuf[2] == 0x53.toByte() && headerBuf[3] == 0x1A.toByte()
                    val isUnif = readTotal >= 4 && headerBuf[0] == 0x55.toByte() && headerBuf[1] == 0x4E.toByte() &&
                        headerBuf[2] == 0x49.toByte() && headerBuf[3] == 0x46.toByte()
                    if (!isINes && !isUnif) throw IllegalArgumentException("En-tête iNES/UNIF manquant (« $displayName »).")
                }
                "snes" -> if (len < 0x8000L) throw IllegalArgumentException("Cartouche SNES trop petite.")
                "md" -> if (len < 0x4000L) throw IllegalArgumentException("Cartouche Mega Drive trop petite.")
                "gg" -> if (len < 0x2000L) throw IllegalArgumentException("Cartouche Game Gear trop petite.")
                "n64" -> {
                    if (len < 0x100000L || readTotal < 4) {
                        throw IllegalArgumentException("Cartouche N64 trop petite (« $displayName »).")
                    }
                    val b0 = headerBuf[0].toInt() and 0xFF
                    val b1 = headerBuf[1].toInt() and 0xFF
                    val b2 = headerBuf[2].toInt() and 0xFF
                    val b3 = headerBuf[3].toInt() and 0xFF
                    val isZ64 = b0 == 0x80 && b1 == 0x37 && b2 == 0x12 && b3 == 0x40
                    val isV64 = b0 == 0x37 && b1 == 0x80 && b2 == 0x40 && b3 == 0x12
                    val isN64 = b0 == 0x40 && b1 == 0x12 && b2 == 0x37 && b3 == 0x80
                    if (!isZ64 && !isV64 && !isN64) {
                        throw IllegalArgumentException("En-tête N64 (.z64/.v64/.n64) non reconnu (« $displayName »).")
                    }
                }
            }
        }
    }

    private fun copyStreamWithLimit(input: InputStream, outputFile: File, maxBytes: Long): Long {
        var total = 0L
        val buffer = ByteArray(COPY_BUFFER_SIZE)
        FileOutputStream(outputFile).use { out ->
            while (true) {
                val read = input.read(buffer)
                if (read <= 0) break
                total += read
                if (total > maxBytes) {
                    val maxMo = maxBytes / (1024L * 1024L)
                    throw IllegalArgumentException(
                        "Fichier bloqué : la taille dépasse la limite de sécurité ($maxMo Mo)."
                    )
                }
                out.write(buffer, 0, read)
            }
        }
        return total
    }

    private fun resolveDisplayName(uri: Uri): String {
        context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
            if (cursor.moveToFirst()) {
                val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                if (idx >= 0) {
                    val name = cursor.getString(idx)
                    if (!name.isNullOrBlank()) return name
                }
            }
        }
        return uri.lastPathSegment?.substringAfterLast('/') ?: "cartouche.bin"
    }

    private fun importSingleUri(uri: Uri): JSObject {
        val sourceName = resolveDisplayName(uri)
        val lower = sourceName.lowercase(Locale.ROOT)
        val tempToken = UUID.randomUUID().toString()

        if (lower.endsWith(".zip")) {
            context.contentResolver.openInputStream(uri)?.use { rawIn ->
                ZipInputStream(rawIn).use { zis ->
                    while (true) {
                        val entry = zis.nextEntry ?: break
                        if (entry.isDirectory) continue
                        val baseName = entry.name.substringAfterLast('/').substringAfterLast('\\')
                        val consoleId = detectConsole(baseName) ?: continue
                        val maxBytes = MAX_ROM_BYTES_BY_CONSOLE[consoleId] ?: MAX_IMPORT_ARCHIVE_BYTES
                        val tempTarget = File(romsDir, "tmp-$tempToken${extractExtension(baseName)}")
                        try {
                            val size = copyStreamWithLimit(zis, tempTarget, maxBytes)
                            validateWrittenRom(consoleId, tempTarget, baseName)
                            return finalizeImportedRom(tempTarget, baseName, consoleId, size)
                        } catch (e: Exception) {
                            tempTarget.delete()
                            throw e
                        }
                    }
                }
            }
            throw IllegalArgumentException("Aucune cartouche compatible trouvée dans « $sourceName ».")
        }

        if (lower.endsWith(".7z")) {
            val temp7z = File(context.cacheDir, "import-$tempToken.7z")
            try {
                context.contentResolver.openInputStream(uri)?.use { rawIn ->
                    copyStreamWithLimit(rawIn, temp7z, MAX_IMPORT_ARCHIVE_BYTES)
                } ?: throw IllegalArgumentException("Impossible d'ouvrir « $sourceName ».")

                SevenZFile.Builder().setFile(temp7z).get().use { sevenZ ->
                    while (true) {
                        val entry = sevenZ.nextEntry ?: break
                        if (entry.isDirectory) continue
                        val baseName = entry.name.substringAfterLast('/').substringAfterLast('\\')
                        val consoleId = detectConsole(baseName) ?: continue
                        val maxBytes = MAX_ROM_BYTES_BY_CONSOLE[consoleId] ?: MAX_IMPORT_ARCHIVE_BYTES
                        if (entry.size > maxBytes) {
                            val maxMo = maxBytes / (1024L * 1024L)
                            throw IllegalArgumentException(
                                "Archive bloquée : la taille dépasse la limite de sécurité ($maxMo Mo)."
                            )
                        }
                        val tempTarget = File(romsDir, "tmp-$tempToken${extractExtension(baseName)}")
                        try {
                            val size = copyStreamWithLimit(sevenZ.getInputStream(entry), tempTarget, maxBytes)
                            validateWrittenRom(consoleId, tempTarget, baseName)
                            return finalizeImportedRom(tempTarget, baseName, consoleId, size)
                        } catch (e: Exception) {
                            tempTarget.delete()
                            throw e
                        }
                    }
                }
                throw IllegalArgumentException("Aucune cartouche compatible trouvée dans « $sourceName ».")
            } finally {
                temp7z.delete()
            }
        }

        val consoleId = detectConsole(sourceName)
            ?: throw IllegalArgumentException(
                "Format non reconnu pour « $sourceName ». Consultez Réglages → Consoles."
            )
        val maxBytes = MAX_ROM_BYTES_BY_CONSOLE[consoleId] ?: MAX_IMPORT_ARCHIVE_BYTES
        val tempTarget = File(romsDir, "tmp-$tempToken${extractExtension(sourceName)}")
        try {
            val size = context.contentResolver.openInputStream(uri)?.use { rawIn ->
                copyStreamWithLimit(rawIn, tempTarget, maxBytes)
            } ?: throw IllegalArgumentException("Impossible de lire « $sourceName ».")
            validateWrittenRom(consoleId, tempTarget, sourceName)
            return finalizeImportedRom(tempTarget, sourceName, consoleId, size)
        } catch (e: Exception) {
            tempTarget.delete()
            throw e
        }
    }

    private fun buildRomMetaJson(
        romId: String,
        fileName: String,
        consoleId: String,
        sizeBytes: Long,
        nativePath: String
    ): JSObject {
        val sramFile = File(savesDir, "${sanitizeId(romId)}.sav")
        val hasExistingSram = sramFile.exists() && sramFile.length() > 0L
        return JSObject()
            .put("id", romId)
            .put("title", cleanRomTitle(fileName))
            .put("fileName", fileName)
            .put("consoleId", consoleId)
            .put("sizeBytes", sizeBytes)
            .put("nativePath", nativePath)
            .put("hasExistingSram", hasExistingSram)
            .put("existingSramUpdatedAt", if (hasExistingSram) sramFile.lastModified() else null)
    }

    @PluginMethod
    fun pickAndImportRoms(call: PluginCall) {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "*/*"
            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
        }
        startActivityForResult(call, intent, "handlePickRomsResult")
    }

    @ActivityCallback
    private fun handlePickRomsResult(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        if (result.resultCode != Activity.RESULT_OK || result.data == null) {
            call.resolve(
                JSObject()
                    .put("imported", JSArray())
                    .put("errors", JSArray())
                    .put("cancelled", true)
            )
            return
        }

        val data = result.data!!
        val uris = mutableListOf<Uri>()
        val clip = data.clipData
        if (clip != null) {
            for (i in 0 until clip.itemCount) {
                clip.getItemAt(i)?.uri?.let { uris.add(it) }
            }
        } else {
            data.data?.let { uris.add(it) }
        }

        ioExecutor.execute {
            val imported = JSArray()
            val errors = JSArray()
            for (uri in uris) {
                try {
                    imported.put(importSingleUri(uri))
                } catch (t: Throwable) {
                    errors.put(t.message ?: "Erreur lors de l'import.")
                }
            }
            call.resolve(
                JSObject()
                    .put("imported", imported)
                    .put("errors", errors)
                    .put("cancelled", false)
            )
        }
    }

    @PluginMethod
    fun writeRomBase64(call: PluginCall) {
        val romId = call.getString("romId") ?: return call.reject("romId requis.")
        val fileName = call.getString("fileName") ?: "cartouche.bin"
        val dataBase64 = call.getString("dataBase64") ?: return call.reject("dataBase64 requis.")

        ioExecutor.execute {
            try {
                val safeId = sanitizeId(romId)
                val target = File(romsDir, "$safeId${extractExtension(fileName)}")
                val bytes = Base64.decode(dataBase64, Base64.DEFAULT)
                target.writeBytes(bytes)
                call.resolve(
                    JSObject()
                        .put("nativePath", target.absolutePath)
                        .put("sizeBytes", bytes.size)
                )
            } catch (e: Exception) {
                call.reject("Erreur écriture ROM native.", e)
            }
        }
    }

    @PluginMethod
    fun readRomBase64(call: PluginCall) {
        val romId = call.getString("romId") ?: return call.reject("romId requis.")
        ioExecutor.execute {
            try {
                val file = findRomFileById(romId)
                    ?: return@execute call.reject("Cartouche introuvable sur le stockage natif.")
                if (file.length() > 16L * 1024L * 1024L) {
                    return@execute call.reject(
                        "Cartouche trop volumineuse pour une lecture Base64 (${file.length() / (1024 * 1024)} Mo)."
                    )
                }
                val encoded = Base64.encodeToString(file.readBytes(), Base64.NO_WRAP)
                call.resolve(
                    JSObject()
                        .put("dataBase64", encoded)
                        .put("fileName", file.name)
                        .put("nativePath", file.absolutePath)
                )
            } catch (t: Throwable) {
                call.reject("Erreur lecture ROM native : ${t.message}")
            }
        }
    }

    @PluginMethod
    fun getRomPath(call: PluginCall) {
        val romId = call.getString("romId") ?: return call.reject("romId requis.")
        ioExecutor.execute {
            try {
                val file = findRomFileById(romId)
                call.resolve(
                    JSObject()
                        .put("exists", file != null && file.exists())
                        .put("nativePath", file?.absolutePath)
                )
            } catch (e: Exception) {
                call.reject("Erreur résolution chemin ROM.", e)
            }
        }
    }

    @PluginMethod
    fun deleteRomFiles(call: PluginCall) {
        val romId = call.getString("romId") ?: return call.reject("romId requis.")
        val keepSaves = call.getBoolean("keepSaves") ?: true
        val consoleId = call.getString("consoleId")
        ioExecutor.execute {
            try {
                val safeId = sanitizeId(romId)
                val romFile = findRomFileById(safeId)

                if (!keepSaves) {
                    romFile?.delete()
                    File(savesDir, "$safeId.sav").delete()
                    File(statesDir, safeId).deleteRecursively()
                    call.resolve(
                        JSObject()
                            .put("migratedToId", null)
                            .put("migratedStatesDir", null)
                    )
                    return@execute
                }

                // Migration transparente des anciennes cartouches (UUID aléatoire) vers l'empreinte
                // déterministe avant suppression du binaire, afin que les sauvegardes soient retrouvées.
                var migratedToId: String? = null
                var migratedStatesDir: String? = null
                if (!safeId.startsWith("fp_") && !consoleId.isNullOrBlank() && romFile != null && romFile.exists()) {
                    val fpId = computeRomFingerprint(consoleId, romFile)
                    if (fpId != safeId) {
                        val oldSav = File(savesDir, "$safeId.sav")
                        val newSav = File(savesDir, "$fpId.sav")
                        if (oldSav.exists() && oldSav.length() > 0L) {
                            if (!newSav.exists() || newSav.length() == 0L) {
                                moveFileReplacing(oldSav, newSav)
                            } else {
                                oldSav.delete()
                            }
                        }

                        val oldStatesDir = File(statesDir, safeId)
                        val newStatesDir = File(statesDir, fpId)
                        if (oldStatesDir.exists() && oldStatesDir.isDirectory) {
                            newStatesDir.mkdirs()
                            val oldAutoName = "auto-$safeId.state"
                            val newAutoName = "auto-$fpId.state"
                            oldStatesDir.listFiles()?.forEach { f ->
                                if (f.isFile) {
                                    val destName = if (f.name == oldAutoName) newAutoName else f.name
                                    val destFile = File(newStatesDir, destName)
                                    if (!destFile.exists()) {
                                        moveFileReplacing(f, destFile)
                                    } else {
                                        f.delete()
                                    }
                                }
                            }
                            oldStatesDir.deleteRecursively()
                        }

                        migratedToId = fpId
                        migratedStatesDir = newStatesDir.absolutePath
                    }
                }

                // Supprime uniquement le fichier ROM ; les sauvegardes restent intactes.
                romFile?.delete()
                call.resolve(
                    JSObject()
                        .put("migratedToId", migratedToId)
                        .put("migratedStatesDir", migratedStatesDir)
                )
            } catch (e: Exception) {
                call.reject("Erreur suppression fichiers natifs.", e)
            }
        }
    }

    @PluginMethod
    fun checkSramExists(call: PluginCall) {
        val romId = call.getString("romId") ?: return call.reject("romId requis.")
        ioExecutor.execute {
            try {
                val safeId = sanitizeId(romId)
                val target = File(savesDir, "$safeId.sav")
                val exists = target.exists() && target.length() > 0L
                call.resolve(
                    JSObject()
                        .put("exists", exists)
                        .put("updatedAt", if (exists) target.lastModified() else null)
                )
            } catch (e: Exception) {
                call.reject("Erreur vérification SRAM native.", e)
            }
        }
    }

    @PluginMethod
    fun writeSramBase64(call: PluginCall) {
        val romId = call.getString("romId") ?: return call.reject("romId requis.")
        val dataBase64 = call.getString("dataBase64") ?: return call.reject("dataBase64 requis.")
        ioExecutor.execute {
            try {
                val safeId = sanitizeId(romId)
                val target = File(savesDir, "$safeId.sav")
                val bytes = Base64.decode(dataBase64, Base64.DEFAULT)
                target.writeBytes(bytes)
                call.resolve(
                    JSObject()
                        .put("nativePath", target.absolutePath)
                        .put("sizeBytes", bytes.size)
                )
            } catch (e: Exception) {
                call.reject("Erreur écriture SRAM native.", e)
            }
        }
    }

    @PluginMethod
    fun readSramBase64(call: PluginCall) {
        val romId = call.getString("romId") ?: return call.reject("romId requis.")
        ioExecutor.execute {
            try {
                val safeId = sanitizeId(romId)
                val target = File(savesDir, "$safeId.sav")
                if (!target.exists() || target.length() == 0L) {
                    call.resolve(
                        JSObject()
                            .put("exists", false)
                            .put("dataBase64", null)
                            .put("nativePath", null)
                    )
                    return@execute
                }
                val encoded = Base64.encodeToString(target.readBytes(), Base64.NO_WRAP)
                call.resolve(
                    JSObject()
                        .put("exists", true)
                        .put("dataBase64", encoded)
                        .put("nativePath", target.absolutePath)
                )
            } catch (e: Exception) {
                call.reject("Erreur lecture SRAM native.", e)
            }
        }
    }

    @PluginMethod
    fun deleteSramFile(call: PluginCall) {
        val romId = call.getString("romId") ?: return call.reject("romId requis.")
        ioExecutor.execute {
            try {
                File(savesDir, "${sanitizeId(romId)}.sav").delete()
                call.resolve()
            } catch (e: Exception) {
                call.reject("Erreur suppression SRAM.", e)
            }
        }
    }

    @PluginMethod
    fun deleteGameSaves(call: PluginCall) {
        val romId = call.getString("romId") ?: return call.reject("romId requis.")
        ioExecutor.execute {
            try {
                val safeId = sanitizeId(romId)
                val savFile = File(savesDir, "$safeId.sav")
                val deletedSram = savFile.exists() && savFile.delete()
                val gameStatesDir = File(statesDir, safeId)
                var deletedStates = 0
                if (gameStatesDir.exists() && gameStatesDir.isDirectory) {
                    deletedStates = gameStatesDir.listFiles()?.count {
                        it.isFile && it.name.endsWith(".state")
                    } ?: 0
                    gameStatesDir.deleteRecursively()
                }
                call.resolve(
                    JSObject()
                        .put("deletedSram", deletedSram)
                        .put("deletedStates", deletedStates)
                )
            } catch (e: Exception) {
                call.reject("Erreur suppression des sauvegardes du jeu.", e)
            }
        }
    }

    @PluginMethod
    fun deleteAllSaves(call: PluginCall) {
        ioExecutor.execute {
            try {
                var deletedSramCount = 0
                var deletedStateCount = 0

                savesDir.listFiles()?.forEach { f ->
                    if (f.isFile && f.name.endsWith(".sav")) {
                        if (f.delete()) deletedSramCount += 1
                    }
                }

                statesDir.listFiles()?.forEach { child ->
                    if (child.isDirectory) {
                        deletedStateCount += child.listFiles()?.count {
                            it.isFile && it.name.endsWith(".state")
                        } ?: 0
                        child.deleteRecursively()
                    } else if (child.isFile) {
                        if (child.name.endsWith(".state")) deletedStateCount += 1
                        child.delete()
                    }
                }

                call.resolve(
                    JSObject()
                        .put("deletedSramCount", deletedSramCount)
                        .put("deletedStateCount", deletedStateCount)
                )
            } catch (e: Exception) {
                call.reject("Erreur suppression de toutes les sauvegardes.", e)
            }
        }
    }

    @PluginMethod
    fun writeSaveStateBase64(call: PluginCall) {
        val romId = call.getString("romId") ?: return call.reject("romId requis.")
        val stateId = call.getString("stateId") ?: return call.reject("stateId requis.")
        val dataBase64 = call.getString("dataBase64") ?: return call.reject("dataBase64 requis.")
        ioExecutor.execute {
            try {
                val dir = File(statesDir, sanitizeId(romId)).apply { mkdirs() }
                val target = File(dir, "${sanitizeId(stateId)}.state")
                val bytes = Base64.decode(dataBase64, Base64.DEFAULT)
                target.writeBytes(bytes)
                call.resolve(
                    JSObject()
                        .put("nativePath", target.absolutePath)
                        .put("sizeBytes", bytes.size)
                )
            } catch (t: Throwable) {
                call.reject("Erreur écriture instantané natif : ${t.message}")
            }
        }
    }

    @PluginMethod
    fun writeSaveStateChunk(call: PluginCall) {
        val romId = call.getString("romId") ?: return call.reject("romId requis.")
        val stateId = call.getString("stateId") ?: return call.reject("stateId requis.")
        val chunkBase64 = call.getString("chunkBase64") ?: return call.reject("chunkBase64 requis.")
        val append = call.getBoolean("append") ?: false
        ioExecutor.execute {
            try {
                val dir = File(statesDir, sanitizeId(romId)).apply { mkdirs() }
                val target = File(dir, "${sanitizeId(stateId)}.state")
                val bytes = Base64.decode(chunkBase64, Base64.DEFAULT)
                FileOutputStream(target, append).use { out ->
                    out.write(bytes)
                }
                call.resolve(
                    JSObject()
                        .put("nativePath", target.absolutePath)
                        .put("sizeBytes", target.length())
                )
            } catch (t: Throwable) {
                call.reject("Erreur écriture fragment instantané : ${t.message}")
            }
        }
    }

    @PluginMethod
    fun readSaveStateBase64(call: PluginCall) {
        val romId = call.getString("romId") ?: return call.reject("romId requis.")
        val stateId = call.getString("stateId") ?: return call.reject("stateId requis.")
        ioExecutor.execute {
            try {
                val target = File(File(statesDir, sanitizeId(romId)), "${sanitizeId(stateId)}.state")
                if (!target.exists() || target.length() == 0L) {
                    call.resolve(JSObject().put("exists", false).put("dataBase64", null))
                    return@execute
                }
                val encoded = Base64.encodeToString(target.readBytes(), Base64.NO_WRAP)
                call.resolve(JSObject().put("exists", true).put("dataBase64", encoded))
            } catch (e: Exception) {
                call.reject("Erreur lecture instantané natif.", e)
            }
        }
    }

    @PluginMethod
    fun deleteSaveStateFile(call: PluginCall) {
        val romId = call.getString("romId") ?: return call.reject("romId requis.")
        val stateId = call.getString("stateId") ?: return call.reject("stateId requis.")
        ioExecutor.execute {
            try {
                File(File(statesDir, sanitizeId(romId)), "${sanitizeId(stateId)}.state").delete()
                call.resolve()
            } catch (e: Exception) {
                call.reject("Erreur suppression instantané natif.", e)
            }
        }
    }

    @PluginMethod
    fun writeBiosBase64(call: PluginCall) {
        val fileName = call.getString("fileName") ?: return call.reject("fileName requis.")
        if (fileName !in ALLOWED_BIOS) return call.reject("Fichier BIOS non autorisé.")
        val dataBase64 = call.getString("dataBase64") ?: return call.reject("dataBase64 requis.")
        ioExecutor.execute {
            try {
                val target = File(biosDir, fileName)
                target.writeBytes(Base64.decode(dataBase64, Base64.DEFAULT))
                call.resolve(JSObject().put("nativePath", target.absolutePath))
            } catch (e: Exception) {
                call.reject("Erreur écriture BIOS.", e)
            }
        }
    }

    @PluginMethod
    fun readBiosBase64(call: PluginCall) {
        val fileName = call.getString("fileName") ?: return call.reject("fileName requis.")
        if (fileName !in ALLOWED_BIOS) return call.reject("Fichier BIOS non autorisé.")
        ioExecutor.execute {
            try {
                val target = File(biosDir, fileName)
                if (!target.exists() || target.length() == 0L) {
                    call.resolve(JSObject().put("exists", false).put("dataBase64", null))
                    return@execute
                }
                val encoded = Base64.encodeToString(target.readBytes(), Base64.NO_WRAP)
                call.resolve(JSObject().put("exists", true).put("dataBase64", encoded))
            } catch (e: Exception) {
                call.reject("Erreur lecture BIOS.", e)
            }
        }
    }

    @PluginMethod
    fun deleteBiosFile(call: PluginCall) {
        val fileName = call.getString("fileName") ?: return call.reject("fileName requis.")
        if (fileName !in ALLOWED_BIOS) return call.reject("Fichier BIOS non autorisé.")
        ioExecutor.execute {
            try {
                File(biosDir, fileName).delete()
                call.resolve()
            } catch (e: Exception) {
                call.reject("Erreur suppression BIOS.", e)
            }
        }
    }

    @PluginMethod
    fun listBiosFiles(call: PluginCall) {
        ioExecutor.execute {
            try {
                val arr = JSArray()
                for (name in ALLOWED_BIOS) {
                    val f = File(biosDir, name)
                    if (f.exists() && f.length() > 0L) {
                        arr.put(name)
                    }
                }
                call.resolve(
                    JSObject()
                        .put("files", arr)
                        .put("biosDir", biosDir.absolutePath)
                )
            } catch (e: Exception) {
                call.reject("Erreur lecture dossier BIOS.", e)
            }
        }
    }

    @PluginMethod
    fun shareFileBase64(call: PluginCall) {
        val rawName = call.getString("fileName") ?: "serom-export.bin"
        val mimeType = call.getString("mimeType") ?: "application/octet-stream"
        val dataBase64 = call.getString("dataBase64") ?: return call.reject("dataBase64 requis.")
        val chooserTitle = call.getString("chooserTitle") ?: "Partager ou enregistrer"

        ioExecutor.execute {
            try {
                val safeFileName = rawName.replace(Regex("[^a-zA-Z0-9._-]"), "_")
                val exportFile = File(exportsDir, safeFileName)
                exportFile.writeBytes(Base64.decode(dataBase64, Base64.DEFAULT))

                val uri = FileProvider.getUriForFile(
                    context,
                    "${context.packageName}.fileprovider",
                    exportFile
                )

                val sendIntent = Intent(Intent.ACTION_SEND).apply {
                    type = mimeType
                    putExtra(Intent.EXTRA_STREAM, uri)
                    putExtra(Intent.EXTRA_TITLE, safeFileName)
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
            } catch (e: Exception) {
                call.reject("Erreur lors de l'export du fichier.", e)
            }
        }
    }

    /**
     * Enregistre un fichier binaire (.sav, .zip...) via le sélecteur natif Android
     * Intent.ACTION_CREATE_DOCUMENT (Mes fichiers, Téléchargements, carte SD ou Google Drive)
     * sans aucune permission de stockage supplémentaire.
     */
    @PluginMethod
    fun saveFileBase64(call: PluginCall) {
        val rawName = call.getString("fileName") ?: "serom-save.sav"
        val mimeType = call.getString("mimeType") ?: "application/octet-stream"
        val dataBase64 = call.getString("dataBase64") ?: return call.reject("dataBase64 requis.")
        // Retire immédiatement le payload Base64 de call.data avant startActivityForResult :
        // Capacitor sérialise call.data dans onSaveInstanceState (limite Binder Android = 1 Mo).
        call.data.remove("dataBase64")

        ioExecutor.execute {
            try {
                val safeFileName = rawName.replace(Regex("[^a-zA-Z0-9._-]"), "_")
                val bytes = Base64.decode(dataBase64, Base64.DEFAULT)
                val tempFile = File(exportsDir, "pending-${UUID.randomUUID()}-$safeFileName")
                tempFile.writeBytes(bytes)

                pendingCreateDocFile?.delete()
                pendingCreateDocFile = tempFile
                pendingArchiveStats = null

                val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = mimeType
                    putExtra(Intent.EXTRA_TITLE, safeFileName)
                }

                activity?.runOnUiThread {
                    try {
                        startActivityForResult(call, intent, "handleCreateDocumentResult")
                    } catch (e: Exception) {
                        tempFile.delete()
                        pendingCreateDocFile = null
                        call.reject("Impossible d'ouvrir le sélecteur de fichiers Android.", e)
                    }
                } ?: run {
                    tempFile.delete()
                    pendingCreateDocFile = null
                    call.reject("Activité Android indisponible.")
                }
            } catch (e: Exception) {
                call.reject("Erreur préparation sauvegarde locale.", e)
            }
        }
    }

    /**
     * Retourne l'inventaire réel des sauvegardes SRAM (.sav) et instantanés (.state)
     * présents sur le stockage natif privé de l'application (avec tailles en octets).
     */
    @PluginMethod
    fun listSavedRomSummaries(call: PluginCall) {
        ioExecutor.execute {
            try {
                val sramRomIds = JSArray()
                val sramBytesByRom = JSObject()
                val stateCounts = JSObject()
                val stateBytesByRom = JSObject()

                savesDir.listFiles()?.forEach { f ->
                    if (f.isFile && f.name.endsWith(".sav") && f.length() > 0L) {
                        val romId = f.name.removeSuffix(".sav")
                        sramRomIds.put(romId)
                        sramBytesByRom.put(romId, f.length())
                    }
                }

                statesDir.listFiles()?.forEach { dir ->
                    if (dir.isDirectory) {
                        val stateFiles = dir.listFiles()?.filter {
                            it.isFile && it.name.endsWith(".state") && it.length() > 0L
                        }.orEmpty()
                        if (stateFiles.isNotEmpty()) {
                            stateCounts.put(dir.name, stateFiles.size)
                            stateBytesByRom.put(dir.name, stateFiles.sumOf { it.length() })
                        }
                    }
                }

                call.resolve(
                    JSObject()
                        .put("sramRomIds", sramRomIds)
                        .put("sramBytesByRom", sramBytesByRom)
                        .put("stateCounts", stateCounts)
                        .put("stateBytesByRom", stateBytesByRom)
                )
            } catch (e: Exception) {
                call.reject("Erreur lecture de l'inventaire des sauvegardes.", e)
            }
        }
    }

    /**
     * Génère une archive .zip de sauvegardes en streaming disque (zéro Base64 / zéro pic RAM,
     * même avec plusieurs instantanés DS de 20 Mo), puis ouvre ACTION_CREATE_DOCUMENT pour
     * enregistrer le .zip dans Téléchargements, Mes fichiers, carte SD ou Google Drive.
     */
    @PluginMethod
    fun exportSavesArchive(call: PluginCall) {
        val rawName = call.getString("fileName") ?: "SeROM-saves.zip"
        val manifestJson = call.getString("manifestJson") ?: return call.reject("manifestJson requis.")
        val romIdsArray = call.getArray("romIds") ?: return call.reject("romIds requis.")
        val includeStates = call.getBoolean("includeStates") ?: true

        val requestedIds = mutableListOf<String>()
        for (i in 0 until romIdsArray.length()) {
            val id = romIdsArray.optString(i, "").trim()
            if (id.isNotEmpty()) requestedIds.add(id)
        }
        // Purge immédiatement manifestJson (qui peut contenir des miniatures base64) et romIds
        // de call.data avant startActivityForResult pour éviter tout TransactionTooLargeException.
        call.data.remove("manifestJson")
        call.data.remove("romIds")
        if (requestedIds.isEmpty()) {
            return call.reject("Aucun jeu sélectionné pour l'export.")
        }

        ioExecutor.execute {
            val safeFileName = rawName.replace(Regex("[^a-zA-Z0-9._-]"), "_")
            val tempZip = File(exportsDir, "archive-${UUID.randomUUID()}.zip")
            try {
                var sramCount = 0
                var stateCount = 0
                val buffer = ByteArray(COPY_BUFFER_SIZE)

                ZipOutputStream(BufferedOutputStream(FileOutputStream(tempZip))).use { zos ->
                    // 1. Écrire le manifeste JSON (métadonnées jeux + instantanés + miniatures)
                    zos.putNextEntry(ZipEntry("manifest.json"))
                    zos.write(manifestJson.toByteArray(Charsets.UTF_8))
                    zos.closeEntry()

                    // 2. Ajouter les fichiers .sav et (optionnellement) .state en streaming
                    for (rawId in requestedIds) {
                        val safeId = sanitizeId(rawId)
                        val sramFile = File(savesDir, "$safeId.sav")
                        if (sramFile.exists() && sramFile.isFile && sramFile.length() > 0L) {
                            zos.putNextEntry(ZipEntry("saves/$safeId.sav"))
                            FileInputStream(sramFile).use { fis ->
                                while (true) {
                                    val n = fis.read(buffer)
                                    if (n <= 0) break
                                    zos.write(buffer, 0, n)
                                }
                            }
                            zos.closeEntry()
                            sramCount += 1
                        }

                        if (includeStates) {
                            val gameStatesDir = File(statesDir, safeId)
                            if (gameStatesDir.exists() && gameStatesDir.isDirectory) {
                                val files = gameStatesDir.listFiles()?.filter {
                                    it.isFile && it.name.endsWith(".state") && it.length() > 0L
                                }.orEmpty()
                                for (stFile in files) {
                                    val safeStateName = sanitizeId(stFile.name)
                                    zos.putNextEntry(ZipEntry("states/$safeId/$safeStateName"))
                                    FileInputStream(stFile).use { fis ->
                                        while (true) {
                                            val n = fis.read(buffer)
                                            if (n <= 0) break
                                            zos.write(buffer, 0, n)
                                        }
                                    }
                                    zos.closeEntry()
                                    stateCount += 1
                                }
                            }
                        }
                    }
                }

                if (sramCount == 0 && stateCount == 0) {
                    tempZip.delete()
                    call.reject("Aucune sauvegarde trouvée pour les jeux sélectionnés.")
                    return@execute
                }

                pendingCreateDocFile?.delete()
                pendingCreateDocFile = tempZip
                pendingArchiveStats = JSObject()
                    .put("sramCount", sramCount)
                    .put("stateCount", stateCount)
                    .put("sizeBytes", tempZip.length())

                val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "application/zip"
                    putExtra(Intent.EXTRA_TITLE, safeFileName)
                }

                activity?.runOnUiThread {
                    try {
                        startActivityForResult(call, intent, "handleCreateDocumentResult")
                    } catch (e: Exception) {
                        tempZip.delete()
                        pendingCreateDocFile = null
                        pendingArchiveStats = null
                        call.reject("Impossible d'ouvrir le sélecteur de fichiers Android.", e)
                    }
                } ?: run {
                    tempZip.delete()
                    pendingCreateDocFile = null
                    pendingArchiveStats = null
                    call.reject("Activité Android indisponible.")
                }
            } catch (e: Exception) {
                tempZip.delete()
                call.reject("Erreur création de l'archive de sauvegardes.", e)
            }
        }
    }

    @ActivityCallback
    private fun handleCreateDocumentResult(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        val tempFile = pendingCreateDocFile
        val archiveStats = pendingArchiveStats
        pendingCreateDocFile = null
        pendingArchiveStats = null

        val targetUri = result.data?.data
        if (result.resultCode != Activity.RESULT_OK || targetUri == null || tempFile == null || !tempFile.exists()) {
            tempFile?.delete()
            val res = JSObject()
                .put("saved", false)
                .put("cancelled", true)
            if (archiveStats != null) {
                res.put("sramCount", 0)
                res.put("stateCount", 0)
                res.put("sizeBytes", 0)
            }
            call.resolve(res)
            return
        }

        ioExecutor.execute {
            try {
                context.contentResolver.openOutputStream(targetUri, "w")?.use { out ->
                    FileInputStream(tempFile).use { input ->
                        input.copyTo(out, COPY_BUFFER_SIZE)
                    }
                    out.flush()
                } ?: throw IllegalStateException("Impossible d'écrire dans le fichier sélectionné.")

                val displayName = resolveDisplayName(targetUri)
                val res = JSObject()
                    .put("saved", true)
                    .put("cancelled", false)
                    .put("displayName", displayName)
                if (archiveStats != null) {
                    res.put("sramCount", archiveStats.optInt("sramCount", 0))
                    res.put("stateCount", archiveStats.optInt("stateCount", 0))
                    res.put("sizeBytes", archiveStats.optLong("sizeBytes", tempFile.length()))
                }
                call.resolve(res)
            } catch (e: Exception) {
                call.reject("Erreur lors de l'enregistrement du fichier.", e)
            } finally {
                tempFile.delete()
            }
        }
    }

    /**
     * Ouvre le sélecteur SAF pour choisir une archive .zip SéROM et restaure en streaming
     * les sauvegardes (.sav) et instantanés (.state) dans le stockage privé natif.
     */
    @PluginMethod
    fun pickAndImportSavesArchive(call: PluginCall) {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "*/*"
            putExtra(
                Intent.EXTRA_MIME_TYPES,
                arrayOf("application/zip", "application/x-zip-compressed", "application/octet-stream")
            )
        }
        startActivityForResult(call, intent, "handleImportArchiveResult")
    }

    @ActivityCallback
    private fun handleImportArchiveResult(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        val uri = result.data?.data
        if (result.resultCode != Activity.RESULT_OK || uri == null) {
            call.resolve(
                JSObject()
                    .put("cancelled", true)
                    .put("manifestJson", null)
                    .put("restoredSramRomIds", JSArray())
                    .put("restoredStates", JSArray())
            )
            return
        }

        ioExecutor.execute {
            try {
                var manifestJson: String? = null
                val restoredSramRomIds = JSArray()
                val restoredStates = JSArray()
                var totalExtractedBytes = 0L

                context.contentResolver.openInputStream(uri)?.use { rawIn ->
                    ZipInputStream(rawIn).use { zis ->
                        while (true) {
                            val entry = zis.nextEntry ?: break
                            if (entry.isDirectory) continue

                            val normalized = entry.name.replace('\\', '/').trimStart('/')
                            if (normalized.contains("..") || normalized.isEmpty()) continue

                            when {
                                normalized == "manifest.json" -> {
                                    val baos = ByteArrayOutputStream()
                                    val buf = ByteArray(COPY_BUFFER_SIZE)
                                    var len = 0L
                                    while (true) {
                                        val n = zis.read(buf)
                                        if (n <= 0) break
                                        len += n
                                        if (len > MAX_BACKUP_MANIFEST_BYTES) {
                                            throw IllegalArgumentException("Manifeste de sauvegarde trop volumineux.")
                                        }
                                        baos.write(buf, 0, n)
                                    }
                                    totalExtractedBytes += len
                                    manifestJson = baos.toString(Charsets.UTF_8.name())
                                }

                                normalized.startsWith("saves/") && normalized.endsWith(".sav") -> {
                                    val base = normalized.removePrefix("saves/")
                                    if (base.contains('/')) continue
                                    val rawRomId = base.removeSuffix(".sav")
                                    val safeRomId = sanitizeId(rawRomId)
                                    val tempTarget = File(savesDir, "tmp-restore-${UUID.randomUUID()}.sav")
                                    try {
                                        val remaining = MAX_IMPORT_ARCHIVE_BYTES - totalExtractedBytes
                                        val maxAllowed = minOf(MAX_BACKUP_SAV_BYTES, maxOf(0L, remaining))
                                        val size = copyStreamWithLimit(zis, tempTarget, maxAllowed)
                                        totalExtractedBytes += size
                                        if (size > 0L) {
                                            val finalTarget = File(savesDir, "$safeRomId.sav")
                                            moveFileReplacing(tempTarget, finalTarget)
                                            restoredSramRomIds.put(safeRomId)
                                        } else {
                                            tempTarget.delete()
                                        }
                                    } catch (e: Exception) {
                                        tempTarget.delete()
                                        throw e
                                    }
                                }

                                normalized.startsWith("states/") && normalized.endsWith(".state") -> {
                                    val parts = normalized.removePrefix("states/").split('/')
                                    if (parts.size != 2) continue
                                    val safeRomId = sanitizeId(parts[0])
                                    val safeStateId = sanitizeId(parts[1].removeSuffix(".state"))
                                    val gameDir = File(statesDir, safeRomId).apply { mkdirs() }
                                    val tempTarget = File(gameDir, "tmp-restore-${UUID.randomUUID()}.state")
                                    try {
                                        val remaining = MAX_IMPORT_ARCHIVE_BYTES - totalExtractedBytes
                                        val maxAllowed = minOf(MAX_BACKUP_STATE_BYTES, maxOf(0L, remaining))
                                        val size = copyStreamWithLimit(zis, tempTarget, maxAllowed)
                                        totalExtractedBytes += size
                                        if (size > 0L) {
                                            val finalTarget = File(gameDir, "$safeStateId.state")
                                            moveFileReplacing(tempTarget, finalTarget)
                                            restoredStates.put(
                                                JSObject()
                                                    .put("romId", safeRomId)
                                                    .put("stateId", safeStateId)
                                                    .put("nativePath", finalTarget.absolutePath)
                                            )
                                        } else {
                                            tempTarget.delete()
                                        }
                                    } catch (e: Exception) {
                                        tempTarget.delete()
                                        throw e
                                    }
                                }
                            }
                        }
                    }
                } ?: throw IllegalArgumentException("Impossible de lire l'archive sélectionnée.")

                if (restoredSramRomIds.length() == 0 && restoredStates.length() == 0) {
                    call.reject("Aucune sauvegarde SéROM valide trouvée dans cette archive.")
                    return@execute
                }

                call.resolve(
                    JSObject()
                        .put("cancelled", false)
                        .put("manifestJson", manifestJson)
                        .put("restoredSramRomIds", restoredSramRomIds)
                        .put("restoredStates", restoredStates)
                )
            } catch (t: Throwable) {
                call.reject(t.message ?: "Erreur lors de la restauration de l'archive.")
            }
        }
    }

    /**
     * Ouvre un sélecteur SAF sans filtre MIME restrictif (tous fichiers) pour importer
     * une sauvegarde sur un jeu précis : accepte à la fois un fichier brut (.sav, .srm, .dsv)
     * et une archive .zip SéROM (restaure alors uniquement le .sav et les instantanés de ce jeu).
     */
    @PluginMethod
    fun pickAndImportGameSave(call: PluginCall) {
        val romId = call.getString("romId") ?: return call.reject("romId requis.")
        pendingSingleSaveRomId = sanitizeId(romId)
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "*/*"
        }
        startActivityForResult(call, intent, "handleImportSingleGameSaveResult")
    }

    @ActivityCallback
    private fun handleImportSingleGameSaveResult(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        val targetRomId = pendingSingleSaveRomId ?: call.getString("romId")?.let { sanitizeId(it) }
        pendingSingleSaveRomId = null

        val uri = result.data?.data
        if (result.resultCode != Activity.RESULT_OK || uri == null || targetRomId.isNullOrBlank()) {
            call.resolve(
                JSObject()
                    .put("cancelled", true)
                    .put("sramImported", false)
                    .put("manifestJson", null)
                    .put("restoredStates", JSArray())
            )
            return
        }

        ioExecutor.execute {
            val sourceName = resolveDisplayName(uri)
            val tempFile = File(context.cacheDir, "single-save-${UUID.randomUUID()}.tmp")
            try {
                val totalSize = context.contentResolver.openInputStream(uri)?.use { rawIn ->
                    copyStreamWithLimit(rawIn, tempFile, MAX_IMPORT_ARCHIVE_BYTES)
                } ?: throw IllegalArgumentException("Impossible de lire « $sourceName ».")

                if (totalSize <= 0L) {
                    throw IllegalArgumentException("Le fichier sélectionné est vide.")
                }

                val headerBuf = ByteArray(minOf(512L, totalSize).toInt())
                var headerRead = 0
                FileInputStream(tempFile).use { fis ->
                    while (headerRead < headerBuf.size) {
                        val n = fis.read(headerBuf, headerRead, headerBuf.size - headerRead)
                        if (n <= 0) break
                        headerRead += n
                    }
                }

                val lowerName = sourceName.lowercase(Locale.ROOT)
                val looksLikeZip = lowerName.endsWith(".zip") || isZipHeader(headerBuf, headerRead)

                if (looksLikeZip) {
                    var manifestJson: String? = null
                    var sramImported = false
                    var isSeromArchive = false
                    var fallbackSavEntryName: String? = null
                    val restoredStates = JSArray()
                    var totalExtractedBytes = 0L

                    FileInputStream(tempFile).use { fis ->
                        ZipInputStream(fis).use { zis ->
                            while (true) {
                                val entry = zis.nextEntry ?: break
                                if (entry.isDirectory) continue

                                val normalized = entry.name.replace('\\', '/').trimStart('/')
                                if (normalized.contains("..") || normalized.isEmpty()) continue

                                when {
                                    normalized == "manifest.json" -> {
                                        isSeromArchive = true
                                        val baos = ByteArrayOutputStream()
                                        val buf = ByteArray(COPY_BUFFER_SIZE)
                                        var len = 0L
                                        while (true) {
                                            val n = zis.read(buf)
                                            if (n <= 0) break
                                            len += n
                                            if (len > MAX_BACKUP_MANIFEST_BYTES) {
                                                throw IllegalArgumentException("Manifeste de sauvegarde trop volumineux.")
                                            }
                                            baos.write(buf, 0, n)
                                        }
                                        totalExtractedBytes += len
                                        manifestJson = baos.toString(Charsets.UTF_8.name())
                                    }

                                    normalized.startsWith("saves/") && normalized.endsWith(".sav") -> {
                                        isSeromArchive = true
                                        val base = normalized.removePrefix("saves/")
                                        if (base.contains('/')) continue
                                        val entryRomId = sanitizeId(base.removeSuffix(".sav"))
                                        if (entryRomId != targetRomId) continue

                                        val tmpSav = File(savesDir, "tmp-single-${UUID.randomUUID()}.sav")
                                        try {
                                            val remaining = MAX_IMPORT_ARCHIVE_BYTES - totalExtractedBytes
                                            val maxAllowed = minOf(MAX_BACKUP_SAV_BYTES, maxOf(0L, remaining))
                                            val size = copyStreamWithLimit(zis, tmpSav, maxAllowed)
                                            totalExtractedBytes += size
                                            if (size > 0L) {
                                                val finalTarget = File(savesDir, "$targetRomId.sav")
                                                moveFileReplacing(tmpSav, finalTarget)
                                                sramImported = true
                                            } else {
                                                tmpSav.delete()
                                            }
                                        } catch (e: Exception) {
                                            tmpSav.delete()
                                            throw e
                                        }
                                    }

                                    normalized.startsWith("states/") && normalized.endsWith(".state") -> {
                                        isSeromArchive = true
                                        val parts = normalized.removePrefix("states/").split('/')
                                        if (parts.size != 2) continue
                                        val entryRomId = sanitizeId(parts[0])
                                        if (entryRomId != targetRomId) continue

                                        val safeStateId = sanitizeId(parts[1].removeSuffix(".state"))
                                        val gameDir = File(statesDir, targetRomId).apply { mkdirs() }
                                        val tmpState = File(gameDir, "tmp-single-${UUID.randomUUID()}.state")
                                        try {
                                            val remaining = MAX_IMPORT_ARCHIVE_BYTES - totalExtractedBytes
                                            val maxAllowed = minOf(MAX_BACKUP_STATE_BYTES, maxOf(0L, remaining))
                                            val size = copyStreamWithLimit(zis, tmpState, maxAllowed)
                                            totalExtractedBytes += size
                                            if (size > 0L) {
                                                val finalTarget = File(gameDir, "$safeStateId.state")
                                                moveFileReplacing(tmpState, finalTarget)
                                                restoredStates.put(
                                                    JSObject()
                                                        .put("romId", targetRomId)
                                                        .put("stateId", safeStateId)
                                                        .put("nativePath", finalTarget.absolutePath)
                                                )
                                            } else {
                                                tmpState.delete()
                                            }
                                        } catch (e: Exception) {
                                            tmpState.delete()
                                            throw e
                                        }
                                    }

                                    else -> {
                                        val entryLower = normalized.lowercase(Locale.ROOT)
                                        if (fallbackSavEntryName == null &&
                                            (entryLower.endsWith(".sav") || entryLower.endsWith(".srm") || entryLower.endsWith(".dsv"))
                                        ) {
                                            fallbackSavEntryName = normalized
                                        }
                                    }
                                }
                            }
                        }
                    }

                    // Si c'est un .zip générique contenant directement un fichier .sav/.srm/.dsv (hors archive SéROM)
                    if (!sramImported && restoredStates.length() == 0 && !isSeromArchive && fallbackSavEntryName != null) {
                        FileInputStream(tempFile).use { fis ->
                            ZipInputStream(fis).use { zis ->
                                while (true) {
                                    val entry = zis.nextEntry ?: break
                                    if (entry.isDirectory) continue
                                    val normalized = entry.name.replace('\\', '/').trimStart('/')
                                    if (normalized != fallbackSavEntryName) continue
                                    val tmpSav = File(savesDir, "tmp-single-${UUID.randomUUID()}.sav")
                                    try {
                                        val size = copyStreamWithLimit(zis, tmpSav, MAX_BACKUP_SAV_BYTES)
                                        if (size > 0L) {
                                            val rawBytes = tmpSav.readBytes()
                                            val cleanBytes = stripDsvFooterIfNeeded(rawBytes, normalized)
                                            val finalTarget = File(savesDir, "$targetRomId.sav")
                                            finalTarget.writeBytes(cleanBytes)
                                            sramImported = true
                                        }
                                    } finally {
                                        tmpSav.delete()
                                    }
                                    break
                                }
                            }
                        }
                    }

                    if (!sramImported && restoredStates.length() == 0) {
                        val errMsg = if (isSeromArchive) {
                            "Cette archive ne contient aucune sauvegarde pour ce jeu."
                        } else {
                            "Aucune sauvegarde (.sav, .srm, .dsv) trouvée dans cette archive."
                        }
                        call.reject(errMsg)
                        return@execute
                    }

                    call.resolve(
                        JSObject()
                            .put("cancelled", false)
                            .put("sramImported", sramImported)
                            .put("manifestJson", manifestJson)
                            .put("restoredStates", restoredStates)
                            .put("displayName", sourceName)
                    )
                    return@execute
                }

                // Fichier de sauvegarde brut (.sav, .srm, .dsv...)
                val ext = extractExtension(sourceName)
                if (ext in FORBIDDEN_RAW_SAVE_EXTENSIONS) {
                    throw IllegalArgumentException(
                        "Format non pris en charge (« $sourceName »). Choisissez un fichier .sav, .srm, .dsv ou une archive .zip."
                    )
                }
                if (totalSize > MAX_BACKUP_SAV_BYTES) {
                    throw IllegalArgumentException(
                        "Fichier trop volumineux pour une sauvegarde cartouche (max 16 Mo)."
                    )
                }
                val forbidden = detectForbiddenSignature(headerBuf, headerRead)
                if (forbidden != null) {
                    throw IllegalArgumentException(
                        "Fichier refusé (« $sourceName ») : détecté comme $forbidden."
                    )
                }

                val rawBytes = tempFile.readBytes()
                val cleanBytes = stripDsvFooterIfNeeded(rawBytes, sourceName)
                if (cleanBytes.isEmpty()) {
                    throw IllegalArgumentException("La sauvegarde sélectionnée est vide.")
                }
                val finalTarget = File(savesDir, "$targetRomId.sav")
                finalTarget.writeBytes(cleanBytes)

                call.resolve(
                    JSObject()
                        .put("cancelled", false)
                        .put("sramImported", true)
                        .put("manifestJson", null)
                        .put("restoredStates", JSArray())
                        .put("displayName", sourceName)
                )
            } catch (t: Throwable) {
                call.reject(t.message ?: "Impossible d'importer cette sauvegarde.")
            } finally {
                tempFile.delete()
            }
        }
    }
}
