package com.abshdy.app
import org.junit.Assert.*
import org.junit.Test
class ChatTransferCryptoTest {
    private val pass="fixture-passphrase-123".toCharArray()
    @Test fun decryptsIndependentInteropVector(){
        val bytes="4142534844592d434841542d454e432d56310a000102030405060708090a0b0c0d0e0f101112131415161718191a1bfdea8cf76483b27c6ab45f91d1e32423f4f81fde452fcc380bec280cf74965ae30fbbaca30e35f6a7dade41d21c61eddcc072d2d8bba7f92356b65cc63f392cf2e6d692d61eaa46ab59328fef9d221e569b1eeacceedc6378ba15036".chunked(2).map{it.toInt(16).toByte()}.toByteArray()
        assertEquals("""{"format":"abshdy-chat-v1","messages":[{"role":"user","text":"مرحبا"}]}""",ChatTransferCrypto.decrypt(bytes,pass).toString(Charsets.UTF_8))
    }
    @Test fun randomEncryptionAndTamperRejection(){
        val plain="مرحبا".toByteArray()
        val a=ChatTransferCrypto.encrypt(plain,pass);val b=ChatTransferCrypto.encrypt(plain,pass)
        assertFalse(a.contentEquals(b));assertArrayEquals(plain,ChatTransferCrypto.decrypt(a,pass))
        a[a.lastIndex]=(a.last().toInt() xor 1).toByte()
        assertTrue(runCatching{ChatTransferCrypto.decrypt(a,pass)}.isFailure)
        assertTrue(runCatching{ChatTransferCrypto.decrypt(b,"wrong-passphrase-123".toCharArray())}.isFailure)
        assertFalse(ChatTransferCrypto.validPassphrase("short".toCharArray()))
    }
    @Test fun mergePreservesExistingHistory(){
        val a=listOf("user" to "a");val b=a+("assistant" to "b")
        assertEquals(b,ChatTransferPolicy.merge(a,b));assertEquals(b,ChatTransferPolicy.merge(b,a))
        assertEquals(b,ChatTransferPolicy.merge(emptyList(),b));assertEquals(b,ChatTransferPolicy.merge(b,b))
        assertNull(ChatTransferPolicy.merge(a,listOf("user" to "different")))
        assertNull(ChatTransferPolicy.merge(a,List(41){"user" to "a"}))
    }
}
