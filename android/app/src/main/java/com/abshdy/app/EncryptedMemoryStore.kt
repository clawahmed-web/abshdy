package com.abshdy.app

import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.AtomicFile
import org.json.JSONArray
import java.io.File
import java.security.KeyStore
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

internal class EncryptedMemoryStore(context: android.content.Context) {
    private val file = AtomicFile(File(context.filesDir, "approved-memory-v1.bin"))
    private val alias = "com.abshdy.app.approved-memory.v1"
    private val aad = "ABSHDY-MEMORY-V1".toByteArray(Charsets.US_ASCII)

    @Synchronized fun load(): List<String> {
        if (!file.baseFile.exists()) return emptyList()
        val bytes = file.openRead().use { it.readBytes() }
        require(bytes.size in 29..10000 && bytes[0] == 1.toByte()) { "Invalid memory file" }
        val nonce = bytes.copyOfRange(1, 13)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, nonce))
        cipher.updateAAD(aad)
        val plain = cipher.doFinal(bytes.copyOfRange(13, bytes.size))
        return try {
            val json = JSONArray(plain.toString(Charsets.UTF_8))
            require(json.length() <= MemoryPolicy.MAX_ITEMS)
            buildList { for (i in 0 until json.length()) add(json.getString(i)) }
                .also { require(it.sumOf(String::length) <= MemoryPolicy.MAX_TOTAL_CHARS) }
        } finally { plain.fill(0); bytes.fill(0); nonce.fill(0) }
    }

    @Synchronized fun add(value: String): List<String> {
        val updated = MemoryPolicy.add(load(), value)
        val plain = JSONArray().apply { updated.forEach { put(it) } }.toString().toByteArray(Charsets.UTF_8)
        val nonce = ByteArray(12).also { SecureRandom().nextBytes(it) }
        try {
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.ENCRYPT_MODE, key(), GCMParameterSpec(128, nonce))
            cipher.updateAAD(aad)
            val encrypted = cipher.doFinal(plain)
            val output = byteArrayOf(1) + nonce + encrypted
            val stream = file.startWrite()
            try { stream.write(output); file.finishWrite(stream) }
            catch (error: Exception) { file.failWrite(stream); throw error }
            finally { output.fill(0); encrypted.fill(0) }
        } finally { plain.fill(0); nonce.fill(0) }
        return updated
    }

    @Synchronized fun clear() {
        if (file.baseFile.exists()) file.delete()
        val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        if (store.containsAlias(alias)) store.deleteEntry(alias)
    }

    private fun key(): SecretKey {
        val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (store.getKey(alias, null) as? SecretKey)?.let { return it }
        val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        generator.init(KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setRandomizedEncryptionRequired(true).build())
        return generator.generateKey()
    }
}
