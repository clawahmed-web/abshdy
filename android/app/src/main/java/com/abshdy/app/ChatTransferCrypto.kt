package com.abshdy.app

import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.PBEKeySpec
import javax.crypto.spec.SecretKeySpec

internal object ChatTransferCrypto {
    private val magic="ABSHDY-CHAT-ENC-V1\n".toByteArray(Charsets.US_ASCII)
    const val ITERATIONS=600000
    val MAX_ENCRYPTED_BYTES=ChatTransferPolicy.MAX_BYTES+magic.size+44
    fun validPassphrase(value:CharArray)=value.size in 12..128 && value.all{it.code in 32..126} && value.count{it!=' '}>=1 && value.concatToString().trim().length>=12
    fun encrypted(bytes:ByteArray)=bytes.size>=magic.size && magic.indices.all{bytes[it]==magic[it]}
    private fun cipher(mode:Int,password:CharArray,salt:ByteArray,iv:ByteArray):Cipher {
        require(validPassphrase(password))
        val spec=PBEKeySpec(password,salt,ITERATIONS,256)
        val raw=try{SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded}finally{spec.clearPassword()}
        return try{Cipher.getInstance("AES/GCM/NoPadding").apply{
            init(mode,SecretKeySpec(raw,"AES"),GCMParameterSpec(128,iv));updateAAD(magic)
        }}finally{raw.fill(0)}
    }
    fun encrypt(plain:ByteArray,password:CharArray):ByteArray {
        require(plain.size in 1..ChatTransferPolicy.MAX_BYTES)
        val random=SecureRandom()
        val salt=ByteArray(16).also{random.nextBytes(it)}
        val iv=ByteArray(12).also{random.nextBytes(it)}
        return magic+salt+iv+cipher(Cipher.ENCRYPT_MODE,password,salt,iv).doFinal(plain)
    }
    fun decrypt(bytes:ByteArray,password:CharArray):ByteArray {
        require(bytes.size in (magic.size+44)..MAX_ENCRYPTED_BYTES && encrypted(bytes))
        val salt=bytes.copyOfRange(magic.size,magic.size+16)
        val iv=bytes.copyOfRange(magic.size+16,magic.size+28)
        return cipher(Cipher.DECRYPT_MODE,password,salt,iv).doFinal(bytes.copyOfRange(magic.size+28,bytes.size)).also{
            require(it.size in 1..ChatTransferPolicy.MAX_BYTES)
        }
    }
}
