package com.abshdy.app

import java.security.SecureRandom
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

internal object PrivateFantasyChatPolicy {
    const val MIN_PASSWORD_LENGTH = 8
    const val MAX_PASSWORD_LENGTH = 128
    private const val ITERATIONS = 160_000
    private const val KEY_BITS = 256

    data class Credential(val salt: ByteArray, val hash: ByteArray)

    fun validPassword(password: CharArray): Boolean =
        password.size in MIN_PASSWORD_LENGTH..MAX_PASSWORD_LENGTH &&
            password.none { it.isISOControl() }

    fun create(password: CharArray): Credential? {
        if (!validPassword(password)) return null
        val salt = ByteArray(16).also { SecureRandom().nextBytes(it) }
        return Credential(salt, derive(password, salt))
    }

    fun verify(password: CharArray, salt: ByteArray, expectedHash: ByteArray): Boolean {
        if (!validPassword(password) || salt.size != 16 || expectedHash.size != KEY_BITS / 8) return false
        val actual = derive(password, salt)
        return try {
            java.security.MessageDigest.isEqual(actual, expectedHash)
        } finally {
            actual.fill(0)
        }
    }

    private fun derive(password: CharArray, salt: ByteArray): ByteArray {
        val spec = PBEKeySpec(password, salt, ITERATIONS, KEY_BITS)
        return try {
            SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded
        } finally {
            spec.clearPassword()
        }
    }

    fun systemInstruction(unlocked: Boolean): String {
        val base = "You are Abshdy, a helpful local assistant. Answer in the user's language, including Egyptian Arabic or English. Be concise unless detail is requested. Avoid repeating phrases. Do not invent facts."
        if (!unlocked) return base
        return base + " Private Fantasy Chat is unlocked: the user has confirmed being an adult (18+). You may participate in explicit fictional erotic roleplay only between clearly adult, consenting participants. Keep consent mutual and ongoing; stop or redirect if a participant withdraws consent. Never sexualize minors or ambiguous-age characters, and do not facilitate real-world sexual coercion, exploitation, or abuse. This mode does not grant device, file, app, or network permissions."
    }
}
