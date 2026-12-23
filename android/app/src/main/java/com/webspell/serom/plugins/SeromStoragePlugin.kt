/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

package com.webspell.serom.plugins

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.provider.DocumentsContract
import android.provider.OpenableColumns
import android.util.Base64
import android.util.Log
import androidx.activity.result.ActivityResult
import androidx.core.content.FileProvider
import androidx.documentfile.provider.DocumentFile
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import org.apache.commons.compress.archivers.sevenz.SevenZArchiveEntry
import org.apache.commons.compress.archivers.sevenz.SevenZFile
import org.apache.commons.compress.archivers.zip.ZipArchiveEntry
import org.apache.commons.compress.archivers.zip.ZipFile
import org.json.JSONObject
import java.io.BufferedInputStream
import java.io.BufferedOutputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.InputStream
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.channels.SeekableByteChannel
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

    /** Dossier dédié strictement isolé des ROMs, sauvegardes et BIOS pour les skins importés */
    private val skinsDir: File
        get() = File(context.filesDir, "serom/skins").apply { mkdirs() }

    private val skinMetaFile: File
        get() = File(skinsDir, SKIN_META_FILE_NAME)

    private val exportsDir: File
        get() = File(context.cacheDir, "serom-exports").apply { mkdirs() }

    companion object {
        private const val TAG = "SeromStorage"
        private const val MAX_IMPORT_ARCHIVE_BYTES = 6L * 1024L * 1024L * 1024L
        private const val MAX_BACKUP_MANIFEST_BYTES = 12L * 1024L * 1024L
        private const val MAX_BACKUP_SAV_BYTES = 16L * 1024L * 1024L
        private const val MAX_BACKUP_STATE_BYTES = 128L * 1024L * 1024L
        private const val MAX_SKIN_ARCHIVE_BYTES = 64L * 1024L * 1024L
        private const val MAX_SKIN_ENTRY_BYTES = 32L * 1024L * 1024L
        private const val MAX_SKIN_PDF_BG_DIM = 1800
        private const val MAX_SKIN_PDF_ITEM_DIM = 512
        private const val SKIN_META_FILE_NAME = "serom-skin-meta.json"
        private const val COPY_BUFFER_SIZE = 256 * 1024
        private const val FINGERPRINT_HEAD_BYTES = 256 * 1024
        private const val FINGERPRINT_TAIL_BYTES = 64 * 1024
        private const val SAF_PREFS_NAME = "serom_saf_prefs"
        private const val KEY_ROM_FOLDER_URI = "linked_rom_folder_uri"
        private const val KEY_ROM_FOLDER_LABEL = "linked_rom_folder_label"
        private const val MAX_SAF_SCAN_DEPTH = 3
        private const val SEROM_ROM_MIME = "application/x-serom-rom"

        /** Sous-dossiers existants reconnus pour ranger automatiquement un jeu importé dans le dossier lié */
        private val CONSOLE_SUBFOLDER_ALIASES = mapOf(
            "gb" to setOf("gb", "gameboy", "game boy"),
            "gbc" to setOf("gbc", "gameboy color", "game boy color"),
            "gba" to setOf("gba", "gameboy advance", "game boy advance"),
            "ds" to setOf("ds", "nds", "nintendo ds"),
            "nes" to setOf("nes", "famicom"),
            "snes" to setOf("snes", "sfc", "super nintendo", "super famicom"),
            "md" to setOf("md", "megadrive", "mega drive", "genesis"),
            "gg" to setOf("gg", "gamegear", "game gear"),
            "n64" to setOf("n64", "nintendo 64"),
            "ps1" to setOf("ps1", "psx", "playstation"),
            "psp" to setOf("psp", "playstation portable")
        )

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
            ".v64" to "n64",
            ".chd" to "ps1",
            ".pbp" to "ps1",
            ".cue" to "ps1",
            ".m3u" to "ps1",
            ".iso" to "psp",
            ".cso" to "psp"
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
            "n64" to 128L * 1024L * 1024L,
            "ps1" to 6L * 1024L * 1024L * 1024L,
            "psp" to 4L * 1024L * 1024L * 1024L
        )

        private val PS1_SERIAL_REGEX = Regex("(SLES|SCES)[_-]?(\\d{3})\\.?(\\d{2})", RegexOption.IGNORE_CASE)
        private val PS1_SBI_SERIAL_NAME_REGEX = Regex("^(SLES|SCES)[_-]?(\\d{3})\\.?(\\d{2})\\.sbi$", RegexOption.IGNORE_CASE)

        private val PS1_DISC_COMPANION_EXTS = setOf(
            ".bin", ".img", ".wav", ".ccd", ".sub", ".sbi", ".cue", ".chd", ".pbp", ".m3u"
        )

        private val ALLOWED_BIOS = setOf(
            "bios7.bin",
            "bios9.bin",
            "firmware.bin",
            "scph5502.bin",
            "scph5501.bin",
            "scph5500.bin",
            "scph1001.bin"
        )

        private val FORBIDDEN_RAW_SAVE_EXTENSIONS = setOf(
            ".gb", ".gbc", ".gba", ".nds", ".nes", ".sfc", ".smc",
            ".md", ".gen", ".smd", ".gg", ".z64", ".n64", ".v64",
            ".chd", ".pbp", ".cue", ".m3u", ".iso", ".cso",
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

    /** Déduit un indice de console (`ps1` ou `psp`) depuis un nom de dossier parent si présent */
    private fun inferDiscFolderHint(folderName: String?): String? {
        val norm = folderName?.trim()?.lowercase(Locale.ROOT) ?: return null
        if (norm in (CONSOLE_SUBFOLDER_ALIASES["psp"] ?: emptySet())) return "psp"
        if (norm in (CONSOLE_SUBFOLDER_ALIASES["ps1"] ?: emptySet())) return "ps1"
        return null
    }

    /** Lit un uint32 Big-Endian depuis un tampon */
    private fun readUInt32BE(buf: ByteArray, offset: Int): Long {
        if (offset + 4 > buf.size) return -1L
        return ((buf[offset].toLong() and 0xFFL) shl 24) or
            ((buf[offset + 1].toLong() and 0xFFL) shl 16) or
            ((buf[offset + 2].toLong() and 0xFFL) shl 8) or
            (buf[offset + 3].toLong() and 0xFFL)
    }

    /** Lit un uint32 Little-Endian depuis un tampon */
    private fun readUInt32LE(buf: ByteArray, offset: Int): Long {
        if (offset + 4 > buf.size) return -1L
        return (buf[offset].toLong() and 0xFFL) or
            ((buf[offset + 1].toLong() and 0xFFL) shl 8) or
            ((buf[offset + 2].toLong() and 0xFFL) shl 16) or
            ((buf[offset + 3].toLong() and 0xFFL) shl 24)
    }

    /**
     * Distingue proprement un `.chd` ou `.pbp` PS1 vs PSP à partir de ses premiers octets :
     * - CHD v5 : `unitbytes == 2048` → UMD/DVD PSP ; `unitbytes == 2448` → CD-ROM PS1.
     * - PBP : `PARAM.SFO` catégorie `ME` ou `DATA.PSAR` = `PSISOIMG`/`PSTITLEIMG` → PS1 ; sinon PSP.
     */
    private fun disambiguateDiscConsoleFromHead(
        fileName: String,
        head: ByteArray,
        headLen: Int,
        psarMagic: String? = null,
        folderHint: String? = null
    ): String {
        val lower = fileName.lowercase(Locale.ROOT)
        if (lower.endsWith(".chd")) {
            if (headLen >= 60 && String(head, 0, 8, Charsets.US_ASCII) == "MComprHD") {
                val version = readUInt32BE(head, 12)
                if (version == 5L) {
                    val unitBytes = readUInt32BE(head, 56)
                    if (unitBytes == 2048L) return "psp"
                    if (unitBytes == 2448L) return "ps1"
                }
            }
            return folderHint ?: "ps1"
        }
        if (lower.endsWith(".pbp")) {
            if (psarMagic != null && (psarMagic.startsWith("PSISOIMG") || psarMagic.startsWith("PSTITLEIMG"))) {
                return "ps1"
            }
            if (headLen >= 40 &&
                (head[0].toInt() and 0xFF) == 0x00 &&
                (head[1].toInt() and 0xFF) == 0x50 &&
                (head[2].toInt() and 0xFF) == 0x42 &&
                (head[3].toInt() and 0xFF) == 0x50
            ) {
                val sfoOffset = readUInt32LE(head, 8).toInt()
                val iconOffset = readUInt32LE(head, 12).toInt()
                if (sfoOffset in 40 until headLen) {
                    val sfoEnd = minOf(headLen, if (iconOffset > sfoOffset) iconOffset else headLen)
                    val sfoText = String(head, sfoOffset, sfoEnd - sfoOffset, Charsets.ISO_8859_1)
                    if (sfoText.contains("\u0000ME\u0000")) return "ps1"
                    if (sfoText.contains("\u0000UG\u0000") ||
                        sfoText.contains("\u0000MG\u0000") ||
                        sfoText.contains("\u0000HG\u0000") ||
                        sfoText.contains("PSP")
                    ) {
                        return "psp"
                    }
                }
            }
            return folderHint ?: "ps1"
        }
        return detectConsole(fileName) ?: "ps1"
    }

    private fun disambiguateDiscConsoleFromUri(
        baseConsole: String,
        fileName: String,
        uri: Uri,
        folderHint: String? = null
    ): String {
        val lower = fileName.lowercase(Locale.ROOT)
        if (!lower.endsWith(".chd") && !lower.endsWith(".pbp")) return baseConsole
        return try {
            val head = ByteArray(8192)
            var readTotal = 0
            context.contentResolver.openInputStream(uri)?.use { input ->
                while (readTotal < head.size) {
                    val n = input.read(head, readTotal, head.size - readTotal)
                    if (n <= 0) break
                    readTotal += n
                }
            }
            var psarMagic: String? = null
            if (lower.endsWith(".pbp") && readTotal >= 40) {
                val psarOffset = readUInt32LE(head, 36)
                if (psarOffset >= 40L) {
                    context.contentResolver.openFileDescriptor(uri, "r")?.use { pfd ->
                        val ch = FileInputStream(pfd.fileDescriptor).channel
                        if (psarOffset + 12L <= ch.size()) {
                            val bb = ByteBuffer.allocate(12)
                            ch.read(bb, psarOffset)
                            psarMagic = String(bb.array(), Charsets.US_ASCII)
                        }
                    }
                }
            }
            disambiguateDiscConsoleFromHead(fileName, head, readTotal, psarMagic, folderHint)
        } catch (_: Throwable) {
            folderHint ?: baseConsole
        }
    }

    private fun disambiguateDiscConsoleFromFile(
        baseConsole: String,
        fileName: String,
        file: File,
        folderHint: String? = null
    ): String {
        val lower = fileName.lowercase(Locale.ROOT)
        if (!lower.endsWith(".chd") && !lower.endsWith(".pbp")) return baseConsole
        return try {
            val head = ByteArray(minOf(8192L, file.length()).toInt())
            var readTotal = 0
            var psarMagic: String? = null
            RandomAccessFile(file, "r").use { raf ->
                if (head.isNotEmpty()) {
                    raf.readFully(head)
                    readTotal = head.size
                }
                if (lower.endsWith(".pbp") && readTotal >= 40) {
                    val psarOffset = readUInt32LE(head, 36)
                    if (psarOffset >= 40L && psarOffset + 12L <= file.length()) {
                        val magicBuf = ByteArray(12)
                        raf.seek(psarOffset)
                        raf.readFully(magicBuf)
                        psarMagic = String(magicBuf, Charsets.US_ASCII)
                    }
                }
            }
            disambiguateDiscConsoleFromHead(fileName, head, readTotal, psarMagic, folderHint)
        } catch (_: Throwable) {
            folderHint ?: baseConsole
        }
    }

    /** Retourne le dossier Memory Stick SAVEDATA isolé d'un jeu PSP */
    private fun getPspSaveDataDir(safeRomId: String): File =
        File(savesDir, "psp/$safeRomId/PSP/SAVEDATA")

    /** Résume (taille totale, date dernière modif) des sauvegardes Memory Stick d'un jeu PSP */
    private fun getPspSaveSummary(safeRomId: String): Pair<Long, Long> {
        val dir = getPspSaveDataDir(safeRomId)
        if (!dir.exists() || !dir.isDirectory) return 0L to 0L
        var total = 0L
        var latest = 0L
        dir.walkTopDown().forEach { f ->
            if (f.isFile && f.length() > 0L) {
                total += f.length()
                if (f.lastModified() > latest) latest = f.lastModified()
            }
        }
        return total to latest
    }

    private fun extractExtension(fileName: String): String {
        val dot = fileName.lastIndexOf('.')
        if (dot < 0 || dot == fileName.length - 1) return ".bin"
        val ext = fileName.substring(dot).lowercase(Locale.ROOT)
        return if (ext.matches(Regex("^\\.[a-z0-9]{1,8}$"))) ext else ".bin"
    }

    private fun cleanRomTitle(fileName: String): String {
        val withoutExt = fileName.replace(
            Regex("\\.(gb|gbc|gba|nds|nes|sfc|smc|md|gen|smd|gg|z64|n64|v64|chd|pbp|cue|m3u|iso|cso|zip|7z)$", RegexOption.IGNORE_CASE),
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

    private fun validateRomHeaderBytes(
        consoleId: String,
        headerBuf: ByteArray,
        readTotal: Int,
        len: Long,
        displayName: String
    ) {
        val forbidden = detectForbiddenSignature(headerBuf, readTotal)
        if (forbidden != null) {
            throw IllegalArgumentException(
                "Fichier refusé (« $displayName ») : détecté comme $forbidden."
            )
        }
        when (consoleId) {
            "gb", "gbc" -> if (len < 0x8000L) throw IllegalArgumentException("Cartouche ${consoleId.uppercase()} trop petite.")
            "gba" -> if (len < 0xC0L || readTotal <= 0xB2 || (headerBuf[0xB2].toInt() and 0xFF) != 0x96) {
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
            "ps1" -> {
                val lowerName = displayName.lowercase(Locale.ROOT)
                when {
                    lowerName.endsWith(".chd") -> {
                        val magic = if (readTotal >= 8) {
                            String(headerBuf, 0, 8, Charsets.US_ASCII)
                        } else ""
                        if (len < 76L || magic != "MComprHD") {
                            throw IllegalArgumentException("En-tête CHD invalide (« $displayName »).")
                        }
                    }
                    lowerName.endsWith(".pbp") -> {
                        val isPbp = readTotal >= 4 &&
                            (headerBuf[0].toInt() and 0xFF) == 0x00 &&
                            (headerBuf[1].toInt() and 0xFF) == 0x50 &&
                            (headerBuf[2].toInt() and 0xFF) == 0x42 &&
                            (headerBuf[3].toInt() and 0xFF) == 0x50
                        if (len < 40L || !isPbp) {
                            throw IllegalArgumentException("En-tête PBP invalide (« $displayName »).")
                        }
                    }
                    lowerName.endsWith(".cue") -> {
                        val cueText = String(headerBuf, 0, readTotal, Charsets.UTF_8).uppercase(Locale.ROOT)
                        if (len < 8L || (!cueText.contains("FILE") && !cueText.contains("TRACK"))) {
                            throw IllegalArgumentException("Feuille CUE invalide (« $displayName »).")
                        }
                    }
                    lowerName.endsWith(".m3u") -> {
                        val m3uText = String(headerBuf, 0, readTotal, Charsets.UTF_8)
                        val hasEntry = m3uText.lineSequence().any { line ->
                            val trimmed = line.trim()
                            trimmed.isNotEmpty() && !trimmed.startsWith("#")
                        }
                        if (len < 3L || !hasEntry) {
                            throw IllegalArgumentException("Playlist M3U vide (« $displayName »).")
                        }
                    }
                }
            }
            "psp" -> {
                val lowerName = displayName.lowercase(Locale.ROOT)
                when {
                    lowerName.endsWith(".cso") -> {
                        val magic = if (readTotal >= 4) {
                            String(headerBuf, 0, 4, Charsets.US_ASCII)
                        } else ""
                        if (len < 24L || magic != "CISO") {
                            throw IllegalArgumentException("En-tête CSO invalide (« $displayName »).")
                        }
                    }
                    lowerName.endsWith(".iso") -> {
                        if (len < 0x10000L) {
                            throw IllegalArgumentException("Image ISO PSP trop petite (« $displayName »).")
                        }
                    }
                    lowerName.endsWith(".chd") -> {
                        val magic = if (readTotal >= 8) {
                            String(headerBuf, 0, 8, Charsets.US_ASCII)
                        } else ""
                        if (len < 76L || magic != "MComprHD") {
                            throw IllegalArgumentException("En-tête CHD invalide (« $displayName »).")
                        }
                    }
                    lowerName.endsWith(".pbp") -> {
                        val isPbp = readTotal >= 4 &&
                            (headerBuf[0].toInt() and 0xFF) == 0x00 &&
                            (headerBuf[1].toInt() and 0xFF) == 0x50 &&
                            (headerBuf[2].toInt() and 0xFF) == 0x42 &&
                            (headerBuf[3].toInt() and 0xFF) == 0x50
                        if (len < 40L || !isPbp) {
                            throw IllegalArgumentException("En-tête PBP invalide (« $displayName »).")
                        }
                    }
                }
            }
        }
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
            validateRomHeaderBytes(consoleId, headerBuf, readTotal, len, displayName)
        }
    }

    private data class LinkedFolderState(
        val treeUri: Uri,
        val label: String,
        val writable: Boolean
    )

    private fun safPrefs() = context.getSharedPreferences(SAF_PREFS_NAME, Context.MODE_PRIVATE)

    private fun formatTreeLabel(treeUri: Uri): String {
        val docId = try {
            DocumentsContract.getTreeDocumentId(treeUri)
        } catch (_: Throwable) {
            null
        }
        if (!docId.isNullOrBlank()) {
            val parts = docId.split(':', limit = 2)
            val volume = parts[0]
            val relPath = parts.getOrNull(1)?.trim('/') ?: ""
            if (relPath.isNotEmpty()) {
                return if (volume.equals("primary", ignoreCase = true)) {
                    relPath
                } else {
                    "SD / $relPath"
                }
            }
            if (!volume.equals("primary", ignoreCase = true)) {
                return "SD ($volume)"
            }
        }
        return DocumentFile.fromTreeUri(context, treeUri)?.name ?: "Dossier ROM"
    }

    private fun getActiveLinkedFolder(): LinkedFolderState? {
        val prefs = safPrefs()
        val uriStr = prefs.getString(KEY_ROM_FOLDER_URI, null) ?: return null
        val treeUri = try {
            Uri.parse(uriStr)
        } catch (_: Throwable) {
            return null
        }
        val perm = context.contentResolver.persistedUriPermissions.firstOrNull {
            it.uri == treeUri && it.isReadPermission
        } ?: return null
        val doc = DocumentFile.fromTreeUri(context, treeUri)
        if (doc == null || !doc.exists() || !doc.isDirectory) {
            return null
        }
        val label = prefs.getString(KEY_ROM_FOLDER_LABEL, null)?.takeIf { it.isNotBlank() }
            ?: formatTreeLabel(treeUri)
        return LinkedFolderState(
            treeUri = treeUri,
            label = label,
            writable = perm.isWritePermission && doc.canWrite()
        )
    }

    /**
     * Valide l'en-tête et calcule l'empreinte déterministe `fp_<consoleId>_<16hex>`
     * directement sur un descripteur SAF (`ParcelFileDescriptor`) sans copier le fichier.
     */
    private fun computeAndValidateSafRom(
        consoleId: String,
        fileUri: Uri,
        displayName: String,
        sizeHint: Long = -1L
    ): Pair<String, Long> {
        val pfd = context.contentResolver.openFileDescriptor(fileUri, "r")
            ?: throw IllegalArgumentException("Impossible de lire « $displayName » depuis le dossier lié.")
        pfd.use { descriptor ->
            FileInputStream(descriptor.fileDescriptor).channel.use { channel ->
                val size = channel.size().let { if (it > 0L) it else sizeHint }
                if (size <= 0L) {
                    throw IllegalArgumentException("Fichier vide (« $displayName »).")
                }

                val headLen = minOf(size, FINGERPRINT_HEAD_BYTES.toLong()).toInt()
                val headBuf = ByteArray(headLen)
                var headRead = 0
                val headBb = ByteBuffer.wrap(headBuf)
                while (headRead < headLen) {
                    val n = channel.read(headBb)
                    if (n <= 0) break
                    headRead += n
                }

                validateRomHeaderBytes(
                    consoleId = consoleId,
                    headerBuf = headBuf,
                    readTotal = minOf(headRead, 512),
                    len = size,
                    displayName = displayName
                )

                val digest = MessageDigest.getInstance("SHA-256")
                digest.update("serom-fp-v1:$consoleId:$size:".toByteArray(Charsets.UTF_8))
                if (headRead > 0) {
                    digest.update(headBuf, 0, headRead)
                }
                if (size > FINGERPRINT_HEAD_BYTES.toLong()) {
                    val tailStart = maxOf(
                        FINGERPRINT_HEAD_BYTES.toLong(),
                        size - FINGERPRINT_TAIL_BYTES.toLong()
                    )
                    val tailLen = (size - tailStart).toInt()
                    if (tailLen > 0) {
                        channel.position(tailStart)
                        val tailBuf = ByteArray(tailLen)
                        val tailBb = ByteBuffer.wrap(tailBuf)
                        var tailRead = 0
                        while (tailRead < tailLen) {
                            val n = channel.read(tailBb)
                            if (n <= 0) break
                            tailRead += n
                        }
                        if (tailRead > 0) {
                            digest.update(tailBuf, 0, tailRead)
                        }
                    }
                }

                val hash = digest.digest()
                val sb = StringBuilder(16)
                for (i in 0 until 8) {
                    sb.append(String.format(Locale.ROOT, "%02x", hash[i].toInt() and 0xFF))
                }
                return "fp_${sanitizeId(consoleId)}_$sb" to size
            }
        }
    }

    /**
     * Résout le dossier cible (URI + documentId) dans le dossier lié de l'utilisateur :
     * utilise un sous-dossier console existant (ex. `GBA/`, `NDS/`, `N64/`, `PS1/`) s'il existe déjà,
     * sinon la racine du dossier lié (sans jamais créer de sous-dossiers non demandés).
     */
    private fun resolveLinkedTargetDir(treeUri: Uri, consoleId: String): Pair<Uri, String> {
        val rootDocId = DocumentsContract.getTreeDocumentId(treeUri)
        val rootDocUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, rootDocId)
        val aliases = CONSOLE_SUBFOLDER_ALIASES[consoleId] ?: emptySet()
        if (aliases.isEmpty()) return rootDocUri to rootDocId

        val childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, rootDocId)
        val projection = arrayOf(
            DocumentsContract.Document.COLUMN_DOCUMENT_ID,
            DocumentsContract.Document.COLUMN_DISPLAY_NAME,
            DocumentsContract.Document.COLUMN_MIME_TYPE,
            DocumentsContract.Document.COLUMN_FLAGS
        )
        try {
            context.contentResolver.query(childrenUri, projection, null, null, null)?.use { cursor ->
                val idIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_DOCUMENT_ID)
                val nameIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_DISPLAY_NAME)
                val mimeIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_MIME_TYPE)
                val flagsIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_FLAGS)
                while (cursor.moveToNext()) {
                    val mime = if (mimeIdx >= 0) cursor.getString(mimeIdx) else null
                    if (mime != DocumentsContract.Document.MIME_TYPE_DIR) continue
                    val name = (if (nameIdx >= 0) cursor.getString(nameIdx) else null) ?: continue
                    if (name.trim().lowercase(Locale.ROOT) in aliases) {
                        val subId = cursor.getString(idIdx) ?: continue
                        val flags = if (flagsIdx >= 0 && !cursor.isNull(flagsIdx)) cursor.getInt(flagsIdx) else 0
                        val canCreate = (flags and DocumentsContract.Document.FLAG_DIR_SUPPORTS_CREATE) != 0
                        if (canCreate || flagsIdx < 0) {
                            val subUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, subId)
                            return subUri to subId
                        }
                    }
                }
            }
        } catch (_: Throwable) {
        }
        return rootDocUri to rootDocId
    }

    /** Cherche rapidement un fichier existant (insensible à la casse) dans un répertoire SAF */
    private fun findExistingChildInSafDir(
        treeUri: Uri,
        dirDocId: String,
        targetName: String
    ): Pair<Uri, Long>? {
        val childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, dirDocId)
        val projection = arrayOf(
            DocumentsContract.Document.COLUMN_DOCUMENT_ID,
            DocumentsContract.Document.COLUMN_DISPLAY_NAME,
            DocumentsContract.Document.COLUMN_MIME_TYPE,
            DocumentsContract.Document.COLUMN_SIZE
        )
        val wantedLower = targetName.lowercase(Locale.ROOT)
        try {
            context.contentResolver.query(childrenUri, projection, null, null, null)?.use { cursor ->
                val idIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_DOCUMENT_ID)
                val nameIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_DISPLAY_NAME)
                val mimeIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_MIME_TYPE)
                val sizeIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_SIZE)
                while (cursor.moveToNext()) {
                    val mime = if (mimeIdx >= 0) cursor.getString(mimeIdx) else null
                    if (mime == DocumentsContract.Document.MIME_TYPE_DIR) continue
                    val name = (if (nameIdx >= 0) cursor.getString(nameIdx) else null) ?: continue
                    if (name.lowercase(Locale.ROOT) == wantedLower) {
                        val childId = cursor.getString(idIdx) ?: continue
                        val childSize = if (sizeIdx >= 0 && !cursor.isNull(sizeIdx)) cursor.getLong(sizeIdx) else -1L
                        return DocumentsContract.buildDocumentUriUsingTree(treeUri, childId) to childSize
                    }
                }
            }
        } catch (_: Throwable) {
        }
        return null
    }

    private fun emitImportProgress(
        fileName: String,
        copiedBytes: Long,
        totalBytes: Long,
        lastEmitMs: LongArray,
        force: Boolean = false
    ) {
        val now = System.currentTimeMillis()
        if (!force && now - lastEmitMs[0] < 250L) return
        lastEmitMs[0] = now
        val safeCopied = if (totalBytes > 0L) copiedBytes.coerceIn(0L, totalBytes) else maxOf(0L, copiedBytes)
        val percent = if (totalBytes > 0L) {
            ((safeCopied * 100L) / totalBytes).toInt().coerceIn(0, 100)
        } else {
            -1
        }
        val payload = JSObject()
            .put("fileName", fileName)
            .put("percent", percent)
            .put("copiedMb", (safeCopied / (1024L * 1024L)).toInt())
            .put("totalMb", (maxOf(0L, totalBytes) / (1024L * 1024L)).toInt())
        try {
            notifyListeners("importProgress", payload)
        } catch (_: Throwable) {
        }
    }

    private fun sanitizeSafName(rawName: String, fallback: String): String {
        return rawName
            .substringAfterLast('/')
            .substringAfterLast('\\')
            .replace(Regex("[<>:\"|?*\\u0000-\\u001F]"), "_")
            .trim()
            .ifEmpty { fallback }
    }

    /** Trouve ou crée un sous-dossier dans un répertoire SAF (insensible à la casse) */
    private fun ensureSafSubfolder(
        treeUri: Uri,
        parentDirUri: Uri,
        parentDocId: String,
        folderName: String
    ): Pair<Uri, String> {
        val cleanFolder = sanitizeSafName(folderName, "Jeu PS1")
        val wantedLower = cleanFolder.lowercase(Locale.ROOT)
        val childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, parentDocId)
        val projection = arrayOf(
            DocumentsContract.Document.COLUMN_DOCUMENT_ID,
            DocumentsContract.Document.COLUMN_DISPLAY_NAME,
            DocumentsContract.Document.COLUMN_MIME_TYPE
        )
        try {
            context.contentResolver.query(childrenUri, projection, null, null, null)?.use { cursor ->
                val idIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_DOCUMENT_ID)
                val nameIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_DISPLAY_NAME)
                val mimeIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_MIME_TYPE)
                while (cursor.moveToNext()) {
                    val mime = if (mimeIdx >= 0) cursor.getString(mimeIdx) else null
                    if (mime != DocumentsContract.Document.MIME_TYPE_DIR) continue
                    val name = (if (nameIdx >= 0) cursor.getString(nameIdx) else null) ?: continue
                    if (name.lowercase(Locale.ROOT) == wantedLower) {
                        val subId = cursor.getString(idIdx) ?: continue
                        return DocumentsContract.buildDocumentUriUsingTree(treeUri, subId) to subId
                    }
                }
            }
        } catch (_: Throwable) {
        }

        val createdDirUri = DocumentsContract.createDocument(
            context.contentResolver,
            parentDirUri,
            DocumentsContract.Document.MIME_TYPE_DIR,
            cleanFolder
        ) ?: throw IllegalStateException("Impossible de créer le dossier « $cleanFolder » dans votre dossier ROM lié.")
        val createdDocId = DocumentsContract.getDocumentId(createdDirUri)
        return createdDirUri to createdDocId
    }

    /** Écrit un fichier (avec tampon 256 Ko et réutilisation si identique) dans un répertoire SAF */
    private fun writeSafChildStream(
        treeUri: Uri,
        dirUri: Uri,
        dirDocId: String,
        fileName: String,
        input: InputStream,
        maxBytes: Long,
        expectedSize: Long = -1L,
        progressLabel: String? = fileName,
        progressBaseBytes: Long = 0L,
        progressTotalBytes: Long = expectedSize,
        lastProgressEmitMs: LongArray = longArrayOf(0L)
    ): Pair<Uri, Long> {
        val cleanName = sanitizeSafName(fileName, "cartouche${extractExtension(fileName)}")
        val existing = findExistingChildInSafDir(treeUri, dirDocId, cleanName)
        if (existing != null && existing.second > 0L && expectedSize > 0L && existing.second == expectedSize) {
            if (progressLabel != null) {
                emitImportProgress(
                    progressLabel,
                    progressBaseBytes + existing.second,
                    progressTotalBytes,
                    lastProgressEmitMs
                )
            }
            return existing.first to existing.second
        }
        if (existing != null) {
            try {
                DocumentsContract.deleteDocument(context.contentResolver, existing.first)
            } catch (_: Throwable) {
            }
        }

        val createdUri = DocumentsContract.createDocument(
            context.contentResolver,
            dirUri,
            SEROM_ROM_MIME,
            cleanName
        ) ?: throw IllegalStateException("Impossible de créer « $cleanName » dans votre dossier ROM lié.")

        try {
            var total = 0L
            val buffer = ByteArray(COPY_BUFFER_SIZE)
            context.contentResolver.openOutputStream(createdUri, "w")?.use { rawOut ->
                BufferedOutputStream(rawOut, COPY_BUFFER_SIZE).use { out ->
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
                        if (progressLabel != null) {
                            emitImportProgress(
                                progressLabel,
                                progressBaseBytes + total,
                                progressTotalBytes,
                                lastProgressEmitMs
                            )
                        }
                    }
                    out.flush()
                }
            } ?: throw IllegalStateException("Flux d'écriture indisponible dans le dossier ROM lié.")
            return createdUri to total
        } catch (t: Throwable) {
            try {
                DocumentsContract.deleteDocument(context.contentResolver, createdUri)
            } catch (_: Throwable) {
            }
            throw t
        }
    }

    /**
     * Copie ou extrait directement un flux ROM dans le dossier SAF lié de l'utilisateur
     * (avec tampon 256 Ko, MIME personnalisé anti-suffixe `.bin` et nettoyage en cas d'erreur).
     */
    private fun importStreamIntoLinkedFolder(
        linked: LinkedFolderState,
        consoleId: String,
        targetFileName: String,
        input: InputStream,
        maxBytes: Long,
        expectedSize: Long = -1L
    ): JSObject {
        val (targetDirUri, dirDocId) = resolveLinkedTargetDir(linked.treeUri, consoleId)
        val cleanName = sanitizeSafName(targetFileName, "cartouche${extractExtension(targetFileName)}")

        // Si le même nom de fichier existe déjà et est valide dans le dossier lié, on évite un doublon "(1)"
        val existing = findExistingChildInSafDir(linked.treeUri, dirDocId, cleanName)
        if (existing != null && existing.second > 0L && (expectedSize <= 0L || existing.second == expectedSize)) {
            try {
                val (romId, size) = computeAndValidateSafRom(consoleId, existing.first, cleanName, existing.second)
                return buildRomMetaJson(
                    romId = romId,
                    fileName = cleanName,
                    consoleId = consoleId,
                    sizeBytes = size,
                    nativePath = existing.first.toString(),
                    storageSource = "saf",
                    savedToLinkedFolder = true
                )
            } catch (_: Throwable) {
                // Fichier existant corrompu : on continue pour créer une copie propre
            }
        }

        val lastEmit = longArrayOf(0L)
        val (createdUri, writtenSize) = writeSafChildStream(
            treeUri = linked.treeUri,
            dirUri = targetDirUri,
            dirDocId = dirDocId,
            fileName = cleanName,
            input = input,
            maxBytes = maxBytes,
            expectedSize = expectedSize,
            progressLabel = cleanRomTitle(cleanName),
            progressBaseBytes = 0L,
            progressTotalBytes = expectedSize,
            lastProgressEmitMs = lastEmit
        )
        try {
            val (romId, verifiedSize) = computeAndValidateSafRom(
                consoleId = consoleId,
                fileUri = createdUri,
                displayName = cleanName,
                sizeHint = writtenSize
            )
            return buildRomMetaJson(
                romId = romId,
                fileName = cleanName,
                consoleId = consoleId,
                sizeBytes = verifiedSize,
                nativePath = createdUri.toString(),
                storageSource = "saf",
                savedToLinkedFolder = true
            )
        } catch (t: Throwable) {
            try {
                DocumentsContract.deleteDocument(context.contentResolver, createdUri)
            } catch (_: Throwable) {
            }
            throw t
        }
    }

    private data class SafChildEntry(
        val docId: String,
        val uri: Uri,
        val name: String,
        val isDir: Boolean,
        val size: Long
    )

    /** Parse les pistes `FILE "..."` d'un fichier `.cue` (préparé pour PR 2 PS1 multi-fichiers) */
    private fun parseCueReferencedNames(uri: Uri): List<String> {
        val out = mutableListOf<String>()
        val re = Regex("""^\s*FILE\s+"([^"]+)"|^\s*FILE\s+(\S+)""", RegexOption.IGNORE_CASE)
        try {
            context.contentResolver.openInputStream(uri)?.bufferedReader(Charsets.UTF_8)?.useLines { lines ->
                for (line in lines.take(256)) {
                    val m = re.find(line) ?: continue
                    val raw = (m.groupValues[1].ifEmpty { m.groupValues[2] }).trim()
                    val base = raw.substringAfterLast('/').substringAfterLast('\\')
                    if (base.isNotEmpty()) out.add(base)
                }
            }
        } catch (_: Throwable) {
        }
        return out
    }

    /** Parse les disques listés dans une playlist `.m3u` (préparé pour PR 2 PS1 multi-disques) */
    private fun parseM3uReferencedNames(uri: Uri): List<String> {
        val out = mutableListOf<String>()
        try {
            context.contentResolver.openInputStream(uri)?.bufferedReader(Charsets.UTF_8)?.useLines { lines ->
                for (rawLine in lines.take(64)) {
                    val trimmed = rawLine.trim()
                    if (trimmed.isEmpty() || trimmed.startsWith("#")) continue
                    val base = trimmed.substringAfterLast('/').substringAfterLast('\\')
                    if (base.isNotEmpty()) out.add(base)
                }
            }
        } catch (_: Throwable) {
        }
        return out
    }

    private fun normalizePs1SerialFromSbiFileName(fileName: String): String? {
        val m = PS1_SBI_SERIAL_NAME_REGEX.matchEntire(fileName.trim()) ?: return null
        return "${m.groupValues[1].uppercase(Locale.ROOT)}${m.groupValues[2]}${m.groupValues[3]}"
    }

    /** Lit rapidement (~0,3 ms) le code série PS1 (`SLES02081`, `SCES00868`...) dans les 128 premiers Ko d'un .bin/.img */
    private fun extractPs1SerialFromBinUri(uri: Uri): String? {
        return try {
            context.contentResolver.openInputStream(uri)?.use { input ->
                val buf = ByteArray(128 * 1024)
                var readTotal = 0
                while (readTotal < buf.size) {
                    val n = input.read(buf, readTotal, buf.size - readTotal)
                    if (n <= 0) break
                    readTotal += n
                }
                if (readTotal <= 0) return null
                val ascii = String(buf, 0, readTotal, Charsets.ISO_8859_1)
                val m = PS1_SERIAL_REGEX.find(ascii) ?: return null
                "${m.groupValues[1].uppercase(Locale.ROOT)}${m.groupValues[2]}${m.groupValues[3]}"
            }
        } catch (_: Throwable) {
            null
        }
    }

    private fun scanSafDirectoryRecursive(
        treeUri: Uri,
        parentDocId: String,
        depth: Int,
        imported: JSArray,
        errors: JSArray,
        skippedArchives: IntArray = intArrayOf(0)
    ) {
        if (depth > MAX_SAF_SCAN_DEPTH) return
        val childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, parentDocId)
        val projection = arrayOf(
            DocumentsContract.Document.COLUMN_DOCUMENT_ID,
            DocumentsContract.Document.COLUMN_DISPLAY_NAME,
            DocumentsContract.Document.COLUMN_MIME_TYPE,
            DocumentsContract.Document.COLUMN_SIZE
        )

        val entries = mutableListOf<SafChildEntry>()
        try {
            context.contentResolver.query(childrenUri, projection, null, null, null)?.use { cursor ->
                val idIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_DOCUMENT_ID)
                val nameIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_DISPLAY_NAME)
                val mimeIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_MIME_TYPE)
                val sizeIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_SIZE)
                while (cursor.moveToNext()) {
                    val docId = if (idIdx >= 0) cursor.getString(idIdx) else null
                    val name = if (nameIdx >= 0) cursor.getString(nameIdx) else null
                    val mime = if (mimeIdx >= 0) cursor.getString(mimeIdx) else null
                    val size = if (sizeIdx >= 0 && !cursor.isNull(sizeIdx)) cursor.getLong(sizeIdx) else -1L
                    if (docId.isNullOrBlank() || name.isNullOrBlank()) continue
                    if (name.startsWith(".")) continue
                    val isDir = mime == DocumentsContract.Document.MIME_TYPE_DIR
                    if (isDir && depth == 0 && name.equals("Android", ignoreCase = true)) continue
                    val childUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, docId)
                    entries.add(SafChildEntry(docId, childUri, name, isDir, size))
                }
            }
        } catch (t: Throwable) {
            errors.put(t.message ?: "Impossible de parcourir un sous-dossier.")
            return
        }

        val filesByLowerName = entries.filter { !it.isDir }.associateBy { it.name.lowercase(Locale.ROOT) }
        val hiddenSecondaryFiles = mutableSetOf<String>()
        val companionsByPrimaryLower = mutableMapOf<String, MutableList<Pair<String, Uri>>>()
        val companionSizeByPrimaryLower = mutableMapOf<String, Long>()

        val sbiBySerial = mutableMapOf<String, SafChildEntry>()
        for (entry in entries) {
            if (entry.isDir) continue
            val serial = normalizePs1SerialFromSbiFileName(entry.name) ?: continue
            sbiBySerial[serial] = entry
        }

        fun attachSubchannelCompanions(
            discNameOriginal: String,
            firstBinUri: Uri?,
            list: MutableList<Pair<String, Uri>>,
            seenNames: MutableSet<String>
        ): Long {
            val dotOrig = discNameOriginal.lastIndexOf('.')
            if (dotOrig <= 0) return 0L
            val stemOrig = discNameOriginal.substring(0, dotOrig)
            val stemLower = stemOrig.lowercase(Locale.ROOT)
            var addedBytes = 0L
            var hasSbi = false
            for (subExt in listOf(".sbi", ".sub")) {
                val subLower = "$stemLower$subExt"
                val subEntry = filesByLowerName[subLower] ?: continue
                hiddenSecondaryFiles.add(subLower)
                if (seenNames.add(subLower)) {
                    list.add(subEntry.name to subEntry.uri)
                    if (subEntry.size > 0L) addedBytes += subEntry.size
                }
                if (subExt == ".sbi") hasSbi = true
            }
            // Support natif des .sbi nommés par code série (ex. SLES_020.81.sbi) sans renommage manuel :
            // exposés en VFS sous le nom attendu par PCSX ReARMed (<NomDuCue>.sbi)
            if (!hasSbi && sbiBySerial.isNotEmpty() && firstBinUri != null) {
                val serial = extractPs1SerialFromBinUri(firstBinUri)
                val matchedSbi = if (serial != null) sbiBySerial[serial] else null
                if (matchedSbi != null) {
                    val virtualSbiName = "$stemOrig.sbi"
                    val virtualSbiLower = virtualSbiName.lowercase(Locale.ROOT)
                    hiddenSecondaryFiles.add(matchedSbi.name.lowercase(Locale.ROOT))
                    if (seenNames.add(virtualSbiLower)) {
                        list.add(virtualSbiName to matchedSbi.uri)
                        if (matchedSbi.size > 0L) addedBytes += matchedSbi.size
                    }
                }
            }
            return addedBytes
        }

        // 1. Repère les fichiers référencés par des .m3u, .cue et .chd (PS1 multi-pistes, multi-disques & .sbi LibCrypt)
        for (entry in entries) {
            if (entry.isDir) continue
            val lower = entry.name.lowercase(Locale.ROOT)
            if (lower.endsWith(".m3u") && detectConsole(entry.name) != null) {
                val refs = parseM3uReferencedNames(entry.uri)
                val list = companionsByPrimaryLower.getOrPut(lower) { mutableListOf() }
                val seenNames = mutableSetOf<String>()
                var totalCompBytes = 0L
                for (refName in refs) {
                    val refLower = refName.lowercase(Locale.ROOT)
                    val target = filesByLowerName[refLower] ?: continue
                    hiddenSecondaryFiles.add(refLower)
                    if (seenNames.add(refLower)) {
                        list.add(target.name to target.uri)
                        if (target.size > 0L) totalCompBytes += target.size
                    }
                    var firstBinUri: Uri? = null
                    if (refLower.endsWith(".cue")) {
                        for (binName in parseCueReferencedNames(target.uri)) {
                            val binLower = binName.lowercase(Locale.ROOT)
                            val binEntry = filesByLowerName[binLower] ?: continue
                            if (firstBinUri == null) firstBinUri = binEntry.uri
                            hiddenSecondaryFiles.add(binLower)
                            if (seenNames.add(binLower)) {
                                list.add(binEntry.name to binEntry.uri)
                                if (binEntry.size > 0L) totalCompBytes += binEntry.size
                            }
                        }
                    }
                    totalCompBytes += attachSubchannelCompanions(target.name, firstBinUri, list, seenNames)
                }
                companionSizeByPrimaryLower[lower] = totalCompBytes
            }
        }

        for (entry in entries) {
            if (entry.isDir) continue
            val lower = entry.name.lowercase(Locale.ROOT)
            if (lower in hiddenSecondaryFiles) continue
            if (lower.endsWith(".cue") && detectConsole(entry.name) != null) {
                val list = companionsByPrimaryLower.getOrPut(lower) { mutableListOf() }
                val seenNames = mutableSetOf<String>()
                var totalCompBytes = 0L
                var firstBinUri: Uri? = null
                for (binName in parseCueReferencedNames(entry.uri)) {
                    val binLower = binName.lowercase(Locale.ROOT)
                    val binEntry = filesByLowerName[binLower] ?: continue
                    if (firstBinUri == null) firstBinUri = binEntry.uri
                    hiddenSecondaryFiles.add(binLower)
                    if (seenNames.add(binLower)) {
                        list.add(binEntry.name to binEntry.uri)
                        if (binEntry.size > 0L) totalCompBytes += binEntry.size
                    }
                }
                totalCompBytes += attachSubchannelCompanions(entry.name, firstBinUri, list, seenNames)
                companionSizeByPrimaryLower[lower] = totalCompBytes
            } else if (lower.endsWith(".chd") && detectConsole(entry.name) != null) {
                val list = companionsByPrimaryLower.getOrPut(lower) { mutableListOf() }
                val seenNames = mutableSetOf<String>()
                val added = attachSubchannelCompanions(entry.name, null, list, seenNames)
                if (added > 0L) companionSizeByPrimaryLower[lower] = added
            }
        }

        // 2. Indexe chaque ROM reconnue sans rien copier
        val folderHint = inferDiscFolderHint(parentDocId.substringAfterLast('/').substringAfterLast(':'))
        for (entry in entries) {
            if (entry.isDir) continue
            val lower = entry.name.lowercase(Locale.ROOT)
            if (lower in hiddenSecondaryFiles) continue
            if (lower.endsWith(".zip") || lower.endsWith(".7z")) {
                skippedArchives[0] += 1
                continue
            }
            val rawConsoleId = detectConsole(entry.name) ?: continue
            val consoleId = disambiguateDiscConsoleFromUri(rawConsoleId, entry.name, entry.uri, folderHint)
            val maxBytes = MAX_ROM_BYTES_BY_CONSOLE[consoleId] ?: MAX_IMPORT_ARCHIVE_BYTES
            if (entry.size > maxBytes) continue
            val companions = if (consoleId == "ps1") {
                companionsByPrimaryLower[lower]?.distinctBy { it.first.lowercase(Locale.ROOT) }.orEmpty()
            } else {
                emptyList()
            }
            if ((lower.endsWith(".cue") || lower.endsWith(".m3u")) && companions.isEmpty()) {
                errors.put("${entry.name} : fichiers associés (.bin / disques) introuvables dans le dossier.")
                continue
            }
            try {
                val (romId, verifiedSize) = computeAndValidateSafRom(
                    consoleId = consoleId,
                    fileUri = entry.uri,
                    displayName = entry.name,
                    sizeHint = entry.size
                )
                val companionArr = JSArray()
                companions.forEach { (vp, u) ->
                    companionArr.put(
                        JSObject()
                            .put("virtualPath", vp)
                            .put("uri", u.toString())
                    )
                }
                val displaySize = verifiedSize + (companionSizeByPrimaryLower[lower] ?: 0L)
                imported.put(
                    buildRomMetaJson(
                        romId = romId,
                        fileName = entry.name,
                        consoleId = consoleId,
                        sizeBytes = displaySize,
                        nativePath = entry.uri.toString(),
                        storageSource = "saf",
                        companionFiles = if (companionArr.length() > 0) companionArr else null
                    )
                )
            } catch (t: Throwable) {
                errors.put("${entry.name} : ${t.message ?: "fichier ignoré"}")
            }
        }

        // 3. Descente récursive dans les sous-dossiers
        for (entry in entries) {
            if (entry.isDir) {
                scanSafDirectoryRecursive(treeUri, entry.docId, depth + 1, imported, errors, skippedArchives)
            }
        }
    }

    private fun copyStreamWithLimit(
        input: InputStream,
        outputFile: File,
        maxBytes: Long,
        progressLabel: String? = null,
        progressBaseBytes: Long = 0L,
        progressTotalBytes: Long = -1L,
        lastProgressEmitMs: LongArray = longArrayOf(0L)
    ): Long {
        var total = 0L
        val buffer = ByteArray(COPY_BUFFER_SIZE)
        BufferedOutputStream(FileOutputStream(outputFile), COPY_BUFFER_SIZE).use { out ->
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
                if (progressLabel != null) {
                    emitImportProgress(
                        progressLabel,
                        progressBaseBytes + total,
                        progressTotalBytes,
                        lastProgressEmitMs
                    )
                }
            }
            out.flush()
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

    private data class ArchiveEntryRef(
        val baseName: String,
        val size: Long,
        val openStream: () -> InputStream
    )

    /**
     * Canal seekable tamponné en lecture (256 Ko) au-dessus d'un FileChannel SAF/FUSE.
     * Évite des millions de micro-lectures FUSE lors de l'extraction de grosses archives .7z / .zip.
     */
    private class BufferedSeekableByteChannel(
        private val delegate: SeekableByteChannel,
        private val bufferSize: Int = COPY_BUFFER_SIZE
    ) : SeekableByteChannel {
        private val buf = ByteArray(bufferSize)
        private var bufStart = -1L
        private var bufLen = 0
        private var pos = 0L
        private val totalSize = delegate.size()

        override fun isOpen(): Boolean = delegate.isOpen
        override fun close() = delegate.close()
        override fun position(): Long = pos
        override fun position(newPosition: Long): SeekableByteChannel {
            require(newPosition >= 0L)
            pos = newPosition
            return this
        }
        override fun size(): Long = totalSize

        override fun read(dst: ByteBuffer): Int {
            if (pos >= totalSize) return -1
            val wanted = dst.remaining()
            if (wanted == 0) return 0

            if (bufStart >= 0L && pos >= bufStart && pos < bufStart + bufLen) {
                val offsetInBuf = (pos - bufStart).toInt()
                val avail = minOf(wanted, bufLen - offsetInBuf)
                dst.put(buf, offsetInBuf, avail)
                pos += avail
                return avail
            }

            if (wanted >= bufferSize) {
                delegate.position(pos)
                val n = delegate.read(dst)
                if (n > 0) pos += n
                return n
            }

            delegate.position(pos)
            val fillBb = ByteBuffer.wrap(buf)
            var filled = 0
            while (filled < bufferSize && pos + filled < totalSize) {
                val n = delegate.read(fillBb)
                if (n <= 0) break
                filled += n
            }
            if (filled <= 0) return -1
            bufStart = pos
            bufLen = filled

            val avail = minOf(wanted, bufLen)
            dst.put(buf, 0, avail)
            pos += avail
            return avail
        }

        override fun write(src: ByteBuffer): Int = throw UnsupportedOperationException("Lecture seule")
        override fun truncate(size: Long): SeekableByteChannel = throw UnsupportedOperationException("Lecture seule")
    }

    /** Flux d'entrée léger pour lire l'entrée courante d'un SevenZFile en passe linéaire unique (sans fermer SevenZFile) */
    private class SevenZCurrentEntryInputStream(
        private val sevenZ: SevenZFile
    ) : InputStream() {
        override fun read(): Int {
            val single = ByteArray(1)
            val n = sevenZ.read(single, 0, 1)
            return if (n <= 0) -1 else (single[0].toInt() and 0xFF)
        }
        override fun read(b: ByteArray, off: Int, len: Int): Int = sevenZ.read(b, off, len)
    }

    /** Flux compteur d'octets lus pour suivre la progression en temps réel des archives .zip imbriquées */
    private class ProgressInputStream(
        private val delegate: InputStream,
        private val onBytesRead: (Long) -> Unit
    ) : InputStream() {
        private var readSoFar = 0L
        override fun read(): Int {
            val v = delegate.read()
            if (v >= 0) {
                readSoFar += 1L
                onBytesRead(readSoFar)
            }
            return v
        }
        override fun read(b: ByteArray, off: Int, len: Int): Int {
            val n = delegate.read(b, off, len)
            if (n > 0) {
                readSoFar += n.toLong()
                onBytesRead(readSoFar)
            }
            return n
        }
        override fun close() = delegate.close()
    }

    private fun drainInputStream(input: InputStream) {
        val scratch = ByteArray(COPY_BUFFER_SIZE)
        while (input.read(scratch) > 0) {
            // Avance séquentielle dans le flux compressé
        }
    }

    /** Finalise un dossier PS1 SAF (crée .m3u / .cue si besoin, valide l'empreinte et liste tous les compagnons) */
    private fun finalizeLinkedPs1GameDir(
        linkedFolder: LinkedFolderState,
        gameDirUri: Uri,
        gameDirDocId: String,
        gameFolderTitle: String,
        writtenByName: LinkedHashMap<String, Pair<Uri, Long>>,
        progressBaseBytes: Long,
        progressTotalBytes: Long,
        lastEmit: LongArray
    ): JSObject {
        val m3uExisting = writtenByName.keys.firstOrNull { it.lowercase(Locale.ROOT).endsWith(".m3u") }
        var cueNames = writtenByName.keys.filter { it.lowercase(Locale.ROOT).endsWith(".cue") }
            .sortedBy { it.lowercase(Locale.ROOT) }
        val chdNames = writtenByName.keys.filter { it.lowercase(Locale.ROOT).endsWith(".chd") }
            .sortedBy { it.lowercase(Locale.ROOT) }
        val pbpNames = writtenByName.keys.filter { it.lowercase(Locale.ROOT).endsWith(".pbp") }
            .sortedBy { it.lowercase(Locale.ROOT) }

        // Si un dump PS1 ne contient que des .bin/.img sans .cue ni .chd/.pbp, générer automatiquement les .cue
        if (m3uExisting == null && cueNames.isEmpty() && chdNames.isEmpty() && pbpNames.isEmpty()) {
            val rawDiscs = writtenByName.keys.filter {
                val l = it.lowercase(Locale.ROOT)
                l.endsWith(".bin") || l.endsWith(".img")
            }.sortedBy { it.lowercase(Locale.ROOT) }
            if (rawDiscs.isEmpty()) {
                throw IllegalArgumentException("Aucune piste PS1 compatible trouvée dans « $gameFolderTitle ».")
            }
            val generatedCues = mutableListOf<String>()
            for (discName in rawDiscs) {
                val cueName = discName.replace(Regex("\\.(bin|img)$", RegexOption.IGNORE_CASE), ".cue")
                val cueContent = "FILE \"$discName\" BINARY\n  TRACK 01 MODE2/2352\n    INDEX 01 00:00:00\n"
                val cueBytes = cueContent.toByteArray(Charsets.UTF_8)
                val (cueUri, cueSize) = writeSafChildStream(
                    treeUri = linkedFolder.treeUri,
                    dirUri = gameDirUri,
                    dirDocId = gameDirDocId,
                    fileName = cueName,
                    input = cueBytes.inputStream(),
                    maxBytes = 1024L * 1024L,
                    expectedSize = cueBytes.size.toLong(),
                    progressLabel = gameFolderTitle,
                    progressBaseBytes = progressBaseBytes,
                    progressTotalBytes = maxOf(progressTotalBytes, progressBaseBytes + cueBytes.size),
                    lastProgressEmitMs = lastEmit
                )
                writtenByName[cueName] = cueUri to cueSize
                generatedCues.add(cueName)
            }
            cueNames = generatedCues.sortedBy { it.lowercase(Locale.ROOT) }
        }

        val autoM3uDiscNames: List<String>? = when {
            m3uExisting != null -> null
            cueNames.size >= 2 -> cueNames
            chdNames.size >= 2 -> chdNames
            else -> null
        }

        val primaryName = when {
            m3uExisting != null -> m3uExisting
            autoM3uDiscNames != null -> "$gameFolderTitle.m3u"
            cueNames.isNotEmpty() -> cueNames.first()
            chdNames.isNotEmpty() -> chdNames.first()
            pbpNames.isNotEmpty() -> pbpNames.first()
            else -> throw IllegalArgumentException("Aucune piste PS1 compatible trouvée dans « $gameFolderTitle ».")
        }

        if (autoM3uDiscNames != null) {
            val m3uBytes = (autoM3uDiscNames.joinToString("\n") + "\n").toByteArray(Charsets.UTF_8)
            val (m3uUri, m3uSize) = writeSafChildStream(
                treeUri = linkedFolder.treeUri,
                dirUri = gameDirUri,
                dirDocId = gameDirDocId,
                fileName = primaryName,
                input = m3uBytes.inputStream(),
                maxBytes = 1024L * 1024L,
                expectedSize = m3uBytes.size.toLong(),
                progressLabel = gameFolderTitle,
                progressBaseBytes = progressBaseBytes,
                progressTotalBytes = maxOf(progressTotalBytes, progressBaseBytes + m3uBytes.size),
                lastProgressEmitMs = lastEmit
            )
            writtenByName[primaryName] = m3uUri to m3uSize
        }

        val primaryPair = writtenByName[primaryName]
            ?: throw IllegalStateException("Fichier principal PS1 introuvable après extraction.")
        val (romId, primarySize) = computeAndValidateSafRom(
            consoleId = "ps1",
            fileUri = primaryPair.first,
            displayName = primaryName,
            sizeHint = primaryPair.second
        )
        val companionArr = JSArray()
        var companionsTotalSize = 0L
        for ((name, pair) in writtenByName) {
            if (name.equals(primaryName, ignoreCase = true)) continue
            companionArr.put(
                JSObject()
                    .put("virtualPath", name)
                    .put("uri", pair.first.toString())
            )
            companionsTotalSize += pair.second
        }
        return buildRomMetaJson(
            romId = romId,
            fileName = primaryName,
            consoleId = "ps1",
            sizeBytes = primarySize + companionsTotalSize,
            nativePath = primaryPair.first.toString(),
            storageSource = "saf",
            savedToLinkedFolder = true,
            companionFiles = if (companionArr.length() > 0) companionArr else null
        )
    }

    /** Finalise un dossier PS1 temporaire interne (`romsDir/<romId>/`) si aucun dossier SAF lié n'est actif */
    private fun finalizeInternalPs1TempDir(
        tempDir: File,
        gameFolderTitle: String,
        writtenNames: List<String>
    ): JSObject {
        val namesSet = writtenNames.toMutableList()
        val m3uExisting = namesSet.firstOrNull { it.lowercase(Locale.ROOT).endsWith(".m3u") }
        var cueNames = namesSet.filter { it.lowercase(Locale.ROOT).endsWith(".cue") }
            .sortedBy { it.lowercase(Locale.ROOT) }
        val chdNames = namesSet.filter { it.lowercase(Locale.ROOT).endsWith(".chd") }
            .sortedBy { it.lowercase(Locale.ROOT) }
        val pbpNames = namesSet.filter { it.lowercase(Locale.ROOT).endsWith(".pbp") }
            .sortedBy { it.lowercase(Locale.ROOT) }

        if (m3uExisting == null && cueNames.isEmpty() && chdNames.isEmpty() && pbpNames.isEmpty()) {
            val rawDiscs = namesSet.filter {
                val l = it.lowercase(Locale.ROOT)
                l.endsWith(".bin") || l.endsWith(".img")
            }.sortedBy { it.lowercase(Locale.ROOT) }
            if (rawDiscs.isEmpty()) {
                throw IllegalArgumentException("Aucune piste PS1 compatible trouvée dans « $gameFolderTitle ».")
            }
            val generatedCues = mutableListOf<String>()
            for (discName in rawDiscs) {
                val cueName = discName.replace(Regex("\\.(bin|img)$", RegexOption.IGNORE_CASE), ".cue")
                File(tempDir, cueName).writeText(
                    "FILE \"$discName\" BINARY\n  TRACK 01 MODE2/2352\n    INDEX 01 00:00:00\n",
                    Charsets.UTF_8
                )
                generatedCues.add(cueName)
            }
            cueNames = generatedCues.sortedBy { it.lowercase(Locale.ROOT) }
        }

        val autoM3uDiscNames: List<String>? = when {
            m3uExisting != null -> null
            cueNames.size >= 2 -> cueNames
            chdNames.size >= 2 -> chdNames
            else -> null
        }

        val primaryName = when {
            m3uExisting != null -> m3uExisting
            autoM3uDiscNames != null -> "$gameFolderTitle.m3u"
            cueNames.isNotEmpty() -> cueNames.first()
            chdNames.isNotEmpty() -> chdNames.first()
            pbpNames.isNotEmpty() -> pbpNames.first()
            else -> throw IllegalArgumentException("Aucune piste PS1 compatible trouvée dans « $gameFolderTitle ».")
        }

        if (autoM3uDiscNames != null) {
            File(tempDir, primaryName).writeText(autoM3uDiscNames.joinToString("\n") + "\n", Charsets.UTF_8)
        }

        val primaryFile = File(tempDir, primaryName)
        validateWrittenRom("ps1", primaryFile, primaryName)
        val romId = computeRomFingerprint("ps1", primaryFile)
        val totalSize = tempDir.listFiles()?.filter { it.isFile }?.sumOf { it.length() } ?: primaryFile.length()
        val finalDir = File(romsDir, romId)
        if (finalDir.exists()) finalDir.deleteRecursively()
        if (!tempDir.renameTo(finalDir)) {
            tempDir.copyRecursively(finalDir, overwrite = true)
            tempDir.deleteRecursively()
        }
        val finalPrimary = File(finalDir, primaryName)
        return buildRomMetaJson(
            romId = romId,
            fileName = primaryName,
            consoleId = "ps1",
            sizeBytes = totalSize,
            nativePath = finalPrimary.absolutePath,
            storageSource = "internal",
            savedToLinkedFolder = false
        )
    }

    /**
     * Extrait des archives .zip imbriquées dans un .7z ou .zip (cas classique des packs PS1 multi-CD
     * comme `Final-Fantasy-IX-France-4CD.7z` contenant `Disc 1.zip`..`Disc 4.zip`) en streaming pur,
     * sans aucun fichier temporaire géant et avec progression continue 0 % → 100 %.
     */
    private fun extractNestedZipArchiveStreaming(
        sourceName: String,
        nestedZipDescriptors: List<Pair<String, Long>>,
        streamEachNestedZip: (onZipEntry: (baseName: String, size: Long, stream: InputStream) -> Unit) -> Unit,
        linkedFolder: LinkedFolderState?,
        tempToken: String
    ): JSObject {
        val sortedFirstZip = nestedZipDescriptors.map { it.first }.minByOrNull { it.lowercase(Locale.ROOT) } ?: sourceName
        val gameFolderTitle = cleanRomTitle(sortedFirstZip).ifBlank { cleanRomTitle(sourceName) }
        val maxBytes = MAX_ROM_BYTES_BY_CONSOLE["ps1"] ?: MAX_IMPORT_ARCHIVE_BYTES
        val totalNestedBytes = nestedZipDescriptors.sumOf { maxOf(0L, it.second) }
        val totalDiscs = nestedZipDescriptors.size
        val lastEmit = longArrayOf(0L)
        var completedZipBytes = 0L
        var currentDiscIdx = 0

        if (linkedFolder != null) {
            val (consoleDirUri, consoleDirDocId) = resolveLinkedTargetDir(linkedFolder.treeUri, "ps1")
            val (gameDirUri, gameDirDocId) = ensureSafSubfolder(
                linkedFolder.treeUri,
                consoleDirUri,
                consoleDirDocId,
                gameFolderTitle
            )
            val writtenByName = linkedMapOf<String, Pair<Uri, Long>>()
            var nonPs1Imported: JSObject? = null

            streamEachNestedZip { _, nestedZipSize, rawZipStream ->
                currentDiscIdx += 1
                val discLabel = if (totalDiscs >= 2) {
                    "$gameFolderTitle (CD $currentDiscIdx/$totalDiscs)"
                } else {
                    gameFolderTitle
                }
                val baseForThisZip = completedZipBytes
                val counting = ProgressInputStream(rawZipStream) { bytesReadInZip ->
                    emitImportProgress(
                        discLabel,
                        baseForThisZip + bytesReadInZip,
                        totalNestedBytes,
                        lastEmit
                    )
                }
                ZipInputStream(BufferedInputStream(counting, COPY_BUFFER_SIZE)).use { zis ->
                    while (true) {
                        val inner = zis.nextEntry ?: break
                        if (inner.isDirectory) continue
                        val innerBase = inner.name.substringAfterLast('/').substringAfterLast('\\')
                        val innerExt = extractExtension(innerBase)
                        if (innerExt in PS1_DISC_COMPANION_EXTS) {
                            val cleanInner = sanitizeSafName(innerBase, innerBase)
                            val existing = findExistingChildInSafDir(linkedFolder.treeUri, gameDirDocId, cleanInner)
                            if (existing != null && existing.second > 0L && inner.size > 0L && existing.second == inner.size) {
                                writtenByName[cleanInner] = existing.first to existing.second
                                drainInputStream(zis)
                                continue
                            }
                            val (fileUri, writtenSize) = writeSafChildStream(
                                treeUri = linkedFolder.treeUri,
                                dirUri = gameDirUri,
                                dirDocId = gameDirDocId,
                                fileName = cleanInner,
                                input = zis,
                                maxBytes = maxBytes,
                                expectedSize = inner.size,
                                progressLabel = null // progression pilotée exclusivement par ProgressInputStream
                            )
                            writtenByName[cleanInner] = fileUri to writtenSize
                        } else if (writtenByName.isEmpty() && nonPs1Imported == null) {
                            val singleConsole = detectConsole(innerBase)
                            if (singleConsole != null && singleConsole != "ps1") {
                                val singleMax = MAX_ROM_BYTES_BY_CONSOLE[singleConsole] ?: MAX_IMPORT_ARCHIVE_BYTES
                                nonPs1Imported = importStreamIntoLinkedFolder(
                                    linkedFolder,
                                    singleConsole,
                                    innerBase,
                                    zis,
                                    singleMax,
                                    inner.size
                                )
                            } else {
                                drainInputStream(zis)
                            }
                        } else {
                            drainInputStream(zis)
                        }
                    }
                }
                completedZipBytes += maxOf(0L, nestedZipSize)
                emitImportProgress(discLabel, completedZipBytes, totalNestedBytes, lastEmit, force = true)
            }

            if (writtenByName.isNotEmpty()) {
                return finalizeLinkedPs1GameDir(
                    linkedFolder = linkedFolder,
                    gameDirUri = gameDirUri,
                    gameDirDocId = gameDirDocId,
                    gameFolderTitle = gameFolderTitle,
                    writtenByName = writtenByName,
                    progressBaseBytes = totalNestedBytes,
                    progressTotalBytes = totalNestedBytes,
                    lastEmit = lastEmit
                )
            }
            if (nonPs1Imported != null) {
                return nonPs1Imported!!
            }
            throw IllegalArgumentException("Aucune cartouche compatible trouvée dans « $sourceName ».")
        }

        // Repli stockage interne privé si aucun dossier lié n'est configuré
        val tempDir = File(romsDir, "tmp-ps1-$tempToken").apply { mkdirs() }
        val writtenNames = mutableListOf<String>()
        var nonPs1Imported: JSObject? = null
        try {
            streamEachNestedZip { _, nestedZipSize, rawZipStream ->
                currentDiscIdx += 1
                val discLabel = if (totalDiscs >= 2) {
                    "$gameFolderTitle (CD $currentDiscIdx/$totalDiscs)"
                } else {
                    gameFolderTitle
                }
                val baseForThisZip = completedZipBytes
                val counting = ProgressInputStream(rawZipStream) { bytesReadInZip ->
                    emitImportProgress(discLabel, baseForThisZip + bytesReadInZip, totalNestedBytes, lastEmit)
                }
                ZipInputStream(BufferedInputStream(counting, COPY_BUFFER_SIZE)).use { zis ->
                    while (true) {
                        val inner = zis.nextEntry ?: break
                        if (inner.isDirectory) continue
                        val innerBase = inner.name.substringAfterLast('/').substringAfterLast('\\')
                        val innerExt = extractExtension(innerBase)
                        if (innerExt in PS1_DISC_COMPANION_EXTS) {
                            val cleanInner = sanitizeSafName(innerBase, innerBase)
                            val targetFile = File(tempDir, cleanInner)
                            copyStreamWithLimit(zis, targetFile, maxBytes)
                            writtenNames.add(cleanInner)
                        } else if (writtenNames.isEmpty() && nonPs1Imported == null) {
                            val singleConsole = detectConsole(innerBase)
                            if (singleConsole != null && singleConsole != "ps1") {
                                val singleMax = MAX_ROM_BYTES_BY_CONSOLE[singleConsole] ?: MAX_IMPORT_ARCHIVE_BYTES
                                val tempSingle = File(romsDir, "tmp-$tempToken$innerExt")
                                try {
                                    val sz = copyStreamWithLimit(zis, tempSingle, singleMax)
                                    validateWrittenRom(singleConsole, tempSingle, innerBase)
                                    nonPs1Imported = finalizeImportedRom(tempSingle, innerBase, singleConsole, sz)
                                } catch (e: Exception) {
                                    tempSingle.delete()
                                    throw e
                                }
                            } else {
                                drainInputStream(zis)
                            }
                        } else {
                            drainInputStream(zis)
                        }
                    }
                }
                completedZipBytes += maxOf(0L, nestedZipSize)
                emitImportProgress(discLabel, completedZipBytes, totalNestedBytes, lastEmit, force = true)
            }

            if (writtenNames.isNotEmpty()) {
                return finalizeInternalPs1TempDir(tempDir, gameFolderTitle, writtenNames)
            }
            tempDir.deleteRecursively()
            if (nonPs1Imported != null) {
                return nonPs1Imported!!
            }
            throw IllegalArgumentException("Aucune cartouche compatible trouvée dans « $sourceName ».")
        } catch (t: Throwable) {
            tempDir.deleteRecursively()
            throw t
        }
    }

    /**
     * Recherche un fichier .m3u ou .cue sélectionné via `+` à l'intérieur du dossier SAF lié
     * afin de l'importer instantanément avec tous ses disques/pistes compagnons.
     */
    private fun findLinkedMultiFileRomByName(
        linkedFolder: LinkedFolderState,
        targetFileName: String
    ): JSObject? {
        val imported = JSArray()
        val errors = JSArray()
        val skippedArchives = intArrayOf(0)
        val rootDocId = DocumentsContract.getTreeDocumentId(linkedFolder.treeUri)
        scanSafDirectoryRecursive(linkedFolder.treeUri, rootDocId, 0, imported, errors, skippedArchives)
        for (i in 0 until imported.length()) {
            val obj = imported.optJSONObject(i) ?: continue
            val fname = obj.optString("fileName", "")
            if (fname.equals(targetFileName, ignoreCase = true)) {
                return JSObject(obj.toString())
            }
        }
        return null
    }

    /**
     * Extrait un jeu PS1 multi-fichiers (.cue + .bin/.img ou multi-CD) depuis une archive .zip/.7z :
     * - Vérifie d'abord les fichiers déjà présents dans le dossier lié AVANT d'ouvrir le flux (évite
     *   toute décompression inutile sur les archives .7z solides).
     * - Si l'archive contient 2+ disques (.cue ou .chd) sans .m3u, crée automatiquement la playlist .m3u.
     * - Range proprement le tout dans un sous-dossier dédié (`<DossierLié>/PS1/<NomDuJeu>/` ou interne `romsDir/<romId>/`).
     */
    private fun extractMultiFilePs1Archive(
        sourceName: String,
        entries: List<ArchiveEntryRef>,
        linkedFolder: LinkedFolderState?,
        tempToken: String
    ): JSObject {
        val ps1Entries = entries.filter { ref ->
            val ext = extractExtension(ref.baseName)
            ext in PS1_DISC_COMPANION_EXTS
        }
        if (ps1Entries.isEmpty()) {
            throw IllegalArgumentException("Aucune piste PS1 compatible trouvée dans « $sourceName ».")
        }
        val maxBytes = MAX_ROM_BYTES_BY_CONSOLE["ps1"] ?: MAX_IMPORT_ARCHIVE_BYTES
        val declaredTotal = ps1Entries.sumOf { maxOf(0L, it.size) }
        if (declaredTotal > maxBytes) {
            val maxMo = maxBytes / (1024L * 1024L)
            throw IllegalArgumentException("Archive PS1 bloquée : la taille dépasse la limite ($maxMo Mo).")
        }

        val m3uEntry = ps1Entries.firstOrNull { it.baseName.lowercase(Locale.ROOT).endsWith(".m3u") }
        val cueEntries = ps1Entries.filter { it.baseName.lowercase(Locale.ROOT).endsWith(".cue") }
            .sortedBy { it.baseName.lowercase(Locale.ROOT) }
        val chdEntries = ps1Entries.filter { it.baseName.lowercase(Locale.ROOT).endsWith(".chd") }
            .sortedBy { it.baseName.lowercase(Locale.ROOT) }

        val gameFolderTitle = cleanRomTitle(
            m3uEntry?.baseName ?: cueEntries.firstOrNull()?.baseName ?: chdEntries.firstOrNull()?.baseName ?: sourceName
        )

        val lastEmit = longArrayOf(0L)
        var cumulativeBytes = 0L

        if (linkedFolder != null) {
            val (consoleDirUri, consoleDirDocId) = resolveLinkedTargetDir(linkedFolder.treeUri, "ps1")
            val (gameDirUri, gameDirDocId) = ensureSafSubfolder(
                linkedFolder.treeUri,
                consoleDirUri,
                consoleDirDocId,
                gameFolderTitle
            )
            val writtenByName = linkedMapOf<String, Pair<Uri, Long>>()

            for (ref in ps1Entries) {
                val cleanEntryName = sanitizeSafName(ref.baseName, ref.baseName)
                // Vérifier l'existence AVANT d'ouvrir le flux compressé (0 ms si déjà extrait)
                val existing = findExistingChildInSafDir(linkedFolder.treeUri, gameDirDocId, cleanEntryName)
                if (existing != null && existing.second > 0L && ref.size > 0L && existing.second == ref.size) {
                    cumulativeBytes += existing.second
                    writtenByName[cleanEntryName] = existing.first to existing.second
                    emitImportProgress(gameFolderTitle, cumulativeBytes, declaredTotal, lastEmit)
                    continue
                }
                val (fileUri, writtenSize) = ref.openStream().use { raw ->
                    BufferedInputStream(raw, COPY_BUFFER_SIZE).use { bufIn ->
                        writeSafChildStream(
                            treeUri = linkedFolder.treeUri,
                            dirUri = gameDirUri,
                            dirDocId = gameDirDocId,
                            fileName = cleanEntryName,
                            input = bufIn,
                            maxBytes = maxBytes,
                            expectedSize = ref.size,
                            progressLabel = gameFolderTitle,
                            progressBaseBytes = cumulativeBytes,
                            progressTotalBytes = declaredTotal,
                            lastProgressEmitMs = lastEmit
                        )
                    }
                }
                cumulativeBytes += writtenSize
                writtenByName[cleanEntryName] = fileUri to writtenSize
            }

            return finalizeLinkedPs1GameDir(
                linkedFolder = linkedFolder,
                gameDirUri = gameDirUri,
                gameDirDocId = gameDirDocId,
                gameFolderTitle = gameFolderTitle,
                writtenByName = writtenByName,
                progressBaseBytes = cumulativeBytes,
                progressTotalBytes = declaredTotal,
                lastEmit = lastEmit
            )
        }

        // Repli stockage interne privé si aucun dossier lié n'est configuré
        val tempDir = File(romsDir, "tmp-ps1-$tempToken").apply { mkdirs() }
        val writtenNames = mutableListOf<String>()
        try {
            for (ref in ps1Entries) {
                val cleanEntryName = sanitizeSafName(ref.baseName, ref.baseName)
                val targetFile = File(tempDir, cleanEntryName)
                val written = ref.openStream().use { raw ->
                    BufferedInputStream(raw, COPY_BUFFER_SIZE).use { bufIn ->
                        copyStreamWithLimit(
                            input = bufIn,
                            outputFile = targetFile,
                            maxBytes = maxBytes,
                            progressLabel = gameFolderTitle,
                            progressBaseBytes = cumulativeBytes,
                            progressTotalBytes = declaredTotal,
                            lastProgressEmitMs = lastEmit
                        )
                    }
                }
                cumulativeBytes += written
                writtenNames.add(cleanEntryName)
            }
            return finalizeInternalPs1TempDir(tempDir, gameFolderTitle, writtenNames)
        } catch (t: Throwable) {
            tempDir.deleteRecursively()
            throw t
        }
    }

    /**
     * Extraction PS1 multi-fichiers dédiée aux archives `.7z` en UNE SEULE PASSE SÉQUENTIELLE :
     * - Si tous les fichiers existent déjà avec la bonne taille dans le dossier lié, retourne en < 100 ms (0 % CPU).
     * - Sinon, parcourt `sevenZ.nextEntry` linéairement pour ne jamais re-décompresser un bloc solide depuis 0.
     */
    private fun extractSevenZMultiFilePs1(
        sevenZ: SevenZFile,
        sourceName: String,
        allEntries: List<SevenZArchiveEntry>,
        linkedFolder: LinkedFolderState?,
        tempToken: String
    ): JSObject {
        val ps1Entries = allEntries.filter { e ->
            val bn = e.name.substringAfterLast('/').substringAfterLast('\\')
            extractExtension(bn) in PS1_DISC_COMPANION_EXTS
        }
        if (ps1Entries.isEmpty()) {
            throw IllegalArgumentException("Aucune piste PS1 compatible trouvée dans « $sourceName ».")
        }
        val maxBytes = MAX_ROM_BYTES_BY_CONSOLE["ps1"] ?: MAX_IMPORT_ARCHIVE_BYTES
        val declaredTotal = ps1Entries.sumOf { maxOf(0L, it.size) }
        if (declaredTotal > maxBytes) {
            val maxMo = maxBytes / (1024L * 1024L)
            throw IllegalArgumentException("Archive PS1 bloquée : la taille dépasse la limite ($maxMo Mo).")
        }

        val m3uEntry = ps1Entries.firstOrNull {
            it.name.substringAfterLast('/').substringAfterLast('\\').lowercase(Locale.ROOT).endsWith(".m3u")
        }
        val cueEntries = ps1Entries.filter {
            it.name.substringAfterLast('/').substringAfterLast('\\').lowercase(Locale.ROOT).endsWith(".cue")
        }.sortedBy { it.name.lowercase(Locale.ROOT) }
        val chdEntries = ps1Entries.filter {
            it.name.substringAfterLast('/').substringAfterLast('\\').lowercase(Locale.ROOT).endsWith(".chd")
        }.sortedBy { it.name.lowercase(Locale.ROOT) }

        val firstRefName = (m3uEntry ?: cueEntries.firstOrNull() ?: chdEntries.firstOrNull())
            ?.name?.substringAfterLast('/')?.substringAfterLast('\\') ?: sourceName
        val gameFolderTitle = cleanRomTitle(firstRefName)
        val lastEmit = longArrayOf(0L)
        var cumulativeBytes = 0L

        if (linkedFolder != null) {
            val (consoleDirUri, consoleDirDocId) = resolveLinkedTargetDir(linkedFolder.treeUri, "ps1")
            val (gameDirUri, gameDirDocId) = ensureSafSubfolder(
                linkedFolder.treeUri,
                consoleDirUri,
                consoleDirDocId,
                gameFolderTitle
            )
            val writtenByName = linkedMapOf<String, Pair<Uri, Long>>()
            val missingCleanNames = mutableSetOf<String>()

            // Pré-vérification instantanée sur SAF : si tout est déjà extrait, 0 octet lu dans le .7z !
            for (e in ps1Entries) {
                val baseName = e.name.substringAfterLast('/').substringAfterLast('\\')
                val cleanName = sanitizeSafName(baseName, baseName)
                val existing = findExistingChildInSafDir(linkedFolder.treeUri, gameDirDocId, cleanName)
                if (existing != null && existing.second > 0L && e.size > 0L && existing.second == e.size) {
                    writtenByName[cleanName] = existing.first to existing.second
                } else {
                    missingCleanNames.add(cleanName.lowercase(Locale.ROOT))
                }
            }

            if (missingCleanNames.isNotEmpty()) {
                val wantedLower = ps1Entries.map { e ->
                    val bn = e.name.substringAfterLast('/').substringAfterLast('\\')
                    sanitizeSafName(bn, bn).lowercase(Locale.ROOT)
                }.toSet()

                while (missingCleanNames.isNotEmpty()) {
                    val entry = sevenZ.nextEntry ?: break
                    if (entry.isDirectory) continue
                    val baseName = entry.name.substringAfterLast('/').substringAfterLast('\\')
                    val cleanName = sanitizeSafName(baseName, baseName)
                    val cleanLower = cleanName.lowercase(Locale.ROOT)
                    if (cleanLower !in wantedLower) continue

                    if (cleanLower !in missingCleanNames) {
                        // Fichier déjà présent avant un fichier manquant dans le même bloc solide :
                        // on avance en faisant progresser l'indicateur pour éviter tout effet figé.
                        val scratch = ByteArray(COPY_BUFFER_SIZE)
                        var skipped = 0L
                        while (true) {
                            val n = sevenZ.read(scratch)
                            if (n <= 0) break
                            skipped += n
                            emitImportProgress(gameFolderTitle, cumulativeBytes + skipped, declaredTotal, lastEmit)
                        }
                        cumulativeBytes += maxOf(skipped, entry.size)
                        continue
                    }

                    val (fileUri, writtenSize) = writeSafChildStream(
                        treeUri = linkedFolder.treeUri,
                        dirUri = gameDirUri,
                        dirDocId = gameDirDocId,
                        fileName = cleanName,
                        input = BufferedInputStream(SevenZCurrentEntryInputStream(sevenZ), COPY_BUFFER_SIZE),
                        maxBytes = maxBytes,
                        expectedSize = entry.size,
                        progressLabel = gameFolderTitle,
                        progressBaseBytes = cumulativeBytes,
                        progressTotalBytes = declaredTotal,
                        lastProgressEmitMs = lastEmit
                    )
                    cumulativeBytes += writtenSize
                    writtenByName[cleanName] = fileUri to writtenSize
                    missingCleanNames.remove(cleanLower)
                }
            }

            return finalizeLinkedPs1GameDir(
                linkedFolder = linkedFolder,
                gameDirUri = gameDirUri,
                gameDirDocId = gameDirDocId,
                gameFolderTitle = gameFolderTitle,
                writtenByName = writtenByName,
                progressBaseBytes = declaredTotal,
                progressTotalBytes = declaredTotal,
                lastEmit = lastEmit
            )
        }

        // Repli stockage interne privé : passe séquentielle unique
        val tempDir = File(romsDir, "tmp-ps1-$tempToken").apply { mkdirs() }
        val writtenNames = mutableListOf<String>()
        try {
            while (true) {
                val entry = sevenZ.nextEntry ?: break
                if (entry.isDirectory) continue
                val baseName = entry.name.substringAfterLast('/').substringAfterLast('\\')
                if (extractExtension(baseName) !in PS1_DISC_COMPANION_EXTS) continue
                val cleanName = sanitizeSafName(baseName, baseName)
                val targetFile = File(tempDir, cleanName)
                val written = copyStreamWithLimit(
                    input = BufferedInputStream(SevenZCurrentEntryInputStream(sevenZ), COPY_BUFFER_SIZE),
                    outputFile = targetFile,
                    maxBytes = maxBytes,
                    progressLabel = gameFolderTitle,
                    progressBaseBytes = cumulativeBytes,
                    progressTotalBytes = declaredTotal,
                    lastProgressEmitMs = lastEmit
                )
                cumulativeBytes += written
                writtenNames.add(cleanName)
            }
            return finalizeInternalPs1TempDir(tempDir, gameFolderTitle, writtenNames)
        } catch (t: Throwable) {
            tempDir.deleteRecursively()
            throw t
        }
    }

    private fun importZipUri(
        uri: Uri,
        sourceName: String,
        linkedFolder: LinkedFolderState?,
        tempToken: String
    ): JSObject {
        // Lecture directe du Central Directory ZIP via FileChannel (O(1) en ~1 ms, ZIP64, zéro décompression inutile)
        val pfd = try {
            context.contentResolver.openFileDescriptor(uri, "r")
        } catch (_: Throwable) {
            null
        }
        if (pfd != null) {
            try {
                pfd.use { descriptor ->
                    val channel = BufferedSeekableByteChannel(FileInputStream(descriptor.fileDescriptor).channel)
                    ZipFile.Builder().setSeekableByteChannel(channel).get().use { zipFile ->
                        val allEntries = mutableListOf<ZipArchiveEntry>()
                        val enumEntries = zipFile.entries
                        while (enumEntries.hasMoreElements()) {
                            val e = enumEntries.nextElement()
                            if (!e.isDirectory) allEntries.add(e)
                        }
                        if (allEntries.isEmpty()) {
                            throw IllegalArgumentException("Archive ZIP vide (« $sourceName »).")
                        }

                        val hasMultiFilePs1 = allEntries.any { e ->
                            val bn = e.name.substringAfterLast('/').substringAfterLast('\\').lowercase(Locale.ROOT)
                            bn.endsWith(".cue") || bn.endsWith(".m3u")
                        } || allEntries.count { e ->
                            e.name.substringAfterLast('/').substringAfterLast('\\').lowercase(Locale.ROOT).endsWith(".chd")
                        } >= 2

                        if (hasMultiFilePs1) {
                            val refs = allEntries.map { entry ->
                                val base = entry.name.substringAfterLast('/').substringAfterLast('\\')
                                ArchiveEntryRef(base, entry.size) { zipFile.getInputStream(entry) }
                            }
                            return extractMultiFilePs1Archive(sourceName, refs, linkedFolder, tempToken)
                        }

                        // ROM mono-fichier dans le ZIP : accès direct par offset sans décompresser les autres entrées
                        for (entry in allEntries) {
                            val baseName = entry.name.substringAfterLast('/').substringAfterLast('\\')
                            val rawConsoleId = detectConsole(baseName) ?: continue
                            val consoleId = if (baseName.lowercase(Locale.ROOT).let { it.endsWith(".chd") || it.endsWith(".pbp") }) {
                                try {
                                    val peek = ByteArray(8192)
                                    var r = 0
                                    zipFile.getInputStream(entry).use { pin ->
                                        while (r < peek.size) {
                                            val n = pin.read(peek, r, peek.size - r)
                                            if (n <= 0) break
                                            r += n
                                        }
                                    }
                                    disambiguateDiscConsoleFromHead(baseName, peek, r, null, inferDiscFolderHint(sourceName))
                                } catch (_: Throwable) {
                                    rawConsoleId
                                }
                            } else {
                                rawConsoleId
                            }
                            val maxBytes = MAX_ROM_BYTES_BY_CONSOLE[consoleId] ?: MAX_IMPORT_ARCHIVE_BYTES
                            if (entry.size > maxBytes) {
                                val maxMo = maxBytes / (1024L * 1024L)
                                throw IllegalArgumentException(
                                    "Archive bloquée : la taille dépasse la limite de sécurité ($maxMo Mo)."
                                )
                            }
                            zipFile.getInputStream(entry).use { rawEntry ->
                                BufferedInputStream(rawEntry, COPY_BUFFER_SIZE).use { bufIn ->
                                    if (linkedFolder != null) {
                                        return importStreamIntoLinkedFolder(
                                            linkedFolder,
                                            consoleId,
                                            baseName,
                                            bufIn,
                                            maxBytes,
                                            entry.size
                                        )
                                    }
                                    val tempTarget = File(romsDir, "tmp-$tempToken${extractExtension(baseName)}")
                                    try {
                                        val size = copyStreamWithLimit(
                                            input = bufIn,
                                            outputFile = tempTarget,
                                            maxBytes = maxBytes,
                                            progressLabel = cleanRomTitle(baseName),
                                            progressTotalBytes = entry.size
                                        )
                                        validateWrittenRom(consoleId, tempTarget, baseName)
                                        return finalizeImportedRom(tempTarget, baseName, consoleId, size)
                                    } catch (e: Exception) {
                                        tempTarget.delete()
                                        throw e
                                    }
                                }
                            }
                        }
                        // Support des .zip imbriqués dans un .zip (ex. pack multi-CD PS1)
                        val nestedZips = allEntries.filter { e ->
                            e.name.substringAfterLast('/').substringAfterLast('\\').lowercase(Locale.ROOT).endsWith(".zip")
                        }.sortedBy { it.name.lowercase(Locale.ROOT) }
                        if (nestedZips.isNotEmpty()) {
                            val descriptors = nestedZips.map {
                                it.name.substringAfterLast('/').substringAfterLast('\\') to it.size
                            }
                            return extractNestedZipArchiveStreaming(
                                sourceName = sourceName,
                                nestedZipDescriptors = descriptors,
                                streamEachNestedZip = { onZip ->
                                    for (zEntry in nestedZips) {
                                        val bn = zEntry.name.substringAfterLast('/').substringAfterLast('\\')
                                        zipFile.getInputStream(zEntry).use { raw ->
                                            onZip(bn, zEntry.size, raw)
                                        }
                                    }
                                },
                                linkedFolder = linkedFolder,
                                tempToken = tempToken
                            )
                        }
                        throw IllegalArgumentException("Aucune cartouche compatible trouvée dans « $sourceName ».")
                    }
                }
            } catch (e: IllegalArgumentException) {
                throw e
            } catch (_: Throwable) {
                // Repli flux séquentiel tamponné si le fournisseur SAF n'est pas seekable (ex. cloud)
            }
        }

        // Repli séquentiel tamponné (256 Ko)
        context.contentResolver.openInputStream(uri)?.use { rawIn ->
            BufferedInputStream(rawIn, COPY_BUFFER_SIZE).use { bufIn ->
                ZipInputStream(bufIn).use { zis ->
                    while (true) {
                        val entry = zis.nextEntry ?: break
                        if (entry.isDirectory) continue
                        val baseName = entry.name.substringAfterLast('/').substringAfterLast('\\')
                        val rawConsoleId = detectConsole(baseName) ?: continue
                        val maxBytes = MAX_ROM_BYTES_BY_CONSOLE[rawConsoleId] ?: MAX_IMPORT_ARCHIVE_BYTES
                        if (linkedFolder != null) {
                            return importStreamIntoLinkedFolder(linkedFolder, rawConsoleId, baseName, zis, maxBytes, entry.size)
                        }
                        val tempTarget = File(romsDir, "tmp-$tempToken${extractExtension(baseName)}")
                        try {
                            val size = copyStreamWithLimit(zis, tempTarget, maxBytes, cleanRomTitle(baseName), 0L, entry.size)
                            val resolvedConsole = disambiguateDiscConsoleFromFile(rawConsoleId, baseName, tempTarget, inferDiscFolderHint(sourceName))
                            validateWrittenRom(resolvedConsole, tempTarget, baseName)
                            return finalizeImportedRom(tempTarget, baseName, resolvedConsole, size)
                        } catch (e: Exception) {
                            tempTarget.delete()
                            throw e
                        }
                    }
                }
            }
        }
        throw IllegalArgumentException("Aucune cartouche compatible trouvée dans « $sourceName ».")
    }

    private fun importSingleUri(uri: Uri): JSObject {
        val sourceName = resolveDisplayName(uri)
        val lower = sourceName.lowercase(Locale.ROOT)
        val tempToken = UUID.randomUUID().toString()
        val linkedFolder = getActiveLinkedFolder()?.takeIf { it.writable }

        if (lower.endsWith(".zip")) {
            return importZipUri(uri, sourceName, linkedFolder, tempToken)
        }

        if (lower.endsWith(".7z")) {
            val temp7z = File(context.cacheDir, "import-$tempToken.7z")
            try {
                val pfd = try {
                    context.contentResolver.openFileDescriptor(uri, "r")
                } catch (_: Throwable) {
                    null
                }
                val sevenZBuilder = if (pfd != null) {
                    try {
                        SevenZFile.Builder().setSeekableByteChannel(
                            BufferedSeekableByteChannel(FileInputStream(pfd.fileDescriptor).channel)
                        )
                    } catch (_: Throwable) {
                        pfd.close()
                        null
                    }
                } else {
                    null
                }

                val sevenZFile = if (sevenZBuilder != null) {
                    sevenZBuilder.get()
                } else {
                    context.contentResolver.openInputStream(uri)?.use { rawIn ->
                        BufferedInputStream(rawIn, COPY_BUFFER_SIZE).use { bufIn ->
                            copyStreamWithLimit(bufIn, temp7z, MAX_IMPORT_ARCHIVE_BYTES, cleanRomTitle(sourceName))
                        }
                    } ?: throw IllegalArgumentException("Impossible d'ouvrir « $sourceName ».")
                    SevenZFile.Builder().setFile(temp7z).get()
                }

                try {
                    sevenZFile.use { sevenZ ->
                        val allEntries = sevenZ.entries.filter { !it.isDirectory }
                        val hasMultiFilePs1 = allEntries.any { e ->
                            val bn = e.name.substringAfterLast('/').substringAfterLast('\\').lowercase(Locale.ROOT)
                            bn.endsWith(".cue") || bn.endsWith(".m3u")
                        } || allEntries.count { e ->
                            e.name.substringAfterLast('/').substringAfterLast('\\').lowercase(Locale.ROOT).endsWith(".chd")
                        } >= 2

                        if (hasMultiFilePs1) {
                            return extractSevenZMultiFilePs1(sevenZ, sourceName, allEntries, linkedFolder, tempToken)
                        }

                        // Support des .zip imbriqués dans un .7z (ex. packs multi-CD PS1 : Disc 1.zip .. Disc 4.zip)
                        val nestedZips = allEntries.filter { e ->
                            e.name.substringAfterLast('/').substringAfterLast('\\').lowercase(Locale.ROOT).endsWith(".zip")
                        }
                        val hasDirectSupportedRom = allEntries.any { e ->
                            detectConsole(e.name.substringAfterLast('/').substringAfterLast('\\')) != null
                        }
                        if (!hasDirectSupportedRom && nestedZips.isNotEmpty()) {
                            val descriptors = nestedZips.map {
                                it.name.substringAfterLast('/').substringAfterLast('\\') to it.size
                            }
                            return extractNestedZipArchiveStreaming(
                                sourceName = sourceName,
                                nestedZipDescriptors = descriptors,
                                streamEachNestedZip = { onZip ->
                                    // Passe linéaire unique sur sevenZ.nextEntry (zéro re-décompression de bloc solide)
                                    while (true) {
                                        val entry = sevenZ.nextEntry ?: break
                                        if (entry.isDirectory) continue
                                        val bn = entry.name.substringAfterLast('/').substringAfterLast('\\')
                                        if (!bn.lowercase(Locale.ROOT).endsWith(".zip")) continue
                                        onZip(bn, entry.size, SevenZCurrentEntryInputStream(sevenZ))
                                    }
                                },
                                linkedFolder = linkedFolder,
                                tempToken = tempToken
                            )
                        }

                        for (entry: SevenZArchiveEntry in allEntries) {
                            val baseName = entry.name.substringAfterLast('/').substringAfterLast('\\')
                            val consoleId = detectConsole(baseName) ?: continue
                            val maxBytes = MAX_ROM_BYTES_BY_CONSOLE[consoleId] ?: MAX_IMPORT_ARCHIVE_BYTES
                            if (entry.size > maxBytes) {
                                val maxMo = maxBytes / (1024L * 1024L)
                                throw IllegalArgumentException(
                                    "Archive bloquée : la taille dépasse la limite de sécurité ($maxMo Mo)."
                                )
                            }
                            sevenZ.getInputStream(entry).use { rawEntry ->
                                BufferedInputStream(rawEntry, COPY_BUFFER_SIZE).use { bufIn ->
                                    if (linkedFolder != null) {
                                        return importStreamIntoLinkedFolder(
                                            linkedFolder,
                                            consoleId,
                                            baseName,
                                            bufIn,
                                            maxBytes,
                                            entry.size
                                        )
                                    }
                                    val tempTarget = File(romsDir, "tmp-$tempToken${extractExtension(baseName)}")
                                    try {
                                        val size = copyStreamWithLimit(
                                            bufIn,
                                            tempTarget,
                                            maxBytes,
                                            cleanRomTitle(baseName),
                                            0L,
                                            entry.size
                                        )
                                        val resolvedConsole = disambiguateDiscConsoleFromFile(consoleId, baseName, tempTarget, inferDiscFolderHint(sourceName))
                                        validateWrittenRom(resolvedConsole, tempTarget, baseName)
                                        return finalizeImportedRom(tempTarget, baseName, resolvedConsole, size)
                                    } catch (e: Exception) {
                                        tempTarget.delete()
                                        throw e
                                    }
                                }
                            }
                        }
                    }
                } finally {
                    try {
                        pfd?.close()
                    } catch (_: Throwable) {
                    }
                }
                throw IllegalArgumentException("Aucune cartouche compatible trouvée dans « $sourceName ».")
            } finally {
                temp7z.delete()
            }
        }

        if (lower.endsWith(".cue") || lower.endsWith(".m3u")) {
            val activeLinked = getActiveLinkedFolder()
            if (activeLinked != null) {
                val matched = findLinkedMultiFileRomByName(activeLinked, sourceName)
                if (matched != null) {
                    return matched
                }
            }
            throw IllegalArgumentException(
                "Les jeux PS1 au format .cue ou .m3u nécessitent leurs pistes/disques associés. Placez le dossier complet dans votre dossier ROM lié (Réglages → Sauvegardes & Jaquettes) ou importez l'archive .zip/.7z complète."
            )
        }

        val rawConsoleId = detectConsole(sourceName)
            ?: throw IllegalArgumentException(
                "Format non reconnu pour « $sourceName ». Consultez Réglages → Consoles."
            )
        val consoleId = disambiguateDiscConsoleFromUri(rawConsoleId, sourceName, uri)
        val maxBytes = MAX_ROM_BYTES_BY_CONSOLE[consoleId] ?: MAX_IMPORT_ARCHIVE_BYTES
        val expectedRawSize = try {
            context.contentResolver.query(uri, arrayOf(OpenableColumns.SIZE), null, null, null)?.use { c ->
                if (c.moveToFirst()) c.getLong(0) else -1L
            } ?: -1L
        } catch (_: Throwable) {
            -1L
        }
        if (linkedFolder != null) {
            return context.contentResolver.openInputStream(uri)?.use { rawIn ->
                BufferedInputStream(rawIn, COPY_BUFFER_SIZE).use { bufIn ->
                    importStreamIntoLinkedFolder(linkedFolder, consoleId, sourceName, bufIn, maxBytes, expectedRawSize)
                }
            } ?: throw IllegalArgumentException("Impossible de lire « $sourceName ».")
        }
        val tempTarget = File(romsDir, "tmp-$tempToken${extractExtension(sourceName)}")
        try {
            val size = context.contentResolver.openInputStream(uri)?.use { rawIn ->
                BufferedInputStream(rawIn, COPY_BUFFER_SIZE).use { bufIn ->
                    copyStreamWithLimit(bufIn, tempTarget, maxBytes, cleanRomTitle(sourceName), 0L, expectedRawSize)
                }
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
        nativePath: String,
        storageSource: String = "internal",
        savedToLinkedFolder: Boolean = false,
        companionFiles: JSArray? = null
    ): JSObject {
        val safeId = sanitizeId(romId)
        val sramFile = File(savesDir, "$safeId.sav")
        val pspSummary = if (consoleId == "psp") getPspSaveSummary(safeId) else (0L to 0L)
        val hasExistingSram = (sramFile.exists() && sramFile.length() > 0L) || pspSummary.first > 0L
        val existingSramUpdatedAt = when {
            pspSummary.first > 0L -> pspSummary.second
            sramFile.exists() && sramFile.length() > 0L -> sramFile.lastModified()
            else -> null
        }
        val obj = JSObject()
            .put("id", romId)
            .put("title", cleanRomTitle(fileName))
            .put("fileName", fileName)
            .put("consoleId", consoleId)
            .put("sizeBytes", sizeBytes)
            .put("nativePath", nativePath)
            .put("storageSource", storageSource)
            .put("savedToLinkedFolder", savedToLinkedFolder)
            .put("hasExistingSram", hasExistingSram)
            .put("existingSramUpdatedAt", existingSramUpdatedAt)
        if (companionFiles != null && companionFiles.length() > 0) {
            obj.put("companionFiles", companionFiles)
        }
        return obj
    }

    @PluginMethod
    fun getLinkedRomFolder(call: PluginCall) {
        ioExecutor.execute {
            val linked = getActiveLinkedFolder()
            call.resolve(
                JSObject()
                    .put("linked", linked != null)
                    .put("folderLabel", linked?.label)
                    .put("folderUri", linked?.treeUri?.toString())
                    .put("writable", linked?.writable ?: false)
            )
        }
    }

    @PluginMethod
    fun pickLinkedRomFolder(call: PluginCall) {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
            addFlags(
                Intent.FLAG_GRANT_READ_URI_PERMISSION or
                    Intent.FLAG_GRANT_WRITE_URI_PERMISSION or
                    Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION or
                    Intent.FLAG_GRANT_PREFIX_URI_PERMISSION
            )
        }
        startActivityForResult(call, intent, "handlePickRomFolderResult")
    }

    @ActivityCallback
    private fun handlePickRomFolderResult(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        val treeUri = if (result.resultCode == Activity.RESULT_OK) result.data?.data else null
        if (treeUri == null) {
            call.resolve(
                JSObject()
                    .put("cancelled", true)
                    .put("linked", false)
                    .put("imported", JSArray())
                    .put("errors", JSArray())
            )
            return
        }

        val flags = (result.data?.flags ?: 0) and
            (Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
        try {
            val grantFlags = if (flags != 0) {
                flags
            } else {
                Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
            }
            context.contentResolver.takePersistableUriPermission(treeUri, grantFlags)
        } catch (_: Throwable) {
            try {
                context.contentResolver.takePersistableUriPermission(
                    treeUri,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                )
            } catch (t: Throwable) {
                call.reject("Impossible de mémoriser l'accès à ce dossier : ${t.message}")
                return
            }
        }

        ioExecutor.execute {
            try {
                val label = formatTreeLabel(treeUri)
                safPrefs().edit()
                    .putString(KEY_ROM_FOLDER_URI, treeUri.toString())
                    .putString(KEY_ROM_FOLDER_LABEL, label)
                    .apply()

                val linked = getActiveLinkedFolder()
                val imported = JSArray()
                val errors = JSArray()
                val skippedArchives = intArrayOf(0)
                val rootDocId = DocumentsContract.getTreeDocumentId(treeUri)
                scanSafDirectoryRecursive(treeUri, rootDocId, 0, imported, errors, skippedArchives)

                call.resolve(
                    JSObject()
                        .put("cancelled", false)
                        .put("linked", true)
                        .put("folderLabel", linked?.label ?: label)
                        .put("folderUri", treeUri.toString())
                        .put("writable", linked?.writable ?: false)
                        .put("imported", imported)
                        .put("errors", errors)
                        .put("skippedArchivesCount", skippedArchives[0])
                )
            } catch (t: Throwable) {
                call.reject(t.message ?: "Impossible d'analyser ce dossier.")
            }
        }
    }

    @PluginMethod
    fun scanLinkedRomFolder(call: PluginCall) {
        ioExecutor.execute {
            val linked = getActiveLinkedFolder()
            if (linked == null) {
                call.resolve(
                    JSObject()
                        .put("linked", false)
                        .put("folderLabel", null)
                        .put("folderUri", null)
                        .put("writable", false)
                        .put("imported", JSArray())
                        .put("errors", JSArray())
                )
                return@execute
            }
            try {
                val imported = JSArray()
                val errors = JSArray()
                val skippedArchives = intArrayOf(0)
                val rootDocId = DocumentsContract.getTreeDocumentId(linked.treeUri)
                scanSafDirectoryRecursive(linked.treeUri, rootDocId, 0, imported, errors, skippedArchives)
                var ps1Count = 0
                for (i in 0 until imported.length()) {
                    if (imported.optJSONObject(i)?.optString("consoleId") == "ps1") ps1Count += 1
                }
                Log.i(
                    TAG,
                    "Scan dossier lié : ${imported.length()} ROMs (PS1=$ps1Count), ${errors.length()} erreurs, ${skippedArchives[0]} archives ignorées"
                )
                call.resolve(
                    JSObject()
                        .put("linked", true)
                        .put("folderLabel", linked.label)
                        .put("folderUri", linked.treeUri.toString())
                        .put("writable", linked.writable)
                        .put("imported", imported)
                        .put("errors", errors)
                        .put("skippedArchivesCount", skippedArchives[0])
                )
            } catch (t: Throwable) {
                call.reject(t.message ?: "Impossible d'actualiser le dossier ROM.")
            }
        }
    }

    @PluginMethod
    fun unlinkRomFolder(call: PluginCall) {
        ioExecutor.execute {
            val prefs = safPrefs()
            val oldUriStr = prefs.getString(KEY_ROM_FOLDER_URI, null)
            prefs.edit()
                .remove(KEY_ROM_FOLDER_URI)
                .remove(KEY_ROM_FOLDER_LABEL)
                .apply()
            if (!oldUriStr.isNullOrBlank()) {
                try {
                    val oldUri = Uri.parse(oldUriStr)
                    context.contentResolver.releasePersistableUriPermission(
                        oldUri,
                        Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                    )
                } catch (_: Throwable) {
                }
            }
            call.resolve(JSObject().put("unlinked", true))
        }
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
                val romSubDir = File(romsDir, safeId).takeIf { it.exists() && it.isDirectory }

                if (!keepSaves) {
                    romFile?.delete()
                    romSubDir?.deleteRecursively()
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
                romSubDir?.deleteRecursively()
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
                val pspSummary = getPspSaveSummary(safeId)
                val exists = (target.exists() && target.length() > 0L) || pspSummary.first > 0L
                val updatedAt = when {
                    pspSummary.first > 0L -> pspSummary.second
                    target.exists() && target.length() > 0L -> target.lastModified()
                    else -> null
                }
                call.resolve(
                    JSObject()
                        .put("exists", exists)
                        .put("updatedAt", updatedAt)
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
                val safeId = sanitizeId(romId)
                File(savesDir, "$safeId.sav").delete()
                File(savesDir, "psp/$safeId").deleteRecursively()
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
                val pspDir = File(savesDir, "psp/$safeId")
                val hadPspSave = getPspSaveSummary(safeId).first > 0L
                val deletedPsp = pspDir.exists() && pspDir.deleteRecursively() && hadPspSave
                val deletedSram = (savFile.exists() && savFile.delete()) || deletedPsp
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
                val pspRoot = File(savesDir, "psp")
                if (pspRoot.exists() && pspRoot.isDirectory) {
                    pspRoot.listFiles()?.forEach { gameDir ->
                        if (gameDir.isDirectory) {
                            if (getPspSaveSummary(gameDir.name).first > 0L) {
                                deletedSramCount += 1
                            }
                            gameDir.deleteRecursively()
                        }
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

                val pspRoot = File(savesDir, "psp")
                if (pspRoot.exists() && pspRoot.isDirectory) {
                    pspRoot.listFiles()?.forEach { gameDir ->
                        if (gameDir.isDirectory) {
                            val (bytes, _) = getPspSaveSummary(gameDir.name)
                            if (bytes > 0L) {
                                sramRomIds.put(gameDir.name)
                                sramBytesByRom.put(gameDir.name, bytes)
                            }
                        }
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

                        val pspSaveDataDir = getPspSaveDataDir(safeId)
                        if (pspSaveDataDir.exists() && pspSaveDataDir.isDirectory) {
                            var addedAnyPspFile = false
                            val rootPath = pspSaveDataDir.canonicalPath
                            pspSaveDataDir.walkTopDown().forEach { f ->
                                if (f.isFile && f.length() > 0L) {
                                    val rel = f.canonicalPath
                                        .removePrefix(rootPath)
                                        .replace('\\', '/')
                                        .trimStart('/')
                                    if (rel.isNotEmpty() && !rel.contains("..")) {
                                        zos.putNextEntry(ZipEntry("psp_memstick/$safeId/PSP/SAVEDATA/$rel"))
                                        FileInputStream(f).use { fis ->
                                            while (true) {
                                                val n = fis.read(buffer)
                                                if (n <= 0) break
                                                zos.write(buffer, 0, n)
                                            }
                                        }
                                        zos.closeEntry()
                                        addedAnyPspFile = true
                                    }
                                }
                            }
                            if (addedAnyPspFile) {
                                sramCount += 1
                            }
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
                val restoredSramSet = mutableSetOf<String>()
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
                                            if (restoredSramSet.add(safeRomId)) {
                                                restoredSramRomIds.put(safeRomId)
                                            }
                                        } else {
                                            tempTarget.delete()
                                        }
                                    } catch (e: Exception) {
                                        tempTarget.delete()
                                        throw e
                                    }
                                }

                                normalized.startsWith("psp_memstick/") -> {
                                    val rest = normalized.removePrefix("psp_memstick/")
                                    val firstSlash = rest.indexOf('/')
                                    if (firstSlash <= 0) continue
                                    val safeRomId = sanitizeId(rest.substring(0, firstSlash))
                                    val relInside = rest.substring(firstSlash + 1).trimStart('/')
                                    if (!relInside.startsWith("PSP/SAVEDATA/") || relInside.contains("..")) continue
                                    val pspGameRoot = File(savesDir, "psp/$safeRomId").apply { mkdirs() }.canonicalFile
                                    val finalTarget = File(pspGameRoot, relInside).canonicalFile
                                    if (!finalTarget.path.startsWith(pspGameRoot.path + File.separator)) continue
                                    finalTarget.parentFile?.mkdirs()
                                    val tempTarget = File(finalTarget.parentFile, "tmp-restore-${UUID.randomUUID()}.bin")
                                    try {
                                        val remaining = MAX_IMPORT_ARCHIVE_BYTES - totalExtractedBytes
                                        val maxAllowed = minOf(MAX_BACKUP_SAV_BYTES, maxOf(0L, remaining))
                                        val size = copyStreamWithLimit(zis, tempTarget, maxAllowed)
                                        totalExtractedBytes += size
                                        if (size > 0L) {
                                            moveFileReplacing(tempTarget, finalTarget)
                                            if (restoredSramSet.add(safeRomId)) {
                                                restoredSramRomIds.put(safeRomId)
                                            }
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

                                    normalized.startsWith("psp_memstick/") -> {
                                        isSeromArchive = true
                                        val rest = normalized.removePrefix("psp_memstick/")
                                        val firstSlash = rest.indexOf('/')
                                        if (firstSlash <= 0) continue
                                        val entryRomId = sanitizeId(rest.substring(0, firstSlash))
                                        if (entryRomId != targetRomId) continue
                                        val relInside = rest.substring(firstSlash + 1).trimStart('/')
                                        if (!relInside.startsWith("PSP/SAVEDATA/") || relInside.contains("..")) continue
                                        val pspGameRoot = File(savesDir, "psp/$targetRomId").apply { mkdirs() }.canonicalFile
                                        val finalTarget = File(pspGameRoot, relInside).canonicalFile
                                        if (!finalTarget.path.startsWith(pspGameRoot.path + File.separator)) continue
                                        finalTarget.parentFile?.mkdirs()
                                        val tmpPsp = File(finalTarget.parentFile, "tmp-single-${UUID.randomUUID()}.bin")
                                        try {
                                            val remaining = MAX_IMPORT_ARCHIVE_BYTES - totalExtractedBytes
                                            val maxAllowed = minOf(MAX_BACKUP_SAV_BYTES, maxOf(0L, remaining))
                                            val size = copyStreamWithLimit(zis, tmpPsp, maxAllowed)
                                            totalExtractedBytes += size
                                            if (size > 0L) {
                                                moveFileReplacing(tmpPsp, finalTarget)
                                                sramImported = true
                                            } else {
                                                tmpPsp.delete()
                                            }
                                        } catch (e: Exception) {
                                            tmpPsp.delete()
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

    // =========================================================================
    // Skins communautaires (.deltaskin, .manicskin, .gammaskin, .seromskin)
    // Stockés dans un dossier isolé filesDir/serom/skins/active/ avec rendu
    // unique des fichiers .pdf vectoriels en .png transparent via PdfRenderer.
    // =========================================================================

    @PluginMethod
    fun getInstalledSkin(call: PluginCall) {
        ioExecutor.execute {
            try {
                // Compatibilité ascendante avec un éventuel ancien dossier skins/active/
                val metaFile = when {
                    skinMetaFile.isFile && skinMetaFile.length() > 0L -> skinMetaFile
                    File(skinsDir, "active/$SKIN_META_FILE_NAME").isFile ->
                        File(skinsDir, "active/$SKIN_META_FILE_NAME")
                    else -> null
                }
                if (metaFile == null) {
                    call.resolve(JSObject().put("installed", false).put("skin", null))
                    return@execute
                }
                val raw = metaFile.readText(Charsets.UTF_8)
                val parsed = JSObject(raw)
                call.resolve(JSObject().put("installed", true).put("skin", parsed))
            } catch (t: Throwable) {
                Log.w(TAG, "Erreur lecture skin installé", t)
                call.resolve(JSObject().put("installed", false).put("skin", null))
            }
        }
    }

    @PluginMethod
    fun deleteInstalledSkin(call: PluginCall) {
        ioExecutor.execute {
            try {
                if (skinMetaFile.exists()) {
                    skinMetaFile.delete()
                }
                skinsDir.listFiles()?.forEach { child ->
                    if (child.isDirectory && (child.name == "active" || child.name.startsWith("skin-"))) {
                        child.deleteRecursively()
                    }
                }
                call.resolve(JSObject().put("deleted", true))
            } catch (t: Throwable) {
                call.reject("Impossible de supprimer le skin : ${t.message}")
            }
        }
    }

    @PluginMethod
    fun pickAndImportSkin(call: PluginCall) {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "*/*"
            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, false)
        }
        try {
            startActivityForResult(call, intent, "handlePickSkinResult")
        } catch (e: Exception) {
            call.reject("Impossible d'ouvrir le sélecteur de fichiers Android.", e)
        }
    }

    @ActivityCallback
    private fun handlePickSkinResult(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        if (result.resultCode != Activity.RESULT_OK) {
            call.resolve(JSObject().put("cancelled", true))
            return
        }
        val uri = result.data?.data
        if (uri == null) {
            call.resolve(JSObject().put("cancelled", true))
            return
        }

        ioExecutor.execute {
            val sourceName = resolveDisplayName(uri) ?: "skin.deltaskin"
            val tempZip = File(exportsDir, "skin-import-${UUID.randomUUID()}.zip")
            val stagingDir = File(skinsDir, "staging-${UUID.randomUUID()}")
            try {
                context.contentResolver.openInputStream(uri)?.use { input ->
                    val copied = copyStreamWithLimit(input, tempZip, MAX_SKIN_ARCHIVE_BYTES)
                    if (copied <= 22L) {
                        throw IllegalArgumentException("Le fichier sélectionné est vide ou invalide.")
                    }
                } ?: throw IllegalStateException("Impossible de lire ce fichier skin.")

                val header = ByteArray(4)
                FileInputStream(tempZip).use { fis ->
                    if (fis.read(header) < 2 || header[0] != 0x50.toByte() || header[1] != 0x4B.toByte()) {
                        throw IllegalArgumentException(
                            "Format non reconnu (« $sourceName »). Choisissez un fichier .deltaskin, .manicskin, .gammaskin ou .seromskin."
                        )
                    }
                }

                stagingDir.mkdirs()
                val stagingCanonical = stagingDir.canonicalPath + File.separator
                var extractedCount = 0
                var totalExtractedBytes = 0L

                ZipFile.Builder().setFile(tempZip).get().use { zf ->
                    val entries = zf.entries
                    while (entries.hasMoreElements()) {
                        val entry = entries.nextElement()
                        val rawName = entry.name.replace('\\', '/').trimStart('/')
                        if (rawName.isBlank() || entry.isDirectory) continue
                        if (rawName.startsWith("__MACOSX/", ignoreCase = true)) continue
                        val baseName = rawName.substringAfterLast('/')
                        if (baseName.startsWith("._") || baseName == ".DS_Store") continue

                        val outFile = File(stagingDir, rawName)
                        val outCanonical = outFile.canonicalPath
                        if (!outCanonical.startsWith(stagingCanonical)) {
                            continue
                        }
                        outFile.parentFile?.mkdirs()
                        zf.getInputStream(entry).use { zin ->
                            val written = copyStreamWithLimit(zin, outFile, MAX_SKIN_ENTRY_BYTES)
                            totalExtractedBytes += written
                            if (totalExtractedBytes > MAX_SKIN_ARCHIVE_BYTES * 2L) {
                                throw IllegalArgumentException("Ce skin est trop volumineux une fois extrait (max 128 Mo).")
                            }
                        }
                        extractedCount++
                    }
                }

                if (extractedCount == 0) {
                    throw IllegalArgumentException("Cette archive skin est vide.")
                }

                // Trouve info.json (à la racine ou dans un sous-dossier unique)
                val infoFile = findSkinInfoJson(stagingDir)
                    ?: throw IllegalArgumentException(
                        "Fichier info.json introuvable dans « $sourceName ». Vérifiez qu'il s'agit bien d'un skin Delta, Manic, Gamma ou SéROM."
                    )
                val skinContentRoot = infoFile.parentFile ?: stagingDir
                val infoRaw = infoFile.readText(Charsets.UTF_8)
                val infoObj = JSONObject(infoRaw)

                val skinName = infoObj.optString("name", "").trim()
                    .ifBlank { sourceName.substringBeforeLast('.') }
                val identifier = infoObj.optString("identifier", "").trim()
                    .ifBlank { "serom.skin.${UUID.randomUUID()}" }
                val gameTypeIdentifier = infoObj.optString("gameTypeIdentifier", "").trim()
                val consoleShortcut = infoObj.optString("console", "").trim()

                val consoleId = resolveSkinConsoleId(gameTypeIdentifier, consoleShortcut, identifier)
                    ?: throw IllegalArgumentException(
                        "Console non prise en charge pour ce skin (« ${gameTypeIdentifier.ifBlank { consoleShortcut.ifBlank { "inconnue" } }} »)."
                    )

                // Collecte tous les noms d'assets référencés dans info.json (distingue fonds vs petits items)
                val bgAssetNames = mutableSetOf<String>()
                val itemAssetNames = mutableSetOf<String>()
                var hasPortrait = false
                var hasLandscape = false
                val reps = infoObj.optJSONObject("representations")
                if (reps != null) {
                    val devKeys = reps.keys()
                    while (devKeys.hasNext()) {
                        val devObj = reps.optJSONObject(devKeys.next()) ?: continue
                        val styleKeys = devObj.keys()
                        while (styleKeys.hasNext()) {
                            val styleObj = devObj.optJSONObject(styleKeys.next()) ?: continue
                            if (styleObj.optJSONObject("portrait") != null) hasPortrait = true
                            if (styleObj.optJSONObject("landscape") != null) hasLandscape = true
                            val oriKeys = styleObj.keys()
                            while (oriKeys.hasNext()) {
                                val rep = styleObj.optJSONObject(oriKeys.next()) ?: continue
                                val assetsObj = rep.optJSONObject("assets")
                                if (assetsObj != null) {
                                    val aKeys = assetsObj.keys()
                                    while (aKeys.hasNext()) {
                                        val v = assetsObj.optString(aKeys.next(), "").trim()
                                        if (v.isNotEmpty()) bgAssetNames.add(v)
                                    }
                                }
                                val itemsArr = rep.optJSONArray("items")
                                if (itemsArr != null) {
                                    for (i in 0 until itemsArr.length()) {
                                        val item = itemsArr.optJSONObject(i) ?: continue
                                        val thumbName = item.optJSONObject("thumbstick")?.optString("name", "")?.trim()
                                        if (!thumbName.isNullOrEmpty()) itemAssetNames.add(thumbName)
                                        val bgName = item.optJSONObject("background")?.optString("name", "")?.trim()
                                        if (!bgName.isNullOrEmpty()) itemAssetNames.add(bgName)
                                        val itemAssetObj = item.optJSONObject("asset")
                                        if (itemAssetObj != null) {
                                            val iaKeys = itemAssetObj.keys()
                                            while (iaKeys.hasNext()) {
                                                val v = itemAssetObj.optString(iaKeys.next(), "").trim()
                                                if (v.isNotEmpty()) itemAssetNames.add(v)
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                if (!hasPortrait && !hasLandscape) {
                    throw IllegalArgumentException("Ce skin ne contient aucune disposition portrait ou paysage exploitable.")
                }

                // Indexe tous les fichiers extraits sous skinContentRoot (exact + insensible à la casse + basename)
                val extractedFiles = mutableMapOf<String, File>()
                val extractedFilesLower = mutableMapOf<String, File>()
                val extractedByBasenameLower = mutableMapOf<String, File>()
                val rootPrefix = skinContentRoot.canonicalPath + File.separator
                skinContentRoot.walkTopDown().forEach { f ->
                    if (!f.isFile) return@forEach
                    val rel = f.canonicalPath.removePrefix(rootPrefix).replace('\\', '/')
                    extractedFiles[rel] = f
                    extractedFilesLower[rel.lowercase(Locale.ROOT)] = f
                    extractedByBasenameLower.putIfAbsent(f.name.lowercase(Locale.ROOT), f)
                }

                // Rendu unique des .pdf référencés en .png transparents via PdfRenderer natif Android
                val allReferenced = (bgAssetNames + itemAssetNames).toSet()
                val renderedCache = mutableMapOf<String, File>()
                val pdfsToDelete = mutableSetOf<File>()
                val assetFilesRel = JSONObject()

                for (refName in allReferenced) {
                    val cleanRef = refName.replace('\\', '/').trimStart('/')
                    val found = extractedFiles[cleanRef]
                        ?: extractedFilesLower[cleanRef.lowercase(Locale.ROOT)]
                        ?: extractedByBasenameLower[cleanRef.substringAfterLast('/').lowercase(Locale.ROOT)]
                        ?: continue

                    val finalFile = if (found.extension.equals("pdf", ignoreCase = true)) {
                        val cacheKey = found.canonicalPath
                        renderedCache[cacheKey] ?: run {
                            val maxDim = if (bgAssetNames.contains(refName)) {
                                MAX_SKIN_PDF_BG_DIM
                            } else {
                                MAX_SKIN_PDF_ITEM_DIM
                            }
                            val pngOut = File(found.parentFile, "${found.nameWithoutExtension}.serom.png")
                            renderPdfFirstPageToTransparentPng(found, pngOut, maxDim)
                            renderedCache[cacheKey] = pngOut
                            pdfsToDelete.add(found)
                            pngOut
                        }
                    } else {
                        found
                    }

                    val relFinal = finalFile.canonicalPath.removePrefix(stagingCanonical).replace('\\', '/')
                    assetFilesRel.put(refName, relFinal)
                }

                // Supprime les .pdf déjà convertis pour garder le dossier skin compact
                for (pdfFile in pdfsToDelete) {
                    try {
                        pdfFile.delete()
                    } catch (_: Throwable) {
                    }
                }

                // Dossier unique par import (skin-<uuid>) : empêche tout cache d'image résiduel dans Chromium WebView
                val skinUuid = UUID.randomUUID().toString()
                val finalSkinDir = File(skinsDir, "skin-$skinUuid")
                if (!stagingDir.renameTo(finalSkinDir)) {
                    stagingDir.copyRecursively(finalSkinDir, overwrite = true)
                    stagingDir.deleteRecursively()
                }

                // Nettoie proprement les anciens dossiers skins (active/ ou skin-*)
                skinsDir.listFiles()?.forEach { child ->
                    if (child.isDirectory &&
                        child.name != finalSkinDir.name &&
                        (child.name == "active" || child.name.startsWith("skin-"))
                    ) {
                        try {
                            child.deleteRecursively()
                        } catch (_: Throwable) {
                        }
                    }
                }

                // Recalcule les chemins absolus finaux dans finalSkinDir + poids total sur disque
                val assetFilesAbs = JSONObject()
                val aKeys = assetFilesRel.keys()
                while (aKeys.hasNext()) {
                    val k = aKeys.next()
                    val rel = assetFilesRel.getString(k)
                    val target = File(finalSkinDir, rel)
                    if (target.isFile) {
                        assetFilesAbs.put(k, target.absolutePath)
                    }
                }

                var finalDiskBytes = 0L
                finalSkinDir.walkTopDown().forEach { f ->
                    if (f.isFile) finalDiskBytes += f.length()
                }

                val skinMeta = JSONObject()
                    .put("id", skinUuid)
                    .put("name", skinName)
                    .put("identifier", identifier)
                    .put("consoleId", consoleId)
                    .put("sourceFileName", sourceName)
                    .put("importedAt", System.currentTimeMillis())
                    .put("hasPortrait", hasPortrait)
                    .put("hasLandscape", hasLandscape)
                    .put("sizeBytes", finalDiskBytes)
                    .put("assetFiles", assetFilesAbs)
                    .put("infoJson", infoRaw)

                skinMetaFile.writeText(skinMeta.toString(), Charsets.UTF_8)

                Log.i(
                    TAG,
                    "Skin importé : name=$skinName console=$consoleId portrait=$hasPortrait landscape=$hasLandscape assets=${assetFilesAbs.length()} size=${finalDiskBytes / 1024}Ko"
                )

                call.resolve(
                    JSObject()
                        .put("cancelled", false)
                        .put("skin", JSObject(skinMeta.toString()))
                )
            } catch (t: Throwable) {
                Log.e(TAG, "Échec import skin", t)
                try {
                    stagingDir.deleteRecursively()
                } catch (_: Throwable) {
                }
                call.reject(t.message ?: "Impossible d'importer ce skin.")
            } finally {
                tempZip.delete()
            }
        }
    }

    private fun findSkinInfoJson(root: File): File? {
        val direct = File(root, "info.json")
        if (direct.isFile) return direct
        return root.walkTopDown()
            .maxDepth(3)
            .firstOrNull { it.isFile && it.name.equals("info.json", ignoreCase = true) }
    }

    private fun resolveSkinConsoleId(
        gameTypeIdentifier: String,
        consoleShortcut: String,
        identifier: String
    ): String? {
        val raw = consoleShortcut.lowercase(Locale.ROOT).trim()
        if (raw in setOf("gb", "gbc", "gba", "ds", "nes", "snes", "md", "gg", "n64", "ps1", "psp")) {
            return raw
        }
        val candidates = listOf(
            gameTypeIdentifier.lowercase(Locale.ROOT),
            raw,
            identifier.lowercase(Locale.ROOT)
        )
        for (c in candidates) {
            if (c.isBlank()) continue
            val tail = c.substringAfterLast('.')
            when (tail) {
                "gbc", "gameboycolor" -> return "gbc"
                "gba", "gameboyadvance" -> return "gba"
                "gb", "gameboy" -> return "gb"
                "ds", "nds", "nintendods" -> return "ds"
                "snes", "sfc", "supernintendo" -> return "snes"
                "nes", "famicom" -> return "nes"
                "genesis", "md", "megadrive" -> return "md"
                "gg", "gamegear" -> return "gg"
                "n64", "nintendo64" -> return "n64"
                "ps1", "psx", "playstation" -> return "ps1"
                "psp", "playstationportable" -> return "psp"
            }
            if (c.contains(".gbc") || c.contains("game.gbc")) return "gbc"
            if (c.contains(".gba") || c.contains("game.gba")) return "gba"
            if (c.contains(".snes") || c.contains("game.snes")) return "snes"
            if (c.contains(".nes") || c.contains("game.nes")) return "nes"
            if (c.contains(".nds") || c.contains("game.ds")) return "ds"
            if (c.contains("genesis") || c.contains("megadrive") || c.contains("game.md")) return "md"
            if (c.contains("gamegear") || c.contains("game.gg")) return "gg"
            if (c.contains(".n64") || c.contains("game.n64")) return "n64"
            if (c.contains(".ps1") || c.contains(".psx") || c.contains("game.ps1")) return "ps1"
            if (c.contains(".psp") || c.contains("game.psp")) return "psp"
            if (c.contains(".gb") || c.contains("game.gb")) return "gb"
        }
        return null
    }

    private fun renderPdfFirstPageToTransparentPng(pdfFile: File, pngOut: File, maxDimension: Int) {
        val pfd = ParcelFileDescriptor.open(pdfFile, ParcelFileDescriptor.MODE_READ_ONLY)
        try {
            PdfRenderer(pfd).use { renderer ->
                if (renderer.pageCount <= 0) {
                    throw IllegalArgumentException("Le fichier PDF « ${pdfFile.name} » ne contient aucune page.")
                }
                renderer.openPage(0).use { page ->
                    val srcW = maxOf(1, page.width)
                    val srcH = maxOf(1, page.height)
                    val longest = maxOf(srcW, srcH).toFloat()
                    val scale = (maxDimension.toFloat() / longest).coerceIn(1f, 6f)
                    val outW = maxOf(1, (srcW * scale).toInt().coerceAtMost(maxDimension))
                    val outH = maxOf(1, (srcH * scale).toInt().coerceAtMost(maxDimension))

                    val bitmap = Bitmap.createBitmap(outW, outH, Bitmap.Config.ARGB_8888)
                    try {
                        // Crucial : fond 100 % transparent pour préserver le trou de l'écran de jeu
                        bitmap.eraseColor(Color.TRANSPARENT)
                        page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                        FileOutputStream(pngOut).use { fos ->
                            bitmap.compress(Bitmap.CompressFormat.PNG, 95, fos)
                        }
                    } finally {
                        bitmap.recycle()
                    }
                }
            }
        } finally {
            try {
                pfd.close()
            } catch (_: Throwable) {
            }
        }
    }
}
